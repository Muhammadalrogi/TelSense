"""Routes: /api/market/offers and /api/market/plans (#B10)."""

from fastapi import APIRouter
from sqlalchemy import select

from ..db import DbSession
from ..settings import get_settings
from ..tables import CompetitorOfferRow, PlanRow
from .common import Page, page_response, paginate

router = APIRouter(tags=["market"])


def price_per_gb(price_sar: float, allowance_gb: float | None) -> float | None:
    """SAR per GB rounded to 2 dp; None for unlimited (or a zero allowance)."""
    if not allowance_gb:
        return None
    return round(price_sar / allowance_gb, 2)


@router.get("/market/offers")
def list_offers(db: DbSession, page: Page) -> dict:
    as_of = get_settings().as_of_date.isoformat()
    stmt = select(CompetitorOfferRow).order_by(CompetitorOfferRow.id)
    rows, total = paginate(db, stmt, page)
    items = []
    for r in rows:
        o = r.data
        valid_until = o.get("validUntil")
        items.append(
            {
                **o,
                "pricePerGbSar": price_per_gb(
                    o["monthlyPriceSar"], o.get("dataAllowanceGb")
                ),
                "isExpired": valid_until is not None and valid_until < as_of,
            }
        )
    return page_response(items, total, page)


@router.get("/market/plans")
def list_plans(db: DbSession, page: Page) -> dict:
    stmt = select(PlanRow).where(PlanRow.is_internal.is_(True))
    plans = sorted(
        (r.data for r in db.scalars(stmt)),
        key=lambda p: (p["monthlyPriceSar"], p["id"]),
    )
    total = len(plans)
    plans = plans[page.offset : page.offset + page.page_size]
    items = [
        {
            **p,
            "pricePerGbSar": price_per_gb(
                p["monthlyPriceSar"], p.get("dataAllowanceGb")
            ),
        }
        for p in plans
    ]
    return page_response(items, total, page)
