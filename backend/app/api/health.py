from fastapi import APIRouter

from .. import __version__, db
from ..settings import get_settings

router = APIRouter(tags=["health"])


def db_ok() -> bool:
    return db.db_ok()


@router.get("/health")
def health() -> dict:
    s = get_settings()
    return {
        "status": "ok",
        "version": __version__,
        "asOfDate": s.as_of_date.isoformat(),
        "llmMode": s.llm_mode,
        "db": "ok" if db_ok() else "error",
    }
