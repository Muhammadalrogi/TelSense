"""ORM tables for V2 entities (spec §16.3).

Design rule: each pipeline object is stored whole as JSON (the A0 model dumped with
``model_dump(by_alias=True, mode="json")``, i.e. camelCase like the API) plus a few indexed scalar
columns for filtering. Read back with ``row.to_model()``. Status/enum columns hold the enum value.
"""

from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.orm.attributes import flag_modified
from sqlalchemy.types import TypeDecorator
from telsense_ai.models import (
    Alert,
    CompetitorOffer,
    CustomerAnalysis,
    CustomerProfile,
    RawBundle,
    Recommendation,
    TelecomPlan,
)

from .db import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


class UTCDateTime(TypeDecorator):
    """Timezone-aware UTC timestamps on every backend (SQLite drops the offset otherwise)."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError(
                "naive datetime; use timezone-aware UTC (app.tables.utcnow)"
            )
        return value.astimezone(UTC)

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        if value is None:
            return None
        return (
            value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
        )


def _dump(model) -> dict[str, Any]:
    return model.model_dump(by_alias=True, mode="json")


Status = String(32)


# ------------------------------------------------------------------ reference data


class UserRow(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(Status, index=True)  # admin / employee
    approval_limit_sar: Mapped[float | None] = mapped_column(
        Float, nullable=True
    )  # None for admin
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class PlanRow(Base):
    __tablename__ = "plans"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    provider: Mapped[str] = mapped_column(Status, index=True)
    is_internal: Mapped[bool] = mapped_column(Boolean, index=True)
    data: Mapped[dict] = mapped_column(JSON)

    def to_model(self) -> TelecomPlan:
        return TelecomPlan.model_validate(self.data)


class CompetitorOfferRow(Base):
    __tablename__ = "competitor_offers"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    provider: Mapped[str] = mapped_column(Status, index=True)
    data: Mapped[dict] = mapped_column(JSON)

    def to_model(self) -> CompetitorOffer:
        return CompetitorOffer.model_validate(self.data)


# ------------------------------------------------------------------ customers and pipeline output


class CustomerRow(Base):
    __tablename__ = "customers"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    region_id: Mapped[str] = mapped_column(Status, index=True)
    city: Mapped[str] = mapped_column(String(120))
    plan_id: Mapped[str] = mapped_column(String(32), index=True)
    segment: Mapped[str | None] = mapped_column(Status, index=True, nullable=True)
    fit_ratio: Mapped[float | None] = mapped_column(Float, nullable=True)
    churn_risk_score: Mapped[float] = mapped_column(Float, default=0.0)
    depletion_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True)
    raw: Mapped[dict] = mapped_column(JSON)  # RawBundle
    profile: Mapped[dict | None] = mapped_column(
        JSON, nullable=True
    )  # CustomerProfile, null until analysed
    latest_analysis_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    import_id: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, default=utcnow, onupdate=utcnow
    )

    def raw_model(self) -> RawBundle:
        return RawBundle.model_validate(self.raw)

    def profile_model(self) -> CustomerProfile | None:
        return (
            CustomerProfile.model_validate(self.profile)
            if self.profile is not None
            else None
        )


class AnalysisRow(Base):
    __tablename__ = "analyses"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    run_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    segment: Mapped[str] = mapped_column(Status, index=True)
    data: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    def to_model(self) -> CustomerAnalysis:
        return CustomerAnalysis.model_validate(self.data)


class RecommendationRow(Base):
    __tablename__ = "recommendations"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    analysis_id: Mapped[str] = mapped_column(String(32))
    type: Mapped[str] = mapped_column(Status, index=True)
    status: Mapped[str] = mapped_column(Status, index=True)
    outcome: Mapped[str] = mapped_column(Status, default="none")
    approval_value_sar: Mapped[float] = mapped_column(Float, default=0.0)
    score: Mapped[float] = mapped_column(Float, default=0.0)
    data: Mapped[dict] = mapped_column(JSON)
    decided_by: Mapped[str | None] = mapped_column(String(32), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, default=utcnow, onupdate=utcnow
    )

    def to_model(self) -> Recommendation:
        return Recommendation.model_validate(self.data)


class AlertRow(Base):
    __tablename__ = "alerts"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    type: Mapped[str] = mapped_column(Status, index=True)
    severity: Mapped[str] = mapped_column(Status, index=True)
    status: Mapped[str] = mapped_column(Status, index=True)
    recommendation_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    data: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime, default=utcnow, onupdate=utcnow
    )

    def to_model(self) -> Alert:
        return Alert.model_validate(self.data)


class NotificationRow(Base):
    __tablename__ = "notifications"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"), index=True)
    recommendation_id: Mapped[str] = mapped_column(String(32), index=True)
    channel: Mapped[str] = mapped_column(Status)
    trigger: Mapped[str] = mapped_column(Status)
    language: Mapped[str] = mapped_column(String(2))
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Status, index=True)
    scheduled_for: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    delivered_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    responded_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(
        Boolean, default=True
    )  # notifications are never really sent
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


# ------------------------------------------------------------------ runs, imports, audit


class PipelineRunRow(Base):
    __tablename__ = "pipeline_runs"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    customer_id: Mapped[str] = mapped_column(String(32), index=True)
    import_id: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    status: Mapped[str] = mapped_column(Status, index=True)
    stages: Mapped[list] = mapped_column(
        JSON, default=list
    )  # list[StageRecord] (camelCase)
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    total_duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    total_tokens: Mapped[int] = mapped_column(Integer, default=0)
    total_cost_usd: Mapped[float] = mapped_column(Float, default=0.0)


class ImportJobRow(Base):
    __tablename__ = "imports"
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    status: Mapped[str] = mapped_column(Status, index=True)
    files_received: Mapped[list] = mapped_column(JSON, default=list)
    rows_total: Mapped[int] = mapped_column(Integer, default=0)
    rows_rejected: Mapped[int] = mapped_column(Integer, default=0)
    errors: Mapped[list] = mapped_column(JSON, default=list)
    customers_imported: Mapped[int] = mapped_column(Integer, default=0)
    customers_analyzed: Mapped[int] = mapped_column(Integer, default=0)
    created_by: Mapped[str | None] = mapped_column(String(32), nullable=True)
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)


class AuditLogRow(Base):
    __tablename__ = "audit_log"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    user_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    action: Mapped[str] = mapped_column(String(64), index=True)
    entity_type: Mapped[str] = mapped_column(String(32))
    entity_id: Mapped[str] = mapped_column(String(32), index=True)
    details: Mapped[dict] = mapped_column(JSON, default=dict)


# ------------------------------------------------------------------ model → row mapping (shared by B4/B9)


def plan_row_from_model(plan: TelecomPlan) -> PlanRow:
    return PlanRow(
        id=plan.id,
        provider=plan.provider.value,
        is_internal=plan.is_internal,
        data=_dump(plan),
    )


def competitor_offer_row_from_model(offer: CompetitorOffer) -> CompetitorOfferRow:
    return CompetitorOfferRow(
        id=offer.id, provider=offer.provider.value, data=_dump(offer)
    )


def analysis_row_from_model(analysis: CustomerAnalysis) -> AnalysisRow:
    return AnalysisRow(
        id=analysis.id,
        customer_id=analysis.customer_id,
        run_id=analysis.run_id,
        segment=analysis.segment.value,
        data=_dump(analysis),
        created_at=analysis.created_at,
    )


def recommendation_row_from_model(rec: Recommendation) -> RecommendationRow:
    return RecommendationRow(
        id=rec.id,
        customer_id=rec.customer_id,
        analysis_id=rec.analysis_id,
        type=rec.type.value,
        status=rec.status.value,
        outcome=rec.outcome.value,
        approval_value_sar=rec.approval_value_sar,
        score=rec.score,
        data=_dump(rec),
        decided_by=rec.decided_by,
        decided_at=rec.decided_at,
        created_at=rec.created_at,
        updated_at=rec.created_at,
    )


def alert_row_from_model(alert: Alert) -> AlertRow:
    return AlertRow(
        id=alert.id,
        customer_id=alert.customer_id,
        type=alert.type.value,
        severity=alert.severity.value,
        status=alert.status.value,
        recommendation_id=alert.recommendation_id,
        data=_dump(alert),
        created_at=alert.created_at,
        updated_at=alert.created_at,
    )


def set_status(
    row: RecommendationRow | AlertRow | NotificationRow, status: str
) -> None:
    """Change a row's status and keep its JSON copy (if any) in sync."""
    value = getattr(status, "value", status)
    row.status = value
    if isinstance(getattr(row, "data", None), dict):
        row.data = {**row.data, "status": value}
        flag_modified(row, "data")
    if hasattr(row, "updated_at"):
        row.updated_at = utcnow()
