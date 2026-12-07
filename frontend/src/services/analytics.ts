/* Pure selectors over the merged view model — portfolio KPIs, regional aggregates, funnels. */
import { REGIONS } from '../store/reference';
import { ANCHOR, D, DATA, daysBetween } from '../store/seed';
import type { DemoState, RegionId, SegmentCode } from '../store/types';
import type { View } from '../store/demo';
import { ACTIONABLE } from './engine';

export const SEGMENTS: SegmentCode[] = ['upgrade_required', 'optimal_plan', 'downgrade_opportunity', 'insufficient_data'];

export function segmentCounts(v: View, ids?: string[]) {
  const out: Record<SegmentCode, number> = { upgrade_required: 0, optimal_plan: 0, downgrade_opportunity: 0, insufficient_data: 0 };
  (ids ?? Object.keys(v.analyses)).forEach((id) => { out[v.analyses[id].segment]++; });
  return out;
}

export function portfolio(v: View, s: DemoState) {
  const recs = v.recList.filter((r) => ACTIONABLE(r.type));
  const pending = recs.filter((r) => r.status === 'pending' || r.status === 'escalated');
  const decided = recs.filter((r) => r.status !== 'pending' && r.status !== 'escalated');
  const approved = recs.filter((r) => r.status === 'approved' || r.status === 'modified');
  const depletion = Object.values(v.analyses).filter((a) => a.forecast.depletionDate && a.forecast.depletionDate < a.forecast.cycleEnd);
  const depSoon = depletion.filter((a) => a.forecast.depletionDate! - ANCHOR <= 7 * D);
  const openAlerts = v.alertList.filter((a) => a.status === 'open' || a.status === 'in_review');
  const notifs = s.notifications;
  const sessionNotifs = notifs.filter((n) => !n.id.startsWith('NTF-H'));
  const responded = notifs.filter((n) => n.status === 'accepted' || n.status === 'rejected');
  const accepted = notifs.filter((n) => n.status === 'accepted');
  const delivered = notifs.filter((n) => n.deliveredAt);
  const revenueDelta = approved.reduce((a, r) => a + r.estimatedBusinessImpact.monthlyRevenueDeltaSar, 0);
  const customerSaving = approved.reduce((a, r) => a + (r.estimatedCustomerBenefit.monthlySavingSar ?? 0), 0);
  const highChurn = Object.values(v.analyses).filter((a) => a.churnRisk === 'high').length;
  return {
    customers: DATA.customers.length, analyzed: Object.keys(v.analyses).length, recs: recs.length, pending: pending.length, decided: decided.length, approved: approved.length,
    depletion: depletion.length, depSoon: depSoon.length, openAlerts: openAlerts.length, highAlerts: openAlerts.filter((a) => a.severity === 'high').length,
    notified: notifs.length, sessionNotified: sessionNotifs.length, delivered: delivered.length, accepted: accepted.length,
    acceptanceRate: responded.length ? accepted.length / responded.length : 0, deliveryRate: notifs.length ? delivered.length / notifs.length : 0,
    revenueDelta, customerSaving, highChurn,
  };
}

export type RegionMode = 'upgrade' | 'downgrade' | 'usage' | 'depletion' | 'churn' | 'alerts' | 'acceptance';
export const REGION_MODES: RegionMode[] = ['upgrade', 'downgrade', 'usage', 'depletion', 'churn', 'alerts', 'acceptance'];

export interface RegionStat {
  id: RegionId; customers: number; seg: Record<SegmentCode, number>; segPct: Record<SegmentCode, number>;
  avgUsageGb: number; depletionPct: number; churnPct: number; alertsPer100: number; acceptancePct: number | null; responded: number;
  value: Record<RegionMode, number>;
}

export function regionStats(v: View, s: DemoState): RegionStat[] {
  return REGIONS.map((r) => {
    const cs = DATA.customers.filter((c) => c.regionId === r.id);
    const ids = new Set(cs.map((c) => c.id));
    const seg = segmentCounts(v, [...ids]);
    const n = Math.max(1, cs.length);
    const segPct = Object.fromEntries(Object.entries(seg).map(([k, x]) => [k, x / n])) as Record<SegmentCode, number>;
    const avgUsage = cs.reduce((a, c) => a + v.analyses[c.id].forecast.predictedCycleUsageGb, 0) / n;
    const dep = cs.filter((c) => { const f = v.analyses[c.id].forecast; return f.depletionDate && f.depletionDate < f.cycleEnd; }).length / n;
    const churn = cs.filter((c) => v.analyses[c.id].churnRisk === 'high').length / n;
    const alerts = v.alertList.filter((a) => ids.has(a.customerId) && (a.status === 'open' || a.status === 'in_review')).length / n * 100;
    const resp = s.notifications.filter((x) => ids.has(x.customerId) && (x.status === 'accepted' || x.status === 'rejected'));
    const acc = resp.length ? resp.filter((x) => x.status === 'accepted').length / resp.length : null;
    return {
      id: r.id, customers: cs.length, seg, segPct, avgUsageGb: avgUsage, depletionPct: dep, churnPct: churn, alertsPer100: alerts, acceptancePct: acc, responded: resp.length,
      value: { upgrade: segPct.upgrade_required, downgrade: segPct.downgrade_opportunity, usage: avgUsage, depletion: dep, churn, alerts, acceptance: acc ?? 0 },
    };
  });
}

/** Portfolio daily data usage for the last `days` days (sum of all customers, GB). */
export function dailyUsage(days = 30, ids?: string[]) {
  const set = ids ? new Set(ids) : null;
  const out: { date: number; gb: number; roaming: number }[] = [];
  for (let k = days; k >= 1; k--) {
    const t = ANCHOR - k * D; let gb = 0; let ro = 0;
    for (const c of DATA.customers) {
      if (set && !set.has(c.id)) continue;
      const u = DATA.usage[c.id]; const d = u[u.length - k];
      if (d && d.date === t) { gb += d.dataGb; ro += d.roamingDataGb; }
    }
    out.push({ date: t, gb, roaming: ro });
  }
  return out;
}

/** Recommendation funnel for the current cycle. */
export function funnel(v: View, s: DemoState) {
  const recs = v.recList.filter((r) => ACTIONABLE(r.type));
  const ids = new Set(recs.map((r) => r.id));
  const cur = s.notifications.filter((n) => n.recommendationId && ids.has(n.recommendationId));
  return [
    { key: 'generated', n: recs.length },
    { key: 'approved', n: recs.filter((r) => r.status === 'approved' || r.status === 'modified').length },
    { key: 'sent', n: cur.filter((n) => n.sentAt).length },
    { key: 'delivered', n: cur.filter((n) => n.deliveredAt).length },
    { key: 'accepted', n: cur.filter((n) => n.status === 'accepted').length },
  ];
}

/**
 * Forecast back-test on the synthetic history: predict the previous cycle's total from its first half, compare with the actual.
 * This is a genuine measurement — but on synthetic data only, so it says nothing about real-world accuracy.
 */
export function backtest() {
  const errs: number[] = [];
  for (const c of DATA.customers) {
    const b = DATA.billing[c.id].slice(-1)[0];
    if (!b) continue;
    const u = DATA.usage[c.id].filter((d) => d.date >= b.cycleStart && d.date < b.cycleEnd);
    const len = daysBetween(b.cycleStart, b.cycleEnd); const half = Math.floor(len / 2);
    if (u.length < len - 1) continue;
    const first = u.slice(0, half); const used = first.reduce((a, d) => a + d.dataGb, 0);
    const win = first.slice(-7); let ws = 0; let vs = 0; win.forEach((d, i) => { ws += i + 1; vs += (i + 1) * d.dataGb; });
    const pred = used + (vs / ws) * (len - half);
    const actual = u.reduce((a, d) => a + d.dataGb, 0);
    if (actual > 1) errs.push(Math.abs(pred - actual) / actual);
  }
  errs.sort((a, b) => a - b);
  return { mape: errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length), n: errs.length, within10: errs.filter((e) => e <= 0.1).length / Math.max(1, errs.length) };
}
