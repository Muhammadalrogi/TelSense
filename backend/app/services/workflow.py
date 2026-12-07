"""Recommendation approval workflow (spec §14.10) and simulated notifications (§14.11) (#B9).

Notifications are always simulated and nothing here ever changes a customer's plan (§12, §19.6).
Every decision is written to the audit log (§19.7).
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from telsense_ai.config import Policy
from telsense_ai.ids import new_id
from telsense_ai.models import (
    Catalog,
    CompetitorOffer,
    CustomerAnalysis,
    PersonalizedOffer,
    TelecomPlan,
)
from telsense_ai.s3.candidates import Candidate
from telsense_ai.s3.scoring import estimate_action
from telsense_ai.texts import notification_draft

from ..api.common import get_or_404, iso
from ..errors import ApiError
from ..tables import (
    AnalysisRow,
    AuditLogRow,
    CompetitorOfferRow,
    CustomerRow,
    NotificationRow,
    PlanRow,
    RecommendationRow,
    UserRow,
    utcnow,
)

CHANNELS = ("sms", "app_push", "email")  # first consented channel wins
FREQUENCY_WINDOW = timedelta(days=30)

NOTIFICATION_EVENTS: dict[str, tuple[set[str], str]] = {
    "send": ({"scheduled"}, "sent"),
    "deliver": ({"sent"}, "delivered"),
    "accept": ({"delivered"}, "accepted"),
    "reject": ({"delivered"}, "rejected"),
}


def audit(
    db: Session,
    user: UserRow | None,
    action: str,
    entity_type: str,
    entity_id: str,
    **details: Any,
) -> None:
    db.add(
        AuditLogRow(
            at=utcnow(),
            user_id=user.id if user else None,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details={k: v for k, v in details.items() if v is not None},
        )
    )


def invalid_transition(what: str, current: str, target: str) -> ApiError:
    return ApiError(
        409,
        "invalid_transition",
        f"Cannot change {what} from '{current}' to '{target}'.",
        f"لا يمكن تغيير حالة {what} من '{current}' إلى '{target}'.",
    )


# ------------------------------------------------------------------ recommendations


def transition_recommendation(
    db: Session,
    rec_id: str,
    from_statuses: set[str],
    to_status: str,
    user: UserRow,
    note: str | None = None,
    *,
    action: str | None = None,
    data_updates: dict | None = None,
    column_updates: dict | None = None,
    **audit_details: Any,
) -> RecommendationRow:
    """Atomic optimistic status change: succeeds only if the row is still in `from_statuses`.

    Keeps the JSON copy and indexed columns in sync, audits the decision and commits.
    """
    row = get_or_404(db, RecommendationRow, rec_id, "Recommendation", "التوصية")
    if row.status not in from_statuses:
        raise invalid_transition("the recommendation", row.status, to_status)
    from_status = row.status
    now = utcnow()
    data = {
        **row.data,
        **(data_updates or {}),
        "status": to_status,
        "decidedBy": user.id,
        "decidedAt": iso(now),
    }
    result = db.execute(
        update(RecommendationRow)
        .where(
            RecommendationRow.id == rec_id,
            RecommendationRow.status.in_(from_statuses),
        )
        .values(
            status=to_status,
            data=data,
            decided_by=user.id,
            decided_at=now,
            updated_at=now,
            **(column_updates or {}),
        )
    )
    if result.rowcount == 0:  # lost the race: someone else changed it first
        db.rollback()
        current = db.get(RecommendationRow, rec_id)
        raise invalid_transition(
            "the recommendation", current.status if current else "?", to_status
        )
    audit(
        db,
        user,
        action or to_status,
        "recommendation",
        rec_id,
        from_status=from_status,
        to_status=to_status,
        note=note,
        **audit_details,
    )
    db.commit()
    db.refresh(row)
    return row


def history(db: Session, entity_type: str, entity_id: str) -> list[dict]:
    rows = db.scalars(
        select(AuditLogRow)
        .where(
            AuditLogRow.entity_type == entity_type, AuditLogRow.entity_id == entity_id
        )
        .order_by(AuditLogRow.at, AuditLogRow.id)
    )
    return [
        {
            "at": iso(r.at),
            "by": r.user_id,
            "action": r.action,
            "note": (r.details or {}).get("note"),
        }
        for r in rows
    ]


def _catalog(db: Session) -> Catalog:
    return Catalog(
        plans=[TelecomPlan.model_validate(r.data) for r in db.scalars(select(PlanRow))],
        competitor_offers=[
            CompetitorOffer.model_validate(r.data)
            for r in db.scalars(select(CompetitorOfferRow))
        ],
    )


def modify_recommendation(
    db: Session,
    rec_id: str,
    user: UserRow,
    policy: Policy,
    note: str,
    discount_pct: float | None,
    extra_data_gb: float | None,
    target_plan_id: str | None,
) -> RecommendationRow:
    row = get_or_404(db, RecommendationRow, rec_id, "Recommendation", "التوصية")
    if row.status != "pending":
        raise invalid_transition("the recommendation", row.status, "modified")
    max_discount = policy.optimization.max_discount_pct
    if discount_pct is not None and discount_pct > max_discount:
        raise ApiError(
            422,
            "validation_error",
            f"Discount exceeds the policy maximum of {max_discount}%.",
            f"الخصم يتجاوز الحد الأقصى للسياسة ({max_discount}%).",
        )
    rec = row.to_model()
    catalog = _catalog(db)
    if target_plan_id is not None and catalog.plan(target_plan_id) is None:
        raise ApiError(
            422,
            "validation_error",
            "Unknown target plan.",
            "الباقة المستهدفة غير معروفة.",
        )
    customer = get_or_404(db, CustomerRow, row.customer_id, "Customer", "العميل")
    profile = customer.profile_model()
    analysis_row = db.get(AnalysisRow, row.analysis_id)
    if profile is None or analysis_row is None:
        raise ApiError(
            409,
            "invalid_transition",
            "No analysis available to re-estimate this recommendation.",
            "لا يوجد تحليل لإعادة تقدير هذه التوصية.",
        )
    analysis: CustomerAnalysis = analysis_row.to_model()

    offer = rec.offer or PersonalizedOffer(
        id=new_id("OFR"),
        customer_id=rec.customer_id,
        base_plan_id=profile.subscription.plan_id,
        target_plan_id=None,
        discount_pct=None,
        extra_data_gb=None,
        benefit=None,
        price_sar=None,
        valid_until=(
            analysis.created_at
            + timedelta(days=policy.optimization.offer_validity_days)
        ).date(),
    )
    new_offer = offer.model_copy(
        update={
            "discount_pct": offer.discount_pct
            if discount_pct is None
            else discount_pct,
            "extra_data_gb": offer.extra_data_gb
            if extra_data_gb is None
            else extra_data_gb,
            "target_plan_id": offer.target_plan_id
            if target_plan_id is None
            else target_plan_id,
        }
    )
    scored = estimate_action(
        profile,
        analysis,
        Candidate(
            type=rec.type,
            target_plan_id=new_offer.target_plan_id,
            discount_pct=new_offer.discount_pct,
            extra_data_gb=new_offer.extra_data_gb,
            price_sar=new_offer.price_sar,
            benefit=new_offer.benefit,
        ),
        catalog,
        policy,
    )
    updated = rec.model_copy(
        update={
            "offer": new_offer,
            "offer_id": new_offer.id,
            "estimated_customer_benefit": scored.customer_benefit,
            "estimated_business_impact": scored.business_impact,
            "approval_value_sar": scored.approval_value_sar,
            "score": scored.score,
        }
    )
    dumped = updated.model_dump(by_alias=True, mode="json")
    return transition_recommendation(
        db,
        rec_id,
        {"pending"},
        "modified",
        user,
        note,
        action="modify",
        data_updates={
            k: dumped[k]
            for k in (
                "offer",
                "offerId",
                "estimatedCustomerBenefit",
                "estimatedBusinessImpact",
                "approvalValueSar",
                "score",
            )
        },
        column_updates={
            "approval_value_sar": scored.approval_value_sar,
            "score": scored.score,
        },
        discount_pct=discount_pct,
        extra_data_gb=extra_data_gb,
        target_plan_id=target_plan_id,
    )


# ------------------------------------------------------------------ notifications


def _parse_dt(value: str | None) -> datetime | None:
    return datetime.fromisoformat(value) if value else None


def create_notification(
    db: Session, rec: RecommendationRow, customer: CustomerRow
) -> NotificationRow | None:
    """A simulated notification for an approved recommendation; None without a consented channel."""
    profile = customer.profile_model()
    consent = profile.consent if profile is not None else customer.raw_model().consent
    channel = next((c for c in CHANNELS if getattr(consent, c, False)), None)
    if channel is None:
        return None
    language = profile.preferred_language if profile is not None else "ar"
    draft = rec.data.get("notificationDraft")
    if not draft and profile is not None:  # alternatives carry no draft: render one now
        draft = notification_draft(rec.to_model(), profile).model_dump(mode="json")
    draft = draft or {}
    message = draft.get(language) or draft.get("en") or draft.get("ar") or ""
    timing = rec.data.get("recommendedTiming") or {}
    note = NotificationRow(
        id=new_id("NTF"),
        customer_id=rec.customer_id,
        recommendation_id=rec.id,
        channel=channel,
        trigger=timing.get("action") or "employee_reviewed",
        language=language,
        message=message,
        status="scheduled",
        scheduled_for=_parse_dt(timing.get("sendAt")) or utcnow(),
        is_simulated=True,
        created_at=utcnow(),
    )
    db.add(note)
    return note


def simulate_event(
    db: Session, note_id: str, event: str, user: UserRow, policy: Policy
) -> NotificationRow:
    """Advance a simulated notification (§14.11). Never touches the customer's plan."""
    row = get_or_404(db, NotificationRow, note_id, "Notification", "الإشعار")
    from_statuses, to_status = NOTIFICATION_EVENTS[event]
    if row.status not in from_statuses:
        raise invalid_transition("the notification", row.status, to_status)
    from_status = row.status

    if event == "send":
        customer = get_or_404(db, CustomerRow, row.customer_id, "Customer", "العميل")
        profile = customer.profile_model()
        consent = profile.consent if profile else customer.raw_model().consent
        if not getattr(consent, row.channel, False):
            raise ApiError(
                409,
                "no_consent",
                f"The customer has not consented to {row.channel}.",
                "العميل لم يوافق على هذه القناة.",
            )
        recent = db.scalar(
            select(func.count())
            .select_from(NotificationRow)
            .where(
                NotificationRow.customer_id == row.customer_id,
                NotificationRow.sent_at.is_not(None),
                NotificationRow.sent_at >= utcnow() - FREQUENCY_WINDOW,
            )
        )
        if (recent or 0) >= policy.notifications.frequency_cap_per_30d:
            raise ApiError(
                409,
                "frequency_cap",
                "Notification frequency cap reached for this customer (30 days).",
                "تم بلوغ الحد الأقصى لعدد الإشعارات لهذا العميل (30 يومًا).",
            )

    now = utcnow()
    values: dict[str, Any] = {"status": to_status}
    if event == "send":
        values["sent_at"] = now
    elif event == "deliver":
        values["delivered_at"] = now
    else:
        values["responded_at"] = now
    result = db.execute(
        update(NotificationRow)
        .where(NotificationRow.id == note_id, NotificationRow.status.in_(from_statuses))
        .values(**values)
    )
    if result.rowcount == 0:
        db.rollback()
        raise invalid_transition("the notification", from_status, to_status)

    if event in ("accept", "reject"):
        outcome = "accepted" if event == "accept" else "rejected"
        rec = db.get(RecommendationRow, row.recommendation_id)
        if rec is not None:  # outcome only; the plan is never changed automatically
            rec.outcome = outcome
            rec.data = {**rec.data, "outcome": outcome}
            rec.updated_at = now
    audit(
        db,
        user,
        f"notification_{event}",
        "notification",
        note_id,
        from_status=from_status,
        to_status=to_status,
        recommendation_id=row.recommendation_id,
    )
    db.commit()
    db.refresh(row)
    return row
