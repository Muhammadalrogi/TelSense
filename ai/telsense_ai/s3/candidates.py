"""Stage 03 — generate valid candidate actions per segment (§10, §14.5–14.8).

Only internal plans are offered. Values come from policy; the few fixed numbers are
method constants written in issue #16.
"""
from __future__ import annotations

import math
from datetime import timedelta

from telsense_ai.config import Policy
from telsense_ai.models import (
    Base,
    Catalog,
    CustomerAnalysis,
    CustomerProfile,
    L10n,
    SegmentCode,
    TelecomPlan,
)
from telsense_ai.models import (
    RecommendationType as RT,
)
from telsense_ai.s3.competitors import OfferComparison
from telsense_ai.texts import render

# Method constants (#16)
SHORTFALL_STEP_GB = 5            # shortfall rounded to the nearest 5 GB (min 5 if > 0)
MEDIUM_CHURN_SCORE = 0.3         # temporary_promotion / discount gate
PROMOTION_DISCOUNT_PCT = 10      # temporary_promotion: 10 % for one cycle
ROAMING_LOOKBACK_DAYS = 30


class Candidate(Base):
    type: RT
    target_plan_id: str | None
    discount_pct: float | None
    extra_data_gb: float | None
    price_sar: float | None
    benefit: L10n | None


def round_shortfall(gb: float) -> float:
    if gb <= 0:
        return 0.0
    return float(max(SHORTFALL_STEP_GB, SHORTFALL_STEP_GB * math.floor(gb / SHORTFALL_STEP_GB + 0.5)))


def shortfall_gb(profile: CustomerProfile, analysis: CustomerAnalysis) -> float:
    alloc = profile.subscription.data_allowance_gb
    if alloc is None or analysis.forecast is None:
        return 0.0
    return round_shortfall(analysis.forecast.predicted_cycle_usage_gb - alloc)


def _need(analysis: CustomerAnalysis) -> float:
    return analysis.forecast.predicted_next_cycle_usage_gb if analysis.forecast else 0.0


def _internal(catalog: Catalog, current_id: str) -> list[TelecomPlan]:
    return [p for p in catalog.plans if p.is_internal and p.id != current_id]


def _cheapest_covering(plans: list[TelecomPlan], min_gb: float) -> TelecomPlan | None:
    ok = [p for p in plans if p.data_allowance_gb is None or p.data_allowance_gb >= min_gb]
    return min(ok, key=lambda p: p.monthly_price_sar, default=None)


def _c(type_: RT, **kw) -> Candidate:
    base = dict(target_plan_id=None, discount_pct=None, extra_data_gb=None, price_sar=None, benefit=None)
    base.update(kw)
    return Candidate(type=type_, **base)


def _used_roaming(profile: CustomerProfile, analysis: CustomerAnalysis) -> bool:
    as_of = analysis.created_at.date()
    since = as_of - timedelta(days=ROAMING_LOOKBACK_DAYS)
    return any(u.roaming_data_gb > 0 for u in profile.usage_daily if since <= u.date < as_of)


def generate_candidates(
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    comparisons: list[OfferComparison],
    catalog: Catalog,
    policy: Policy,
) -> list[Candidate]:
    opt = policy.optimization
    sub = profile.subscription
    price = sub.monthly_price_sar
    need = _need(analysis)
    churn = analysis.churn_risk_score
    better = [c for c in comparisons if c.better_for_customer]
    plans = _internal(catalog, sub.plan_id)
    out: list[Candidate] = []

    if analysis.segment == SegmentCode.upgrade_required:
        if sub.data_allowance_gb is not None:
            target = _cheapest_covering([p for p in plans if p.monthly_price_sar > price], need * opt.upgrade_headroom)
            if target:
                out.append(_c(RT.upgrade_plan, target_plan_id=target.id, price_sar=None))
        gap = shortfall_gb(profile, analysis)
        if gap > 0:
            out.append(_c(RT.personalized_addon, extra_data_gb=gap, price_sar=round(gap * opt.addon_price_sar_per_gb, 2)))
            if churn >= policy.churn.high_risk_threshold:
                out.append(_c(RT.extra_data, extra_data_gb=gap, price_sar=0.0))
        if churn >= MEDIUM_CHURN_SCORE:
            out.append(_c(RT.temporary_promotion, discount_pct=PROMOTION_DISCOUNT_PCT))
        out.append(_c(RT.keep_plan))

    elif analysis.segment == SegmentCode.optimal_plan:
        out.append(_c(RT.no_action))
        if churn >= MEDIUM_CHURN_SCORE or better:
            out.append(_c(RT.discount_current_plan, discount_pct=opt.max_discount_pct / 2))
        if better and price > 0:
            match_pct = (price - better[0].monthly_price_sar) / price * 100
            out.append(_c(RT.competitive_match, discount_pct=round(min(opt.max_discount_pct, match_pct), 2)))
        if _used_roaming(profile, analysis):
            out.append(_c(RT.roaming_benefit, benefit=render("s3.benefit_item.roaming")))

    elif analysis.segment == SegmentCode.downgrade_opportunity:
        target = _cheapest_covering([p for p in plans if p.monthly_price_sar < price], need * opt.downgrade_headroom)
        if target:
            out.append(_c(RT.downgrade_plan, target_plan_id=target.id))
        out.append(_c(RT.discount_current_plan, discount_pct=opt.max_discount_pct))
        out.append(_c(RT.keep_plan))

    # insufficient_data → no candidates (§14.2)

    return [c for c in out if c.discount_pct is None or c.discount_pct <= opt.max_discount_pct]
