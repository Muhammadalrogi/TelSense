from fastapi import APIRouter
from telsense_ai.config import load_policy

from .. import __version__, db
from ..services.orchestrator import llm_client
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
        # effective mode: "live" only if a hosted model is fully configured (#29)
        "llmMode": "live"
        if llm_client(load_policy(s.policy_path)) is not None
        else "off",
        "db": "ok" if db_ok() else "error",
    }
