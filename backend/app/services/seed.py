"""Demo users, seed-on-boot and demo reset. The seed goes through the real import path."""

from __future__ import annotations

import logging
import tempfile
from datetime import date
from pathlib import Path

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session
from telsense_ai.config import Policy, load_policy

from .. import db as dbmod
from ..settings import get_settings
from ..tables import (
    AlertRow,
    AnalysisRow,
    AuditLogRow,
    CompetitorOfferRow,
    CustomerRow,
    ImportJobRow,
    NotificationRow,
    PipelineRunRow,
    PlanRow,
    RecommendationRow,
    UserRow,
)
from .orchestrator import (
    ImportParseResult,
    finish_import_job,
    run_import,
    start_import_job,
)

log = logging.getLogger("telsense.seed")

REPO_ROOT = Path(__file__).resolve().parents[3]
SAMPLE_IMPORT_DIR = REPO_ROOT / "docs" / "samples" / "import"
SEED_CUSTOMERS = 500
SEED_RANDOM_SEED = 42
SEED_CREATED_BY = "system-seed"

# Child tables first so Postgres foreign keys are respected. Users are kept.
RESETTABLE_TABLES = (
    NotificationRow,
    AlertRow,
    RecommendationRow,
    AnalysisRow,
    PipelineRunRow,
    ImportJobRow,
    AuditLogRow,
    CustomerRow,
    CompetitorOfferRow,
    PlanRow,
)


def ensure_demo_users(db: Session, policy: Policy) -> None:
    users = (
        ("USR-0001", "Demo Admin", "admin@demo.telsense.local", "admin", None),
        (
            "USR-0002",
            "Demo Employee",
            "employee@demo.telsense.local",
            "employee",
            policy.approval.employee_limit_sar,
        ),
    )
    for uid, name, email, role, limit in users:
        db.merge(
            UserRow(
                id=uid,
                name=name,
                email=email,
                role=role,
                approval_limit_sar=limit,
                active=True,
            )
        )
    db.commit()


def _load_seed_import(as_of: date) -> ImportParseResult | None:
    """Generate the synthetic dataset (#C2) and parse it with the real reader (#A1).

    Falls back to the hand-written samples (#C1) if the generator is missing, and returns None
    (seeding skipped) if the reader is missing.
    """
    try:
        from telsense_ai.s1.reader import read_import
    except ImportError:
        log.warning("seed skipped: telsense_ai.s1.reader (#A1) is not available yet")
        return None
    try:
        from telsense_ai.synthetic.generate import generate_dataset
    except ImportError:
        if not SAMPLE_IMPORT_DIR.is_dir():
            log.warning(
                "seed skipped: no generator (#C2) and no %s (#C1)", SAMPLE_IMPORT_DIR
            )
            return None
        log.warning("generator (#C2) not available; seeding from %s", SAMPLE_IMPORT_DIR)
        return read_import(SAMPLE_IMPORT_DIR)
    with tempfile.TemporaryDirectory(prefix="telsense-seed-") as tmp:
        generate_dataset(
            Path(tmp), customers=SEED_CUSTOMERS, seed=SEED_RANDOM_SEED, as_of=as_of
        )
        return read_import(Path(tmp))


def seed_if_empty(db: Session | None = None) -> bool:
    """Seed users + synthetic customers if there are no customers yet. Returns True if it seeded."""
    if db is None:
        with dbmod.SessionLocal() as session:
            return seed_if_empty(session)
    settings = get_settings()
    policy = load_policy(settings.policy_path)
    ensure_demo_users(db, policy)
    if db.scalar(select(func.count()).select_from(CustomerRow)):
        return False
    parsed = _load_seed_import(settings.as_of_date)
    if parsed is None:
        return False
    job = start_import_job(db, parsed, SEED_CREATED_BY)
    stats = run_import(db, parsed, job.id, settings.as_of_date, policy)
    finish_import_job(db, job.id, stats)
    log.info(
        "seeded %s customers (%s analysed, %s failed)",
        stats.customers_imported,
        stats.customers_analyzed,
        stats.failed,
    )
    return True


def reset_demo(db: Session) -> dict:
    """Delete everything except users, then reseed."""
    for table in RESETTABLE_TABLES:
        db.execute(delete(table))
    db.commit()
    seed_if_empty(db)
    return {
        "status": "ok",
        "customers": db.scalar(select(func.count()).select_from(CustomerRow)),
        "recommendations": db.scalar(
            select(func.count()).select_from(RecommendationRow)
        ),
    }
