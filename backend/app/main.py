import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo.errors import DuplicateKeyError, PyMongoError
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.common.errors import AppError, error_body
from app.common.limiter import limiter
from app.common.utils import pydantic_error_details, utcnow
from app.core.config import get_settings
from app.core.database import (
    close_mongo,
    connect_to_mongo,
    ping_database,
)
from app.core.logging import request_id_var, setup_logging
from app.modules.items.routes import me_router as me_items_router
from app.modules.items.routes import router as items_router
from app.modules.requests.routes import me_router as me_requests_router
from app.modules.requests.routes import router as requests_router
from app.modules.users.routes import router as auth_router

setup_logging()
logger = logging.getLogger("app.request")
settings = get_settings()

# StaticFiles needs the folder to exist before the app starts.
settings.uploads_path.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    try:
        await connect_to_mongo(get_settings())
    except Exception as exc:  # noqa: BLE001
        logger.critical("STARTUP FAILED: %s", exc)
        raise
    logger.info("ShareHub API started")
    yield
    await close_mongo()
    logger.info("ShareHub API stopped")


app = FastAPI(
    title="Community Resource Sharing API",
    description="Lend and borrow items within your community.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url=None,
)

app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "-")


def _error_response(
    request: Request,
    status_code: int,
    code: str,
    message: str,
    details: list[dict[str, str]] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    response_headers = {"X-Request-ID": _request_id(request)}
    if headers:
        response_headers.update(headers)
    return JSONResponse(
        status_code=status_code,
        content=error_body(code, message, details),
        headers=response_headers,
    )


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next: Any) -> Any:
    incoming_id = request.headers.get("X-Request-ID", "")
    request_id = incoming_id[:64] if incoming_id else uuid.uuid4().hex
    request.state.request_id = request_id
    token = request_id_var.set(request_id)
    started = time.perf_counter()
    try:
        response = await call_next(request)
        duration_ms = (time.perf_counter() - started) * 1000
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "%s %s -> %s (%.1f ms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response
    except Exception:
        duration_ms = (time.perf_counter() - started) * 1000
        logger.exception(
            "%s %s -> 500 (%.1f ms)",
            request.method,
            request.url.path,
            duration_ms,
        )
        raise
    finally:
        request_id_var.reset(token)


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return _error_response(
        request,
        exc.status_code,
        exc.code,
        exc.message,
        exc.details,
        exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    errors = exc.errors()
    if any(error.get("type") == "json_invalid" for error in errors):
        return _error_response(
            request,
            status.HTTP_400_BAD_REQUEST,
            "MALFORMED_REQUEST",
            "Malformed request body",
        )
    return _error_response(
        request,
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        "VALIDATION_ERROR",
        "Validation failed",
        pydantic_error_details(errors),
    )


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(
    request: Request, exc: RateLimitExceeded
) -> JSONResponse:
    return _error_response(
        request,
        status.HTTP_429_TOO_MANY_REQUESTS,
        "RATE_LIMITED",
        "Too many requests. Please try again later.",
        headers={"Retry-After": "60"},
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    code_map = {
        400: "BAD_REQUEST",
        401: "UNAUTHORIZED",
        403: "FORBIDDEN",
        404: "NOT_FOUND",
        405: "METHOD_NOT_ALLOWED",
        429: "RATE_LIMITED",
    }
    detail = exc.detail if isinstance(exc.detail, str) else ""
    if exc.status_code == 404:
        message = "Resource not found"
    elif exc.status_code == 405:
        message = "Method not allowed"
    else:
        message = detail or "Request failed"
    return _error_response(
        request,
        exc.status_code,
        code_map.get(exc.status_code, "HTTP_ERROR"),
        message,
        headers=dict(exc.headers) if exc.headers else None,
    )


@app.exception_handler(DuplicateKeyError)
async def duplicate_key_handler(
    request: Request, exc: DuplicateKeyError
) -> JSONResponse:
    logger.warning("Duplicate key error on %s %s", request.method, request.url.path)
    return _error_response(
        request,
        status.HTTP_409_CONFLICT,
        "CONFLICT",
        "This record already exists",
    )


@app.exception_handler(PyMongoError)
async def database_error_handler(
    request: Request, exc: PyMongoError
) -> JSONResponse:
    logger.exception("Database error on %s %s", request.method, request.url.path)
    return _error_response(
        request,
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable",
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return _error_response(
        request,
        status.HTTP_500_INTERNAL_SERVER_ERROR,
        "INTERNAL_SERVER_ERROR",
        "Something went wrong. Please try again.",
    )


@app.get("/health", tags=["system"])
async def health() -> dict[str, Any]:
    try:
        await ping_database()
    except Exception as exc:  # noqa: BLE001
        logger.error("Health check failed: %s", exc)
        raise AppError(503, "SERVICE_UNAVAILABLE", "Service temporarily unavailable")
    return {
        "status": "ok",
        "database": "connected",
        "time": utcnow().isoformat(),
    }


app.include_router(auth_router)
app.include_router(items_router)
app.include_router(requests_router)
app.include_router(me_items_router)
app.include_router(me_requests_router)

app.mount(
    "/uploads",
    StaticFiles(directory=str(settings.uploads_path)),
    name="uploads",
)


@app.api_route(
    "/{full_path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    include_in_schema=False,
)
async def route_not_found(full_path: str) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content=error_body("ROUTE_NOT_FOUND", "Route not found"),
    )
