import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, CircleCheck, Compass, Sparkles, Wand2, X, LoaderCircle, FlaskConical } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { DEMO_TICKET, useDemo } from '../store/demo';
import { DEMO_PLAN, DEMO_RESOLUTION } from '../store/seed';
import type { DemoState, Route } from '../store/types';
import { Button, IconButton, Num, cx } from '../components/ui';

const KEY = 'telsense.tour';

interface Step {
  id: string;
  route: (s: DemoState) => Route;
  target?: string;
  task?: boolean;
  done?: (s: DemoState) => boolean;
  waiting?: (s: DemoState) => boolean;
}

const demoRun = (s: DemoState) => s.runs.find((r) => r.ticketId === s.demo.ticketId);
const demoPlan = (s: DemoState) => s.plans.find((p) => p.id === s.demo.planId);
const demoTask = (s: DemoState) => s.tasks.find((t) => t.planId === s.demo.planId && t.assigneeId === 'e-faisal');

export const STEPS: Step[] = [
  { id: 's1', route: () => ({ role: 'admin', page: 'overview' }) },
  { id: 's2', route: () => ({ role: 'customer', page: 'submit' }), target: '[data-tour="submit-form"]', task: true, done: (s) => !!s.demo.ticketId },
  { id: 's3', route: () => ({ role: 'admin', page: 'tickets' }), target: '[data-tour="demo-row"]' },
  { id: 's4', route: (s) => ({ role: 'admin', page: 'pipelines', id: demoRun(s)?.id }), target: '[data-tour="flow"]', task: true, done: (s) => demoRun(s)?.status === 'success', waiting: (s) => demoRun(s)?.status === 'running' },
  { id: 's5', route: () => ({ role: 'admin', page: 'pipelines' }), target: '[data-tour="cost-panel"]' },
  { id: 's6', route: (s) => ({ role: 'admin', page: 'plans', id: s.demo.planId }), target: '[data-tour="plan-body"]' },
  { id: 's7', route: (s) => ({ role: 'admin', page: 'plans', id: s.demo.planId }), target: '[data-tour="plan-actions"]', task: true, done: (s) => { const p = demoPlan(s); return !!p && p.status !== 'pending'; } },
  { id: 's8', route: (s) => ({ role: 'admin', page: 'plans', id: s.demo.planId }), target: '[data-tour="assign-dialog"], [data-tour="plan-assign"]', task: true, done: (s) => !!demoPlan(s)?.tasksAssigned },
  { id: 's9', route: (s) => ({ role: 'employee', page: 'tasks', id: demoTask(s)?.id }), target: '[data-tour="task-detail"]', task: true, done: (s) => demoTask(s)?.status === 'done' },
  { id: 's10', route: (s) => ({ role: 'customer', page: 'ticket', id: s.demo.ticketId }), target: '[data-tour="customer-timeline"]' },
  { id: 's11', route: () => ({ role: 'admin', page: 'regions', id: 'riyadh' }), target: '[data-tour="map"]' },
  { id: 's12', route: () => ({ role: 'admin', page: 'overview' }), target: '[data-tour="kpis"]' },
];

interface TourCtx { active: boolean; step: number; start: () => void; stop: () => void }
const Ctx = createContext<TourCtx>({ active: false, step: 0, start: () => {}, stop: () => {} });
export const useTour = () => useContext(Ctx);

export function TourProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<{ active: boolean; step: number }>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '') || { active: false, step: 0 }; } catch { return { active: false, step: 0 }; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(st)); }, [st]);
  const start = useCallback(() => setSt({ active: true, step: 0 }), []);
  const stop = useCallback(() => setSt((s) => ({ ...s, active: false })), []);
  const value = useMemo(() => ({ ...st, start, stop }), [st, start, stop]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {st.active && <TourOverlay step={st.step} setStep={(n) => setSt({ active: true, step: n })} onClose={stop} />}
    </Ctx.Provider>
  );
}

/** Performs whatever earlier steps still need, so jumping ahead never lands on an empty screen. */
function useJourney() {
  const { state, dispatch, submit } = useDemo();
  const ref = useRef(state);
  ref.current = state;
  const now = () => Date.now();
  const ensureTicket = () => { if (!ref.current.demo.ticketId) submit({ ...DEMO_TICKET, sample: true }); };
  const ensurePlan = () => {
    ensureTicket();
    setTimeout(() => { const r = demoRun(ref.current); if (r && r.status === 'running') dispatch({ type: 'FAST_FORWARD', runId: r.id, now: now() }); }, 0);
  };
  const ensureApproved = () => { setTimeout(() => { const p = demoPlan(ref.current); if (p && p.status === 'pending') dispatch({ type: 'APPROVE_PLAN', planId: p.id, now: now() }); }, 10); };
  const ensureAssigned = () => {
    setTimeout(() => {
      const p = demoPlan(ref.current);
      if (p && !p.tasksAssigned && p.status !== 'rejected') {
        dispatch({ type: 'ASSIGN_TASKS', planId: p.id, now: now(), assignments: DEMO_PLAN.actions.filter((a) => p.actions.find((x) => x.id === a.id)?.enabled).map((a) => ({ actionId: a.id, dept: a.dept, assigneeId: a.assignee, dueInD: a.priority === 'high' ? 2 : 5 })) });
      }
    }, 20);
  };
  const ensureTaskDone = () => {
    setTimeout(() => {
      const t = demoTask(ref.current);
      if (t && t.status !== 'done') dispatch({ type: 'COMPLETE_TASK', taskId: t.id, resolution: DEMO_RESOLUTION, by: 'e-faisal', now: now() });
    }, 30);
  };
  const prepare = (k: number) => {
    if (k >= 2) ensureTicket();
    if (k >= 5) ensurePlan();
    if (k >= 7) ensureApproved();
    if (k >= 8) ensureAssigned();
    if (k >= 9) ensureTaskDone();
  };
  const doStep = (k: number) => {
    if (k === 1) ensureTicket();
    if (k === 3) ensurePlan();
    if (k === 6) { ensurePlan(); ensureApproved(); }
    if (k === 7) { ensurePlan(); ensureApproved(); ensureAssigned(); }
    if (k === 8) { prepare(8); ensureTaskDone(); }
  };
  return { prepare, doStep };
}

function TourOverlay({ step, setStep, onClose }: { step: number; setStep: (n: number) => void; onClose: () => void }) {
  const { state, nav } = useDemo();
  const { t, lang } = useI18n();
  const { prepare, doStep } = useJourney();
  const s = STEPS[step];
  const [rect, setRect] = useState<DOMRect | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const done = s.done?.(state) ?? false;
  const waiting = s.waiting?.(state) ?? false;
  const routeKey = JSON.stringify(s.route(state));

  // navigate to the step's page (and role)
  useEffect(() => {
    const r = s.route(state);
    const cur = state.route;
    if (cur.role !== r.role || cur.page !== r.page || (r.id ?? '') !== (cur.id ?? '')) nav({ ...r, id: r.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, routeKey]);

  // track the highlighted element
  useEffect(() => {
    setRect(null);
    if (!s.target) return;
    let scrolled = false;
    const tick = () => {
      const els = s.target!.split(',').map((q) => document.querySelector<HTMLElement>(q.trim())).filter(Boolean) as HTMLElement[];
      const el = els[0];
      if (!el) { setRect(null); return; }
      if (!scrolled) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); scrolled = true; }
      const r = el.getBoundingClientRect();
      setRect((old) => (old && Math.abs(old.top - r.top) < 1 && Math.abs(old.left - r.left) < 1 && Math.abs(old.width - r.width) < 1 && Math.abs(old.height - r.height) < 1 ? old : r));
    };
    const id = setInterval(tick, 120);
    tick();
    return () => clearInterval(id);
  }, [step, s.target, lang]);

  // position the popover next to the target, clamped to the viewport
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!pop) return;
    const pw = pop.offsetWidth; const ph = pop.offsetHeight;
    const vw = window.innerWidth; const vh = window.innerHeight; const m = 16;
    if (!rect) { setPos({ top: Math.max(m, (vh - ph) / 2), left: (vw - pw) / 2 }); return; }
    let top: number; let left: number;
    const rtl = document.documentElement.dir === 'rtl';
    if (rect.bottom + ph + 24 < vh) top = rect.bottom + 14;
    else if (rect.top - ph - 24 > 0) top = rect.top - ph - 14;
    else {
      top = Math.min(vh - ph - m, Math.max(m, rect.top));
      const sideLeft = rtl ? rect.left - pw - 16 : rect.right + 16;
      const sideRight = rtl ? rect.right + 16 : rect.left - pw - 16;
      if (sideLeft + pw < vw - m && sideLeft > m) left = sideLeft;
      else if (sideRight + pw < vw - m && sideRight > m) left = sideRight;
      else {
        // Target fills the screen: park the card in the bottom inline-start corner (over the sidebar), where
        // primary actions never sit — dialogs and action bars keep theirs at the inline-end.
        setPos({ top: vh - ph - m, left: rtl ? vw - pw - m : m });
        return;
      }
      setPos({ top, left: Math.min(vw - pw - m, Math.max(m, left)) });
      return;
    }
    left = rtl ? rect.right - pw : rect.left;
    setPos({ top: Math.min(vh - ph - m, Math.max(m, top)), left: Math.min(vw - pw - m, Math.max(m, left)) });
  }, [rect, step, done, waiting, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const go = (n: number) => { if (n > step) prepare(n); setStep(n); };
  const last = step === STEPS.length - 1;
  const k = (suffix: string) => `tour.${s.id}.${suffix}` as StringKey;
  const pad = 6;

  return createPortal(
    <>
      {rect ? <div className="tour-spot" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} aria-hidden />
        : <div className="tour-spot" style={{ top: '50%', left: '50%', width: 0, height: 0 }} aria-hidden />}
      <div ref={popRef} className={cx('tour-pop', !s.target && 'centered')} role="dialog" aria-modal="false" aria-labelledby="tour-title"
        style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden', top: 0, left: 0 }}>
        <div className="tour-head">
          <span className="insight-ic" aria-hidden>{step === 0 ? <Compass size={16} /> : <Sparkles size={16} />}</span>
          <span className="tour-step">{t('tour.progress', { n: step + 1, total: STEPS.length })}</span>
          <span className="end" />
          <IconButton size="sm" label={t('tour.exit')} onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="tour-body">
          <h3 id="tour-title">{t(k('title'))}</h3>
          <p>{t(k('body'))}</p>
          {step === 0 && (
            <div className="tour-welcome-art">
              <span className="tour-chip"><Num>S1</Num> {t('stage.s1')}</span>
              <span className="tour-chip"><Num>S2</Num> {t('stage.s2')}</span>
              <span className="tour-chip"><Num>S3</Num> {t('stage.s3')}</span>
              <span className="tour-chip"><Check size={12} /> {t('pipeline.human')}</span>
            </div>
          )}
          {s.task && (
            <div className={cx('tour-task', done && 'done')}>
              {done ? <CircleCheck size={16} /> : waiting ? <LoaderCircle size={16} className="spin" /> : <Wand2 size={16} />}
              <span>{done ? t('tour.taskDone') : t(k('task'))}</span>
            </div>
          )}
          {step === 0 && <div className="row gap-2 small"><FlaskConical size={14} aria-hidden />{t('tour.simNote')}</div>}
        </div>
        <div className="tour-prog"><i style={{ inlineSize: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="tour-foot">
          {step === 0 ? <Button variant="ghost" size="sm" onClick={onClose}>{t('tour.skip')}</Button>
            : <Button variant="ghost" size="sm" iconStart={<ArrowLeft size={16} className="flip-rtl" />} onClick={() => go(step - 1)}>{t('tour.prev')}</Button>}
          <span className="end" />
          {s.task && !done && !waiting && <Button size="sm" iconStart={<Wand2 size={16} />} onClick={() => doStep(step)}>{t('tour.doIt')}</Button>}
          {s.task && waiting && <Button size="sm" iconStart={<Wand2 size={16} />} onClick={() => doStep(step)}>{t('tour.skipAhead')}</Button>}
          {last ? <Button variant="primary" size="sm" iconStart={<Check size={16} />} onClick={onClose}>{t('tour.finish')}</Button>
            : <Button variant="primary" size="sm" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => go(step + 1)}>{t('tour.next')}</Button>}
        </div>
      </div>
    </>, document.body);
}
