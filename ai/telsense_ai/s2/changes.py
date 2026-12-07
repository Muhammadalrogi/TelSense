"""Stage 02 — sudden usage-change detection (§9.3). Parameters from policy.change_detection."""
from __future__ import annotations

from datetime import date, timedelta
from statistics import fmean, pstdev

from telsense_ai.config import Policy
from telsense_ai.models import CustomerProfile, DetectedChange


def detect_changes(profile: CustomerProfile, policy: Policy, as_of: date) -> list[DetectedChange]:
    cd = policy.change_detection
    recent_from = as_of - timedelta(days=cd.recent_days)
    base_from = recent_from - timedelta(days=cd.baseline_days)

    baseline = [u.data_gb for u in profile.usage_daily if base_from <= u.date < recent_from]
    recent = [u.data_gb for u in profile.usage_daily if recent_from <= u.date < as_of]
    if not baseline or not recent:
        return []

    base_mean = fmean(baseline)
    if base_mean == 0:
        return []
    base_std = pstdev(baseline)
    recent_mean = fmean(recent)
    diff = recent_mean - base_mean
    pct = diff / base_mean * 100

    if abs(diff) > cd.k_std * base_std and abs(pct) >= cd.min_change_pct:
        return [
            DetectedChange(
                type="usage_increase" if diff > 0 else "usage_decrease",
                magnitude_pct=round(pct),
                since=recent_from,
            )
        ]
    return []
