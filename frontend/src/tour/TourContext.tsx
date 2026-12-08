import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, CircleAlert, CircleCheck, Compass, FlaskConical, MousePointerClick, RotateCcw, X } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { HERO_ID, useDemo, type View } from '../store/demo';
import type { DemoState, Route } from '../store/types';
import { Button, IconButton, cx } from '../components/ui';

const KEY = 'telsense.v2.tour';

interface Ctx2 { state: DemoState; view: View }
/**
 * One guided tour step.
 * - `ready`: selector that must exist before "Execute for me" acts (the page is mounted and the control is usable).
 * - `act`: what "Execute for me" does — clicks the same control a person would use, or asks the page to run its own handler.
 * - `done`: the state that proves the action really happened; the tour never marks a task done on its own.
 * - `cta`: the control to draw attention to while the task is open.
 */
interface Step {
  id: string; route: (c: Ctx2) => Route; target?: string;
  task?: boolean; done?: (c: Ctx2) => boolean; ready?: string; act?: () => void | Promise<void>; cta?: string;
}

const heroRec = (c: Ctx2) => c.view.recByCustomer[HERO_ID];
const heroNotif = (c: Ctx2) => c.state.notifications.find((n) => n.recommendationId === heroRec(c).id && n.id.startsWith('NTF-S'));
const reviewRoute = (c: Ctx2): Route => ({ role: 'employee', page: 'recommendations', id: heroRec(c).id });
const decided = (c: Ctx2) => heroRec(c).status !== 'pending' && heroRec(c).status !== 'escalated';
/** the review workspace marks itself when the offer differs from the AI original (local edit state is not in the store) */
const edited = () => !!document.querySelector('[data-rv-modified="1"]');
const click = (sel: string) => { const el = document.querySelector<HTMLElement>(sel); if (el && !(el as HTMLButtonElement).disabled) el.click(); };
const emit = (detail: string) => window.dispatchEvent(new CustomEvent('telsense:tour', { detail }));

/**
 * The guided tour (الجولة التعريفية): one customer from forecast to delivered message, showing only what makes TelSense different.
 * Customer 360°, segmentation and dashboards exist in every telecom CRM, so they are not stepped through.
 */
export const STEPS: Step[] = [
  { id: 'forecast', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'usage' }), target: '[data-tour="forecast-chart"]', task: true,
    done: () => !!document.querySelector('[data-view-switched="1"]'), ready: '[data-tour="forecast-chart"] .seg', cta: '[data-tour="forecast-chart"] .seg',
    act: () => click('[data-tour="forecast-chart"] .seg .seg-item:nth-child(2)') },
  { id: 'pipeline', route: () => ({ role: 'admin', page: 'pipelines' }), target: '[data-tour="flow"]', task: true,
    done: () => !!document.getElementById('flow-detail'), ready: '[data-tour="run-btn"]', cta: '[data-tour="run-btn"]',
    act: () => click('[data-tour="run-btn"]') },
  { id: 'compare', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'offers' }), target: '[data-tour="offer-compare"]' },
  { id: 'rec', route: reviewRoute, target: '[data-tour="rv-evidence"]' },
  { id: 'modify', route: reviewRoute, target: '[data-tour="rv-adjust"]', task: true,
    done: (c) => edited() || (decided(c) && !!heroRec(c).option.edited), ready: '[data-tour="rv-edit"], [data-tour="rv-fields"]', cta: '[data-tour="rv-edit"]',
    act: () => emit('modify') },
  { id: 'approve', route: reviewRoute, target: '[data-tour="rv-decision"], [data-tour="rv-adjust"]', task: true,
    done: decided, ready: '[data-tour="rv-approve"]:not([disabled])', cta: '[data-tour="rv-approve"]',
    act: () => click('[data-tour="rv-approve"]') },
  { id: 'impact', route: reviewRoute, target: '[data-tour="rv-impact"]' },
  { id: 'send', route: reviewRoute, target: '[data-tour="rv-delivery"]', task: true,
    done: (c) => { const n = heroNotif(c); return !!n && n.status !== 'approved'; }, ready: '[data-tour="rv-send"]:not([disabled])', cta: '[data-tour="rv-send"]',
    // the review form defaults to the recommended send time; the step says "send now", so choose "now" first
    act: async () => { click('[data-tour="rv-when"] .seg-item:first-child'); await sleep(250); click('[data-tour="rv-send"]'); } },
  { id: 'status', route: reviewRoute, target: '[data-tour="rv-track"], [data-tour="rv-delivery"]' },
];
const INDEX: Record<string, number> = Object.fromEntries(STEPS.map((x, i) => [x.id, i]));

interface TourState { active: boolean; step: number }
interface TourCtx { active: boolean; step: number; start: () => void; stop: () => void }
const Ctx = createContext<TourCtx>({ active: false, step: 0, start: () => {}, stop: () => {} });
export const useTour = () => useContext(Ctx);

/** Keys typed into a field must never drive the tour. */
const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function TourProvider({ children }: { children: ReactNode }) {
  const { state, view, reset } = useDemo();
  const [st, setSt] = useState<TourState>(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || ''); return { active: !!v.active, step: Number(v.step) || 0 }; } catch { return { active: false, step: 0 }; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage unavailable */ } }, [st]);
  const dirty = heroRec({ state, view }).status !== 'pending' || !!heroNotif({ state, view });
  // every run starts from a clean demo, so repeated runs behave the same (only the simulated demo data is reset)
  const start = useCallback(() => { if (dirty) reset(); setSt({ active: true, step: 0 }); }, [dirty, reset]);
  const stop = useCallback(() => setSt((s) => ({ ...s, active: false })), []);
  const value = useMemo(() => ({ ...st, start, stop }), [st, start, stop]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {st.active && <TourOverlay step={Math.min(st.step, STEPS.length - 1)} setStep={(n) => setSt({ active: true, step: n })} onClose={stop} onRestart={start} />}
    </Ctx.Provider>
  );
}

function TourOverlay({ step, setStep, onClose, onRestart }: { step: number; setStep: (n: number) => void; onClose: () => void; onRestart: () => void }) {
  const { state, view, nav, dispatch } = useDemo();
  const { t, lang } = useI18n();
  const s = STEPS[step];
  const c: Ctx2 = { state, view };
  const cRef = useRef(c); cRef.current = c;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [modal, setModal] = useState(false); // a dialog is open: shrink the popover so it never covers the form
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const done = s.done?.(c) ?? false;
  const route = s.route(c);
  const routeKey = JSON.stringify(route);
  const phone = () => window.innerWidth < 640;

  // navigate to the step's page (and role)
  useEffect(() => {
    const cur = state.route;
    if (cur.role !== route.role || cur.page !== route.page || (route.id ?? '') !== (cur.id ?? '') || (route.tab ?? '') !== (cur.tab ?? '')) nav(route);
    setFailed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, routeKey]);

  // track the highlighted element; on phones it is scrolled to the top so the bottom sheet never hides it
  useEffect(() => {
    setRect(null);
    if (!s.target) return;
    let scrolled = '';
    const tick = () => {
      setModal(!!document.querySelector('.modal'));
      const el = s.target!.split(',').map((q) => document.querySelector<HTMLElement>(q.trim())).find(Boolean) ?? null;
      if (!el) { setRect(null); return; }
      const key = el.dataset.tour ?? '';
      if (scrolled !== key) { el.scrollIntoView({ block: phone() ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); scrolled = key; }
      const r = el.getBoundingClientRect();
      setRect((o) => (o && Math.abs(o.top - r.top) < 1 && Math.abs(o.left - r.left) < 1 && Math.abs(o.width - r.width) < 1 && Math.abs(o.height - r.height) < 1 ? o : r));
    };
    const id = setInterval(tick, 150);
    tick();
    return () => clearInterval(id);
  }, [step, s.target, lang]);

  // the control the task asks for gets a gentle pulse until the task is done
  useEffect(() => {
    if (!s.cta || done) return;
    let el: HTMLElement | null = null;
    const id = setInterval(() => {
      const n = document.querySelector<HTMLElement>(s.cta!);
      if (n !== el) { el?.classList.remove('tour-cta'); el = n; el?.classList.add('tour-cta'); }
    }, 200);
    return () => { clearInterval(id); el?.classList.remove('tour-cta'); };
  }, [s.cta, done, step]);

  // position the popover next to the target, clamped to the viewport (bottom sheet on phones)
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!pop) return;
    const pw = pop.offsetWidth; const ph = pop.offsetHeight;
    const vw = window.innerWidth; const vh = window.innerHeight; const m = 12;
    const dlg = modal ? document.querySelector('.modal')?.getBoundingClientRect() : null;
    if (dlg) {
      const rtlD = document.documentElement.dir === 'rtl';
      const free = rtlD ? vw - dlg.right : dlg.left;
      if (free >= pw + 2 * m) { setPos({ top: Math.max(m, Math.min(vh - ph - m, dlg.top)), left: rtlD ? vw - pw - m : m }); return; }
      setPos({ top: vw < 640 ? 8 : vh - ph - m, left: vw < 640 ? 8 : rtlD ? vw - pw - m : m }); return;
    }
    if (vw < 640) {
      // phones: bottom sheet above the browser's own bar; dock to the top only when the target sits low on the screen
      const low = rect && rect.top > vh * 0.55;
      setPos({ top: low ? 8 : vh - ph - 8, left: 8 }); return;
    }
    if (!rect) { setPos({ top: Math.max(m, (vh - ph) / 2), left: (vw - pw) / 2 }); return; }
    const rtl = document.documentElement.dir === 'rtl';
    let top: number;
    if (rect.bottom + ph + 24 < vh) top = rect.bottom + 14;
    else if (rect.top - ph - 24 > 0) top = rect.top - ph - 14;
    else {
      top = Math.min(vh - ph - m, Math.max(m, rect.top));
      const a = rtl ? rect.left - pw - 16 : rect.right + 16;
      const b = rtl ? rect.right + 16 : rect.left - pw - 16;
      if (a > m && a + pw < vw - m) { setPos({ top, left: a }); return; }
      if (b > m && b + pw < vw - m) { setPos({ top, left: b }); return; }
      setPos({ top: vh - ph - m, left: rtl ? vw - pw - m : m });
      return;
    }
    const left = rtl ? rect.right - pw : rect.left;
    setPos({ top: Math.min(vh - ph - m, Math.max(m, top)), left: Math.min(vw - pw - m, Math.max(m, left)) });
  }, [rect, step, done, lang, modal, failed, running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.modal')) return;
      if (isTyping(e) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const fwd = (e.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl');
        if (fwd && step < STEPS.length - 1) go(step + 1); else if (!fwd && step > 0) go(step - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  /**
   * "Execute for me": go to the step's page, wait until its control is mounted and enabled, perform the same
   * interaction a person would, then wait for the expected state. If that state never arrives, say so — never advance.
   */
  const doIt = async () => {
    if (running || !s.act) return;
    setRunning(true); setFailed(false);
    const cur = cRef.current.state.route;
    if (cur.page !== route.page || (cur.id ?? '') !== (route.id ?? '') || (cur.tab ?? '') !== (route.tab ?? '') || cur.role !== route.role) nav(route);
    const until = async (ok: () => boolean, ms: number) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (ok()) return true; await sleep(100); } return ok(); };
    const ready = await until(() => !s.ready || !!document.querySelector(s.ready), 5000);
    if (ready) { await sleep(150); await s.act(); }
    const ok = ready && await until(() => !!s.done?.(cRef.current), 4000);
    setRunning(false);
    if (!ok) setFailed(true);
  };
  /** jumping ahead prepares what later steps need, so no screen is ever empty (all simulated) */
  const prepare = (id: string) => {
    const at = INDEX[id]; const now = Date.now(); const cc = cRef.current;
    if (at > INDEX.approve && !decided(cc)) dispatch({ type: 'DECIDE', now, input: { recId: heroRec(cc).id, decision: 'approved', by: 'u-faisal', dispatch: false } });
    if (at > INDEX.send) { const n = heroNotif(cc); if (n && n.status === 'approved') dispatch({ type: 'DELIVER', notifId: n.id, channel: n.channel, language: n.language, message: n.message, sendAt: null, now }); }
  };
  const go = (n: number) => { const target = STEPS[n]; if (target) prepare(target.id); setStep(n); };
  useEffect(() => { if (s.id === 'send' || s.id === 'status') prepare(s.id); }, [s.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // tasks that read the page (not the store) are re-checked while the step is open
  const [, force] = useState(0);
  useEffect(() => { if (!s.task) return; const id = setInterval(() => force((x) => x + 1), 300); return () => clearInterval(id); }, [s.id, s.task]);
  useEffect(() => { if (done) setFailed(false); }, [done]);
  useEffect(() => { popRef.current?.focus({ preventScroll: true }); }, [step]);
  const last = step === STEPS.length - 1;
  const k = (suffix: string) => `tour.${s.id}.${suffix}` as StringKey;
  const pad = 6;

  return createPortal(
    <>
      {rect ? <div className="tour-spot" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} aria-hidden />
        : <div className="tour-spot" style={{ top: '50%', left: '50%', width: 0, height: 0 }} aria-hidden />}
      <div className="sr-only" aria-live="polite">{`${t('tour.progress', { n: step + 1, total: STEPS.length })}: ${t(k('title'))}`}</div>
      <div ref={popRef} tabIndex={-1} className={cx('tour-pop', modal && 'mini')} role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body"
        style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden', top: 0, left: 0 }}>
        <div className="tour-head">
          <span className="insight-ic" aria-hidden><Compass size={16} /></span>
          <span className="tour-step">{t('tour.name')} · {t('tour.progress', { n: step + 1, total: STEPS.length })}</span>
          <span className="end" />
          <IconButton size="sm" label={t('tour.restart')} onClick={onRestart}><RotateCcw size={15} /></IconButton>
          <IconButton size="sm" label={t('tour.exit')} onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="tour-body" key={step}>
          <h3 id="tour-title">{t(k('title'))}</h3>
          <p id="tour-body">{t(k('body'))}</p>
          {s.task && (
            <div className={cx('tour-task', done && 'done', failed && 'fail')} aria-live="polite">
              {done ? <CircleCheck size={16} /> : failed ? <CircleAlert size={16} /> : <MousePointerClick size={16} />}
              <span>{done ? t('tour.taskDone') : failed ? t('tour.doFailed') : t(k('task'))}</span>
            </div>
          )}
          {step === 0 && <div className="row gap-2 small muted"><FlaskConical size={14} aria-hidden />{t('tour.simNote')}</div>}
        </div>
        <div className="tour-prog" role="progressbar" aria-label={t('tour.progress', { n: step + 1, total: STEPS.length })} aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length}><i style={{ inlineSize: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="tour-foot">
          {step > 0 && <Button variant="ghost" size="sm" iconStart={<ArrowLeft size={16} className="flip-rtl" />} onClick={() => go(step - 1)}>{t('tour.prev')}</Button>}
          <span className="end" />
          {s.task && !done && <Button size="sm" loading={running} iconStart={<MousePointerClick size={16} />} onClick={doIt} data-tour-do>{failed ? t('tour.retry') : t('tour.doIt')}</Button>}
          {last ? <Button variant="primary" size="sm" iconStart={<Check size={16} />} onClick={onClose}>{t('tour.finish')}</Button>
            : <Button variant={s.task && !done ? 'secondary' : 'primary'} size="sm" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => go(step + 1)}>{s.task && !done ? t('tour.skipStep') : t('tour.next')}</Button>}
        </div>
      </div>
    </>, document.body);
}
