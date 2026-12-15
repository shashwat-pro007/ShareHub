from typing import Any, Optional

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.common.errors import AppError
from app.common.utils import parse_object_id
from app.core.security import decode_access_token
from app.modules.users.repository import UserRepository

bearer_scheme = HTTPBearer(auto_error=False)


async def _user_from_credentials(
    credentials: Optional[HTTPAuthorizationCredentials],
) -> Optional[dict[str, Any]]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        return None
    payload = decode_access_token(credentials.credentials)
    user_id = parse_object_id(
        payload.get("sub"), "token subject", 401, "INVALID_TOKEN"
    )
    user = await UserRepository().find_by_id(user_id)
    if user is None:
        raise AppError(401, "INVALID_TOKEN", "Session expired, please log in again")
    return user


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict[str, Any]:
    """Require a valid Bearer token. Raises 401 when it is missing or invalid."""
    if credentials is None:
        raise AppError(401, "AUTHENTICATION_REQUIRED", "Authentication required")
    user = await _user_from_credentials(credentials)
    if user is None:
        raise AppError(401, "AUTHENTICATION_REQUIRED", "Authentication required")
    return user


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[dict[str, Any]]:
    """Return the user when a valid token is sent, otherwise None (public routes)."""
    if credentials is None:
        return None
    try:
        return await _user_from_credentials(credentials)
    except AppError:
        return None
