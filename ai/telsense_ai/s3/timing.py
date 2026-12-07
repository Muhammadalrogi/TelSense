"""Stage 03 — recommended notification timing (§12). Day offsets come from policy.notifications."""
from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta

from telsense_ai.config import Policy
from telsense_ai.models import (
    CustomerAnalysis,
    CustomerProfile,
    NotificationTrigger,
    RecommendedTiming,
    SegmentCode,
)
from telsense_ai.models import (
    RecommendationType as RT,
)

SEND_TIME = time(8, 0, tzinfo=UTC)  # #16: notifications go out at 08:00 UTC


def _at(d: date, as_of: date) -> datetime:
    if d <= as_of:
        d = as_of + timedelta(days=1)
    return datetime.combine(d, SEND_TIME)


def recommend_timing(
    profile: CustomerProfile, analysis: CustomerAnalysis, rec_type: RT, policy: Policy, as_of: date
) -> RecommendedTiming:
    if rec_type in (RT.no_action, RT.keep_plan):
        return RecommendedTiming(action=NotificationTrigger.employee_reviewed, send_at=None)
    n = policy.notifications
    depletion = analysis.forecast.depletion_date if analysis.forecast else None
    if analysis.segment == SegmentCode.upgrade_required and depletion is not None:
        return RecommendedTiming(
            action=NotificationTrigger.mid_cycle,
            send_at=_at(depletion - timedelta(days=n.days_before_depletion), as_of),
        )
    return RecommendedTiming(
        action=NotificationTrigger.pre_renewal,
        send_at=_at(profile.subscription.renewal_date - timedelta(days=n.days_before_renewal), as_of),
    )
