import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { ACTIONABLE, computeModel, draftFor, type Model } from '../services/engine';
import { PERSONAS } from './reference';
import { ANCHOR, customerById, D, DATA, DEFAULT_POLICY, H, HERO_ID, initialState, NOW0, STATE_VERSION } from './seed';
import type {
  Activity, Alert, AlertStatus, DataSource, DemoState, HostOperator, InboxItem, Lang, Notification, NotificationChannel, OfferOption, PipelineRun,
  PipelineStage, Policy, Recommendation, Role, Route,
} from './types';

const KEY = 'telsense.v2.state';

export type Decision = 'approved' | 'modified' | 'rejected' | 'escalated';
export interface DecisionInput {
  recId: string; decision: Decision; by: string; note?: string; option?: OfferOption; draft?: { ar: string; en: string };
  channel?: NotificationChannel; sendAt?: number | null; language?: Lang;
  /** false = approve only: the message waits in Stage 04 ("ready to send") until the employee sends or schedules it */
  dispatch?: boolean;
}

/** State slices a decision touches — captured before DECIDE so the employee can undo it (user control & freedom). */
export type DecisionSnapshot = Pick<DemoState, 'recs' | 'alerts' | 'notifications' | 'inbox'>;
export const snapshotForUndo = (s: DemoState): DecisionSnapshot => ({ recs: s.recs, alerts: s.alerts, notifications: s.notifications, inbox: s.inbox });

type Action =
  | { type: 'NAV'; route: Route }
  | { type: 'DECIDE'; input: DecisionInput; now: number }
  | { type: 'RESPOND'; notifId: string; response: 'accepted' | 'rejected'; now: number }
  | { type: 'SEND_NOW'; notifId: string; now: number }
  | { type: 'DELIVER'; notifId: string; channel: NotificationChannel; language: Lang; message: string; sendAt: number | null; now: number }
  | { type: 'RETRY'; notifId: string; now: number }
  | { type: 'UNDO_DECISION'; recId: string; customerId: string; prev: DecisionSnapshot; now: number }
  | { type: 'ALERT_STATUS'; id: string; status: AlertStatus; now: number }
  | { type: 'RUN'; customerId: string; now: number }
  | { type: 'SYNC'; id: DataSource['id']; now: number }
  | { type: 'SOURCE_TOGGLE'; id: DataSource['id']; enabled: boolean }
  | { type: 'POLICY'; patch: Partial<Policy>; now: number }
  | { type: 'HOST'; op: HostOperator }
  | { type: 'PERMISSION'; key: string; role: Role; value: boolean }
  | { type: 'READ_INBOX'; role: Role }
  | { type: 'TICK'; now: number }
  | { type: 'RESET' };

let uid = 0;
const nid = (p: string) => `${p}${(Date.now() % 1e7).toString(36)}${(uid++).toString(36)}`.toUpperCase();
const act = (s: DemoState, kind: Activity['kind'], params: Activity['params'], at: number): Activity[] => [{ id: nid('A'), at, kind, params }, ...s.activity].slice(0, 120);
const inbox = (s: DemoState, it: Omit<InboxItem, 'id' | 'read'>): InboxItem[] => [{ ...it, id: nid('I'), read: false }, ...s.inbox].slice(0, 60);

const LIVE_MS = { s1_preparation: 1500, s2_needs_analysis: 2600, s3_offer_optimization: 3300 } as const;
const LIVE_TOKENS = { s2_needs_analysis: [1800, 350], s3_offer_optimization: [2600, 520] } as const;

/* ---------- seeded decisions for the current cycle (makes reports & lists realistic) ---------- */
function seedDecisions(s: DemoState): DemoState {
  const m = computeModel(DEFAULT_POLICY);
  const recs = Object.values(m.recs).filter((r) => ACTIONABLE(r.type) && r.customerId !== HERO_ID);
  const next: DemoState = { ...s, recs: { ...s.recs }, alerts: { ...s.alerts }, notifications: [...s.notifications] };
  recs.forEach((r, i) => {
    const c = customerById[r.customerId];
    if (i % 6 === 2) {
      const at = NOW0 - (3 + (i % 5)) * H;
      next.recs[r.id] = { status: 'approved', decidedBy: r.assigneeId, decidedAt: at, outcome: i % 12 === 2 ? 'accepted' : 'none' };
      const sent = i % 3 !== 0;
      const failed = sent && i % 24 === 8;
      next.notifications.unshift({ id: `NTF-${r.id.slice(4)}`, customerId: r.customerId, recommendationId: r.id, channel: c.consent.sms ? 'sms' : 'app_push', trigger: r.recommendedTiming.action, language: c.preferredLanguage,
        message: r.notificationDraft[c.preferredLanguage], status: i % 12 === 2 ? 'accepted' : sent ? 'delivered' : 'scheduled', scheduledFor: sent ? at + H : (r.recommendedTiming.sendAt ?? ANCHOR + D + 10 * H), sentAt: sent ? at + H : null,
        deliveredAt: sent && !failed ? at + H + 30_000 : null, respondedAt: i % 12 === 2 ? at + 3 * H : null, createdAt: at, isSimulated: true,
        approvedBy: r.assigneeId, attempts: sent ? 1 : 0, ...(failed ? { status: 'failed' as const, failureReason: 'unreachable' } : {}) });
      m.alerts.filter((a) => a.recommendationId === r.id).forEach((a) => { next.alerts[a.id] = 'actioned'; });
    } else if (i % 17 === 5) {
      next.recs[r.id] = { status: 'rejected', decidedBy: r.assigneeId, decidedAt: NOW0 - 26 * H, note: 'customer_contacted_recently' };
      m.alerts.filter((a) => a.recommendationId === r.id).forEach((a) => { next.alerts[a.id] = 'dismissed'; });
    } else if (i % 29 === 9) {
      next.recs[r.id] = { status: 'escalated', decidedBy: r.assigneeId, decidedAt: NOW0 - 5 * H };
      m.alerts.filter((a) => a.recommendationId === r.id).forEach((a) => { next.alerts[a.id] = 'in_review'; });
    }
  });
  m.alerts.forEach((a, i) => { if (!next.alerts[a.id] && a.severity === 'low' && i % 4 === 0) next.alerts[a.id] = 'dismissed'; });
  next.notifications.sort((a, b) => (b.sentAt ?? b.scheduledFor ?? 0) - (a.sentAt ?? a.scheduledFor ?? 0));
  next.inbox = [
    { id: 'I-1', role: 'admin', at: NOW0, kind: 'run_done', params: { n: 240 }, target: { role: 'admin', page: 'pipelines' }, read: false },
    { id: 'I-2', role: 'admin', at: NOW0 - 40 * 60_000, kind: 'escalated', params: { id: recs.find((_, i) => i % 29 === 9)?.id ?? '' }, target: { role: 'admin', page: 'recommendations' }, read: false },
    { id: 'I-3', role: 'employee', at: NOW0 + 60_000, kind: 'rec_pending', params: { n: 0 }, target: { role: 'employee', page: 'recommendations' }, read: false },
    { id: 'I-4', role: 'employee', at: NOW0 - 2 * H, kind: 'alert_high', params: { id: HERO_ID }, target: { role: 'employee', page: 'customers', id: HERO_ID }, read: false },
  ];
  return next;
}

export function freshState(): DemoState { return seedDecisions(initialState()); }

function stageOutput(customerId: string, stage: PipelineStage['stage'], policy: Policy): { ar: string; en: string }[] {
  const m = computeModel(policy); const a = m.analyses[customerId]; const r = m.recs[customerId];
  if (stage === 's1_preparation') return [
    { ar: `توحيد الملف: ${DATA.customers.find((c) => c.id === customerId)!.historyDays} يوماً من الاستخدام، ${DATA.billing[customerId].length} دورات فوترة، ${DATA.feedback[customerId].length} ملاحظات`, en: `Unified profile: ${DATA.customers.find((c) => c.id === customerId)!.historyDays} days of usage, ${DATA.billing[customerId].length} billing cycles, ${DATA.feedback[customerId].length} feedback items` },
    { ar: `اكتمال البيانات ${customerById[customerId].dataQuality.completenessPct}% — استخدام التطبيقات: محاكاة`, en: `Data completeness ${customerById[customerId].dataQuality.completenessPct}% — application usage: simulated` },
  ];
  if (stage === 's2_needs_analysis') return [a.explanation, ...a.reasons.slice(0, 2)];
  return [r.option.summary, ...r.reasons.slice(0, 1)];
}

function tick(s: DemoState, now: number): DemoState {
  let next = s;
  // live pipeline runs
  for (const run of s.runs) {
    if (run.status !== 'running' && run.status !== 'queued') continue;
    const idx = run.stages.findIndex((x) => x.status === 'running' || x.status === 'queued');
    if (idx < 0) continue;
    const st = run.stages[idx];
    const upd = (fn: (r: PipelineRun) => PipelineRun) => { next = { ...next, runs: next.runs.map((r) => (r.id === run.id ? fn(r) : r)) }; };
    if (st.status === 'queued') {
      if (idx === 0 && now - run.startedAt < 600) continue;
      upd((r) => ({ ...r, status: 'running', stages: r.stages.map((x, i) => (i === idx ? { ...x, status: 'running', startedAt: now, plannedMs: LIVE_MS[x.stage] } : x)) }));
    } else if (st.startedAt && now - st.startedAt >= (st.plannedMs ?? 0)) {
      const tk = st.stage === 's1_preparation' ? undefined : LIVE_TOKENS[st.stage];
      const finished: PipelineStage = { ...st, status: 'success', durationMs: st.plannedMs ?? 0, tokensIn: tk?.[0], tokensOut: tk?.[1], output: stageOutput(run.customerId!, st.stage, s.policy) };
      const last = idx === run.stages.length - 1;
      upd((r) => ({ ...r, status: last ? 'success' : 'running', finishedAt: last ? now : undefined, stages: r.stages.map((x, i) => (i === idx ? finished : x)) }));
      if (last) {
        next = { ...next, activity: act(next, 'run_completed', { id: run.id, customer: run.customerId! }, now), inbox: inbox(next, { role: 'admin', at: now, kind: 'run_done', params: { n: 1, id: run.customerId! }, target: { role: 'admin', page: 'customers', id: run.customerId! } }) };
      }
    }
  }
  // source syncs
  if (s.sources.some((x) => x.status === 'syncing')) {
    const done = s.sources.filter((x) => x.status === 'syncing' && now - x.lastSync > 2600);
    if (done.length) {
      next = { ...next, sources: next.sources.map((x) => (done.find((d) => d.id === x.id) ? { ...x, status: 'connected', lastSync: now, qualityPct: x.id === 'calls' ? Math.max(x.qualityPct, 88) : x.qualityPct } : x)) };
      done.forEach((d) => { next = { ...next, activity: act(next, 'source_synced', { source: d.id }, now) }; });
    }
  }
  // simulated delivery lifecycle for session notifications
  let changed = false;
  const notifs = next.notifications.map((n) => {
    if (!n.id.startsWith('NTF-S') && !((n.attempts ?? 0) > 1)) return n;
    if (n.status === 'scheduled' && n.scheduledFor !== null && n.scheduledFor <= now) { changed = true; return { ...n, status: 'sent' as const, sentAt: now }; }
    if (n.status === 'sent' && n.sentAt && now - n.sentAt > 1800) { changed = true; return { ...n, status: 'delivered' as const, deliveredAt: now }; }
    return n;
  });
  if (changed) {
    const before = new Map(next.notifications.map((n) => [n.id, n.status]));
    notifs.forEach((n) => {
      if (before.get(n.id) !== n.status) next = { ...next, activity: act(next, n.status === 'sent' ? 'notif_sent' : 'notif_delivered', { id: n.id, customer: n.customerId }, now) };
    });
    next = { ...next, notifications: notifs };
  }
  return next;
}

function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'NAV': return { ...s, route: a.route, seen: a.route.page === 'customers' && a.route.id ? { customer: a.route.id } : s.seen };
    case 'TICK': return tick(s, a.now);
    case 'DECIDE': {
      const { input, now } = a;
      const m = computeModel(s.policy);
      const base = m.recs[Object.keys(m.recs).find((k) => m.recs[k].id === input.recId)!];
      if (!base) return s;
      const c = customerById[base.customerId];
      const status = input.decision;
      const option = input.option ?? s.recs[base.id]?.option ?? base.option;
      const draft = input.draft ?? (input.option ? draftFor(input.option, m.analyses[c.id].forecast.depletionDate) : s.recs[base.id]?.notificationDraft ?? base.notificationDraft);
      let next: DemoState = { ...s, recs: { ...s.recs, [base.id]: { ...s.recs[base.id], status, decidedBy: input.by, decidedAt: now, note: input.note, option, type: option.type, notificationDraft: draft } } };
      const linked = m.alerts.filter((al) => al.recommendationId === base.id);
      const alertStatus: AlertStatus = status === 'rejected' ? 'dismissed' : status === 'escalated' ? 'in_review' : 'actioned';
      next.alerts = { ...next.alerts }; linked.forEach((al) => { next.alerts[al.id] = alertStatus; });
      next.activity = act(next, status === 'approved' ? 'rec_approved' : status === 'modified' ? 'rec_modified' : status === 'rejected' ? 'rec_rejected' : 'rec_escalated', { id: base.id, customer: c.id, by: input.by }, now);
      if (status === 'escalated') next.inbox = inbox(next, { role: 'admin', at: now, kind: 'escalated', params: { id: base.id }, target: { role: 'admin', page: 'recommendations', id: base.id } });
      if ((status === 'approved' || status === 'modified') && ACTIONABLE(option.type)) {
        const lang = input.language ?? c.preferredLanguage;
        const sendAt = input.sendAt === undefined ? base.recommendedTiming.sendAt : input.sendAt;
        const hold = input.dispatch === false;
        const immediate = !hold && (sendAt === null || sendAt <= now);
        const n: Notification = {
          id: `NTF-S${base.id.slice(4)}${(uid++).toString(36).toUpperCase()}`, customerId: c.id, recommendationId: base.id, channel: input.channel ?? (c.consent.sms ? 'sms' : 'app_push'),
          trigger: immediate || hold ? 'employee_reviewed' : base.recommendedTiming.action, language: lang, message: draft[lang], status: hold ? 'approved' : immediate ? 'sent' : 'scheduled',
          scheduledFor: hold ? null : immediate ? now : sendAt, sentAt: immediate ? now : null, deliveredAt: null, respondedAt: null, createdAt: now, isSimulated: true,
          approvedBy: input.by, attempts: immediate ? 1 : 0,
        };
        next.notifications = [n, ...next.notifications.filter((x) => !(x.recommendationId === base.id && x.id.startsWith('NTF-S') && (x.status === 'scheduled' || x.status === 'pending' || x.status === 'approved')))];
        next.activity = act(next, hold ? 'notif_prepared' : immediate ? 'notif_sent' : 'notif_scheduled', { id: n.id, customer: c.id }, now);
      }
      return next;
    }
    case 'SEND_NOW': {
      return { ...s, notifications: s.notifications.map((n) => (n.id === a.notifId && (n.status === 'scheduled' || n.status === 'pending' || n.status === 'approved') ? { ...n, status: 'sent', sentAt: a.now, scheduledFor: a.now, attempts: (n.attempts ?? 0) + 1 } : n)), activity: act(s, 'notif_sent', { id: a.notifId }, a.now) };
    }
    case 'DELIVER': {
      const n = s.notifications.find((x) => x.id === a.notifId);
      if (!n || (n.status !== 'approved' && n.status !== 'scheduled' && n.status !== 'pending')) return s;
      const immediate = a.sendAt === null || a.sendAt <= a.now;
      const upd: Notification = { ...n, channel: a.channel, language: a.language, message: a.message, status: immediate ? 'sent' : 'scheduled', scheduledFor: immediate ? a.now : a.sendAt,
        sentAt: immediate ? a.now : null, trigger: immediate ? 'employee_reviewed' : n.trigger === 'employee_reviewed' ? 'scheduled' : n.trigger, attempts: (n.attempts ?? 0) + (immediate ? 1 : 0) };
      return { ...s, notifications: s.notifications.map((x) => (x.id === n.id ? upd : x)), activity: act(s, immediate ? 'notif_sent' : 'notif_scheduled', { id: n.id, customer: n.customerId }, a.now) };
    }
    case 'RETRY': {
      const n = s.notifications.find((x) => x.id === a.notifId);
      if (!n || n.status !== 'failed') return s;
      return { ...s, notifications: s.notifications.map((x) => (x.id === n.id ? { ...x, status: 'sent' as const, sentAt: a.now, failureReason: undefined, attempts: (x.attempts ?? 1) + 1 } : x)), activity: act(s, 'notif_retried', { id: n.id, customer: n.customerId }, a.now) };
    }
    case 'UNDO_DECISION': {
      const { prev } = a;
      return { ...s, recs: prev.recs, alerts: prev.alerts, notifications: prev.notifications, inbox: prev.inbox, activity: act(s, 'rec_undone', { id: a.recId, customer: a.customerId }, a.now) };
    }
    case 'RESPOND': {
      const n = s.notifications.find((x) => x.id === a.notifId);
      if (!n) return s;
      let next: DemoState = { ...s, notifications: s.notifications.map((x) => (x.id === a.notifId ? { ...x, status: a.response, respondedAt: a.now, deliveredAt: x.deliveredAt ?? a.now } : x)) };
      if (n.recommendationId && !n.recommendationId.startsWith('REC-H')) next.recs = { ...next.recs, [n.recommendationId]: { ...next.recs[n.recommendationId], outcome: a.response } };
      next.activity = act(next, a.response === 'accepted' ? 'notif_accepted' : 'notif_declined', { id: n.id, customer: n.customerId }, a.now);
      if (a.response === 'accepted') next.inbox = inbox(next, { role: 'admin', at: a.now, kind: 'notif_accepted', params: { id: n.customerId }, target: { role: 'admin', page: 'customers', id: n.customerId } });
      return next;
    }
    case 'ALERT_STATUS': return { ...s, alerts: { ...s.alerts, [a.id]: a.status }, activity: act(s, 'alert_status', { id: a.id, status: a.status }, a.now) };
    case 'RUN': {
      const run: PipelineRun = {
        id: `RUN-L${(Date.now() % 1e5).toString().padStart(5, '0')}`, customerId: a.customerId, scope: 'customer', status: 'queued', trigger: 'manual', startedAt: a.now, isSimulated: true,
        stages: (['s1_preparation', 's2_needs_analysis', 's3_offer_optimization'] as const).map((stage) => ({ stage, status: 'queued', model: stage === 's1_preparation' ? null : 'TBD', durationMs: 0 })),
      };
      return { ...s, runs: [run, ...s.runs].slice(0, 40), activity: act(s, 'run_started', { id: run.id, customer: a.customerId }, a.now) };
    }
    case 'SYNC': return { ...s, sources: s.sources.map((x) => (x.id === a.id ? { ...x, status: 'syncing', lastSync: a.now } : x)) };
    case 'SOURCE_TOGGLE': return { ...s, sources: s.sources.map((x) => (x.id === a.id ? { ...x, enabled: a.enabled, status: a.enabled ? 'connected' : 'paused' } : x)) };
    case 'POLICY': return { ...s, policy: { ...s.policy, ...a.patch }, activity: act(s, 'policy_changed', {}, a.now) };
    case 'HOST': return { ...s, hostOperator: a.op };
    case 'PERMISSION': return { ...s, permissions: { ...s.permissions, [a.key]: { ...s.permissions[a.key], [a.role]: a.value } } };
    case 'READ_INBOX': return { ...s, inbox: s.inbox.map((n) => (n.role === a.role ? { ...n, read: true } : n)) };
    case 'RESET': return { ...freshState(), route: { role: s.route.role, page: s.route.role === 'admin' ? 'overview' : 'home' } };
    default: return s;
  }
}

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw) as DemoState; if (p.version === STATE_VERSION) return p; }
  } catch { /* ignore */ }
  return freshState();
}

export function parseHash(): Route | null {
  const m = window.location.hash.match(/^#\/(admin|employee)\/([a-z-]+)(?:\/([A-Za-z0-9-]+))?(?:\/([a-z-]+))?/);
  return m ? { role: m[1] as Role, page: m[2], id: m[3], tab: m[4] } : null;
}

/* ---------- merged view model ---------- */
export interface View extends Model {
  recList: Recommendation[];
  alertList: Alert[];
  recByCustomer: Record<string, Recommendation>;
  /** the untouched TelSense AI recommendation per customer — kept for comparison and auditability */
  aiRecs: Record<string, Recommendation>;
}

function buildView(m: Model, s: DemoState): View {
  const recByCustomer: Record<string, Recommendation> = {};
  const recList: Recommendation[] = [];
  for (const cid of Object.keys(m.recs)) {
    const base = m.recs[cid]; const o = s.recs[base.id];
    const r = o ? { ...base, ...o, type: o.type ?? base.type, option: o.option ?? base.option, notificationDraft: o.notificationDraft ?? base.notificationDraft } : base;
    recByCustomer[cid] = r; recList.push(r);
  }
  const alertList = m.alerts.map((a) => (s.alerts[a.id] ? { ...a, status: s.alerts[a.id] } : a));
  return { ...m, aiRecs: m.recs, recs: recByCustomer, recByCustomer, recList, alertList };
}

interface Ctx {
  state: DemoState; view: View; dispatch: (a: Action) => void; nav: (r: Partial<Route> & { page: string }) => void; reset: () => void;
  me: { id: string; role: Role };
  can: (perm: string) => boolean;
}
const DemoCtx = createContext<Ctx | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const ref = useRef(state); ref.current = state;

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ } }, [state]);

  const busy = state.runs.some((r) => r.status === 'running' || r.status === 'queued') || state.sources.some((x) => x.status === 'syncing')
    || state.notifications.some((n) => (n.id.startsWith('NTF-S') || (n.attempts ?? 0) > 1) && (n.status === 'sent' || (n.status === 'scheduled' && (n.scheduledFor ?? Infinity) - Date.now() < 3600_000)));
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 400);
    return () => clearInterval(id);
  }, [busy]);

  const nav = useCallback((r: Partial<Route> & { page: string }) => {
    const cur = ref.current.route;
    const route: Route = { role: r.role ?? cur.role, page: r.page, id: r.id, tab: r.tab };
    const hash = `#/${route.role}/${route.page}${route.id ? `/${route.id}` : ''}${route.tab ? `/${route.tab}` : ''}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    const samePage = cur.page === route.page && cur.id === route.id && cur.role === route.role;
    dispatch({ type: 'NAV', route });
    if (!samePage) window.scrollTo({ top: 0 });
  }, []);
  // RESET lands on the role's home page — keep the address bar in sync so back/forward and deep links stay truthful
  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    const role = ref.current.route.role;
    const hash = `#/${role}/${role === 'admin' ? 'overview' : 'home'}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    dispatch({ type: 'RESET' });
  }, []);

  const view = useMemo(() => buildView(computeModel(state.policy), state), [state]);
  const me = useMemo(() => ({ id: state.route.role === 'admin' ? PERSONAS.admin.id : PERSONAS.employee.id, role: state.route.role }), [state.route.role]);
  const can = useCallback((perm: string) => !!state.permissions[perm]?.[state.route.role], [state.permissions, state.route.role]);
  const value = useMemo(() => ({ state, view, dispatch, nav, reset, me, can }), [state, view, nav, reset, me, can]);
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>;
}

export function useDemo() {
  const c = useContext(DemoCtx);
  if (!c) throw new Error('DemoProvider missing');
  return c;
}

export { ANCHOR, D, H, HERO_ID, NOW0 };
