import { baselineCostPerTicket, BASELINE, REGIONS } from '../store/reference';
import type { CustomerStatus, DemoState, RegionId, Run, Ticket, TicketStatus, TicketType } from '../store/types';

export const toCustomerStatus = (s: TicketStatus): CustomerStatus =>
  s === 'resolved' ? 'resolved' : s === 'pending_approval' || s === 'in_progress' ? 'in_progress' : 'received';

export function runTotals(run: Run) {
  return run.stages.reduce((a, s) => ({ tin: a.tin + s.tokensIn, tout: a.tout + s.tokensOut, cost: a.cost + s.cost, dur: a.dur + s.durationMs }), { tin: 0, tout: 0, cost: 0, dur: 0 });
}

export function aiStats(state: DemoState) {
  const runs = state.runs;
  const stage = (i: number) => {
    const reached = runs.filter((r) => r.stages[i].status === 'success' || r.stages[i].status === 'running' || r.stages[i].status === 'failed');
    const done = runs.filter((r) => r.stages[i].status === 'success');
    const skipped = runs.filter((r) => r.stages[i].status === 'skipped');
    const tin = done.reduce((s, r) => s + r.stages[i].tokensIn, 0);
    const tout = done.reduce((s, r) => s + r.stages[i].tokensOut, 0);
    const cost = runs.reduce((s, r) => s + r.stages[i].cost, 0);
    const dur = done.length ? done.reduce((s, r) => s + r.stages[i].durationMs, 0) / done.length : 0;
    const reasons: Record<string, number> = {};
    skipped.forEach((r) => { const k = r.stages[i].skipReason ?? 'no_reasoning'; reasons[k] = (reasons[k] ?? 0) + 1; });
    return { reached: reached.length, done: done.length, skipped: skipped.length, tin, tout, cost, avgDur: dur, reasons };
  };
  const stages = [stage(0), stage(1), stage(2)];
  const processed = runs.filter((r) => r.stages[0].status === 'success').length;
  const actual = stages.reduce((s, x) => s + x.cost, 0);
  const baseline = processed * baselineCostPerTicket;
  const tokens = stages.reduce((s, x) => s + x.tin + x.tout, 0);
  const baselineTokens = processed * (BASELINE.tokensIn + BASELINE.tokensOut);
  const failed = runs.filter((r) => r.status === 'failed').length;
  return { stages, processed, actual, baseline, savings: baseline - actual, savingsPct: baseline ? 1 - actual / baseline : 0, tokens, baselineTokens, failed, total: runs.length };
}

export function ticketKpis(state: DemoState) {
  const t = state.tickets;
  const by = (type: TicketType) => t.filter((x) => x.type === type).length;
  const resolved = t.filter((x) => x.status === 'resolved');
  const resHours = resolved.map((x) => (x.history[x.history.length - 1].at - x.createdAt) / 3600_000);
  const avgRes = resHours.length ? resHours.reduce((a, b) => a + b, 0) / resHours.length : 0;
  const processed = t.filter((x) => x.status !== 'new' && x.status !== 'processing').length;
  const tasks = state.tasks;
  const done = tasks.filter((x) => x.status === 'done').length;
  return {
    total: t.length, complaints: by('complaint'), suggestions: by('suggestion'), general: by('general'),
    resolved: resolved.length, resolutionRate: t.length ? resolved.length / t.length : 0, avgResolutionH: avgRes,
    processed, processedRate: t.length ? processed / t.length : 0,
    open: t.filter((x) => x.status !== 'resolved').length,
    pendingApproval: state.plans.filter((p) => p.status === 'pending').length,
    tasksTotal: tasks.length, tasksDone: done, taskRate: tasks.length ? done / tasks.length : 0,
    tasksInProgress: tasks.filter((x) => x.status === 'in_progress').length,
    byStatus: (['new', 'processing', 'pending_approval', 'in_progress', 'resolved'] as TicketStatus[]).map((s) => [s, t.filter((x) => x.status === s).length] as const),
  };
}

/** Counts in the last `days` days vs the previous window — used for KPI deltas. */
export function windowDelta(tickets: Ticket[], pred: (t: Ticket) => boolean, days = 7, now = Date.now()) {
  const w = days * 86400_000;
  const cur = tickets.filter((t) => pred(t) && t.createdAt > now - w).length;
  const prev = tickets.filter((t) => pred(t) && t.createdAt <= now - w && t.createdAt > now - 2 * w).length;
  return { cur, prev, delta: prev ? (cur - prev) / prev : 0 };
}

export function dailyTrend(tickets: Ticket[], days = 30, now = Date.now()) {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const base = start.getTime() - (days - 1) * 86400_000;
  const rows = Array.from({ length: days }, (_, i) => ({ day: base + i * 86400_000, complaint: 0, suggestion: 0, general: 0 }));
  for (const t of tickets) {
    const i = Math.floor((t.createdAt - base) / 86400_000);
    if (i >= 0 && i < days) rows[i][t.type]++;
  }
  return rows;
}

export type Dominance = 'complaint' | 'suggestion' | 'balanced';
export function regionStats(tickets: Ticket[]) {
  return REGIONS.map((r) => {
    const ts = tickets.filter((t) => t.region === r.id);
    const c = ts.filter((t) => t.type === 'complaint').length;
    const s = ts.filter((t) => t.type === 'suggestion').length;
    const g = ts.filter((t) => t.type === 'general').length;
    const ratio = c + s ? c / (c + s) : 0.5;
    const dominance: Dominance = ratio >= 0.6 ? 'complaint' : ratio <= 0.4 ? 'suggestion' : 'balanced';
    const open = ts.filter((t) => t.status !== 'resolved').length;
    const recent = ts.filter((t) => t.type === 'complaint' && t.createdAt > Date.now() - 3 * 86400_000).length;
    return { id: r.id as RegionId, total: ts.length, complaints: c, suggestions: s, general: g, ratio, dominance, open, recent, resolved: ts.length - open };
  });
}

export function deptPerformance(state: DemoState) {
  const depts = [...new Set(state.tasks.map((t) => t.dept))];
  return depts.map((d) => {
    const ts = state.tasks.filter((t) => t.dept === d);
    const done = ts.filter((t) => t.status === 'done').length;
    const overdue = ts.filter((t) => t.status !== 'done' && t.due < Date.now()).length;
    return { dept: d, total: ts.length, done, rate: ts.length ? done / ts.length : 0, overdue, inProgress: ts.filter((t) => t.status === 'in_progress').length };
  }).sort((a, b) => b.total - a.total);
}
