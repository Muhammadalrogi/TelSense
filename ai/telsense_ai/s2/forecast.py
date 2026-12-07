"""Stage 02 — usage forecasting (deterministic, §9.3).

All thresholds come from ``policy``. The few fixed numbers below are part of the
forecasting *method* defined in issue #15 (``weighted_daily_rate_v0``), not tunable policy.
"""
from __future__ import annotations

import math
from datetime import date, timedelta
from statistics import fmean, pstdev

from telsense_ai.config import Policy
from telsense_ai.models import CustomerProfile, UsageForecast

METHOD = "weighted_daily_rate_v0"
# Method constants (#15): "days within the last 7 get weight recent_days_weight".
RECENT_WEIGHT_DAYS = 7
# Next cycle = 0.6 × predicted current cycle + 0.4 × last complete cycle.
NEXT_CYCLE_CURRENT_WEIGHT = 0.6
# Confidence = min(1, history_days / 60) × (1 − min(0.5, cv)).
CONFIDENCE_FULL_HISTORY_DAYS = 60
CONFIDENCE_MAX_CV_PENALTY = 0.5


def _r2(x: float) -> float:
    return round(x, 2)


def _add_months(d: date, months: int, day: int) -> date:
    m = d.month - 1 + months
    y = d.year + m // 12
    return date(y, m % 12 + 1, day)  # cycle_start_day is 1..28 so always valid


def window_days(profile: CustomerProfile, policy: Policy, as_of: date) -> list[tuple[date, float]]:
    """(date, data_gb) for days in the daily-rate window that exist in usage_daily."""
    start = as_of - timedelta(days=policy.forecast.daily_rate_window_days)
    return [(u.date, u.data_gb) for u in profile.usage_daily if start <= u.date < as_of]


def daily_rate(profile: CustomerProfile, policy: Policy, as_of: date) -> float:
    days = window_days(profile, policy, as_of)
    if not days:
        return 0.0
    recent_from = as_of - timedelta(days=RECENT_WEIGHT_DAYS)
    weighted = total_w = 0.0
    for d, gb in days:
        w = policy.forecast.recent_days_weight if d >= recent_from else 1
        weighted += gb * w
        total_w += w
    return weighted / total_w if total_w else 0.0


def cycle_usages(profile: CustomerProfile) -> list[tuple[date, date, float]]:
    """Complete past cycles (start, end_exclusive, total_gb), oldest first.

    A cycle counts only if usage data covers it from its first day, so a partial
    first month at the start of the history is not mistaken for low usage.
    """
    if not profile.usage_daily:
        return []
    first_day = profile.usage_daily[0].date
    current_start = profile.subscription.cycle_start
    day = profile.subscription.cycle_start_day
    cycles: list[tuple[date, date, float]] = []
    end = current_start
    while True:
        start = _add_months(end, -1, day)
        if start < first_day:
            break
        total = sum(u.data_gb for u in profile.usage_daily if start <= u.date < end)
        cycles.append((start, end, _r2(total)))
        end = start
    cycles.reverse()
    return cycles


def history_days(profile: CustomerProfile) -> int:
    """Distinct days present in the usage history."""
    return len({u.date for u in profile.usage_daily})


def forecast_usage(profile: CustomerProfile, policy: Policy, as_of: date) -> UsageForecast:
    sub = profile.subscription
    used = sum(u.data_gb for u in profile.usage_daily if sub.cycle_start <= u.date < as_of)
    rate = daily_rate(profile, policy, as_of)
    days_remaining = max(0, (sub.renewal_date - as_of).days)
    predicted = used + rate * days_remaining

    depletion: date | None = None
    allowance = sub.data_allowance_gb
    if allowance is not None and rate > 0:
        remaining = allowance - used
        if remaining <= 0:
            depletion = as_of
        else:
            candidate = as_of + timedelta(days=math.floor(remaining / rate))
            depletion = candidate if candidate < sub.renewal_date else None

    cycles = cycle_usages(profile)
    if cycles:
        last_total = cycles[-1][2]
        next_cycle = NEXT_CYCLE_CURRENT_WEIGHT * predicted + (1 - NEXT_CYCLE_CURRENT_WEIGHT) * last_total
    else:
        next_cycle = predicted

    values = [gb for _, gb in window_days(profile, policy, as_of)]
    mean = fmean(values) if values else 0.0
    cv = (pstdev(values) / mean) if values and mean > 0 else 0.0
    confidence = round(
        min(1, history_days(profile) / CONFIDENCE_FULL_HISTORY_DAYS)
        * (1 - min(CONFIDENCE_MAX_CV_PENALTY, cv)),
        2,
    )

    return UsageForecast(
        cycle_start=sub.cycle_start,
        cycle_end=sub.renewal_date,
        used_to_date_gb=_r2(used),
        daily_rate_gb=_r2(rate),
        predicted_cycle_usage_gb=_r2(predicted),
        predicted_next_cycle_usage_gb=_r2(next_cycle),
        depletion_date=depletion,
        method=METHOD,
        confidence=confidence,
    )
