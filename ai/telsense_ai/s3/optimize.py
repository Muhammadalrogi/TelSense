"""Stage 03 stub: a single zero-impact `keep_plan`. Real candidates and scoring arrive in #A3.

Signature is frozen: optimize(profile, analysis, catalog, policy, as_of) -> list[Recommendation],
sorted best first; the first is "the" recommendation and the rest are already in its alternatives.
"""

from __future__ import annotations

from datetime import UTC, date, datetime

from ..config import Policy
from ..ids import new_id
from ..models import (
    BusinessImpact,
    Catalog,
    CustomerAnalysis,
    CustomerBenefit,
    CustomerProfile,
    NotificationTrigger,
    Recommendation,
    RecommendationType,
    RecommendedTiming,
)
from ..texts import render


def optimize(
    profile: CustomerProfile, analysis: CustomerAnalysis, catalog: Catalog, policy: Policy, as_of: date
) -> list[Recommendation]:
    placeholder = render("generic.placeholder")
    return [
        Recommendation(
            id=new_id("REC"),
            customer_id=profile.customer_id,
            analysis_id=analysis.id,
            type=RecommendationType.keep_plan,
            offer=None,
            offer_id=None,
            alternatives=[],
            reasons=[placeholder],
            estimated_customer_benefit=CustomerBenefit(
                monthly_saving_sar=None, extra_data_gb=None, description=placeholder
            ),
            estimated_business_impact=BusinessImpact(
                monthly_revenue_delta_sar=0.0, offer_cost_sar=0.0, retention_value_note=placeholder
            ),
            recommended_timing=RecommendedTiming(action=NotificationTrigger.employee_reviewed, send_at=None),
            notification_draft=None,
            score=0.0,
            approval_value_sar=0.0,
            created_at=datetime.now(UTC),
        )
    ]
