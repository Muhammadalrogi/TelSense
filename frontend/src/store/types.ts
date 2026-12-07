/*
 * TelSense V2 — frontend data model.
 * Mirrors the PROPOSED entities in docs/TELSENSE_MASTER_CONTEXT.md §16 (🟡 awaiting AI & Backend approval).
 * Timestamps are epoch milliseconds in the UI layer; the proposed API uses ISO 8601 (UTC) — convert at the service boundary.
 * Every record produced by the demo generator carries isSynthetic: true.
 */
export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';
export interface L10n { ar: string; en: string }
export type Text = L10n | string;

/* ---------- Enumerations (§16.2) ---------- */
export type Role = 'admin' | 'employee';
export type RegionId = 'riyadh' | 'makkah' | 'madinah' | 'eastern' | 'qassim' | 'asir' | 'tabuk' | 'hail' | 'northern' | 'jazan' | 'najran' | 'bahah' | 'jawf';
export type SegmentCode = 'upgrade_required' | 'optimal_plan' | 'downgrade_opportunity' | 'insufficient_data';
export type RecommendationType = 'upgrade_plan' | 'downgrade_plan' | 'keep_plan' | 'discount_current_plan' | 'temporary_promotion' | 'extra_data'
  | 'personalized_addon' | 'roaming_benefit' | 'service_benefit' | 'competitive_match' | 'no_action';
export type RecommendationStatus = 'pending' | 'approved' | 'modified' | 'escalated' | 'rejected' | 'expired';
export type RecommendationOutcome = 'none' | 'accepted' | 'rejected' | 'expired';
export type AlertType = 'data_depletion_risk' | 'usage_spike' | 'overprovisioned' | 'competitor_offer' | 'repeated_addons'
  | 'negative_feedback_price_fit' | 'needs_change' | 'offer_available' | 'churn_risk';
export type AlertSeverity = 'high' | 'medium' | 'low';
export type AlertStatus = 'open' | 'in_review' | 'actioned' | 'dismissed' | 'expired';
export type NotificationChannel = 'sms' | 'email' | 'app_push' | 'crm';
/** 'approved' = message approved and waiting to be sent (Stage 04); 'failed' = simulated delivery failure that can be retried (proposed). */
export type NotificationStatus = 'pending' | 'approved' | 'scheduled' | 'sent' | 'delivered' | 'failed' | 'accepted' | 'rejected' | 'expired';
export type NotificationTrigger = 'employee_reviewed' | 'scheduled' | 'mid_cycle' | 'pre_renewal' | 'automatic_policy';
export type FeedbackType = 'complaint' | 'suggestion' | 'survey' | 'call_transcript' | 'general';
export type Provider = 'stc' | 'mobily' | 'zain' | 'mvno_other' | 'self';
export type StageId = 's1_preparation' | 's2_needs_analysis' | 's3_offer_optimization';
export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'skipped';
export type AppCategory = 'social' | 'video_streaming' | 'gaming' | 'music' | 'messaging' | 'browsing' | 'other';
export type Sentiment = 'negative' | 'neutral' | 'positive';
export type HostOperator = 'generic' | 'stc' | 'mobily' | 'zain';

/* ---------- Entities (§16.3) ---------- */
export interface Customer {
  id: string;                      // CUS-000123
  name: L10n;                      // synthetic display name
  msisdnMasked: string;            // 05X XXX 1234
  regionId: RegionId;
  city: L10n;
  tenureMonths: number;
  lineType: 'postpaid' | 'prepaid';
  currentProvider: Provider;       // always 'self' (the operator using TelSense)
  previousProvider: Provider | null;
  portedIn: boolean;
  providerHistory: { provider: Provider; from: number; to: number | null }[];
  preferredLanguage: Lang;
  consent: { sms: boolean; email: boolean; app_push: boolean };
  declaredNeeds: L10n[];
  dataQuality: { completenessPct: number; issues: string[] };
  historyDays: number;             // days of usage history available
  isSynthetic: true;
  createdAt: number;
}

export interface CustomerUsage { date: number; dataGb: number; voiceMinutes: number; smsCount: number; roamingDataGb: number }

export interface ApplicationUsage {
  customerId: string; periodStart: number; periodEnd: number; category: AppCategory; appName: string; appKey: string;
  dataGb: number; prevDataGb: number; source: 'network_classification' | 'synthetic';
}

export interface Subscription {
  id: string; customerId: string; planId: string; startDate: number; cycleStartDay: number; cycleStart: number; renewalDate: number;
  status: 'active' | 'suspended' | 'ended';
}

export interface TelecomPlan {
  id: string; provider: Provider; name: L10n; monthlyPriceSar: number; dataAllowanceGb: number | null; voiceMinutes: number | null;
  benefits: L10n[]; isInternal: boolean; validFrom: number; validTo?: number;
}

export interface BillingRecord {
  id: string; customerId: string; cycleStart: number; cycleEnd: number; planChargeSar: number; addonChargeSar: number;
  addons: { name: string; dataGb: number; priceSar: number; purchasedAt: number }[]; totalSar: number; usedGb: number; allowanceGb: number | null;
}

export interface CustomerFeedback {
  id: string; customerId: string; type: FeedbackType; text: L10n; receivedAt: number; channel: L10n;
  extracted: { needs: string[]; sentiment: Sentiment; topics: string[] };
}

export interface CompetitorOffer {
  id: string; provider: Exclude<Provider, 'self'>; planName: L10n; monthlyPriceSar: number; dataAllowanceGb: number | null; voiceMinutes: number | null;
  benefits: L10n[]; eligibility: L10n; validUntil: number | null; sourceUrl: string | null; lastVerifiedAt: number | null; isSynthetic: true;
}

export interface UsageForecast {
  customerId: string; cycleStart: number; cycleEnd: number; usedToDateGb: number; dailyRateGb: number; predictedCycleUsageGb: number;
  predictedNextCycleUsageGb: number; depletionDate: number | null; method: string; confidence: number;
  /** daily projection for charts: [{date, value, low, high}] — cumulative GB */
  projection: { date: number; value: number; low: number; high: number }[];
  daysElapsed: number; daysRemaining: number; cycleDays: number;
}

export interface DetectedChange { type: 'usage_increase' | 'usage_decrease' | 'roaming_start' | 'app_shift'; magnitudePct: number; since: number }

export interface CustomerAnalysis {
  id: string; customerId: string; runId: string; segment: SegmentCode; fitRatio: number | null; forecast: UsageForecast;
  detectedChanges: DetectedChange[]; planSuitability: { fitRatio: number | null; assessment: L10n };
  churnIndicators: { signal: L10n; evidence: L10n }[]; churnRisk: 'high' | 'medium' | 'low';
  evidence: L10n[]; reasons: L10n[]; explanation: L10n; confidence: number; createdAt: number;
  prevCycleFits: (number | null)[]; addonCyclesLast3: number;
}

export interface OfferOption {
  type: RecommendationType; offerId?: string; targetPlanId?: string; summary: L10n;
  priceSar?: number; extraDataGb?: number; discountPct?: number; monthlySavingSar?: number;
  /** employee adjustments (Stage 03 review) — absent on the original AI option */
  durationMonths?: number; benefits?: string[]; edited?: boolean;
}

export interface Recommendation {
  id: string; customerId: string; analysisId: string; type: RecommendationType; option: OfferOption; alternatives: OfferOption[];
  reasons: L10n[];
  estimatedCustomerBenefit: { monthlySavingSar?: number; extraDataGb?: number; description: L10n };
  estimatedBusinessImpact: { monthlyRevenueDeltaSar: number; offerCostSar: number; retentionValueNote: L10n; isEstimate: true };
  recommendedTiming: { action: NotificationTrigger; sendAt: number | null };
  notificationDraft: L10n; priority: 'high' | 'medium' | 'low'; confidence: number;
  status: RecommendationStatus; outcome: RecommendationOutcome; decidedBy?: string; decidedAt?: number; note?: string;
  assigneeId: string; requiresEscalation: boolean; createdAt: number;
}

export interface Alert {
  id: string; customerId: string; type: AlertType; severity: AlertSeverity; reason: L10n;
  evidence: { metric: string; value: number; unit: string }[]; status: AlertStatus; createdAt: number; recommendationId?: string;
}

export interface Notification {
  id: string; customerId: string; recommendationId?: string; channel: NotificationChannel; trigger: NotificationTrigger; language: Lang;
  message: string; status: NotificationStatus; scheduledFor: number | null; sentAt: number | null; deliveredAt: number | null; respondedAt: number | null;
  createdAt: number; isSimulated: true;
  /** who approved the final message and how many delivery attempts were made (simulated) */
  approvedBy?: string; attempts?: number; failureReason?: string;
}

export interface PipelineStage {
  stage: StageId; status: RunStatus; model: string | null; tokensIn?: number; tokensOut?: number; durationMs: number; plannedMs?: number;
  startedAt?: number; error?: string; skipReason?: L10n; output?: L10n[];
}
export interface PipelineRun {
  id: string; customerId: string | null; scope: 'customer' | 'batch'; batchSize?: number; status: RunStatus; stages: PipelineStage[];
  startedAt: number; finishedAt?: number; trigger: 'manual' | 'schedule' | 'event'; isSimulated: true;
}

export interface DataSource {
  id: 'crm' | 'usage' | 'billing' | 'plans' | 'feedback' | 'calls' | 'apps' | 'market';
  status: 'connected' | 'syncing' | 'degraded' | 'paused'; records: number; lastSync: number; qualityPct: number; enabled: boolean;
  validation: 'available' | 'requires_validation';
}

export interface Employee { id: string; name: L10n; title: L10n; role: Role; regions: RegionId[]; approvalLimitSar: number }

export interface Activity { id: string; at: number; kind: ActivityKind; params: Record<string, string | number> }
export type ActivityKind = 'rec_approved' | 'rec_modified' | 'rec_rejected' | 'rec_escalated' | 'notif_prepared' | 'notif_scheduled' | 'notif_sent' | 'notif_delivered' | 'notif_failed' | 'notif_retried'
  | 'notif_accepted' | 'notif_declined' | 'rec_undone' | 'alert_status' | 'run_started' | 'run_completed' | 'source_synced' | 'policy_changed';

export interface InboxItem { id: string; role: Role; at: number; kind: 'rec_pending' | 'alert_high' | 'notif_accepted' | 'run_done' | 'escalated'; params: Record<string, string | number>; target?: Route; read: boolean }

/** Proposed segmentation & forecasting policy — initial values for discussion (Master Context §9.2), NOT approved thresholds. */
export interface Policy {
  minHistoryDays: number;
  upgradeFitRatio: number;
  downgradeFitRatio: number;
  downgradeCycles: number;
  depletionDaysBeforeRenewal: number;
  addonCyclesForUpgrade: number;
  spikePct: number;
  rateWindowDays: number;
}

export interface Route { role: Role; page: string; id?: string; tab?: string }

/** Mutable demo state (persisted). Static synthetic data lives in the generated dataset, not here. */
export interface DemoState {
  version: number;
  route: Route;
  policy: Policy;
  hostOperator: HostOperator;
  recs: Record<string, Partial<Pick<Recommendation, 'status' | 'outcome' | 'decidedBy' | 'decidedAt' | 'note' | 'option' | 'type' | 'notificationDraft'>>>;
  alerts: Record<string, AlertStatus>;
  notifications: Notification[];
  runs: PipelineRun[];
  activity: Activity[];
  inbox: InboxItem[];
  sources: DataSource[];
  permissions: Record<string, { admin: boolean; employee: boolean }>;
  seen: { customer?: string };
}
