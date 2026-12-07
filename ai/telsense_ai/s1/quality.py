"""Data-quality score and issues for a customer bundle."""

from __future__ import annotations

from datetime import date, timedelta

from ..models import DataQuality, RawBundle

QUALITY_WINDOW_DAYS = 90
COVERAGE_OK = 0.95
USAGE_WEIGHT, BILLING_WEIGHT, PROFILE_WEIGHT = 60, 20, 20


def assess_quality(bundle: RawBundle, as_of: date, min_history_days: int = 30) -> DataQuality:
    """completeness = 60 × usage coverage + 20 × billing present + 20 × optional profile fields present.

    Coverage is measured over the last min(90, days since subscription start) days before `as_of`.
    `application_usage_unavailable` is always reported: app-level usage is never available (§7.2).
    """
    window = max(0, min(QUALITY_WINDOW_DAYS, (as_of - bundle.subscription_start).days))
    since = as_of - timedelta(days=window)
    used_days = {u.date for u in bundle.usage if since <= u.date < as_of}
    coverage = len(used_days) / window if window else 0.0
    profile_share = (
        sum([bool(bundle.city.strip()), bool(bundle.preferred_language), bundle.consent is not None]) / 3
    )
    score = USAGE_WEIGHT * coverage + BILLING_WEIGHT * bool(bundle.billing) + PROFILE_WEIGHT * profile_share

    issues = []
    if coverage < COVERAGE_OK:
        issues.append("usage_gaps")
    if not bundle.billing:
        issues.append("no_billing")
    if len({u.date for u in bundle.usage if u.date < as_of}) < min_history_days:
        issues.append("short_history")
    issues.append("application_usage_unavailable")
    return DataQuality(completeness_pct=round(score, 1), issues=issues)
