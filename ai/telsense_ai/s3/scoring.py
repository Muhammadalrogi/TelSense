"""Stage 03 — economics and score per candidate (§10.4). All money is monthly SAR and an estimate."""
from __future__ import annotations

from statistics import fmean

from telsense_ai.config import Policy
from telsense_ai.models import (
    Base,
    BusinessImpact,
    Catalog,
    CustomerAnalysis,
    CustomerBenefit,
    CustomerProfile,
)
from telsense_ai.models import (
    RecommendationType as RT,
)
from telsense_ai.s3.candidates import Candidate, round_shortfall, shortfall_gb
from telsense_ai.texts import render

DEFAULT_ADDON_PRICE_PER_GB = 3.0  # #16: used when the customer has no past add-ons
ZERO_SCORE_TYPES = {RT.no_action, RT.keep_plan}


class ScoredAction(Base):
    candidate: Candidate
    customer_benefit: CustomerBenefit
    business_impact: BusinessImpact
    approval_value_sar: float
    score: float


def hist_addon_price_per_gb(profile: CustomerProfile) -> float:
    rates = [a.price_sar / a.data_gb for b in profile.billing for a in b.addons if a.data_gb > 0]
    return fmean(rates) if rates else DEFAULT_ADDON_PRICE_PER_GB


def _r2(x: float) -> float:
    return round(x, 2)


def estimate_action(
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    candidate: Candidate,
    catalog: Catalog,
    policy: Policy,
) -> ScoredAction:
    opt = policy.optimization
    w = opt.weights
    sub = profile.subscription
    price = sub.monthly_price_sar
    hist = hist_addon_price_per_gb(profile)
    gap = shortfall_gb(profile, analysis)
    predicted = analysis.forecast.predicted_cycle_usage_gb if analysis.forecast else 0.0

    # Plan the option lands on
    target = catalog.plan(candidate.target_plan_id) if candidate.target_plan_id else None
    plan_price = target.monthly_price_sar if target else price
    plan_alloc = target.data_allowance_gb if target else sub.data_allowance_gb

    discount = candidate.discount_pct or 0.0
    plan_price_after = plan_price * (1 - discount / 100)
    option_price = plan_price_after + (candidate.price_sar or 0.0)

    extra = candidate.extra_data_gb or 0.0
    # Remaining gap uses the same rounded shortfall as `gap`, so an add-on sized to the rounded
    # shortfall fully covers it (182 GB on 150 GB -> 30 GB add-on -> 0 left, not a 5 GB minimum).
    if plan_alloc is None:
        remaining_gap = 0.0
    else:
        remaining_gap = max(0.0, round_shortfall(predicted - plan_alloc) - extra)

    spend_before = price + gap * hist
    spend_after = option_price + remaining_gap * hist
    saving = spend_before - spend_after

    revenue_delta = option_price - price
    offer_cost = extra * opt.data_marginal_cost_sar_per_gb
    retention = analysis.churn_risk_score * price * opt.retention_uplift.get(candidate.type.value, 0.0)
    policy_risk = 1.0 if candidate.discount_pct and candidate.discount_pct > opt.max_discount_pct else 0.0
    customer_benefit = max(0.0, saving)

    if candidate.type in ZERO_SCORE_TYPES:
        score = 0.0
    else:
        score = _r2(
            w.customer_benefit * customer_benefit
            + w.retention_value * retention
            + w.revenue * revenue_delta
            - w.offer_cost * offer_cost
            - w.policy_risk * policy_risk * price
        )

    if candidate.type in ZERO_SCORE_TYPES:
        desc = render("s3.benefit.none")
    elif extra > 0:
        desc = render("s3.benefit.extra_data", gb=round(extra))
    elif saving > 0:
        desc = render("s3.benefit.saving", saving=_r2(saving))
    elif target is not None:
        desc = render("s3.benefit.coverage")
    else:
        desc = render("s3.benefit.service")

    return ScoredAction(
        candidate=candidate,
        customer_benefit=CustomerBenefit(
            monthly_saving_sar=_r2(saving) if saving > 0 else None,
            extra_data_gb=extra or None,
            description=desc,
        ),
        business_impact=BusinessImpact(
            monthly_revenue_delta_sar=_r2(revenue_delta),
            offer_cost_sar=_r2(offer_cost),
            retention_value_note=render(f"s3.retention_note.{candidate.type.value}"),
            is_estimate=True,
        ),
        approval_value_sar=_r2(offer_cost + max(0.0, -revenue_delta)),
        score=score,
    )
