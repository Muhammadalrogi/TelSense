"""Routes: /api/customers, /api/customers/{id}, /api/customers/{id}/usage (#B7). Router is registered (and auth-protected) in app/main.py."""

from datetime import timedelta
from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import case, func, or_, select
from telsense_ai.config import load_policy
from telsense_ai.models import Catalog, CustomerProfile, RegionId
from telsense_ai.regions import REGIONS
from telsense_ai.s3.competitors import compare_offers

from ..db import DbSession
from ..settings import get_settings
from ..tables import (
    AlertRow,
    AnalysisRow,
    CompetitorOfferRow,
    CustomerRow,
    NotificationRow,
    PlanRow,
    RecommendationRow,
)
from .common import POLICY_STATUS, Page, get_or_404, iso, page_response

router = APIRouter(tags=["customers"])

SEGMENT_ORDER = [
    "upgrade_required",
    "downgrade_opportunity",
    "optimal_plan",
    "insufficient_data",
]
OPEN_ALERT_STATUSES = ("open", "in_review")
PENDING_REC_STATUSES = ("pending", "modified", "escalated")
MARKET_FIELDS = {
    "offer_id",
    "provider",
    "plan_name",
    "monthly_price_sar",
    "data_allowance_gb",
    "price_per_gb_sar",
    "better_for_customer",
    "source_url",
    "last_verified_at",
}


def _dump(model) -> Any:
    return model.model_dump(by_alias=True, mode="json")


def _policy():
    """Policy thresholds (never hard-coded) with the API's as-of date."""
    settings = get_settings()
    policy = load_policy(settings.policy_path)
    return policy.model_copy(update={"as_of_date": settings.as_of_date})


def _notification_dict(n: NotificationRow) -> dict:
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


def _grouped_counts(db, model, customer_ids, status_col, statuses) -> dict[str, int]:
    """One grouped query: customer_id -> count of rows with a status in `statuses`."""
    if not customer_ids:
        return {}
    stmt = (
        select(model.customer_id, func.count())
        .where(model.customer_id.in_(customer_ids), status_col.in_(statuses))
        .group_by(model.customer_id)
    )
    return {cid: n for cid, n in db.execute(stmt)}


@router.get("/customers")
def list_customers(
    db: DbSession,
    page: Page,
    q: str | None = None,
    regionId: str | None = None,
    planId: str | None = None,
    segment: str | None = None,
    risk: str | None = None,
):
    stmt = select(CustomerRow, PlanRow.data).outerjoin(
        PlanRow, PlanRow.id == CustomerRow.plan_id
    )
    if q and q.strip():
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(CustomerRow.id).like(like),
                func.lower(CustomerRow.city).like(like),
            )
        )
    if regionId:
        stmt = stmt.where(CustomerRow.region_id == regionId)
    if planId:
        stmt = stmt.where(CustomerRow.plan_id == planId)
    if segment:
        stmt = stmt.where(CustomerRow.segment == segment)
    if risk == "high":
        threshold = _policy().churn.high_risk_threshold
        stmt = stmt.where(CustomerRow.churn_risk_score >= threshold)
    priority = case(
        {s: i for i, s in enumerate(SEGMENT_ORDER)},
        value=CustomerRow.segment,
        else_=len(SEGMENT_ORDER),
    )
    stmt = stmt.order_by(priority, CustomerRow.id)

    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    rows = db.execute(stmt.offset(page.offset).limit(page.page_size)).all()
    ids = [c.id for c, _ in rows]
    alerts = _grouped_counts(db, AlertRow, ids, AlertRow.status, OPEN_ALERT_STATUSES)
    recs = _grouped_counts(
        db, RecommendationRow, ids, RecommendationRow.status, PENDING_REC_STATUSES
    )
    items = [
        {
            "id": c.id,
            "regionId": c.region_id,
            "city": c.city,
            "planId": c.plan_id,
            "planName": plan["name"] if plan else None,
            "monthlyPriceSar": plan["monthlyPriceSar"] if plan else None,
            "segment": c.segment,
            "fitRatio": c.fit_ratio,
            "depletionDate": iso(c.depletion_date),
            "churnRiskScore": c.churn_risk_score,
            "openAlerts": alerts.get(c.id, 0),
            "pendingRecommendation": recs.get(c.id, 0) > 0,
            "isSynthetic": c.is_synthetic,
        }
        for c, plan in rows
    ]
    return page_response(items, total or 0, page)


def _customer_block(row: CustomerRow, profile: CustomerProfile | None) -> dict:
    try:
        region = REGIONS.get(RegionId(row.region_id))
    except ValueError:
        region = None
    src = profile if profile is not None else row.raw_model()
    return {
        "id": row.id,
        "regionId": row.region_id,
        "regionName": _dump(region) if region else None,
        "city": row.city,
        "tenureMonths": src.tenure_months,
        "currentProvider": src.current_provider.value,
        "previousProvider": src.previous_provider.value
        if src.previous_provider
        else None,
        "portedIn": src.ported_in,
        "preferredLanguage": src.preferred_language,
        "consent": _dump(src.consent),
        "isSynthetic": row.is_synthetic,
    }


def _latest_analysis(db, row: CustomerRow):
    if not row.latest_analysis_id:
        return None
    a = db.get(AnalysisRow, row.latest_analysis_id)
    return a.to_model() if a else None


@router.get("/customers/{customer_id}")
def customer_360(customer_id: str, db: DbSession):
    row = get_or_404(db, CustomerRow, customer_id, "Customer", "العميل")
    profile = row.profile_model()
    analysis = _latest_analysis(db, row)
    plan_row = db.get(PlanRow, row.plan_id)

    recs = db.scalars(
        select(RecommendationRow)
        .where(RecommendationRow.customer_id == row.id)
        .order_by(RecommendationRow.created_at.desc(), RecommendationRow.id.desc())
    )
    alerts = db.scalars(
        select(AlertRow)
        .where(AlertRow.customer_id == row.id)
        .order_by(AlertRow.created_at.desc(), AlertRow.id.desc())
    )
    notes = db.scalars(
        select(NotificationRow)
        .where(NotificationRow.customer_id == row.id)
        .order_by(NotificationRow.created_at.desc(), NotificationRow.id.desc())
    )

    forecast = analysis.forecast if analysis else None
    subscription = None
    remaining = None
    if profile is not None:
        subscription = _dump(profile.subscription)
        subscription["planName"] = plan_row.data["name"] if plan_row else None
        allowance = profile.subscription.data_allowance_gb
        if allowance is not None and forecast is not None:
            remaining = round(max(0.0, allowance - forecast.used_to_date_gb), 2)

    market: list[dict] = []
    if profile is not None and analysis is not None:
        offers = [m.to_model() for m in db.scalars(select(CompetitorOfferRow))]
        catalog = Catalog(plans=[], competitor_offers=offers)
        market = [
            m.model_dump(by_alias=True, mode="json", include=MARKET_FIELDS)
            for m in compare_offers(profile, analysis, catalog, _policy())
        ]

    return {
        "customer": _customer_block(row, profile),
        "subscription": subscription,
        "remainingGb": remaining,
        "forecast": _dump(forecast) if forecast else None,
        "analysis": _dump(analysis) if analysis else None,
        "feedback": [_dump(f) for f in profile.feedback_signals] if profile else [],
        "billing": [_dump(b) for b in profile.billing] if profile else [],
        "recommendations": [_dump(r.to_model()) for r in recs],
        "alerts": [_dump(a.to_model()) for a in alerts],
        "notifications": [_notification_dict(n) for n in notes],
        "marketComparison": market,
        "policyStatus": POLICY_STATUS,
    }


@router.get("/customers/{customer_id}/usage")
def customer_usage(
    customer_id: str,
    db: DbSession,
    days: Annotated[int, Query(ge=1, le=120)] = 90,
):
    row = get_or_404(db, CustomerRow, customer_id, "Customer", "العميل")
    profile = row.profile_model()
    if profile is None:
        return {
            "items": [],
            "allowanceGb": None,
            "cycleStart": None,
            "renewalDate": None,
            "forecastLine": [],
        }
    daily = profile.usage_daily
    items = [
        {
            "date": iso(u.date),
            "dataGb": u.data_gb,
            "voiceMinutes": u.voice_minutes,
            "smsCount": u.sms_count,
        }
        for u in daily[-days:]
    ]
    sub = profile.subscription
    analysis = _latest_analysis(db, row)
    forecast = analysis.forecast if analysis else None
    line: list[dict] = []
    if forecast is not None:
        as_of = get_settings().as_of_date
        by_day = {u.date: u.data_gb for u in daily}
        cumulative = 0.0
        day = sub.cycle_start
        while day <= min(as_of, sub.renewal_date):  # actuals so far this cycle
            cumulative += by_day.get(day, 0.0)
            line.append(
                {"date": iso(day), "predictedCumulativeGb": round(cumulative, 2)}
            )
            day += timedelta(days=1)
        if line and line[-1]["date"] == iso(as_of):
            line[-1]["predictedCumulativeGb"] = round(forecast.used_to_date_gb, 2)
        k = 1
        day = max(as_of, sub.cycle_start) + timedelta(days=1)
        while day <= sub.renewal_date:  # projection: usedToDate + dailyRate per day
            line.append(
                {
                    "date": iso(day),
                    "predictedCumulativeGb": round(
                        forecast.used_to_date_gb + forecast.daily_rate_gb * k, 2
                    ),
                }
            )
            k += 1
            day += timedelta(days=1)
    return {
        "items": items,
        "allowanceGb": sub.data_allowance_gb,
        "cycleStart": iso(sub.cycle_start),
        "renewalDate": iso(sub.renewal_date),
        "forecastLine": line,
    }
