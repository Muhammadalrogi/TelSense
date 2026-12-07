"""Stage 03 — turn scored candidates into explainable recommendations (§8.3, §10)."""
from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta

from telsense_ai.config import Policy
from telsense_ai.ids import new_id
from telsense_ai.models import (
    Alternative,
    Catalog,
    CustomerAnalysis,
    CustomerProfile,
    L10n,
    PersonalizedOffer,
    Recommendation,
    SegmentCode,
)
from telsense_ai.models import (
    RecommendationType as RT,
)
from telsense_ai.s3.candidates import Candidate, generate_candidates, shortfall_gb
from telsense_ai.s3.competitors import OfferComparison, compare_offers
from telsense_ai.s3.scoring import ScoredAction, estimate_action
from telsense_ai.s3.timing import recommend_timing
from telsense_ai.texts import render

CREATED_AT_TIME = time(9, 30, tzinfo=UTC)  # deterministic, same as Stage 02
MAX_ALTERNATIVES = 2
MAX_REASONS = 3
NO_OFFER_TYPES = {RT.no_action, RT.keep_plan}


def _plan_names(catalog: Catalog, plan_id: str | None) -> dict:
    plan = catalog.plan(plan_id) if plan_id else None
    if plan is None:
        return {"plan": plan_id or "—", "plan_ar": plan_id or "—", "price": "—"}
    return {"plan": plan.name.en, "plan_ar": plan.name.ar, "price": round(plan.monthly_price_sar)}


def summary(c: Candidate, catalog: Catalog) -> L10n:
    t = c.type
    if t in (RT.upgrade_plan, RT.downgrade_plan):
        return render(f"s3.summary.{t.value}", **_plan_names(catalog, c.target_plan_id))
    if t in (RT.discount_current_plan, RT.temporary_promotion, RT.competitive_match):
        return render(f"s3.summary.{t.value}", pct=round(c.discount_pct or 0))
    if t == RT.extra_data:
        return render("s3.summary.extra_data", gb=round(c.extra_data_gb or 0))
    if t == RT.personalized_addon:
        return render("s3.summary.personalized_addon", gb=round(c.extra_data_gb or 0), price=round(c.price_sar or 0))
    return render(f"s3.summary.{t.value}")


def _reasons(
    sa: ScoredAction,
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    comparisons: list[OfferComparison],
    catalog: Catalog,
) -> list[L10n]:
    c = sa.candidate
    t = c.type
    need = analysis.forecast.predicted_next_cycle_usage_gb if analysis.forecast else 0
    gap = shortfall_gb(profile, analysis)
    out: list[L10n] = []
    if t == RT.personalized_addon:
        out.append(render("s3.reason.addon_cheaper", gb=round(gap)))
    elif t == RT.upgrade_plan:
        out.append(render("s3.reason.upgrade_covers", need=round(need), **_plan_names(catalog, c.target_plan_id)))
    elif t == RT.downgrade_plan:
        out.append(render("s3.reason.downgrade_fits", need=round(need), **_plan_names(catalog, c.target_plan_id)))
    elif t == RT.extra_data:
        out.append(render("s3.reason.shortfall", gb=round(gap)))
    elif t == RT.competitive_match:
        best = next((x for x in comparisons if x.better_for_customer), None)
        if best:
            out.append(render("s3.reason.competitor", price=round(best.monthly_price_sar)))
    elif t == RT.roaming_benefit:
        out.append(render("s3.reason.roaming"))
    elif t == RT.no_action:
        out.append(render("s3.reason.plan_fits"))
    elif t == RT.keep_plan:
        out.append(render("s3.reason.keep_baseline"))

    saving = sa.customer_benefit.monthly_saving_sar
    if saving:
        out.append(render("s3.reason.saving", saving=saving))
    if analysis.churn_indicators and t not in NO_OFFER_TYPES:
        out.append(render("s3.reason.retention_signal", score=analysis.churn_risk_score))
    if t not in NO_OFFER_TYPES and len(out) < MAX_REASONS:
        out.append(render("s3.reason.revenue", delta=sa.business_impact.monthly_revenue_delta_sar))
    return out[:MAX_REASONS]


def _offer(c: Candidate, profile: CustomerProfile, policy: Policy, as_of: date) -> PersonalizedOffer | None:
    if c.type in NO_OFFER_TYPES:
        return None
    return PersonalizedOffer(
        id=new_id("OFR"),
        customer_id=profile.customer_id,
        base_plan_id=profile.subscription.plan_id,
        target_plan_id=c.target_plan_id,
        discount_pct=c.discount_pct,
        extra_data_gb=c.extra_data_gb,
        benefit=c.benefit,
        price_sar=c.price_sar,
        valid_until=as_of + timedelta(days=policy.optimization.offer_validity_days),
        requires_customer_consent=True,
    )


def optimize(
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    catalog: Catalog,
    policy: Policy,
    as_of: date,
) -> list[Recommendation]:
    if analysis.segment == SegmentCode.insufficient_data:
        return []

    comparisons = compare_offers(profile, analysis, catalog, policy)
    candidates = generate_candidates(profile, analysis, comparisons, catalog, policy)
    scored = [estimate_action(profile, analysis, c, catalog, policy) for c in candidates]
    scored.sort(key=lambda s: s.score, reverse=True)  # stable: ties keep generation order

    created_at = datetime.combine(as_of, CREATED_AT_TIME)
    recs: list[Recommendation] = []
    for sa in scored:
        c = sa.candidate
        offer = _offer(c, profile, policy, as_of)
        recs.append(
            Recommendation(
                id=new_id("REC"),
                customer_id=profile.customer_id,
                analysis_id=analysis.id,
                type=c.type,
                offer=offer,
                offer_id=offer.id if offer else None,
                alternatives=[],
                reasons=_reasons(sa, profile, analysis, comparisons, catalog),
                estimated_customer_benefit=sa.customer_benefit,
                estimated_business_impact=sa.business_impact,
                recommended_timing=recommend_timing(profile, analysis, c.type, policy, as_of),
                notification_draft=None,  # filled by the pipeline / A4
                score=sa.score,
                approval_value_sar=sa.approval_value_sar,
                created_at=created_at,
            )
        )

    if recs:
        recs[0].alternatives = [
            Alternative(type=r.type, offer_id=r.offer_id, summary=summary(sa.candidate, catalog), score=r.score)
            for r, sa in list(zip(recs, scored))[1 : 1 + MAX_ALTERNATIVES]
        ]
    return recs
