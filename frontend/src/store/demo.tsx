import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { CATEGORIES, MODELS, S3_CLUSTER_THRESHOLD, stageCost } from './reference';
import { createSeed, DEMO_PLAN, DEMO_TICKET, STATE_VERSION, summaryFor } from './seed';
import type {
  Activity, CategoryId, DemoState, DeptId, Notification, Plan, PlanAction, Priority, RegionId, Role, Route, Run,
  StageRun, Task, TaskStatus, Text, Ticket, TicketStatus, TicketType, L10n, DataSource,
} from './types';

const KEY = 'telsense.demo.state';
const H = 3600_000;
const D = 24 * H;

export interface SubmitForm {
  type: TicketType; category: CategoryId; region: RegionId; district: Text; title: Text; body: Text; sample?: boolean;
}
export interface Assignment { actionId: string; dept: DeptId; assigneeId: string; dueInD: number }

type Action =
  | { type: 'NAV'; route: Route }
  | { type: 'SUBMIT'; form: SubmitForm; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'RETRY_RUN'; runId: string; now: number }
  | { type: 'APPROVE_PLAN'; planId: string; actions?: PlanAction[]; now: number }
  | { type: 'REJECT_PLAN'; planId: string; reason: string; now: number }
  | { type: 'ASSIGN_TASKS'; planId: string; assignments: Assignment[]; now: number }
  | { type: 'UPDATE_TASK'; taskId: string; status?: TaskStatus; progress?: number; note?: string; by: string; now: number }
  | { type: 'COMPLETE_TASK'; taskId: string; resolution: Text; by: string; now: number }
  | { type: 'READ_NOTIFS'; role: Role }
  | { type: 'READ_NOTIF'; id: string }
  | { type: 'SOURCE'; id: DataSource['id']; patch: Partial<DataSource> }
  | { type: 'PERMISSION'; key: string; role: Role; value: boolean }
  | { type: 'FAST_FORWARD'; runId: string; now: number }
  | { type: 'RESET'; now: number };

/* simulated stage timings for live runs (ms) and token usage for the demo ticket */
const LIVE_MS = { s1: 2300, s2: 3100, s3: 5200 } as const;
const QUEUE_MS = 1400;
const LIVE_TOKENS = { s1: [1186, 242], s2: [2310, 418], s3: [13870, 2640] } as const;

let uid = 0;
const nid = (p: string) => `${p}${Date.now().toString(36)}${(uid++).toString(36)}`;

function act(s: DemoState, kind: Activity['kind'], params: Activity['params'], at: number): Activity[] {
  return [{ id: nid('A'), at, kind, params }, ...s.activity].slice(0, 80);
}
function notify(s: DemoState, n: Omit<Notification, 'id' | 'read'>): Notification[] {
  return [{ ...n, id: nid('N'), read: false }, ...s.notifications].slice(0, 60);
}
function setTickets(s: DemoState, ids: string[], status: TicketStatus, at: number, note?: Text, extra?: Partial<Ticket>): Ticket[] {
  const set = new Set(ids);
  return s.tickets.map((t) => set.has(t.id) && t.status !== status
    ? { ...t, ...extra, status, updatedAt: at, history: [...t.history, { at, status, note }] }
    : set.has(t.id) && extra ? { ...t, ...extra } : t);
}

function finishStage(st: StageRun, now: number): StageRun {
  const [tin, tout] = LIVE_TOKENS[st.stage];
  return { ...st, status: 'success', tokensIn: tin, tokensOut: tout, cost: stageCost(st.stage, tin, tout), durationMs: st.plannedMs ?? 0, startedAt: st.startedAt ?? now };
}
function startStage(st: StageRun, now: number): StageRun {
  return { ...st, status: 'running', startedAt: now, plannedMs: LIVE_MS[st.stage] };
}

/** advances live runs; returns the same object when nothing changed */
function tick(s: DemoState, now: number): DemoState {
  let changed = false;
  let next = s;
  for (const run of s.runs) {
    if (run.status !== 'running') continue;
    const idx = run.stages.findIndex((x) => x.status === 'running' || x.status === 'queued');
    if (idx < 0) continue;
    const st = run.stages[idx];
    if (st.status === 'queued') {
      if (idx === 0 && now - run.createdAt < QUEUE_MS) continue;
      changed = true;
      next = applyRun(next, run.id, (r) => ({ ...r, stages: r.stages.map((x, i) => (i === idx ? startStage(x, now) : x)) }));
      if (idx === 0) {
        next = { ...next, tickets: setTickets(next, [run.ticketId], 'processing', now) };
        next = { ...next, activity: act(next, 'run_started', { id: run.id, ticket: run.ticketId }, now) };
      }
      continue;
    }
    if (now - (st.startedAt ?? now) < (st.plannedMs ?? 0)) continue;
    changed = true;
    next = completeStage(next, run.id, idx, now);
  }
  return changed ? next : s;
}

function applyRun(s: DemoState, runId: string, fn: (r: Run) => Run): DemoState {
  return { ...s, runs: s.runs.map((r) => (r.id === runId ? fn(r) : r)) };
}

function completeStage(s: DemoState, runId: string, idx: number, now: number): DemoState {
  let next = applyRun(s, runId, (r) => ({ ...r, stages: r.stages.map((x, i) => (i === idx ? finishStage(x, now) : x)) }));
  const run = next.runs.find((r) => r.id === runId)!;
  const ticket = next.tickets.find((t) => t.id === run.ticketId)!;

  if (idx === 0) {
    // S1 → extracted entities, PII masked. Gate A: valid & not a duplicate → S2
    next = { ...next, tickets: next.tickets.map((t) => t.id === ticket.id ? { ...t, entities: [
      { label: { ar: 'الموقع', en: 'Location' }, value: t.district },
      { label: { ar: 'الخدمة', en: 'Service' }, value: CATEGORIES[t.category].name },
      { label: { ar: 'المدة', en: 'Duration' }, value: { ar: 'منذ ٣ أيام', en: 'For 3 days' } },
      { label: { ar: 'التوقيت', en: 'Timing' }, value: { ar: 'مساءً (وقت الذروة)', en: 'Evenings (peak hours)' } },
      { label: { ar: 'نوع الشبكة', en: 'Network' }, value: '5G' },
      { label: { ar: 'بيانات شخصية', en: 'Personal data' }, value: { ar: 'تم إخفاء رقم الجوال', en: 'Phone number masked' } },
    ] } : t) };
    return applyRun(next, runId, (r) => ({ ...r, stages: r.stages.map((x, i) => (i === 1 ? startStage(x, now) : x)) }));
  }

  if (idx === 1) {
    // S2 → category, priority, cluster. Gate B decides if S3 is needed.
    const cluster = next.clusters.find((c) => c.region === ticket.region && c.category === ticket.category && c.id === 'CL-RUH-0412');
    const existingPlan = cluster && next.plans.find((p) => p.clusterId === cluster.id);
    const size = cluster ? cluster.ticketIds.length + (cluster.ticketIds.includes(ticket.id) ? 0 : 1) : 1;
    const priority: Priority = ticket.type === 'complaint' ? (cluster ? 'high' : 'medium') : 'low';
    const needsS3 = !!cluster && !existingPlan && size >= S3_CLUSTER_THRESHOLD;
    next = { ...next,
      clusters: cluster && !cluster.ticketIds.includes(ticket.id) ? next.clusters.map((c) => (c.id === cluster.id ? { ...c, ticketIds: [...c.ticketIds, ticket.id] } : c)) : next.clusters,
      tickets: next.tickets.map((t) => t.id === ticket.id ? { ...t, priority, clusterId: cluster?.id, sentiment: t.type === 'complaint' ? 'negative' : t.type === 'suggestion' ? 'positive' : 'neutral', aiSummary: summaryFor(t.category, t.type) } : t),
    };
    next = applyRun(next, runId, (r) => ({ ...r, gate: { clusterSize: cluster ? size : undefined, threshold: S3_CLUSTER_THRESHOLD, confidence: 0.91, priority },
      stages: r.stages.map((x, i) => i !== 2 ? x : needsS3 ? startStage(x, now)
        : { ...x, status: 'skipped', skipReason: existingPlan ? 'existing_plan' : 'no_reasoning', tokensIn: 0, tokensOut: 0, cost: 0, durationMs: 0 }),
      status: needsS3 ? 'running' : 'success' }));
    if (!needsS3) {
      if (existingPlan) {
        next = { ...next, plans: next.plans.map((p) => p.id === existingPlan.id ? { ...p, ticketIds: [...p.ticketIds, ticket.id] } : p) };
        const st: TicketStatus = existingPlan.status === 'pending' ? 'pending_approval' : 'in_progress';
        next = { ...next, tickets: setTickets(next, [ticket.id], st, now, undefined, { planId: existingPlan.id }) };
      } else {
        next = { ...next, tickets: setTickets(next, [ticket.id], 'in_progress', now, { ar: 'تم توجيهها إلى القسم المختص', en: 'Routed to the responsible department' }) };
      }
      next = { ...next, activity: act(next, 'run_completed', { id: runId, ticket: ticket.id }, now) };
    }
    return next;
  }

  // S3 → action plan
  const cluster = next.clusters.find((c) => c.id === ticket.clusterId)!;
  const planId = `PL-${next.counters.plan}`;
  const plan: Plan = {
    id: planId, clusterId: cluster.id, ticketIds: [...cluster.ticketIds], title: DEMO_PLAN.title, summary: DEMO_PLAN.summary,
    rootCauses: DEMO_PLAN.rootCauses, evidence: DEMO_PLAN.evidence,
    actions: DEMO_PLAN.actions.map(({ assignee: _a, ...a }) => a), confidence: DEMO_PLAN.confidence, status: 'pending',
    createdAt: now, region: ticket.region, runId, tasksAssigned: false, isDemo: true,
  };
  next = applyRun(next, runId, (r) => ({ ...r, status: 'success' }));
  next = {
    ...next,
    plans: [plan, ...next.plans],
    counters: { ...next.counters, plan: next.counters.plan + 1 },
    demo: { ...next.demo, planId },
    tickets: setTickets(next, cluster.ticketIds, 'pending_approval', now, undefined, { planId }),
  };
  next = { ...next, activity: act(next, 'plan_generated', { id: planId }, now) };
  next = { ...next, notifications: notify(next, { at: now, role: 'admin', kind: 'plan_pending', params: { id: planId }, target: { role: 'admin', page: 'plans', id: planId } }) };
  return next;
}

function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'NAV':
      return { ...s, route: a.route };
    case 'TICK':
      return tick(s, a.now);
    case 'RESET':
      return createSeed(a.now);
    case 'FAST_FORWARD': {
      // completes a live run immediately (used by the guided tour's "skip ahead")
      let next = s;
      for (let guard = 0; guard < 8; guard++) {
        const run = next.runs.find((r) => r.id === a.runId);
        if (!run || run.status !== 'running') break;
        const idx = run.stages.findIndex((x) => x.status === 'running' || x.status === 'queued');
        if (idx < 0) break;
        if (run.stages[idx].status === 'queued') {
          next = applyRun(next, run.id, (r) => ({ ...r, stages: r.stages.map((x, i) => (i === idx ? startStage(x, a.now) : x)) }));
          if (idx === 0) next = { ...next, tickets: setTickets(next, [run.ticketId], 'processing', a.now) };
        }
        next = completeStage(next, run.id, idx, a.now);
      }
      return next;
    }
    case 'SUBMIT': {
      const id = `TS-${s.counters.ticket}`;
      const runId = `RUN-${s.counters.run}`;
      const f = a.form;
      const stage = (st: 's1' | 's2' | 's3'): StageRun => ({ stage: st, model: MODELS[st].name, status: 'queued', tokensIn: 0, tokensOut: 0, cost: 0, durationMs: 0 });
      const run: Run = { id: runId, ticketId: id, createdAt: a.now, stages: [stage('s1'), stage('s2'), stage('s3')], status: 'running' };
      const t: Ticket = {
        id, type: f.type, priority: f.type === 'complaint' ? 'medium' : 'low', source: 'customer_portal', region: f.region,
        district: typeof f.district === 'string' ? { ar: f.district, en: f.district } : f.district,
        status: 'new', createdAt: a.now, updatedAt: a.now, customerId: 'c-abdulrahman',
        customerName: { ar: 'عبدالرحمن السالم', en: 'Abdulrahman Alsalem' }, phone: '05•• ••• 4821',
        title: f.title, body: f.body, sentiment: f.type === 'complaint' ? 'negative' : 'neutral', category: f.category, runId,
        aiSummary: { ar: 'بانتظار التحليل…', en: 'Awaiting analysis…' }, entities: [], history: [{ at: a.now, status: 'new' }], isDemo: true,
      };
      let next: DemoState = { ...s, tickets: [...s.tickets, t], runs: [...s.runs, run],
        counters: { ...s.counters, ticket: s.counters.ticket + 1, run: s.counters.run + 1 },
        demo: f.sample || !s.demo.ticketId ? { ...s.demo, ticketId: id } : s.demo };
      next = { ...next, activity: act(next, 'ticket_submitted', { id, region: f.region }, a.now) };
      return next;
    }
    case 'RETRY_RUN': {
      let next = applyRun(s, a.runId, (r) => ({ ...r, status: 'running', retried: true,
        stages: r.stages.map((x) => x.status === 'failed' ? { ...x, status: 'running', startedAt: a.now, plannedMs: LIVE_MS[x.stage], error: undefined } : x) }));
      // a retried legacy run finishes S2 and routes normally (no S3)
      next = applyRun(next, a.runId, (r) => ({ ...r, stages: r.stages.map((x) => x.stage === 's3' && x.status === 'queued' ? { ...x, status: 'queued' } : x) }));
      return next;
    }
    case 'APPROVE_PLAN': {
      const modified = !!a.actions;
      let next: DemoState = { ...s, plans: s.plans.map((p) => p.id === a.planId ? { ...p, status: modified ? 'modified' : 'approved', decidedAt: a.now, actions: a.actions ?? p.actions } : p) };
      next = { ...next, activity: act(next, modified ? 'plan_modified' : 'plan_approved', { id: a.planId }, a.now) };
      next = { ...next, notifications: next.notifications.map((n) => (n.params.id === a.planId && n.kind === 'plan_pending' ? { ...n, read: true } : n)) };
      return next;
    }
    case 'REJECT_PLAN': {
      const plan = s.plans.find((p) => p.id === a.planId)!;
      let next: DemoState = { ...s, plans: s.plans.map((p) => (p.id === a.planId ? { ...p, status: 'rejected', decidedAt: a.now, rejectReason: a.reason } : p)) };
      next = { ...next, tickets: setTickets(next, plan.ticketIds, 'in_progress', a.now, { ar: 'تمت معالجتها ضمن المسار الاعتيادي', en: 'Handled through the standard process' }) };
      next = { ...next, activity: act(next, 'plan_rejected', { id: a.planId }, a.now) };
      return next;
    }
    case 'ASSIGN_TASKS': {
      const plan = s.plans.find((p) => p.id === a.planId)!;
      let n = s.counters.task;
      const newTasks: Task[] = a.assignments.map((as, i) => {
        const action = plan.actions.find((x) => x.id === as.actionId)!;
        return {
          id: `TK-${n++}`, planId: plan.id, ticketIds: plan.ticketIds, title: action.text, description: plan.summary, dept: as.dept,
          assigneeId: as.assigneeId, priority: action.priority, status: 'todo', progress: 0, createdAt: a.now, updatedAt: a.now,
          due: a.now + as.dueInD * D, notes: [], resolvesTickets: i === 0, isDemo: plan.isDemo,
        };
      });
      let next: DemoState = { ...s, tasks: [...newTasks, ...s.tasks], counters: { ...s.counters, task: n },
        plans: s.plans.map((p) => (p.id === plan.id ? { ...p, tasksAssigned: true } : p)) };
      const depts = [...new Set(newTasks.map((t) => t.dept))].join(',');
      next = { ...next, tickets: setTickets(next, plan.ticketIds, 'in_progress', a.now, { ar: 'أُسندت المهام للأقسام المختصة', en: 'Tasks assigned to the responsible departments' }) };
      next = { ...next, activity: act(next, 'tasks_assigned', { id: plan.id, count: newTasks.length, depts }, a.now) };
      for (const t of newTasks.filter((x) => x.assigneeId === 'e-faisal')) {
        next = { ...next, notifications: notify(next, { at: a.now, role: 'employee', kind: 'task_assigned', params: { id: t.id }, target: { role: 'employee', page: 'tasks', id: t.id } }) };
      }
      if (plan.ticketIds.includes(s.demo.ticketId ?? '')) {
        next = { ...next, notifications: notify(next, { at: a.now, role: 'customer', kind: 'status_update', params: { id: s.demo.ticketId! }, target: { role: 'customer', page: 'ticket', id: s.demo.ticketId } }) };
      }
      return next;
    }
    case 'UPDATE_TASK': {
      const task = s.tasks.find((t) => t.id === a.taskId)!;
      const status = a.status ?? task.status;
      const progress = a.progress ?? (status === 'in_progress' && task.progress < 10 ? 10 : status === 'done' ? 100 : task.progress);
      const notes = a.note ? [...task.notes, { at: a.now, by: a.by, text: a.note }] : task.notes;
      let next: DemoState = { ...s, tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, status, progress, notes, updatedAt: a.now } : t)) };
      if (a.status === 'in_progress' && task.status === 'todo') next = { ...next, activity: act(next, 'task_started', { id: task.id }, a.now) };
      return next;
    }
    case 'COMPLETE_TASK': {
      const task = s.tasks.find((t) => t.id === a.taskId)!;
      let next: DemoState = { ...s, tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, status: 'done', progress: 100, resolution: a.resolution, updatedAt: a.now,
        notes: [...t.notes, { at: a.now, by: a.by, text: a.resolution }] } : t)) };
      next = { ...next, activity: act(next, 'task_done', { id: task.id }, a.now) };
      if (task.resolvesTickets) {
        const open = task.ticketIds.filter((id) => next.tickets.find((t) => t.id === id)?.status !== 'resolved');
        next = { ...next, tickets: setTickets(next, open, 'resolved', a.now, a.resolution, { resolution: a.resolution }) };
        next = { ...next, activity: act(next, 'ticket_resolved', { count: open.length, plan: task.planId ?? '' }, a.now) };
        if (open.includes(s.demo.ticketId ?? '')) {
          next = { ...next, notifications: notify(next, { at: a.now, role: 'customer', kind: 'ticket_resolved', params: { id: s.demo.ticketId! }, target: { role: 'customer', page: 'ticket', id: s.demo.ticketId } }) };
        }
        next = { ...next, notifications: notify(next, { at: a.now, role: 'admin', kind: 'ticket_resolved', params: { id: task.planId ?? task.id, count: open.length }, target: { role: 'admin', page: 'plans', id: task.planId } }) };
      }
      return next;
    }
    case 'READ_NOTIFS':
      return { ...s, notifications: s.notifications.map((n) => (n.role === a.role ? { ...n, read: true } : n)) };
    case 'READ_NOTIF':
      return { ...s, notifications: s.notifications.map((n) => (n.id === a.id ? { ...n, read: true } : n)) };
    case 'SOURCE': {
      let next: DemoState = { ...s, sources: s.sources.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
      if (a.patch.status === 'connected' && a.patch.lastSync) next = { ...next, activity: act(next, 'source_synced', { id: a.id }, a.patch.lastSync) };
      return next;
    }
    case 'PERMISSION':
      return { ...s, permissions: { ...s.permissions, [a.key]: { ...s.permissions[a.key], [a.role]: a.value } } };
  }
}

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as DemoState;
      if (s.version === STATE_VERSION) return s;
    }
  } catch { /* ignore */ }
  return createSeed();
}

interface Ctx {
  state: DemoState;
  dispatch: (a: Action) => void;
  nav: (route: Partial<Route> & { page: string }) => void;
  submit: (form: SubmitForm) => string;
  reset: () => void;
}
const DemoCtx = createContext<Ctx | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const ref = useRef(state);
  ref.current = state;

  // persist (debounced)
  useEffect(() => {
    const id = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(state)), 250);
    return () => clearTimeout(id);
  }, [state]);

  // live pipeline simulation clock
  const running = state.runs.some((r) => r.status === 'running' && r.stages.some((x) => x.status === 'running' || x.status === 'queued'));
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 200);
    return () => clearInterval(id);
  }, [running]);

  // keep the URL hash in sync so the browser back button and reloads work
  useEffect(() => {
    const r = state.route;
    const h = `#/${r.role}/${r.page}${r.id ? `/${r.id}` : ''}`;
    if (location.hash !== h) history.replaceState(null, '', h);
  }, [state.route]);

  const nav = useCallback((route: Partial<Route> & { page: string }) => {
    dispatch({ type: 'NAV', route: { role: route.role ?? ref.current.route.role, page: route.page, id: route.id } });
    document.getElementById('main')?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0 });
  }, []);
  const submit = useCallback((form: SubmitForm) => {
    const id = `TS-${ref.current.counters.ticket}`;
    dispatch({ type: 'SUBMIT', form, now: Date.now() });
    return id;
  }, []);
  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    dispatch({ type: 'RESET', now: Date.now() });
  }, []);

  const value = useMemo(() => ({ state, dispatch, nav, submit, reset }), [state, nav, submit, reset]);
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>;
}

export function useDemo() {
  const c = useContext(DemoCtx);
  if (!c) throw new Error('DemoProvider missing');
  return c;
}

export function parseHash(): Route | null {
  const m = location.hash.match(/^#\/(admin|employee|customer)\/([\w-]+)(?:\/([\w-]+))?/);
  return m ? { role: m[1] as Role, page: m[2], id: m[3] } : null;
}

export { DEMO_TICKET, DEMO_PLAN };
export type { L10n };
