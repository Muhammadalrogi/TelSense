"""Stage 02 — plan-fit segmentation (§9.2). First matching rule wins; thresholds from policy."""
from __future__ import annotations

from datetime import date

from telsense_ai.config import Policy
from telsense_ai.models import CustomerProfile, L10n, SegmentCode, UsageForecast
from telsense_ai.s2.forecast import cycle_usages, history_days
from telsense_ai.texts import render


def fit_ratio(forecast: UsageForecast, allowance: float | None) -> float | None:
    if allowance is None or allowance <= 0:
        return None
    return round(forecast.predicted_cycle_usage_gb / allowance, 2)


def addon_cycles(profile: CustomerProfile, policy: Policy) -> tuple[int, int]:
    """(cycles with add-ons, cycles looked at) over the last N billing cycles."""
    window = policy.segmentation.repeated_addons_window_cycles
    recent = sorted(profile.billing, key=lambda b: b.cycle_start)[-window:]
    with_addons = sum(1 for b in recent if b.addons or b.addon_charge_sar > 0)
    return with_addons, len(recent)


def _pct(x: float) -> int:
    return round(x * 100)


def classify(
    profile: CustomerProfile, forecast: UsageForecast, policy: Policy, as_of: date
) -> tuple[SegmentCode, float | None, list[L10n]]:
    seg = policy.segmentation
    sub = profile.subscription
    allowance = sub.data_allowance_gb
    evidence: list[L10n] = []

    # 1. insufficient data
    days = history_days(profile)
    completeness = profile.data_quality.completeness_pct
    if days < seg.min_history_days or completeness < seg.min_completeness_pct:
        if days < seg.min_history_days:
            evidence.append(render("s2.evidence.short_history", days=days, min_days=seg.min_history_days))
        if completeness < seg.min_completeness_pct:
            evidence.append(
                render("s2.evidence.low_quality", pct=round(completeness), min_pct=round(seg.min_completeness_pct))
            )
        return SegmentCode.insufficient_data, fit_ratio(forecast, allowance), evidence

    fit = fit_ratio(forecast, allowance)
    if fit is not None:
        evidence.append(
            render(
                "s2.evidence.fit_ratio",
                predicted=forecast.predicted_cycle_usage_gb,
                allowance=allowance,
                fit=fit,
            )
        )

    # 2. upgrade required
    upgrade = False
    if fit is not None and fit >= seg.upgrade_fit_ratio:
        upgrade = True
    if forecast.depletion_date is not None:
        days_before = (sub.renewal_date - forecast.depletion_date).days
        evidence.append(
            render(
                "s2.evidence.depletion",
                depletion=forecast.depletion_date.isoformat(),
                renewal=sub.renewal_date.isoformat(),
                days=days_before,
            )
        )
        if days_before >= seg.depletion_days_before_renewal:
            upgrade = True
    with_addons, looked_at = addon_cycles(profile, policy)
    if with_addons:
        evidence.append(render("s2.evidence.addons", cycles=with_addons, window=looked_at))
        if with_addons >= seg.repeated_addons_cycles:
            upgrade = True

    if upgrade:
        return SegmentCode.upgrade_required, fit, evidence

    # 3. downgrade opportunity
    if fit is not None and allowance:
        needed = seg.downgrade_consecutive_cycles
        last = cycle_usages(profile)[-needed:]
        low = [c for c in last if c[2] / allowance <= seg.downgrade_fit_ratio]
        if low:
            evidence.append(
                render("s2.evidence.downgrade_cycles", pct=_pct(seg.downgrade_fit_ratio), cycles=len(low))
            )
        if fit <= seg.downgrade_fit_ratio and len(last) >= needed and len(low) == needed:
            return SegmentCode.downgrade_opportunity, fit, evidence

    # 4. otherwise optimal
    return SegmentCode.optimal_plan, fit, evidence
