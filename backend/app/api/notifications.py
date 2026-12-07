"""Routes: /api/notifications/* (#B9). Router is registered (and auth-protected) in app/main.py."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select
from telsense_ai.config import load_policy

from ..auth import CurrentUser
from ..db import DbSession
from ..services import workflow
from ..tables import NotificationRow
from .common import Page, iso, page_response, paginate

router = APIRouter(tags=["notifications"])


class SimulateBody(BaseModel):
    event: Literal["send", "deliver", "accept", "reject"]


def notification_json(n: NotificationRow) -> dict:
    return {
        "id": n.id,
        "customerId": n.customer_id,
        "recommendationId": n.recommendation_id,
        "channel": n.channel,
        "trigger": n.trigger,
        "language": n.language,
        "message": n.message,
        "status": n.status,
        "scheduledFor": iso(n.scheduled_for),
        "sentAt": iso(n.sent_at),
        "deliveredAt": iso(n.delivered_at),
        "respondedAt": iso(n.responded_at),
        "isSimulated": True,
    }


@router.get("/notifications")
def list_notifications(
    db: DbSession,
    page: Page,
    status: str | None = None,
    customerId: str | None = None,
) -> dict:
    stmt = select(NotificationRow)
    if status:
        stmt = stmt.where(NotificationRow.status == status)
    if customerId:
        stmt = stmt.where(NotificationRow.customer_id == customerId)
    stmt = stmt.order_by(NotificationRow.created_at.desc(), NotificationRow.id)
    rows, total = paginate(db, stmt, page)
    return page_response([notification_json(r) for r in rows], total, page)


@router.post("/notifications/{note_id}/simulate")
def simulate(
    note_id: str, body: SimulateBody, db: DbSession, user: CurrentUser
) -> dict:
    row = workflow.simulate_event(db, note_id, body.event, user, load_policy(None))
    return notification_json(row)
