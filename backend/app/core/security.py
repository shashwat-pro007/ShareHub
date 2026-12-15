from datetime import timedelta
from typing import Any, Optional

import bcrypt
import jwt
from jwt.exceptions import ExpiredSignatureError, InvalidTokenError

from app.common.errors import AppError
from app.common.utils import utcnow
from app.core.config import get_settings


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode(
        "utf-8"
    )


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"), password_hash.encode("utf-8")
        )
    except (ValueError, TypeError):
        return False


def create_access_token(
    subject: str, expires_delta: Optional[timedelta] = None
) -> str:
    settings = get_settings()
    now = utcnow()
    expires_at = now + (
        expires_delta
        if expires_delta is not None
        else timedelta(minutes=settings.access_token_expire_minutes)
    )
    payload = {
        "sub": str(subject),
        "type": "access",
        "iat": now,
        "exp": expires_at,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp", "sub"]},
        )
    except ExpiredSignatureError:
        raise AppError(401, "TOKEN_EXPIRED", "Session expired, please log in again")
    except InvalidTokenError:
        raise AppError(401, "INVALID_TOKEN", "Session expired, please log in again")

    if payload.get("type") != "access":
        raise AppError(401, "INVALID_TOKEN", "Session expired, please log in again")
    return payload
