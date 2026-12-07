"""Proactive alert rules (stub returns no alerts; real rules arrive in #A4)."""

from __future__ import annotations

from datetime import date

from .config import Policy
from .models import Alert, Catalog, CustomerAnalysis, CustomerProfile, Recommendation


def generate_alerts(
    profile: CustomerProfile,
    analysis: CustomerAnalysis,
    recommendations: list[Recommendation],
    catalog: Catalog,
    policy: Policy,
    as_of: date,
) -> list[Alert]:
    return []
