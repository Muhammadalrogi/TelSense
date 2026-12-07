"""Routes: /api/overview, /api/segments, /api/regions (#B8). Router is registered (and auth-protected) in app/main.py.

Regional figures describe customer needs (share of analysed customers per segment), NOT network coverage.
"""

from typing import Annotated, Literal

from fastapi import APIRouter, Query
from sqlalchemy import case, func, select
from telsense_ai.config import load_policy
from telsense_ai.models import SegmentCode
from telsense_ai.regions import REGIONS

from ..db import DbSession
from ..settings import get_settings
from ..tables import (
    AlertRow,
    AnalysisRow,
    CustomerRow,
    ImportJobRow,
    PipelineRunRow,
    RecommendationRow,
)
from .common import POLICY_STATUS, iso

router = APIRouter(tags=["overview"])

ENGINE = "rules-v0/template-v0"
SEGMENT_CODES = [s.value for s in SegmentCode]
PENDING_STATUSES = ("pending", "modified", "escalated")
OPEN_ALERT_STATUSES = ("open", "in_review")
SEED_CREATED_BY = "system-seed"


def _pct(part: float, whole: float) -> float:
    return round(100.0 * part / whole, 1) if whole else 0.0


def _high_risk_threshold() -> float:
    return load_policy(get_settings().policy_path).churn.high_risk_threshold


def _segment_counts(db) -> dict[str, int]:
    rows = db.execute(
        select(CustomerRow.segment, func.count())
        .where(CustomerRow.segment.is_not(None))
        .group_by(CustomerRow.segment)
    ).all()
    counts = dict.fromkeys(SEGMENT_CODES, 0)
    counts.update({seg: n for seg, n in rows})
    return counts


@router.get(
    "/overview",
    summary="Dashboard headline figures",
    description="Headline indicators. Savings and revenue figures are estimates (`isEstimate: true`), "
    "not measured results. Percentages are normalised by analysed customers.",
)
def overview(db: DbSession) -> dict:
    settings = get_settings()
    threshold = _high_risk_threshold()

    total = db.scalar(select(func.count()).select_from(CustomerRow)) or 0
    counts = _segment_counts(db)
    analysed = sum(counts.values())
    risk = (
        db.scalar(
            select(func.count()).where(
                CustomerRow.segment.is_not(None),
                CustomerRow.churn_risk_score >= threshold,
            )
        )
        or 0
    )

    # Current best (highest score) pending recommendation per customer.
    best: dict[str, tuple[float, dict]] = {}
    for cid, score, data in db.execute(
        select(
            RecommendationRow.customer_id,
            RecommendationRow.score,
            RecommendationRow.data,
        ).where(RecommendationRow.status.in_(PENDING_STATUSES))
    ):
        if cid not in best or score > best[cid][0]:
            best[cid] = (score, data)
    saving = revenue = 0.0
    for _, data in best.values():
        benefit = data.get("estimatedCustomerBenefit") or {}
        impact = data.get("estimatedBusinessImpact") or {}
        saving += benefit.get("monthlySavingSar") or 0.0
        revenue += impact.get("monthlyRevenueDeltaSar") or 0.0

    alerts = dict(
        db.execute(
            select(AlertRow.severity, func.count())
            .where(AlertRow.status.in_(OPEN_ALERT_STATUSES))
            .group_by(AlertRow.severity)
        ).all()
    )

    runs, ok, avg_ms, tokens, cost = db.execute(
        select(
            func.count(),
            func.coalesce(
                func.sum(case((PipelineRunRow.status == "success", 1), else_=0)), 0
            ),
            func.coalesce(func.avg(PipelineRunRow.total_duration_ms), 0),
            func.coalesce(func.sum(PipelineRunRow.total_tokens), 0),
            func.coalesce(func.sum(PipelineRunRow.total_cost_usd), 0.0),
        )
    ).one()

    completed = select(ImportJobRow).where(ImportJobRow.status == "completed")
    job = (
        db.scalars(
            completed.where(ImportJobRow.created_by.is_distinct_from(SEED_CREATED_BY))
            .order_by(ImportJobRow.started_at.desc())
            .limit(1)
        ).first()
        or db.scalars(
            completed.order_by(ImportJobRow.started_at.desc()).limit(1)
        ).first()
    )

    return {
        "totalCustomers": total,
        "analyzedCustomers": analysed,
        "segments": {
            code: {"count": counts[code], "pct": _pct(counts[code], analysed)}
            for code in SEGMENT_CODES
        },
        "churnRiskIndicators": {"count": risk, "pct": _pct(risk, analysed)},
        "pendingRecommendations": len(best),
        "openAlerts": {
            sev: int(alerts.get(sev, 0)) for sev in ("high", "medium", "low")
        },
        "estimatedMonthlyCustomerSavingsSar": round(saving, 2),
        "estimatedMonthlyRevenueDeltaSar": round(revenue, 2),
        "isEstimate": True,
        "pipeline": {
            "runs": runs,
            "successRate": _pct(ok, runs),
            "avgDurationMs": round(float(avg_ms)),
            "totalTokens": int(tokens),
            "totalCostUsd": round(float(cost), 6),
            "engine": ENGINE,
        },
        "lastImport": (
            {
                "id": job.id,
                "createdAt": iso(job.started_at),
                "customersImported": job.customers_imported,
            }
            if job
            else None
        ),
        "asOfDate": iso(settings.as_of_date),
        "policyStatus": POLICY_STATUS,
    }


@router.get("/segments", summary="Segment distribution A/B/C/insufficient data")
def segments(db: DbSession) -> dict:
    counts = _segment_counts(db)
    analysed = sum(counts.values())
    avg_fit = dict(
        db.execute(
            select(CustomerRow.segment, func.avg(CustomerRow.fit_ratio))
            .where(CustomerRow.segment.is_not(None))
            .group_by(CustomerRow.segment)
        ).all()
    )
    top: dict[str, list[dict]] = {code: [] for code in SEGMENT_CODES}
    for seg, region, n in db.execute(
        select(CustomerRow.segment, CustomerRow.region_id, func.count().label("n"))
        .where(CustomerRow.segment.is_not(None))
        .group_by(CustomerRow.segment, CustomerRow.region_id)
        .order_by(func.count().desc(), CustomerRow.region_id)
    ):
        if seg in top and len(top[seg]) < 3:
            top[seg].append({"regionId": region, "count": n})
    return {
        "items": [
            {
                "segment": code,
                "count": counts[code],
                "pct": _pct(counts[code], analysed),
                "avgFitRatio": (
                    round(float(avg_fit[code]), 3)
                    if avg_fit.get(code) is not None
                    else None
                ),
                "topRegions": top[code],
            }
            for code in SEGMENT_CODES
        ],
        "policyStatus": POLICY_STATUS,
    }


RegionMode = Literal[
    "upgrade_required", "downgrade_opportunity", "churn_risk", "usage_trend"
]


@router.get(
    "/regions",
    summary="Regional customer-needs map data",
    description="Per-region figures normalised by the analysed customers in that region. "
    "They describe customer needs, **not** network coverage.",
)
def regions(
    db: DbSession,
    mode: Annotated[RegionMode, Query()] = "upgrade_required",
) -> dict:
    threshold = _high_risk_threshold()
    seg: dict[str, dict[str, int]] = {}
    risk: dict[str, int] = {}
    for region, segment, n, hi in db.execute(
        select(
            CustomerRow.region_id,
            CustomerRow.segment,
            func.count(),
            func.sum(case((CustomerRow.churn_risk_score >= threshold, 1), else_=0)),
        )
        .where(CustomerRow.segment.is_not(None))
        .group_by(CustomerRow.region_id, CustomerRow.segment)
    ):
        seg.setdefault(region, {})[segment] = n
        risk[region] = risk.get(region, 0) + int(hi or 0)

    rates: dict[str, list[float]] = {}
    trends: dict[str, list[float]] = {}
    for region, data in db.execute(
        select(CustomerRow.region_id, AnalysisRow.data).join(
            AnalysisRow, AnalysisRow.id == CustomerRow.latest_analysis_id
        )
    ):
        fc = data.get("forecast")
        if fc and fc.get("dailyRateGb") is not None:
            rates.setdefault(region, []).append(fc["dailyRateGb"])
        changes = data.get("detectedChanges") or []
        if changes:
            m = abs(changes[0]["magnitudePct"])
            signed = -m if changes[0]["type"] == "usage_decrease" else m
            trends.setdefault(region, []).append(signed)

    items = []
    for rid, name in REGIONS.items():
        r = rid.value
        counts = seg.get(r, {})
        analysed = sum(counts.values())
        seg_pct = {c: _pct(counts.get(c, 0), analysed) for c in SEGMENT_CODES}
        churn_pct = _pct(risk.get(r, 0), analysed)
        rate = rates.get(r)
        trend = trends.get(r)
        # Mean over analysed customers; customers without a detected change count as 0.
        trend_pct = round(sum(trend) / analysed, 1) if trend and analysed else 0.0
        value = {
            "upgrade_required": seg_pct["upgrade_required"],
            "downgrade_opportunity": seg_pct["downgrade_opportunity"],
            "churn_risk": churn_pct,
            "usage_trend": trend_pct,
        }[mode]
        items.append(
            {
                "id": r,
                "name": name.model_dump(),
                "analyzedCustomers": analysed,
                "segmentPct": seg_pct,
                "churnRiskPct": churn_pct,
                "avgDailyUsageGb": round(sum(rate) / len(rate), 2) if rate else 0.0,
                "usageTrendPct": trend_pct,
                "value": value,
            }
        )
    return {"mode": mode, "items": items, "policyStatus": POLICY_STATUS}
