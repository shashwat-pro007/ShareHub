from typing import Any

from fastapi import APIRouter, Depends, Request, status

from app.common.deps import get_current_user
from app.common.limiter import limiter
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import (
    LoginRequest,
    SignupRequest,
    TokenResponse,
    UserPublic,
)
from app.modules.users.service import UserService, serialize_public_user

router = APIRouter(prefix="/auth", tags=["auth"])
service = UserService(UserRepository())


@router.post(
    "/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("10/minute")
async def signup(request: Request, payload: SignupRequest) -> TokenResponse:
    return await service.signup(payload)


@router.post("/login", response_model=TokenResponse)
@limiter.limit("10/minute")
async def login(request: Request, payload: LoginRequest) -> TokenResponse:
    return await service.login(payload)


@router.get("/me", response_model=UserPublic)
async def me(current_user: dict[str, Any] = Depends(get_current_user)) -> UserPublic:
    return UserPublic(**serialize_public_user(current_user))
