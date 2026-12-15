from typing import Any, Optional


class AppError(Exception):
    """An expected error with a safe, client-facing message."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Optional[list[dict[str, str]]] = None,
        headers: Optional[dict[str, str]] = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or []
        self.headers = headers or {}


def error_body(
    code: str, message: str, details: Optional[list[dict[str, str]]] = None
) -> dict[str, Any]:
    """The one error shape used by every endpoint."""
    return {"error": {"code": code, "message": message, "details": details or []}}


def validation_error(
    details: list[dict[str, str]], message: str = "Validation failed"
) -> AppError:
    return AppError(422, "VALIDATION_ERROR", message, details)
