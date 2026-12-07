"""Demo auth (#B5): one-tap role login, JWT bearer tokens, role checks and approval limits (spec §6.3).

Demo only: there are no passwords. Every route except /health and /auth/demo-login needs a token.
"""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .db import DbSession
from .errors import ApiError
from .settings import get_settings
from .tables import UserRow

TOKEN_TTL = timedelta(hours=12)
_ALGORITHM = "HS256"
_bearer = HTTPBearer(auto_error=False)


def _unauthorized() -> ApiError:
    return ApiError(401, "unauthorized", "Sign in required.", "يلزم تسجيل الدخول.")


def create_token(user: UserRow) -> str:
    now = datetime.now(UTC)
    claims = {"sub": user.id, "role": user.role, "iat": now, "exp": now + TOKEN_TTL}
    return jwt.encode(claims, get_settings().jwt_secret, algorithm=_ALGORITHM)


def current_user(
    db: DbSession,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)] = None,
) -> UserRow:
    """Resolve the bearer token to an active user; 401 `unauthorized` otherwise."""
    if creds is None or not creds.credentials:
        raise _unauthorized()
    try:
        claims = jwt.decode(
            creds.credentials, get_settings().jwt_secret, algorithms=[_ALGORITHM]
        )
    except jwt.PyJWTError:
        raise _unauthorized() from None
    user = db.get(UserRow, claims.get("sub"))
    if user is None or not user.active:
        raise _unauthorized()
    return user


CurrentUser = Annotated[UserRow, Depends(current_user)]
"""Use as a route parameter type: `def route(user: CurrentUser)`."""


def require_role(*roles: str):
    """Dependency factory: the current user if their role is in `roles`, else 403 `forbidden`."""

    def _check(user: CurrentUser) -> UserRow:
        if user.role not in roles:
            raise ApiError(
                403,
                "forbidden",
                "You do not have permission for this action.",
                "ليست لديك صلاحية لهذا الإجراء.",
            )
        return user

    return _check


def can_approve(user: UserRow, approval_value_sar: float) -> bool:
    """Admin: always. Employee: only up to their approval limit (proposed default 50 SAR)."""
    if user.role == "admin":
        return True
    limit = user.approval_limit_sar
    return limit is not None and approval_value_sar <= limit


def user_json(user: UserRow) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "role": user.role,
        "approvalLimitSar": user.approval_limit_sar,
    }
