"""Runs imported customers through the AI pipeline and persists every result (spec §14.1, §14.2).

The seed and the live import API (#B6) both go through ``start_import_job`` → ``run_import`` →
``finish_import_job``, so the demo data takes the same path a real operator's files would.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date
from typing import Any, Protocol

from sqlalchemy import select
from sqlalchemy.orm import Session
from telsense_ai.config import Policy
from telsense_ai.ids import new_id
from telsense_ai.llm.client import LLMClient, LLMSession, get_client
from telsense_ai.models import (
    Catalog,
    CompetitorOffer,
    PipelineResult,
    RawBundle,
    TelecomPlan,
)
from telsense_ai.pipeline import run_customer
from telsense_ai.regions import normalize_region

from ..settings import get_settings
from ..tables import (
    AlertRow,
    CompetitorOfferRow,
    CustomerRow,
    ImportJobRow,
    PipelineRunRow,
    PlanRow,
    RecommendationRow,
    alert_row_from_model,
    analysis_row_from_model,
    competitor_offer_row_from_model,
    plan_row_from_model,
    recommendation_row_from_model,
    set_status,
    utcnow,
)

log = logging.getLogger("telsense.orchestrator")

COMMIT_EVERY = 50
MAX_STORED_ERRORS = 200
FALLBACK_REGION = "riyadh"
REPLACEABLE_REC_STATUSES = ("pending", "modified", "escalated")
REPLACEABLE_ALERT_STATUSES = ("open", "in_review")


class ImportParseResult(Protocol):
    """Structural type of ``telsense_ai.s1.reader.ImportParseResult`` (#A1)."""

    bundles: list[RawBundle]
    catalog: Catalog
    errors: list[Any]
    files_received: list[str]
    rows_total: int
    rows_rejected: int


@dataclass
class ImportStats:
    customers_imported: int = 0
    customers_analyzed: int = 0
    failed: int = 0


def _jsonable(item: Any) -> Any:
    return (
        item.model_dump(by_alias=True, mode="json")
        if hasattr(item, "model_dump")
        else item
    )


def start_import_job(
    db: Session, parsed: ImportParseResult, created_by: str
) -> ImportJobRow:
    job = ImportJobRow(
        id=new_id("IMP"),
        status="running",
        files_received=list(parsed.files_received),
        rows_total=parsed.rows_total,
        rows_rejected=parsed.rows_rejected,
        errors=[_jsonable(e) for e in parsed.errors[:MAX_STORED_ERRORS]],
        created_by=created_by,
    )
    db.add(job)
    db.commit()
    return job


def finish_import_job(db: Session, job_id: str, stats: ImportStats) -> ImportJobRow:
    job = db.get(ImportJobRow, job_id)
    every_customer_failed = stats.failed > 0 and stats.customers_analyzed == 0
    job.status = "failed" if every_customer_failed else "completed"
    job.customers_imported = stats.customers_imported
    job.customers_analyzed = stats.customers_analyzed
    job.finished_at = utcnow()
    db.commit()
    return job


def _upsert_catalog(db: Session, catalog: Catalog) -> Catalog:
    for plan in catalog.plans:
        db.merge(plan_row_from_model(plan))
    for offer in catalog.competitor_offers:
        db.merge(competitor_offer_row_from_model(offer))
    db.flush()
    return Catalog(
        plans=[TelecomPlan.model_validate(r.data) for r in db.scalars(select(PlanRow))],
        competitor_offers=[
            CompetitorOffer.model_validate(r.data)
            for r in db.scalars(select(CompetitorOfferRow))
        ],
    )


def _upsert_customer(db: Session, bundle: RawBundle, import_id: str) -> CustomerRow:
    row = db.get(CustomerRow, bundle.customer_id) or CustomerRow(id=bundle.customer_id)
    region = normalize_region(bundle.region)
    row.region_id = region.value if region else FALLBACK_REGION
    row.city = bundle.city
    row.plan_id = bundle.plan_id
    row.is_synthetic = bundle.is_synthetic
    row.raw = bundle.model_dump(by_alias=True, mode="json")
    row.import_id = import_id
    db.add(row)
    db.flush()  # Postgres enforces FKs from analyses/recommendations/alerts
    return row


def _expire_open_items(db: Session, customer_id: str) -> None:
    recs = select(RecommendationRow).where(
        RecommendationRow.customer_id == customer_id,
        RecommendationRow.status.in_(REPLACEABLE_REC_STATUSES),
    )
    for rec in db.scalars(recs):
        set_status(rec, "expired")
    alerts = select(AlertRow).where(
        AlertRow.customer_id == customer_id,
        AlertRow.status.in_(REPLACEABLE_ALERT_STATUSES),
    )
    for alert in db.scalars(alerts):
        set_status(alert, "expired")


def _persist(
    db: Session,
    customer: CustomerRow,
    result: PipelineResult,
    import_id: str,
    started,
    finished,
) -> None:
    run_id = new_id("RUN")
    db.add(
        PipelineRunRow(
            id=run_id,
            customer_id=customer.id,
            import_id=import_id,
            status=result.status.value,
            stages=[s.model_dump(by_alias=True, mode="json") for s in result.stages],
            started_at=started,
            finished_at=finished,
            total_duration_ms=sum(s.duration_ms for s in result.stages),
            total_tokens=sum(s.tokens_in + s.tokens_out for s in result.stages),
            total_cost_usd=sum(s.cost_usd for s in result.stages),
        )
    )
    if result.profile is not None:
        customer.profile = result.profile.model_dump(by_alias=True, mode="json")
        customer.region_id = result.profile.region_id.value
    if result.analysis is None:
        return
    analysis = result.analysis.model_copy(update={"run_id": run_id})
    db.add(analysis_row_from_model(analysis))
    customer.segment = analysis.segment.value
    customer.fit_ratio = analysis.plan_suitability.fit_ratio
    customer.churn_risk_score = analysis.churn_risk_score
    customer.depletion_date = (
        analysis.forecast.depletion_date if analysis.forecast else None
    )
    customer.latest_analysis_id = analysis.id
    db.add_all(recommendation_row_from_model(r) for r in result.recommendations)
    db.add_all(alert_row_from_model(a) for a in result.alerts)


SEED_CREATED_BY = (
    "system-seed"  # created_by of the boot/reset seed import (services.seed)
)


def llm_client(policy: Policy) -> LLMClient | None:
    """Hosted model from settings (#29); None when LLM_MODE=off or not configured."""
    s = get_settings()
    return get_client(
        policy,
        env={
            "LLM_MODE": s.llm_mode,
            "LLM_BASE_URL": s.llm_base_url,
            "LLM_API_KEY": s.llm_api_key,
            "LLM_MODEL": s.llm_model,
        },
    )


def run_import(
    db: Session, parsed: ImportParseResult, import_id: str, as_of: date, policy: Policy
) -> ImportStats:
    """Upsert catalog + customers, run the pipeline per customer and persist results.

    A failing customer never stops the import: its run is stored as ``failed`` and the rest continue.
    """
    stats = ImportStats()
    job = db.get(ImportJobRow, import_id)
    catalog = _upsert_catalog(db, parsed.catalog)
    db.commit()
    llm = None
    if (
        job is None or job.created_by != SEED_CREATED_BY
    ):  # never spend the free quota on the seed
        client = llm_client(policy)
        if client is not None:
            llm = LLMSession(
                client,
                policy.llm.max_calls_per_import,
                policy.llm.timeout_s,
                policy.llm.extract_max_tokens,
                policy.llm.rewrite_max_tokens,
            )
            log.info(
                "import %s: hosted model %s, up to %s calls",
                import_id,
                client.model,
                llm.remaining,
            )

    for i, bundle in enumerate(parsed.bundles, start=1):
        try:
            # Pure computation (and any model calls) first, outside the DB transaction, so slow
            # network calls never hold the database write lock.
            started = utcnow()
            result = run_customer(bundle, catalog, policy, as_of, llm=llm)
            finished = utcnow()
            with db.begin_nested():
                customer = _upsert_customer(db, bundle, import_id)
                _expire_open_items(db, bundle.customer_id)
                _persist(db, customer, result, import_id, started, finished)
            stats.customers_imported += 1
            if result.analysis is not None:
                stats.customers_analyzed += 1
            if result.status.value == "failed":
                stats.failed += 1
        except Exception as exc:
            log.exception(
                "import %s: customer %s failed", import_id, bundle.customer_id
            )
            stats.failed += 1
            if job is not None and len(job.errors) < MAX_STORED_ERRORS:
                job.errors = [
                    *job.errors,
                    {"customerId": bundle.customer_id, "reason": str(exc)},
                ]

        if job is not None:
            job.customers_imported = stats.customers_imported
            job.customers_analyzed = stats.customers_analyzed
        if llm is not None or i % COMMIT_EVERY == 0:
            db.commit()  # progress for GET /imports/{id}; per customer while a model is in use

    db.commit()
    return stats
