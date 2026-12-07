"""Apply the LLM tasks to pipeline outputs (#29). Each step returns (object, accepted); on any
problem it returns the original object unchanged, so the run never fails because of the model."""

from __future__ import annotations

import logging

from ..models import CustomerAnalysis, CustomerProfile, Recommendation
from .client import LLMSession
from .tasks import extract_with_llm, rewrite_explanation, rewrite_notification

log = logging.getLogger("telsense.llm")


def enrich_feedback(profile: CustomerProfile, llm: LLMSession) -> tuple[CustomerProfile, bool]:
    try:
        signals, accepted = [], False
        for sig in profile.feedback_signals:
            got = extract_with_llm(llm, sig.text_masked)  # text is already masked by S1
            if got is None:
                signals.append(sig)
                continue
            needs, sentiment, topics = got
            signals.append(
                sig.model_copy(
                    update={
                        "needs": needs,
                        "sentiment": sentiment,
                        "topics": topics,
                        "extraction_method": llm.client.model,
                    }
                )
            )
            accepted = True
        return profile.model_copy(update={"feedback_signals": signals}), accepted
    except Exception:
        log.exception("LLM feedback enrichment failed")
        return profile, False


def enrich_explanation(
    profile: CustomerProfile, analysis: CustomerAnalysis, llm: LLMSession
) -> tuple[CustomerAnalysis, bool]:
    try:
        f, sub = analysis.forecast, profile.subscription
        facts = {
            "segment": analysis.segment.value,
            "fitRatio": analysis.plan_suitability.fit_ratio if analysis.plan_suitability else None,
            "allowanceGb": sub.data_allowance_gb,
            "renewalDate": sub.renewal_date,
            "usedToDateGb": f.used_to_date_gb if f else None,
            "dailyRateGb": f.daily_rate_gb if f else None,
            "predictedCycleUsageGb": f.predicted_cycle_usage_gb if f else None,
            "depletionDate": f.depletion_date if f else None,
        }
        text = rewrite_explanation(llm, facts, analysis.explanation)
        if text is None:
            return analysis, False
        return analysis.model_copy(update={"explanation": text}), True
    except Exception:
        log.exception("LLM explanation rewrite failed")
        return analysis, False


def enrich_notification(
    profile: CustomerProfile, rec: Recommendation, llm: LLMSession
) -> tuple[Recommendation, bool]:
    try:
        if rec.notification_draft is None:
            return rec, False
        offer, benefit = rec.offer, rec.estimated_customer_benefit
        facts = {
            "recommendationType": rec.type.value,
            "currentPlanId": profile.subscription.plan_id,
            "currentPriceSar": profile.subscription.monthly_price_sar,
            "targetPlanId": offer.target_plan_id if offer else None,
            "extraDataGb": offer.extra_data_gb if offer else benefit.extra_data_gb,
            "offerPriceSar": offer.price_sar if offer else None,
            "discountPct": offer.discount_pct if offer else None,
            "validUntil": offer.valid_until if offer else None,
            # same price the template shows; savings are estimates and must read as such (§19)
            "newMonthlyPriceSar": (
                offer.price_sar
                if offer and offer.price_sar is not None
                else profile.subscription.monthly_price_sar
                + rec.estimated_business_impact.monthly_revenue_delta_sar
            ),
            "estimatedMonthlySavingSar": benefit.monthly_saving_sar,
            "language": profile.preferred_language,
        }
        text = rewrite_notification(llm, facts, rec.notification_draft)
        if text is None:
            return rec, False
        return rec.model_copy(update={"notification_draft": text}), True
    except Exception:
        log.exception("LLM notification rewrite failed")
        return rec, False
