"""Routes: /api/alerts (#B10): list with filters and the open -> in_review -> actioned/dismissed workflow."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import case, select, update

from ..auth import CurrentUser
from ..db import DbSession
from ..errors import ApiError
from ..tables import AlertRow, AuditLogRow, utcnow
from .common import Page, get_or_404, page_response, paginate

router = APIRouter(tags=["alerts"])

# new status -> statuses it may be reached from
_ALLOWED_FROM = {
    "in_review": ("open",),
    "actioned": ("open", "in_review"),
    "dismissed": ("open", "in_review"),
}


class AlertStatusBody(BaseModel):
    status: Literal["open", "in_review", "actioned", "dismissed", "expired"]


@router.get("/alerts")
def list_alerts(
    db: DbSession,
    page: Page,
    status: str | None = None,
    severity: str | None = None,
    type: str | None = None,
    customerId: str | None = None,
) -> dict:
    stmt = select(AlertRow)
    if status:
        stmt = stmt.where(AlertRow.status == status)
    if severity:
        stmt = stmt.where(AlertRow.severity == severity)
    if type:
        stmt = stmt.where(AlertRow.type == type)
    if customerId:
        stmt = stmt.where(AlertRow.customer_id == customerId)
    rank = case(
        (AlertRow.severity == "high", 0), (AlertRow.severity == "medium", 1), else_=2
    )
    stmt = stmt.order_by(rank, AlertRow.created_at.desc(), AlertRow.id)
    rows, total = paginate(db, stmt, page)
    return page_response([r.data for r in rows], total, page)


@router.post("/alerts/{alert_id}/status")
def set_alert_status(
    alert_id: str, body: AlertStatusBody, db: DbSession, user: CurrentUser
) -> dict:
    row = get_or_404(db, AlertRow, alert_id, "Alert", "التنبيه")
    allowed = _ALLOWED_FROM.get(body.status)
    old = row.status
    if allowed is None or old not in allowed:
        raise _invalid(old, body.status)
    # atomic: only moves if the row is still in an allowed source status
    res = db.execute(
        update(AlertRow)
        .where(AlertRow.id == alert_id, AlertRow.status.in_(allowed))
        .values(
            status=body.status,
            data={**row.data, "status": body.status},
            updated_at=utcnow(),
        )
    )
    if res.rowcount != 1:
        db.rollback()
        raise _invalid(old, body.status)
    db.add(
        AuditLogRow(
            user_id=user.id,
            action="alert.status",
            entity_type="alert",
            entity_id=alert_id,
            details={"from": old, "to": body.status},
        )
    )
    db.commit()
    db.expire_all()
    return db.get(AlertRow, alert_id).data


def _invalid(old: str, new: str) -> ApiError:
    return ApiError(
        409,
        "invalid_transition",
        f"Cannot change alert status from {old} to {new}.",
        f"لا يمكن تغيير حالة التنبيه من {old} إلى {new}.",
    )
