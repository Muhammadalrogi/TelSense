"""Proactive alert rules (§11, #17).

At most one alert per type per customer. Every alert carries a bilingual reason and at least one
piece of evidence with its value. Thresholds come from policy; the 5-day "high" cut-off for
depletion is a method constant written in #17.
"""

from __future__ import annotations

from datetime import date, datetime, time, timezone

from .config import Policy
from .ids import new_id
from .models import (
    Alert,
    AlertEvidence,
    AlertSeverity,
    AlertType,
    Catalog,
    CustomerAnalysis,
    CustomerProfile,
    Recommendation,
    RecommendationType,
    SegmentCode,
)
from .s2.segment import addon_cycles
from .s3.competitors import compare_offers
from .texts import render

CREATED_AT_TIME = time(9, 30, tzinfo=timezone.utc)
DEPLETION_HIGH_DAYS_BEFORE_RENEWAL = 5  # #17: high if >= 5 days before renewal, else medium
PRICE_FIT_TOPICS = ("price", "allowance")
NO_OFFER_TYPES = {RecommendationType.no_action, RecommendationType.keep_plan}


def _num(x: float) -> float | int:
    return int(x) if float(x).is_integer() else round(x, 2)


def generate_alerts(
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    recommendations: list[Recommendation],
    catalog: Catalog,
    policy: Policy,
    as_of: date,
) -> list[Alert]:
    created_at = datetime.combine(as_of, CREATED_AT_TIME)
    best = recommendations[0] if recommendations else None
    best_id = best.id if best else None
    sub = profile.subscription
    f = analysis.forecast
    out: list[Alert] = []

    def add(type_, severity, reason, evidence, link=False):
        out.append(
            Alert(
                id=new_id("ALR"),
                customer_id=profile.customer_id,
                type=type_,
                severity=severity,
                reason=reason,
                evidence=[AlertEvidence(metric=m, value=v, unit=u) for m, v, u in evidence],
                created_at=created_at,
                recommendation_id=best_id if link else None,
            )
        )

    # data_depletion_risk
    if f is not None and f.depletion_date is not None and f.depletion_date < sub.renewal_date:
        days_before = (sub.renewal_date - f.depletion_date).days
        remaining = max(0.0, (sub.data_allowance_gb or 0.0) - f.used_to_date_gb)
        add(
            AlertType.data_depletion_risk,
            AlertSeverity.high if days_before >= DEPLETION_HIGH_DAYS_BEFORE_RENEWAL else AlertSeverity.medium,
            render("alert.data_depletion_risk", depletion=f.depletion_date.isoformat(), renewal=sub.renewal_date.isoformat()),
            [
                ("dailyRate", f.daily_rate_gb, "GB/day"),
                ("remaining", round(remaining, 2), "GB"),
                ("depletionDate", f.depletion_date.isoformat(), "date"),
                ("renewalDate", sub.renewal_date.isoformat(), "date"),
            ],
            link=True,
        )

    # usage_spike / needs_change
    spike = next((c for c in analysis.detected_changes if c.type == "usage_increase"), None)
    if spike is not None:
        add(
            AlertType.usage_spike,
            AlertSeverity.high if spike.magnitude_pct >= policy.alerts.spike_severity_high_pct else AlertSeverity.medium,
            render("alert.usage_spike", pct=_num(round(spike.magnitude_pct)), since=spike.since.isoformat()),
            [("magnitudePct", spike.magnitude_pct, "%"), ("since", spike.since.isoformat(), "date")],
        )
    drop = next((c for c in analysis.detected_changes if c.type == "usage_decrease"), None)
    if drop is not None:
        add(
            AlertType.needs_change,
            AlertSeverity.low,
            render("alert.needs_change", pct=_num(abs(round(drop.magnitude_pct))), since=drop.since.isoformat()),
            [("magnitudePct", drop.magnitude_pct, "%"), ("since", drop.since.isoformat(), "date")],
        )

    # overprovisioned
    fit = analysis.plan_suitability.fit_ratio
    if analysis.segment == SegmentCode.downgrade_opportunity and f is not None and sub.data_allowance_gb:
        add(
            AlertType.overprovisioned,
            AlertSeverity.medium,
            render(
                "alert.overprovisioned",
                predicted=_num(f.predicted_cycle_usage_gb),
                allowance=_num(sub.data_allowance_gb),
                pct=round((fit or 0) * 100),
            ),
            [
                ("fitRatio", fit if fit is not None else "—", "ratio"),
                ("allowance", sub.data_allowance_gb, "GB"),
                ("predicted", f.predicted_cycle_usage_gb, "GB"),
            ],
            link=True,
        )

    # competitor_offer — a comparison, never presented as churn evidence (§11)
    better = next((c for c in compare_offers(profile, analysis, catalog, policy) if c.better_for_customer), None)
    if better is not None:
        add(
            AlertType.competitor_offer,
            AlertSeverity.medium,
            render("alert.competitor_offer", price=_num(better.monthly_price_sar), current=_num(sub.monthly_price_sar)),
            [
                ("offerId", better.offer_id, "id"),
                ("provider", better.provider.value, "provider"),
                ("monthlyPriceSar", better.monthly_price_sar, "SAR"),
                ("currentPriceSar", sub.monthly_price_sar, "SAR"),
            ],
            link=True,
        )

    # repeated_addons
    with_addons, window = addon_cycles(profile, policy)
    if with_addons >= policy.segmentation.repeated_addons_cycles:
        add(
            AlertType.repeated_addons,
            AlertSeverity.medium,
            render("alert.repeated_addons", cycles=with_addons, window=window),
            [("addonCycles", with_addons, "cycles"), ("addonsLast90d", profile.addons_last_90d, "count")],
        )

    # negative_feedback_price_fit
    sig = next(
        (
            s
            for s in profile.feedback_signals
            if s.sentiment == "negative" and any(t in s.topics for t in PRICE_FIT_TOPICS)
        ),
        None,
    )
    if sig is not None:
        topics = [t for t in PRICE_FIT_TOPICS if t in sig.topics]
        names = [render(f"alert.topic.{t}") for t in topics]
        add(
            AlertType.negative_feedback_price_fit,
            AlertSeverity.medium,
            render(
                "alert.negative_feedback_price_fit",
                topics=" and ".join(n.en for n in names),
                topics_ar=" و".join(n.ar for n in names),
            ),
            [("feedbackId", sig.feedback_id or "—", "id"), ("topics", ", ".join(sig.topics), "list")],
        )

    # offer_available
    if best is not None and best.type not in NO_OFFER_TYPES:
        reason0 = best.reasons[0] if best.reasons else render("notification.generic")
        add(
            AlertType.offer_available,
            AlertSeverity.low,
            render("alert.offer_available", summary=reason0.en, summary_ar=reason0.ar),
            [("recommendationType", best.type.value, "type"), ("score", best.score, "score")],
            link=True,
        )

    # churn_risk — an indicator, not a confirmed intention
    if analysis.churn_risk_score >= policy.churn.high_risk_threshold:
        add(
            AlertType.churn_risk,
            AlertSeverity.high,
            render("alert.churn_risk", score=analysis.churn_risk_score, count=len(analysis.churn_indicators)),
            [
                ("churnRiskScore", analysis.churn_risk_score, "score"),
                ("indicators", len(analysis.churn_indicators), "count"),
            ],
            link=True,
        )

    return out

