from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from ..auth import CurrentUser, create_token, user_json
from ..db import DbSession
from ..errors import ApiError
from ..tables import UserRow

router = APIRouter(prefix="/auth", tags=["auth"])


class DemoLogin(BaseModel):
    role: Literal["admin", "employee"]


@router.post(
    "/demo-login",
    description="Demo only: one-tap login as the seeded admin or employee. No password.",
)
def demo_login(body: DemoLogin, db: DbSession) -> dict:
    user = db.scalars(
        select(UserRow)
        .where(UserRow.role == body.role, UserRow.active.is_(True))
        .order_by(UserRow.id)
    ).first()
    if user is None:
        raise ApiError(
            404,
            "not_found",
            "No demo user for this role.",
            "لا يوجد مستخدم تجريبي لهذا الدور.",
        )
    return {"token": create_token(user), "user": user_json(user)}


@router.get("/me")
def me(user: CurrentUser) -> dict:
    return user_json(user)
