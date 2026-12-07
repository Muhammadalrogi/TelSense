"""Stage 02 — compose forecast, change detection, segmentation and churn indicators."""
from __future__ import annotations

from datetime import date, datetime, time, timezone

from telsense_ai.config import Policy
from telsense_ai.ids import new_id
from telsense_ai.models import (
    CustomerAnalysis,
    CustomerProfile,
    L10n,
    PlanSuitability,
    SegmentCode,
    UsageForecast,
)
from telsense_ai.s2.changes import detect_changes
from telsense_ai.s2.churn import churn_indicators
from telsense_ai.s2.forecast import cycle_usages, history_days, forecast_usage
from telsense_ai.s2.segment import addon_cycles, classify
from telsense_ai.texts import render

CREATED_AT_TIME = time(9, 30, tzinfo=timezone.utc)  # deterministic, per #15


def _explanation(segment: SegmentCode, profile: CustomerProfile, f: UsageForecast, policy: Policy) -> L10n:
    seg = policy.segmentation
    sub = profile.subscription
    if segment == SegmentCode.insufficient_data:
        days = history_days(profile)
        if days < seg.min_history_days:
            return render("s2.explanation.insufficient_data", days=days)
        return render("s2.explanation.insufficient_data_quality", pct=round(profile.data_quality.completeness_pct))
    if segment == SegmentCode.upgrade_required:
        if f.depletion_date is not None:
            return render(
                "s2.explanation.upgrade_required",
                days=(sub.renewal_date - f.depletion_date).days,
                depletion=f.depletion_date.isoformat(),
            )
        if sub.data_allowance_gb is not None and f.predicted_cycle_usage_gb >= sub.data_allowance_gb:
            return render(
                "s2.explanation.upgrade_required_fit",
                predicted=f.predicted_cycle_usage_gb,
                allowance=sub.data_allowance_gb,
            )
        with_addons, window = addon_cycles(profile, policy)
        return render("s2.explanation.upgrade_required_addons", cycles=with_addons, window=window)
    if segment == SegmentCode.downgrade_opportunity:
        return render(
            "s2.explanation.downgrade_opportunity",
            pct=round(seg.downgrade_fit_ratio * 100),
            cycles=min(seg.downgrade_consecutive_cycles, len(cycle_usages(profile))),
        )
    if sub.data_allowance_gb is None:
        return render("s2.explanation.optimal_plan_unlimited", predicted=f.predicted_cycle_usage_gb)
    return render("s2.explanation.optimal_plan", predicted=f.predicted_cycle_usage_gb)


def _assessment(segment: SegmentCode, fit: float | None, profile: CustomerProfile, f: UsageForecast, policy: Policy) -> L10n:
    allowance = profile.subscription.data_allowance_gb
    if allowance is None:
        return render("s2.assessment.unlimited")
    if segment == SegmentCode.insufficient_data or fit is None:
        return render("s2.assessment.insufficient")
    if fit >= policy.segmentation.upgrade_fit_ratio:
        return render("s2.assessment.over", gb=round(f.predicted_cycle_usage_gb - allowance))
    if fit <= policy.segmentation.downgrade_fit_ratio:
        return render("s2.assessment.under", pct=round(fit * 100))
    return render("s2.assessment.fits", pct=round(fit * 100))


def _change_evidence(changes, policy: Policy) -> list[L10n]:
    out = []
    for c in changes:
        up = c.type == "usage_increase"
        out.append(
            render(
                "s2.evidence.change",
                direction="increase" if up else "decrease",
                direction_ar="ارتفاع" if up else "انخفاض",
                pct=abs(round(c.magnitude_pct)),
                days=policy.change_detection.recent_days,
            )
        )
    return out


def _feedback_evidence(profile: CustomerProfile) -> list[L10n]:
    out = []
    for s in profile.feedback_signals:
        if s.sentiment == "negative":
            topics = ", ".join(s.topics or s.needs) or "—"
            out.append(render("s2.evidence.feedback", type=s.type.value, topics=topics))
    return out


def analyze(profile: CustomerProfile, policy: Policy, as_of: date) -> CustomerAnalysis:
    forecast = forecast_usage(profile, policy, as_of)
    changes = detect_changes(profile, policy, as_of)
    segment, fit, evidence = classify(profile, forecast, policy, as_of)
    indicators, score = churn_indicators(profile, forecast, changes, segment, policy)

    evidence = evidence + _change_evidence(changes, policy) + _feedback_evidence(profile)

    return CustomerAnalysis(
        id=new_id("ANL"),
        customer_id=profile.customer_id,
        run_id=None,
        segment=segment,
        forecast=forecast,
        detected_changes=changes,
        plan_suitability=PlanSuitability(
            fit_ratio=fit, assessment=_assessment(segment, fit, profile, forecast, policy)
        ),
        churn_indicators=indicators,
        churn_risk_score=score,
        evidence=evidence,
        explanation=_explanation(segment, profile, forecast, policy),
        confidence=forecast.confidence,
        created_at=datetime.combine(as_of, CREATED_AT_TIME),
    )
