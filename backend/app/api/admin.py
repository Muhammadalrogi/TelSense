from fastapi import APIRouter

from ..db import DbSession
from ..services.seed import reset_demo

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/demo/reset")
def demo_reset(db: DbSession) -> dict:
    # TODO(B5): require admin
    return reset_demo(db)
