import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, CircleCheck, Compass, FlaskConical, Languages, MousePointerClick, Play, RotateCcw, X } from 'lucide-react';
import { STRINGS } from '../i18n/strings';
import { useI18n, type StringKey } from '../i18n';
import { HERO_ID, useDemo, type View } from '../store/demo';
import type { DemoState, Route } from '../store/types';
import { Button, IconButton, Num, cx } from '../components/ui';

const KEY = 'telsense.v2.tour';
const WELCOMED = 'telsense.v2.welcomed';

interface Ctx2 { state: DemoState; view: View }
interface Step { id: string; route: (c: Ctx2) => Route; target?: string; task?: boolean; done?: (c: Ctx2) => boolean; quickOnly?: boolean }
export type TourMode = 'full' | 'quick';

const heroRec = (c: Ctx2) => c.view.recByCustomer[HERO_ID];
const heroNotif = (c: Ctx2) => c.state.notifications.find((n) => n.recommendationId === heroRec(c).id && n.id.startsWith('NTF-S'));
const reviewRoute = (c: Ctx2): Route => ({ role: 'employee', page: 'recommendations', id: heroRec(c).id });
const decided = (c: Ctx2) => heroRec(c).status !== 'pending' && heroRec(c).status !== 'escalated';
/** the review workspace marks itself when the offer differs from the AI original (local edit state is not in the store) */
const edited = () => !!document.querySelector('[data-rv-modified="1"]');

/**
 * Steps shared by both modes. The core recommendation workflow (evidence → modify → approve → message → delivery → status)
 * is in BOTH the full tour and the quick demo — it is the product's main value and must never be skipped to save time.
 */
export const STEPS: Step[] = [
  { id: 'welcome', route: () => ({ role: 'admin', page: 'overview' }) },
  { id: 'aiInsights', route: () => ({ role: 'admin', page: 'overview' }), target: '[data-tour="ai-insights"]' },
  { id: 'dashboard', route: () => ({ role: 'admin', page: 'overview' }), target: '[data-tour="kpis"]' },
  { id: 'segments', route: () => ({ role: 'admin', page: 'segments' }), target: '[data-tour="seg-cards"]' },
  { id: 'select', route: () => ({ role: 'admin', page: 'customers' }), target: '[data-tour="hero-row"]', task: true, done: (c) => c.state.route.id === HERO_ID },
  { id: 'glance', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID }), target: '[data-tour="c360-summary"]' },
  { id: 'c360', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID }), target: '[data-tour="c360-header"]' },
  { id: 'apps', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'apps' }), target: '[data-tour="app-usage"]' },
  { id: 'forecast', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'usage' }), target: '[data-tour="forecast-chart"]', task: true, done: () => !!document.querySelector('[data-view-switched="1"]') },
  { id: 'compare', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'offers' }), target: '[data-tour="offer-compare"]', quickOnly: true },
  { id: 'stages', route: () => ({ role: 'admin', page: 'customers', id: HERO_ID, tab: 'analysis' }), target: '[data-tour="ai-stages"]' },
  { id: 'pipeline', route: () => ({ role: 'admin', page: 'pipelines' }), target: '[data-tour="flow"]', task: true, done: () => !!document.getElementById('flow-detail') },
  { id: 'market', route: () => ({ role: 'admin', page: 'market' }), target: '[data-tour="market-compare"]' },
  { id: 'rec', route: reviewRoute, target: '[data-tour="rv-evidence"]' },
  { id: 'modify', route: reviewRoute, target: '[data-tour="rv-adjust"]', task: true, done: (c) => edited() || (decided(c) && !!heroRec(c).option.edited) },
  { id: 'approve', route: reviewRoute, target: '[data-tour="rv-decision"], [data-tour="rv-adjust"]', task: true, done: decided },
  { id: 'impact', route: reviewRoute, target: '[data-tour="rv-impact"]', quickOnly: true },
  { id: 'send', route: reviewRoute, target: '[data-tour="rv-delivery"]', task: true, done: (c) => { const n = heroNotif(c); return !!n && n.status !== 'approved'; } },
  { id: 'status', route: reviewRoute, target: '[data-tour="rv-track"], [data-tour="rv-delivery"]' },
  { id: 'geo', route: () => ({ role: 'admin', page: 'regions', id: 'riyadh' }), target: '[data-tour="map"]' },
  { id: 'reports', route: () => ({ role: 'admin', page: 'reports' }), target: '[data-tour="report-kpis"]' },
];

/** Quick demo (judge mode): the shortest path from AI insight to a modified, approved and delivered offer. */
// quick demo: skips what telecom CRMs already have (360 view, segments, dashboards, campaigns) and shows only what is different
const QUICK = ['welcome', 'forecast', 'pipeline', 'compare', 'rec', 'modify', 'approve', 'impact', 'send', 'status'];
export const stepsFor = (mode: TourMode) => (mode === 'quick' ? QUICK.map((id) => STEPS.find((x) => x.id === id)!) : STEPS.filter((x) => !x.quickOnly));
const STEPS_ALL_INDEX: Record<string, number> = Object.fromEntries(STEPS.map((x, i) => [x.id, i]));

interface TourState { active: boolean; step: number; mode: TourMode }
interface TourCtx { active: boolean; step: number; mode: TourMode; start: (mode?: TourMode) => void; stop: () => void }
const Ctx = createContext<TourCtx>({ active: false, step: 0, mode: 'full', start: () => {}, stop: () => {} });
export const useTour = () => useContext(Ctx);

/** Keys typed into a field must never drive the tour. */
const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

export function TourProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<TourState>(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) || ''); return { active: !!v.active, step: Number(v.step) || 0, mode: v.mode === 'quick' ? 'quick' : 'full' }; } catch { return { active: false, step: 0, mode: 'full' }; }
  });
  // first visit opens on a welcome screen instead of a dashboard full of numbers; dismissal is remembered
  const [welcome, setWelcome] = useState(() => { try { return !localStorage.getItem(WELCOMED) && !st.active; } catch { return false; } });
  const markWelcomed = useCallback(() => { setWelcome(false); try { localStorage.setItem(WELCOMED, '1'); } catch { /* storage unavailable */ } }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(st)); }, [st]);
  const start = useCallback((mode: TourMode = 'full') => { markWelcomed(); setSt({ active: true, step: 0, mode }); }, [markWelcomed]);
  const stop = useCallback(() => setSt((s) => ({ ...s, active: false })), []);
  const value = useMemo(() => ({ ...st, start, stop }), [st, start, stop]);
  const steps = stepsFor(st.mode);
  return (
    <Ctx.Provider value={value}>
      {children}
      {welcome && !st.active && <WelcomeScreen onStart={(mode) => { markWelcomed(); setSt({ active: true, step: 1, mode }); }} onSkip={markWelcomed} />}
      {st.active && <TourOverlay steps={steps} mode={st.mode} step={Math.min(st.step, steps.length - 1)} setStep={(n, mode) => setSt((o) => ({ active: true, step: n, mode: mode ?? o.mode }))} onClose={stop} />}
    </Ctx.Provider>
  );
}

function WelcomeScreen({ onStart, onSkip }: { onStart: (mode: TourMode) => void; onSkip: () => void }) {
  const { t, lang, setLang } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onSkip(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onSkip]);
  return createPortal(
    <div className="scrim welcome-scrim">
      <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-body">
        <div className="welcome-top">
          <span className="row" dir="ltr" aria-label="TelSense">
            <img src="/brand/logo-primary-light-h78.png" alt="TelSense" className="logo logo-light" width={296} height={78} />
            <img src="/brand/logo-reversed-dark-h78.png" alt="TelSense" className="logo logo-dark" width={264} height={78} />
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            <Languages size={16} aria-hidden /><span className="sr-only">{t('header.language')}: </span><span lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>
        </div>
        <span className="overline">{t('welcome.kicker')}</span>
        <h2 id="welcome-title">{t('welcome.title')}</h2>
        <p id="welcome-body">{t('welcome.body')}</p>
        <div className="tour-welcome-art">
          <span className="tour-chip"><Num>01</Num> {t('stage.s1')}</span>
          <span className="tour-chip"><Num>02</Num> {t('stage.s2')}</span>
          <span className="tour-chip"><Num>03</Num> {t('stage.s3')}</span>
          <span className="tour-chip tour-chip-ops"><Num>04</Num> {t('stage.s4')}</span>
        </div>
        <div className="welcome-actions">
          <Button autoFocus variant="primary" iconStart={<Play size={16} className="flip-rtl" />} onClick={() => onStart('full')}>{t('welcome.start')}</Button>
          <span className="small muted">{t('welcome.startHint')}</span>
          <span className="end" />
          <Button variant="ghost" onClick={onSkip}>{t('welcome.skip')}</Button>
        </div>
        <div className="welcome-quick">
          <Button variant="secondary" size="sm" iconStart={<Play size={16} className="flip-rtl" aria-hidden />} onClick={() => onStart('quick')}>{t('tour.quick')}</Button>
          <span className="small muted">{t('tour.quickSub', { n: stepsFor('quick').length })} — {t('tour.quickDesc')}</span>
        </div>
        <p className="welcome-foot small muted"><FlaskConical size={14} aria-hidden />{t('demo.note')} {t('welcome.restartHint')}</p>
      </div>
    </div>, document.body);
}

function TourOverlay({ steps, mode, step, setStep, onClose }: { steps: Step[]; mode: TourMode; step: number; setStep: (n: number, mode?: TourMode) => void; onClose: () => void }) {
  const { state, view, nav, dispatch, reset } = useDemo();
  const { t, lang } = useI18n();
  const STEPS = steps;
  const s = STEPS[step];
  const c: Ctx2 = { state, view };
  const [rect, setRect] = useState<DOMRect | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [modal, setModal] = useState(false); // a dialog is open: shrink the popover so it never covers the form
  const done = s.done?.(c) ?? false;
  const route = s.route(c);
  const routeKey = JSON.stringify(route);

  // navigate to the step's page (and role) — except while the user completes the "select a customer" task themselves
  useEffect(() => {
    const cur = state.route;
    if (s.id === 'select' && cur.page === 'customers' && cur.id === HERO_ID) return;
    if (cur.role !== route.role || cur.page !== route.page || (route.id ?? '') !== (cur.id ?? '') || (route.tab ?? '') !== (cur.tab ?? '')) nav(route);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, routeKey]);

  // track the highlighted element
  useEffect(() => {
    setRect(null);
    if (!s.target) return;
    let scrolled = '';
    const tick = () => {
      setModal(!!document.querySelector('.modal'));
      const el = s.target!.split(',').map((q) => document.querySelector<HTMLElement>(q.trim())).find(Boolean) ?? null;
      if (!el) { setRect(null); return; }
      const key = el.dataset.tour ?? '';
      if (scrolled !== key) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); scrolled = key; }
      const r = el.getBoundingClientRect();
      setRect((o) => (o && Math.abs(o.top - r.top) < 1 && Math.abs(o.left - r.left) < 1 && Math.abs(o.width - r.width) < 1 && Math.abs(o.height - r.height) < 1 ? o : r));
    };
    const id = setInterval(tick, 150);
    tick();
    return () => clearInterval(id);
  }, [step, s.target, lang]);

  // position the popover next to the target, clamped to the viewport (bottom sheet on phones)
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!pop) return;
    const pw = pop.offsetWidth; const ph = pop.offsetHeight;
    const vw = window.innerWidth; const vh = window.innerHeight; const m = 12;
    const dlg = modal ? document.querySelector('.modal')?.getBoundingClientRect() : null;
    if (dlg) {
      const rtlD = document.documentElement.dir === 'rtl';
      const free = rtlD ? vw - dlg.right : dlg.left; // the side where the reading starts
      if (free >= pw + 2 * m) { setPos({ top: Math.max(m, Math.min(vh - ph - m, dlg.top)), left: rtlD ? vw - pw - m : m }); return; }
      // no side room: phones dock it above the dialog footer's actions (top), larger screens at the bottom corner
      setPos({ top: vw < 640 ? 8 : vh - ph - m, left: vw < 640 ? 8 : rtlD ? vw - pw - m : m }); return;
    }
    if (vw < 640) {
      // phones: bottom sheet, unless the highlighted element sits in the lower half — then dock to the top so it stays visible
      const low = rect && rect.top + rect.height / 2 > vh / 2;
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
  }, [rect, step, done, lang, modal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.modal')) return; // let dialogs handle their own keys
      if (isTyping(e) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const fwd = (e.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl');
        if (fwd && step < STEPS.length - 1) setStep(step + 1); else if (!fwd && step > 0) setStep(step - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, step, setStep]);

  // tour helpers drive the real interface: the review workspace listens for these and runs its own handlers
  const doIt = () => {
    const now = Date.now();
    if (s.id === 'select') nav({ role: 'admin', page: 'customers', id: HERO_ID });
    if (s.id === 'forecast' || s.id === 'pipeline') window.dispatchEvent(new CustomEvent('telsense:tour', { detail: s.id }));
    if (s.id === 'modify') window.dispatchEvent(new CustomEvent('telsense:tour', { detail: 'modify' }));
    if (s.id === 'approve') window.dispatchEvent(new CustomEvent('telsense:tour', { detail: 'approve' }));
    if (s.id === 'send') { const n = heroNotif(c); if (n) dispatch({ type: 'DELIVER', notifId: n.id, channel: n.channel, language: n.language, message: n.message, sendAt: null, now }); }
  };
  /** jumping ahead prepares what later steps need, so no screen is ever empty (all simulated) */
  const prepare = (id: string) => {
    const at = STEPS_ALL_INDEX[id]; const now = Date.now();
    if (at > STEPS_ALL_INDEX.approve && !decided(c)) dispatch({ type: 'DECIDE', now, input: { recId: heroRec(c).id, decision: 'approved', by: 'u-faisal', dispatch: false } });
    if (at > STEPS_ALL_INDEX.send) { const n = heroNotif(c); if (n && n.status === 'approved') dispatch({ type: 'DELIVER', notifId: n.id, channel: n.channel, language: n.language, message: n.message, sendAt: null, now }); }
  };
  const go = (n: number, m?: TourMode) => {
    const target = stepsFor(m ?? mode)[n];
    if (target) prepare(target.id);
    setStep(n, m);
  };
  // the "send" step can only run once the approval exists (jumping straight to it via arrows)
  useEffect(() => { if (s.id === 'send' || s.id === 'status') prepare(s.id); }, [s.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // tasks that read the page (not the store) are re-checked while the step is open
  const [, force] = useState(0);
  useEffect(() => { if (!['modify', 'forecast', 'pipeline'].includes(s.id)) return; const id = setInterval(() => force((x) => x + 1), 400); return () => clearInterval(id); }, [s.id]);
  // move focus to the popover on every step so keyboard and screen-reader users start from the explanation
  useEffect(() => { popRef.current?.focus({ preventScroll: true }); }, [step]);
  const last = step === STEPS.length - 1;
  const k = (suffix: string) => { const q = `tour.${s.id}.q.${suffix}`; return (mode === 'quick' && q in STRINGS ? q : `tour.${s.id}.${suffix}`) as StringKey; };
  const pad = 6;

  return createPortal(
    <>
      {rect ? <div className="tour-spot" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} aria-hidden />
        : <div className="tour-spot" style={{ top: '50%', left: '50%', width: 0, height: 0 }} aria-hidden />}
      <div className="sr-only" aria-live="polite">{`${t('tour.progress', { n: step + 1, total: STEPS.length })}: ${t(k('title'))}`}</div>
      <div ref={popRef} tabIndex={-1} className={cx('tour-pop', !s.target && 'centered', modal && 'mini')} role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body"
        style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden', top: 0, left: 0 }}>
        <div className="tour-head">
          <span className="insight-ic" aria-hidden><Compass size={16} /></span>
          <span className="tour-step">{t('tour.progress', { n: step + 1, total: STEPS.length })}{mode === 'quick' && <> · {t('tour.modeQuick')}</>}</span>
          <span className="end" />
          <IconButton size="sm" label={t('tour.restart')} onClick={() => setStep(0)}><RotateCcw size={15} /></IconButton>
          <IconButton size="sm" label={t('tour.exit')} onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="tour-body">
          <h3 id="tour-title">{t(k('title'))}</h3>
          <p id="tour-body">{t(k('body'))}</p>
          {step === 0 && (
            <div className="tour-welcome-art">
              <span className="tour-chip"><Num>01</Num> {t('stage.s1')}</span>
              <span className="tour-chip"><Num>02</Num> {t('stage.s2')}</span>
              <span className="tour-chip"><Num>03</Num> {t('stage.s3')}</span>
              <span className="tour-chip tour-chip-ops"><Num>04</Num> {t('stage.s4')}</span>
            </div>
          )}
          {s.task && (
            <div className={cx('tour-task', done && 'done')}>
              {done ? <CircleCheck size={16} /> : <MousePointerClick size={16} />}
              <span>{done ? t('tour.taskDone') : t(k('task'))}</span>
            </div>
          )}
          {step === 0 && (
            <div className="tour-modes" role="group" aria-label={t('tour.start')}>
              <button type="button" className="tour-mode" onClick={() => go(1, 'full')}><strong>{t('tour.full')}</strong><span>{t('tour.fullSub', { n: stepsFor('full').length })}</span><span className="tour-mode-desc">{t('tour.fullDesc')}</span></button>
              <button type="button" className="tour-mode" onClick={() => go(1, 'quick')}><strong>{t('tour.quick')}</strong><span>{t('tour.quickSub', { n: stepsFor('quick').length })}</span><span className="tour-mode-desc">{t('tour.quickDesc')}</span></button>
            </div>
          )}
          {step === 0 && heroRec(c).status !== 'pending' && (
            <div className="tour-task">
              <RotateCcw size={16} aria-hidden /><span className="grow">{t('tour.dirty')}</span>
              <Button size="sm" onClick={() => reset()}>{t('tour.resetDemo')}</Button>
            </div>
          )}
          {step === 0 && <div className="row gap-2 small"><FlaskConical size={14} aria-hidden />{t('tour.simNote')}</div>}
          <div className="tour-keys" aria-hidden>{t('tour.keys')}</div>
        </div>
        <div className="tour-prog" role="progressbar" aria-label={t('tour.progress', { n: step + 1, total: STEPS.length })} aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length}><i style={{ inlineSize: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="tour-foot">
          {step === 0 ? <Button variant="ghost" size="sm" onClick={onClose}>{t('tour.skip')}</Button>
            : <Button variant="ghost" size="sm" iconStart={<ArrowLeft size={16} className="flip-rtl" />} onClick={() => go(step - 1)}>{t('tour.prev')}</Button>}
          {last && <Button variant="ghost" size="sm" iconStart={<RotateCcw size={14} />} onClick={() => { reset(); setStep(0); }}>{t('tour.resetDemo')}</Button>}
          <span className="end" />
          {s.task && !done && <Button size="sm" iconStart={<MousePointerClick size={16} />} onClick={doIt}>{t('tour.doIt')}</Button>}
          {last ? <Button variant="primary" size="sm" iconStart={<Check size={16} />} onClick={onClose}>{t('tour.finish')}</Button>
            : <Button variant="primary" size="sm" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => go(step + 1)}>{t('tour.next')}</Button>}
        </div>
      </div>
    </>, document.body);
}
