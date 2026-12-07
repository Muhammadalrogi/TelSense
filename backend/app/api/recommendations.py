"""Routes: /api/recommendations/* (#B9). Router is registered (and auth-protected) in app/main.py."""

from typing import Annotated

from fastapi import APIRouter
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import func, select
from telsense_ai.config import load_policy

from ..auth import CurrentUser, can_approve
from ..db import DbSession
from ..errors import ApiError
from ..services import workflow
from ..tables import CustomerRow, RecommendationRow
from .common import Page, get_or_404, page_response
from .notifications import notification_json

router = APIRouter(tags=["recommendations"])

NonEmpty = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class NoteBody(BaseModel):
    note: str | None = None


class ModifyBody(BaseModel):
    discountPct: float | None = Field(default=None, ge=0, le=100)
    extraDataGb: float | None = Field(default=None, ge=0)
    targetPlanId: str | None = None
    note: NonEmpty


class RejectBody(BaseModel):
    reason: NonEmpty


def rec_json(row: RecommendationRow, customer: CustomerRow | None = None) -> dict:
    out = dict(row.data)
    if customer is not None:
        out["customerRegionId"] = customer.region_id
        out["segment"] = customer.segment
    return out


def _json(db, row: RecommendationRow) -> dict:
    return rec_json(row, db.get(CustomerRow, row.customer_id))


def _from_statuses(user) -> set[str]:
    return {"pending", "modified"} | ({"escalated"} if user.role == "admin" else set())


@router.get("/recommendations")
def list_recommendations(
    db: DbSession,
    page: Page,
    status: str | None = None,
    type: str | None = None,
    segment: str | None = None,
    customerId: str | None = None,
) -> dict:
    stmt = select(RecommendationRow, CustomerRow).join(
        CustomerRow, CustomerRow.id == RecommendationRow.customer_id
    )
    if status:
        stmt = stmt.where(RecommendationRow.status == status)
    if type:
        stmt = stmt.where(RecommendationRow.type == type)
    if segment:
        stmt = stmt.where(CustomerRow.segment == segment)
    if customerId:
        stmt = stmt.where(RecommendationRow.customer_id == customerId)
    stmt = stmt.order_by(RecommendationRow.created_at.desc(), RecommendationRow.id)
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    pairs = db.execute(stmt.offset(page.offset).limit(page.page_size)).all()
    return page_response([rec_json(r, c) for r, c in pairs], total or 0, page)


@router.get("/recommendations/{rec_id}")
def get_recommendation(rec_id: str, db: DbSession) -> dict:
    row = get_or_404(db, RecommendationRow, rec_id, "Recommendation", "التوصية")
    return {**_json(db, row), "history": workflow.history(db, "recommendation", rec_id)}


@router.post("/recommendations/{rec_id}/approve")
def approve(rec_id: str, body: NoteBody, db: DbSession, user: CurrentUser) -> dict:
    row = get_or_404(db, RecommendationRow, rec_id, "Recommendation", "التوصية")
    if not can_approve(user, row.approval_value_sar):
        workflow.transition_recommendation(
            db,
            rec_id,
            {"pending", "modified"},
            "escalated",
            user,
            body.note,
            action="escalate",
            automatic=True,
            approval_value_sar=row.approval_value_sar,
        )
        raise ApiError(
            403,
            "exceeds_approval_limit",
            "The approval value exceeds your limit; the recommendation was escalated to an admin.",
            "قيمة الموافقة تتجاوز حدك؛ تم تصعيد التوصية إلى المدير.",
        )
    row = workflow.transition_recommendation(
        db, rec_id, _from_statuses(user), "approved", user, body.note, action="approve"
    )
    customer = get_or_404(db, CustomerRow, row.customer_id, "Customer", "العميل")
    note = workflow.create_notification(db, row, customer)
    if note is not None:
        workflow.audit(
            db,
            user,
            "notification_created",
            "notification",
            note.id,
            recommendation_id=row.id,
            channel=note.channel,
        )
        db.commit()
    return {
        "recommendation": rec_json(row, customer),
        "notification": notification_json(note) if note else None,
    }


@router.post("/recommendations/{rec_id}/modify")
def modify(rec_id: str, body: ModifyBody, db: DbSession, user: CurrentUser) -> dict:
    row = workflow.modify_recommendation(
        db,
        rec_id,
        user,
        load_policy(None),
        body.note,
        body.discountPct,
        body.extraDataGb,
        body.targetPlanId,
    )
    return _json(db, row)


@router.post("/recommendations/{rec_id}/reject")
def reject(rec_id: str, body: RejectBody, db: DbSession, user: CurrentUser) -> dict:
    row = workflow.transition_recommendation(
        db,
        rec_id,
        _from_statuses(user),
        "rejected",
        user,
        body.reason,
        action="reject",
    )
    return _json(db, row)


@router.post("/recommendations/{rec_id}/escalate")
def escalate(rec_id: str, body: NoteBody, db: DbSession, user: CurrentUser) -> dict:
    if user.role != "employee":
        raise ApiError(
            403, "forbidden", "Only employees can escalate.", "التصعيد للموظفين فقط."
        )
    row = workflow.transition_recommendation(
        db,
        rec_id,
        {"pending", "modified"},
        "escalated",
        user,
        body.note,
        action="escalate",
    )
    return _json(db, row)
