"""Stage 02 — churn-risk indicators (§8.2, §11).

Indicators are raised only when there is evidence. They are *risk indicators*, never a
confirmed intention. A better competitor offer is deliberately NOT an indicator here.
"""
from __future__ import annotations

from telsense_ai.config import Policy
from telsense_ai.models import ChurnIndicator, CustomerProfile, DetectedChange, SegmentCode, UsageForecast
from telsense_ai.texts import render

# Method constants from issue #15.
RECENT_PORT_IN_MAX_TENURE_MONTHS = 6
SCORE_PER_INDICATOR = 0.3


def churn_indicators(
    profile: CustomerProfile,
    forecast: UsageForecast | None,
    changes: list[DetectedChange],
    segment: SegmentCode,
    policy: Policy,
) -> tuple[list[ChurnIndicator], float]:
    out: list[ChurnIndicator] = []
    negative = [s for s in profile.feedback_signals if s.sentiment == "negative"]

    if any("price" in s.topics for s in negative):
        out.append(ChurnIndicator(signal="negative_price_feedback", evidence=render("s2.churn.negative_price_feedback")))

    if segment == SegmentCode.upgrade_required and any("more_data" in s.needs for s in negative):
        out.append(ChurnIndicator(signal="depletion_frustration", evidence=render("s2.churn.depletion_frustration")))

    drop = next((c for c in changes if c.type == "usage_decrease"), None)
    if drop is not None:
        out.append(
            ChurnIndicator(signal="usage_drop", evidence=render("s2.churn.usage_drop", pct=abs(round(drop.magnitude_pct))))
        )

    if profile.ported_in and profile.tenure_months < RECENT_PORT_IN_MAX_TENURE_MONTHS:
        out.append(
            ChurnIndicator(signal="recent_port_in", evidence=render("s2.churn.recent_port_in", months=profile.tenure_months))
        )

    score = float(round(min(1, SCORE_PER_INDICATOR * len(out)), 2))
    return out, score
