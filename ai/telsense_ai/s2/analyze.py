"""Stage 02 stub: naive forecast, always `optimal_plan`. Real logic arrives in #A2.

Signature is frozen: analyze(profile, policy, as_of) -> CustomerAnalysis.
"""

from __future__ import annotations

import math
from datetime import UTC, date, datetime, timedelta

from ..config import Policy
from ..ids import new_id
from ..models import CustomerAnalysis, CustomerProfile, PlanSuitability, SegmentCode, UsageForecast
from ..texts import render


def analyze(profile: CustomerProfile, policy: Policy, as_of: date) -> CustomerAnalysis:
    sub = profile.subscription
    cycle_days = (sub.renewal_date - sub.cycle_start).days
    elapsed = (as_of - sub.cycle_start).days + 1
    used = sum(d.data_gb for d in profile.usage_daily if sub.cycle_start <= d.date <= as_of)
    rate = used / elapsed if elapsed > 0 else 0.0
    predicted = rate * cycle_days

    depletion = None
    if sub.data_allowance_gb is not None and rate > 0 and predicted > sub.data_allowance_gb:
        depletion = sub.cycle_start + timedelta(days=math.ceil(sub.data_allowance_gb / rate) - 1)

    placeholder = render("generic.placeholder")
    return CustomerAnalysis(
        id=new_id("ANL"),
        customer_id=profile.customer_id,
        run_id=None,
        segment=SegmentCode.optimal_plan,
        forecast=UsageForecast(
            cycle_start=sub.cycle_start,
            cycle_end=sub.renewal_date - timedelta(days=1),
            used_to_date_gb=used,
            daily_rate_gb=rate,
            predicted_cycle_usage_gb=predicted,
            predicted_next_cycle_usage_gb=predicted,
            depletion_date=depletion,
            method="stub-linear",
            confidence=None,
        ),
        detected_changes=[],
        plan_suitability=PlanSuitability(fit_ratio=None, assessment=placeholder),
        churn_indicators=[],
        churn_risk_score=0.0,
        evidence=[],
        explanation=placeholder,
        confidence=None,
        created_at=datetime.now(UTC),
    )
