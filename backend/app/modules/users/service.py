from typing import Any

from pymongo.errors import DuplicateKeyError
from starlette.concurrency import run_in_threadpool

from app.common.errors import AppError
from app.common.utils import utcnow
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import (
    LoginRequest,
    SignupRequest,
    TokenResponse,
    UserPublic,
)


def serialize_public_user(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "community": user["community"],
        "created_at": user["created_at"],
    }


def _auth_response(user: dict[str, Any]) -> dict[str, Any]:
    return {
        "access_token": create_access_token(str(user["_id"])),
        "token_type": "bearer",
        "user": serialize_public_user(user),
    }


class UserService:
    def __init__(self, repository: UserRepository) -> None:
        self.repository = repository

    async def signup(self, payload: SignupRequest) -> TokenResponse:
        email = str(payload.email).lower()
        if await self.repository.find_by_email(email) is not None:
            raise AppError(409, "EMAIL_ALREADY_REGISTERED", "Email already registered")

        now = utcnow()
        document = {
            "name": payload.name,
            "email": email,
            "password_hash": await run_in_threadpool(hash_password, payload.password),
            "community": payload.community,
            "created_at": now,
            "updated_at": now,
        }
        try:
            user = await self.repository.create(document)
        except DuplicateKeyError:
            # Two signups with the same email at the same time.
            raise AppError(409, "EMAIL_ALREADY_REGISTERED", "Email already registered")

        return TokenResponse(**_auth_response(user))

    async def login(self, payload: LoginRequest) -> TokenResponse:
        email = str(payload.email).lower()
        user = await self.repository.find_by_email(email)
        if user is None:
            raise AppError(401, "INVALID_CREDENTIALS", "Invalid email or password")

        valid = await run_in_threadpool(
            verify_password, payload.password, user.get("password_hash", "")
        )
        if not valid:
            raise AppError(401, "INVALID_CREDENTIALS", "Invalid email or password")

        return TokenResponse(**_auth_response(user))

    async def get_public_user(self, user: dict[str, Any]) -> UserPublic:
        return UserPublic(**serialize_public_user(user))
