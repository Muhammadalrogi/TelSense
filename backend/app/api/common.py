"""Shared helpers for API routers: pagination, 404s, JSON shaping (contract #B3)."""

from typing import Annotated, Any, TypeVar

from fastapi import Depends, Query
from pydantic import BaseModel
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from ..errors import ApiError

T = TypeVar("T")

POLICY_STATUS = (
    "proposed"  # thresholds/weights are proposed defaults, not approved (§9.2, §10.4)
)


class PageParams(BaseModel):
    page: int
    page_size: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


def _page_params(
    page: Annotated[int, Query(ge=1)] = 1,
    pageSize: Annotated[int, Query(ge=1, le=100)] = 20,
) -> PageParams:
    return PageParams(page=page, page_size=pageSize)


Page = Annotated[PageParams, Depends(_page_params)]
"""Use as a route parameter: `def route(page: Page)`; `pageSize` > 100 → 422."""


def paginate(db: Session, stmt: Select, page: PageParams) -> tuple[list[Any], int]:
    """Run `stmt` for one page of rows and also return the total count (before paging)."""
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    rows = list(db.scalars(stmt.offset(page.offset).limit(page.page_size)))
    return rows, total or 0


def page_response(items: list[Any], total: int, page: PageParams) -> dict:
    return {
        "items": items,
        "total": total,
        "page": page.page,
        "pageSize": page.page_size,
    }


def not_found(what: str, what_ar: str) -> ApiError:
    return ApiError(404, "not_found", f"{what} not found.", f"{what_ar} غير موجود.")


def get_or_404(db: Session, model: type[T], id_: str, what: str, what_ar: str) -> T:
    row = db.get(model, id_)
    if row is None:
        raise not_found(what, what_ar)
    return row


def iso(dt) -> str | None:
    """ISO-8601 UTC with `Z` (timestamps) or `YYYY-MM-DD` (dates); None stays None."""
    if dt is None:
        return None
    if hasattr(dt, "hour"):
        return dt.isoformat().replace("+00:00", "Z")
    return dt.isoformat()
