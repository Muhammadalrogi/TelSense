"""Configurable thresholds and optimisation weights (all proposed). Never hard-code these elsewhere."""

from __future__ import annotations

import os
from datetime import date
from pathlib import Path

import yaml
from pydantic import BaseModel, ConfigDict

DEFAULT_POLICY_PATH = Path(__file__).with_name("policy.yaml")


class _Section(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Segmentation(_Section):
    min_history_days: int
    min_completeness_pct: float
    upgrade_fit_ratio: float
    downgrade_fit_ratio: float
    downgrade_consecutive_cycles: int
    depletion_days_before_renewal: int
    repeated_addons_cycles: int
    repeated_addons_window_cycles: int


class Forecast(_Section):
    daily_rate_window_days: int
    recent_days_weight: float


class ChangeDetection(_Section):
    baseline_days: int
    recent_days: int
    k_std: float
    min_change_pct: float


class Weights(_Section):
    customer_benefit: float
    retention_value: float
    offer_cost: float
    revenue: float
    policy_risk: float


class Optimization(_Section):
    weights: Weights
    data_marginal_cost_sar_per_gb: float
    addon_price_sar_per_gb: float
    max_discount_pct: float
    upgrade_headroom: float
    downgrade_headroom: float
    retention_uplift: dict[str, float]  # keyed by RecommendationType value
    offer_validity_days: int


class Approval(_Section):
    employee_limit_sar: float


class Notifications(_Section):
    days_before_depletion: int
    days_before_renewal: int
    frequency_cap_per_30d: int


class Alerts(_Section):
    competitor_price_advantage_pct: float
    spike_severity_high_pct: float


class Churn(_Section):
    high_risk_threshold: float


class Llm(_Section):
    max_calls_per_import: int = 25
    timeout_s: float = 8.0
    max_retry_after_s: float = 5.0
    extract_max_tokens: int = 400  # reasoning models spend completion tokens thinking
    rewrite_max_tokens: int = 700


class Policy(_Section):
    status: str
    as_of_date: date
    segmentation: Segmentation
    forecast: Forecast
    change_detection: ChangeDetection
    optimization: Optimization
    approval: Approval
    notifications: Notifications
    alerts: Alerts
    churn: Churn
    llm: Llm = Llm()


def load_policy(path: str | Path | None = None) -> Policy:
    """Load policy from `path`, else the POLICY_PATH env var, else the packaged policy.yaml."""
    chosen = Path(path or os.environ.get("POLICY_PATH") or DEFAULT_POLICY_PATH)
    with chosen.open(encoding="utf-8") as fh:
        return Policy.model_validate(yaml.safe_load(fh))
