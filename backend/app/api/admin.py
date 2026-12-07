from fastapi import APIRouter

from ..db import DbSession
from ..services.seed import reset_demo

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/demo/reset")
def demo_reset(db: DbSession) -> dict:
    return reset_demo(db)
