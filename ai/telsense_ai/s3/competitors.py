"""Stage 03 — compare public competitor offers with the customer's need (§14.8).

A better competitor offer is a *comparison*, not churn evidence (§11).
"""
from __future__ import annotations

from datetime import date, datetime

from telsense_ai.config import Policy
from telsense_ai.models import Base, Catalog, CustomerAnalysis, CustomerProfile, Provider


class OfferComparison(Base):
    offer_id: str
    provider: Provider
    plan_name: str
    monthly_price_sar: float
    data_allowance_gb: float | None
    price_per_gb_sar: float | None
    fits_need: bool
    better_for_customer: bool
    source_url: str
    last_verified_at: datetime


def _need(profile: CustomerProfile, analysis: CustomerAnalysis) -> float:
    if analysis.forecast is None:
        return 0.0
    return analysis.forecast.predicted_next_cycle_usage_gb


def compare_offers(
    profile: CustomerProfile, analysis: CustomerAnalysis, catalog: Catalog, policy: Policy
) -> list[OfferComparison]:
    as_of = policy.as_of_date if isinstance(policy.as_of_date, date) else date.fromisoformat(str(policy.as_of_date))
    current_price = profile.subscription.monthly_price_sar
    need = _need(profile, analysis)
    out: list[OfferComparison] = []
    for o in catalog.competitor_offers:
        if o.valid_until is not None and o.valid_until < as_of:
            continue
        fits = o.data_allowance_gb is None or o.data_allowance_gb >= need
        advantage_pct = (current_price - o.monthly_price_sar) / current_price * 100 if current_price > 0 else 0.0
        better = fits and advantage_pct >= policy.alerts.competitor_price_advantage_pct
        out.append(
            OfferComparison(
                offer_id=o.id,
                provider=o.provider,
                plan_name=o.plan_name,
                monthly_price_sar=o.monthly_price_sar,
                data_allowance_gb=o.data_allowance_gb,
                price_per_gb_sar=round(o.monthly_price_sar / o.data_allowance_gb, 2) if o.data_allowance_gb else None,
                fits_need=fits,
                better_for_customer=better,
                source_url=o.source_url,
                last_verified_at=o.last_verified_at,
            )
        )
    out.sort(key=lambda c: (not c.better_for_customer, c.monthly_price_sar))
    return out
