"""Unit and date normalisation for stage 01."""

from __future__ import annotations

import calendar
from datetime import date, timedelta

MB_PER_GB = 1024
GB_DECIMALS = 3


def to_gb(data_mb: float | None, data_gb: float | None) -> float:
    """GB from a usage row: `data_gb` if given, else `data_mb / 1024`, rounded to 3 decimals."""
    if data_gb is not None:
        return round(data_gb, GB_DECIMALS)
    return round((data_mb or 0.0) / MB_PER_GB, GB_DECIMALS)


def _on_day(year: int, month: int, day: int) -> date:
    """`day` in the given month, clamped to the month's last day."""
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


def cycle_bounds(cycle_start_day: int, as_of: date) -> tuple[date, date]:
    """(cycle_start, renewal_date) of the billing cycle containing `as_of`.

    cycle_start is the latest date <= as_of on `cycle_start_day`; renewal_date is the same day one
    month later. Days past a month's end are clamped (import format restricts the day to 1-28).
    """
    start = _on_day(as_of.year, as_of.month, cycle_start_day)
    if start > as_of:
        prev = as_of.replace(day=1) - timedelta(days=1)
        start = _on_day(prev.year, prev.month, cycle_start_day)
    nxt = (start.replace(day=1) + timedelta(days=32)).replace(day=1)
    return start, _on_day(nxt.year, nxt.month, cycle_start_day)
