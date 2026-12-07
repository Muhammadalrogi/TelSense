/* Operator ROI model — illustrative commercial-feasibility maths. Pure functions, no state.
 * All prices and rates here are PROPOSED / illustrative defaults for the demo, not approved commercial terms. */
import type { View } from '../store/demo';
import { ACTIONABLE } from './engine';

export type PricingModel = 'subscription' | 'gainshare';
export type TierId = 'basic' | 'pro' | 'enterprise';

/** Annual platform fee per active subscriber (SAR) and the subscriber band each tier covers. */
export const TIERS: { id: TierId; perSubYearSar: number; maxSubs: number | null }[] = [
  { id: 'basic', perSubYearSar: 1.5, maxSubs: 2_000_000 },
  { id: 'pro', perSubYearSar: 1.2, maxSubs: 10_000_000 },
  { id: 'enterprise', perSubYearSar: 0.9, maxSubs: null },
];
/** Gain-sharing: a reduced fixed fee plus a share of the incremental revenue attributed (via holdout group) to approved recommendations. */
export const GAINSHARE = { fixedPerSubYearSar: 0.4, sharePct: 0.1 };
/** Estimated processing cost per customer analysis (data pipeline + forecasting + LLM explanation), SAR. One analysis per customer per month. */
export const PROCESSING_COST_PER_ANALYSIS_SAR = 0.02;

export const tierFor = (subs: number) => TIERS.find((t) => t.maxSubs === null || subs <= t.maxSubs)!;

export interface RoiInput {
  subscribers: number;      // active subscribers
  arpu: number;             // SAR / subscriber / month
  baselineChurn: number;    // annual churn, fraction (0.15 = 15%)
  churnReduction: number;   // reduction in annual churn, percentage points as fraction (0.01 = 1 pp)
  upgradeRate: number;      // share of base that takes an extra upgrade/add-on, fraction
  upgradeUplift: number;    // SAR / month per upgraded subscriber
  margin: number;           // contribution margin on incremental revenue, fraction
  model: PricingModel;
}

export const ROI_DEFAULTS: RoiInput = {
  subscribers: 10_000_000, arpu: 100, baselineChurn: 0.15, churnReduction: 0.01, upgradeRate: 0.005, upgradeUplift: 30, margin: 0.6, model: 'subscription',
};

export function computeRoi(i: RoiInput) {
  const r = Math.min(i.churnReduction, i.baselineChurn);
  const annualArpu = i.arpu * 12;
  const revenueAtRisk = i.subscribers * i.baselineChurn * annualArpu;
  const retained = i.subscribers * r;
  const retainedRevenue = retained * annualArpu;
  const upgraded = i.subscribers * i.upgradeRate;
  const upgradeRevenue = upgraded * i.upgradeUplift * 12;
  const grossRevenue = retainedRevenue + upgradeRevenue;
  const contribution = grossRevenue * i.margin;
  const tier = tierFor(i.subscribers);
  const fixedFee = i.model === 'subscription' ? i.subscribers * tier.perSubYearSar : i.subscribers * GAINSHARE.fixedPerSubYearSar;
  const variableFee = i.model === 'gainshare' ? grossRevenue * GAINSHARE.sharePct : 0;
  const cost = fixedFee + variableFee;
  const net = contribution - cost;
  const roi = cost ? net / cost : 0;
  const revenueMultiple = cost ? grossRevenue / cost : 0;
  const paybackMonths = contribution > 0 ? cost / (contribution / 12) : Infinity;
  // break-even churn reduction, conservatively ignoring upgrade revenue: retention revenue needed so that contribution = cost
  const neededGross = i.model === 'subscription' ? fixedFee / i.margin : i.margin > GAINSHARE.sharePct ? fixedFee / (i.margin - GAINSHARE.sharePct) : Infinity;
  const breakEvenReduction = neededGross / Math.max(1, i.subscribers * annualArpu);
  // TelSense unit economics
  const analysesPerYear = i.subscribers * 12;
  const processingCost = analysesPerYear * PROCESSING_COST_PER_ANALYSIS_SAR;
  const telsenseMargin = cost ? (cost - processingCost) / cost : 0;
  return {
    r, annualArpu, revenueAtRisk, retained, retainedRevenue, upgraded, upgradeRevenue, grossRevenue, contribution,
    tier, fixedFee, variableFee, cost, net, roi, revenueMultiple, paybackMonths, breakEvenReduction,
    analysesPerYear, processingCost, telsenseMargin,
  };
}

/** Live impact for the current calendar month, from the demo's recommendation decisions (synthetic, estimated). */
export function monthImpact(v: View, now = Date.now()) {
  const d = new Date(now); const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const approved = v.recList.filter((r) => ACTIONABLE(r.type) && (r.status === 'approved' || r.status === 'modified') && (r.decidedAt ?? 0) >= monthStart);
  const atRisk = approved.filter((r) => v.analyses[r.customerId]?.churnRisk !== 'low');
  const revenue = approved.reduce((a, r) => a + r.estimatedBusinessImpact.monthlyRevenueDeltaSar, 0);
  return { approved: approved.length, atRisk: atRisk.length, revenue };
}
