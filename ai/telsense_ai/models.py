"""Shared contracts between pipeline stages, the orchestrator and the API (spec §16).

Python attributes are snake_case; JSON uses camelCase via aliases. Do not rename after merge
without a PR that tags every backend/AI teammate.
"""

from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class Base(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# ---------------------------------------------------------------- enums (§16.2)


class RegionId(str, Enum):
    riyadh = "riyadh"
    makkah = "makkah"
    madinah = "madinah"
    eastern = "eastern"
    qassim = "qassim"
    asir = "asir"
    tabuk = "tabuk"
    hail = "hail"
    northern = "northern"
    jazan = "jazan"
    najran = "najran"
    bahah = "bahah"
    jawf = "jawf"


class SegmentCode(str, Enum):
    upgrade_required = "upgrade_required"
    optimal_plan = "optimal_plan"
    downgrade_opportunity = "downgrade_opportunity"
    insufficient_data = "insufficient_data"


class RecommendationType(str, Enum):
    upgrade_plan = "upgrade_plan"
    downgrade_plan = "downgrade_plan"
    keep_plan = "keep_plan"
    discount_current_plan = "discount_current_plan"
    temporary_promotion = "temporary_promotion"
    extra_data = "extra_data"
    personalized_addon = "personalized_addon"
    roaming_benefit = "roaming_benefit"
    service_benefit = "service_benefit"
    competitive_match = "competitive_match"
    no_action = "no_action"


class RecommendationStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    modified = "modified"
    escalated = "escalated"
    rejected = "rejected"
    expired = "expired"


class RecommendationOutcome(str, Enum):
    none = "none"
    accepted = "accepted"
    rejected = "rejected"
    expired = "expired"


class AlertType(str, Enum):
    data_depletion_risk = "data_depletion_risk"
    usage_spike = "usage_spike"
    overprovisioned = "overprovisioned"
    competitor_offer = "competitor_offer"
    repeated_addons = "repeated_addons"
    negative_feedback_price_fit = "negative_feedback_price_fit"
    needs_change = "needs_change"
    offer_available = "offer_available"
    churn_risk = "churn_risk"


class AlertSeverity(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class AlertStatus(str, Enum):
    open = "open"
    in_review = "in_review"
    actioned = "actioned"
    dismissed = "dismissed"
    expired = "expired"


class NotificationChannel(str, Enum):
    sms = "sms"
    email = "email"
    app_push = "app_push"
    crm = "crm"


class NotificationStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    scheduled = "scheduled"
    sent = "sent"
    delivered = "delivered"
    accepted = "accepted"
    rejected = "rejected"
    expired = "expired"


class NotificationTrigger(str, Enum):
    employee_reviewed = "employee_reviewed"
    scheduled = "scheduled"
    mid_cycle = "mid_cycle"
    pre_renewal = "pre_renewal"
    automatic_policy = "automatic_policy"


class FeedbackType(str, Enum):
    complaint = "complaint"
    suggestion = "suggestion"
    survey = "survey"
    call_transcript = "call_transcript"
    general = "general"


class Provider(str, Enum):
    stc = "stc"
    mobily = "mobily"
    zain = "zain"
    mvno_other = "mvno_other"
    self_ = "self"


class StageId(str, Enum):
    s1_preparation = "s1_preparation"
    s2_needs_analysis = "s2_needs_analysis"
    s3_offer_optimization = "s3_offer_optimization"


class RunStatus(str, Enum):
    queued = "queued"
    running = "running"
    success = "success"
    failed = "failed"
    skipped = "skipped"


class UserRole(str, Enum):
    admin = "admin"
    employee = "employee"


class AppCategory(str, Enum):
    social = "social"
    video_streaming = "video_streaming"
    gaming = "gaming"
    music = "music"
    messaging = "messaging"
    browsing = "browsing"
    other = "other"


# ---------------------------------------------------------------- common


class L10n(Base):
    ar: str
    en: str


class Consent(Base):
    sms: bool
    email: bool
    app_push: bool


# ---------------------------------------------------------------- catalog


class TelecomPlan(Base):
    id: str
    provider: Provider
    name: L10n
    monthly_price_sar: float
    data_allowance_gb: float | None  # None = unlimited
    voice_minutes: int | None
    benefits: list[L10n]
    is_internal: bool
    valid_from: date
    valid_to: date | None
    is_synthetic: bool = True


class CompetitorOffer(Base):
    id: str
    provider: Provider
    plan_name: str
    monthly_price_sar: float
    data_allowance_gb: float | None
    benefits: list[str]
    eligibility: str
    valid_until: date | None
    source_url: str
    last_verified_at: datetime
    is_synthetic: bool = True


class Catalog(Base):
    plans: list[TelecomPlan]
    competitor_offers: list[CompetitorOffer]

    def plan(self, plan_id: str) -> TelecomPlan | None:
        return next((p for p in self.plans if p.id == plan_id), None)


# ---------------------------------------------------------------- S1 input (raw import rows)


class RawUsageRow(Base):
    date: date
    data_mb: float | None = None
    data_gb: float | None = None
    voice_minutes: int = 0
    sms_count: int = 0
    roaming_data_mb: float = 0.0


class RawAddon(Base):
    name: str
    data_gb: float
    price_sar: float
    purchased_at: date


class RawBillingRow(Base):
    cycle_start: date
    cycle_end: date
    plan_charge_sar: float
    addon_charge_sar: float = 0.0


class RawFeedback(Base):
    feedback_id: str | None
    type: FeedbackType
    text: str
    received_at: datetime


class RawBundle(Base):
    customer_id: str
    region: str  # free text (Arabic or English); normalised by S1
    city: str
    tenure_months: int
    current_provider: Provider = Provider.self_
    previous_provider: Provider | None = None
    ported_in: bool | None = None
    preferred_language: Literal["ar", "en"] = "ar"
    consent: Consent
    plan_id: str
    subscription_start: date
    cycle_start_day: int
    usage: list[RawUsageRow]
    billing: list[RawBillingRow]
    addons: list[RawAddon]
    feedback: list[RawFeedback]
    is_synthetic: bool = True


# ---------------------------------------------------------------- S1 output


class UsageDay(Base):
    date: date
    data_gb: float
    voice_minutes: int
    sms_count: int
    roaming_data_gb: float


class SubscriptionInfo(Base):
    """The billing cycle that contains `as_of`."""

    plan_id: str
    data_allowance_gb: float | None
    monthly_price_sar: float
    cycle_start_day: int
    cycle_start: date
    renewal_date: date


class BillingCycle(Base):
    cycle_start: date
    cycle_end: date
    plan_charge_sar: float
    addon_charge_sar: float
    addons: list[RawAddon]
    total_sar: float


class FeedbackSignal(Base):
    feedback_id: str | None
    type: FeedbackType
    text_masked: str
    received_at: datetime
    needs: list[str]
    sentiment: Literal["negative", "neutral", "positive"]
    topics: list[str]
    extraction_method: str


class DataQuality(Base):
    completeness_pct: float
    issues: list[str]


class CustomerProfile(Base):
    customer_id: str
    region_id: RegionId
    city: str
    tenure_months: int
    current_provider: Provider
    previous_provider: Provider | None
    ported_in: bool | None
    preferred_language: Literal["ar", "en"]
    consent: Consent
    subscription: SubscriptionInfo
    usage_daily: list[UsageDay]  # sorted ascending by date
    billing: list[BillingCycle]
    addons_last_90d: int
    feedback_signals: list[FeedbackSignal]
    data_quality: DataQuality
    is_synthetic: bool


# ---------------------------------------------------------------- S2 output


class UsageForecast(Base):
    cycle_start: date
    cycle_end: date
    used_to_date_gb: float
    daily_rate_gb: float
    predicted_cycle_usage_gb: float
    predicted_next_cycle_usage_gb: float
    depletion_date: date | None
    method: str
    confidence: float | None


class DetectedChange(Base):
    type: Literal["usage_increase", "usage_decrease"]
    magnitude_pct: float
    since: date


class PlanSuitability(Base):
    fit_ratio: float | None
    assessment: L10n


class ChurnIndicator(Base):
    signal: str
    evidence: L10n


class CustomerAnalysis(Base):
    id: str
    customer_id: str
    run_id: str | None
    segment: SegmentCode
    forecast: UsageForecast | None
    detected_changes: list[DetectedChange]
    plan_suitability: PlanSuitability
    churn_indicators: list[ChurnIndicator]
    churn_risk_score: float  # 0..1, a risk indicator — never a confirmed intention
    evidence: list[L10n]
    explanation: L10n
    confidence: float | None
    created_at: datetime


# ---------------------------------------------------------------- S3 output


class CustomerBenefit(Base):
    monthly_saving_sar: float | None
    extra_data_gb: float | None
    description: L10n


class BusinessImpact(Base):
    monthly_revenue_delta_sar: float
    offer_cost_sar: float
    retention_value_note: L10n
    is_estimate: Literal[True] = True


class RecommendedTiming(Base):
    action: NotificationTrigger
    send_at: datetime | None


class PersonalizedOffer(Base):
    id: str
    customer_id: str
    base_plan_id: str | None
    target_plan_id: str | None
    discount_pct: float | None
    extra_data_gb: float | None
    benefit: L10n | None
    price_sar: float | None
    valid_until: date
    requires_customer_consent: bool = True


class Alternative(Base):
    type: RecommendationType
    offer_id: str | None
    summary: L10n
    score: float


class Recommendation(Base):
    id: str
    customer_id: str
    analysis_id: str
    type: RecommendationType
    offer: PersonalizedOffer | None
    offer_id: str | None
    alternatives: list[Alternative]
    reasons: list[L10n]
    estimated_customer_benefit: CustomerBenefit
    estimated_business_impact: BusinessImpact
    recommended_timing: RecommendedTiming
    notification_draft: L10n | None
    score: float
    # offer_cost_sar + max(0, -monthly_revenue_delta_sar): monthly cost to the company,
    # compared with the employee approval limit.
    approval_value_sar: float
    status: RecommendationStatus = RecommendationStatus.pending
    outcome: RecommendationOutcome = RecommendationOutcome.none
    decided_by: str | None = None
    decided_at: datetime | None = None
    created_at: datetime


class AlertEvidence(Base):
    metric: str
    value: float | str
    unit: str


class Alert(Base):
    id: str
    customer_id: str
    type: AlertType
    severity: AlertSeverity
    reason: L10n
    evidence: list[AlertEvidence]
    status: AlertStatus = AlertStatus.open
    created_at: datetime
    recommendation_id: str | None


# ---------------------------------------------------------------- pipeline


class StageRecord(Base):
    stage: StageId
    status: RunStatus
    model: str | None
    tokens_in: int = 0
    tokens_out: int = 0
    cost_usd: float = 0.0
    duration_ms: int
    error: str | None = None
    skip_reason: str | None = None


class PipelineResult(Base):
    customer_id: str
    status: RunStatus
    profile: CustomerProfile | None
    analysis: CustomerAnalysis | None
    recommendations: list[Recommendation]
    alerts: list[Alert]
    stages: list[StageRecord]
