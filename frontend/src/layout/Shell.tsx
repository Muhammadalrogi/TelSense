import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BarChart3, Bell, BellRing, Database, FlaskConical, Headset, Languages, LayoutDashboard, Map, Menu, Moon, MoreHorizontal, PanelLeftClose, PanelLeftOpen,
  PieChart, Play, Radar, RotateCcw, Settings, ShieldCheck, ClipboardCheck, Sun, Users, Workflow, X, Hourglass, CircleCheck, ArrowUpRight, TriangleAlert, HandCoins,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { DATA } from '../store/seed';
import { PERSONAS } from '../store/reference';
import type { InboxItem, Role } from '../store/types';
import { ACTIONABLE } from '../services/engine';
import { Avatar, Button, CountBadge, cx, Dropdown, IconButton, Modal, Num, SearchField } from '../components/ui';
import { SegmentBadge } from '../components/ui/status';
import { useTour } from '../tour/TourContext';

/** Approved TelSense symbol (vector, from the design system) — used where only the mark fits, e.g. the collapsed sidebar. */
export function BrandSymbol({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 301 275" width={size} height={Math.round((size * 275) / 301)} aria-hidden="true" focusable="false" className="brand-symbol">
      <path fill="currentColor" d="M128 0H301V145H246V55H128Z M110 100H191V177H110Z M0 133H55V220H176V275H0Z" />
    </svg>
  );
}

/** Full lockup: only the current theme's artwork is requested (right-sized copies of the approved files). */
export function Logo({ compact }: { compact?: boolean }) {
  const { theme } = useI18n();
  if (compact) return <span className="row logo-mark" aria-label="TelSense" role="img"><BrandSymbol size={26} /></span>;
  return (
    <span className="row" dir="ltr">
      {theme === 'dark'
        ? <img src="/brand/logo-reversed-dark-h78.png" alt="TelSense" className="logo logo-dark" width={88} height={26} decoding="async" />
        : <img src="/brand/logo-primary-light-h78.png" alt="TelSense" className="logo logo-light" width={99} height={26} decoding="async" />}
    </span>
  );
}

type NavItem = { page: string; icon: typeof Users; label: StringKey; count?: number; countTone?: 'brand' | 'danger' | 'muted' };
type NavGroup = { label: StringKey; items: NavItem[] };

export const ROLE_HOME: Record<Role, string> = { admin: 'overview', employee: 'home' };

export function useNavGroups(role: Role): NavGroup[] {
  const { view, state, me } = useDemo();
  const pending = view.recList.filter((r) => ACTIONABLE(r.type) && (r.status === 'pending' || (role === 'admin' && r.status === 'escalated')) && (role === 'admin' || r.assigneeId === me.id)).length;
  const myCustomers = role === 'employee' ? new Set(DATA.customers.filter((c) => PERSONAS.employee.regions.includes(c.regionId)).map((c) => c.id)) : null;
  const high = view.alertList.filter((a) => a.status === 'open' && a.severity === 'high' && (!myCustomers || myCustomers.has(a.customerId))).length;
  const running = state.runs.filter((r) => r.status === 'running' || r.status === 'queued').length;
  if (role === 'admin') return [
    { label: 'navg.monitor', items: [{ page: 'overview', icon: LayoutDashboard, label: 'nav.overview' }, { page: 'regions', icon: Map, label: 'nav.regions' }, { page: 'reports', icon: BarChart3, label: 'nav.reports' }, { page: 'roi', icon: HandCoins, label: 'nav.roi' }] },
    { label: 'navg.customers', items: [{ page: 'customers', icon: Users, label: 'nav.customers' }, { page: 'segments', icon: PieChart, label: 'nav.segments' }, { page: 'alerts', icon: BellRing, label: 'nav.alerts', count: high, countTone: 'danger' }] },
    { label: 'navg.intelligence', items: [{ page: 'recommendations', icon: ClipboardCheck, label: 'nav.recommendations', count: pending, countTone: 'brand' }, { page: 'market', icon: Radar, label: 'nav.market' }, { page: 'pipelines', icon: Workflow, label: 'nav.pipelines', count: running, countTone: 'brand' }] },
    { label: 'navg.system', items: [{ page: 'sources', icon: Database, label: 'nav.sources' }, { page: 'settings', icon: Settings, label: 'nav.settings' }] },
  ];
  return [
    { label: 'navg.workspace', items: [
      { page: 'home', icon: LayoutDashboard, label: 'nav.home' }, { page: 'customers', icon: Users, label: 'nav.myCustomers' },
      { page: 'recommendations', icon: ClipboardCheck, label: 'nav.recommendations', count: pending, countTone: 'brand' }, { page: 'alerts', icon: BellRing, label: 'nav.alerts', count: high, countTone: 'danger' },
    ] },
    { label: 'navg.reference', items: [{ page: 'market', icon: Radar, label: 'nav.market' }, { page: 'settings', icon: Settings, label: 'nav.settings' }] },
  ];
}

export function RoleSwitcher({ compact }: { compact?: boolean }) {
  const { state, nav } = useDemo();
  const { t } = useI18n();
  const role = state.route.role;
  const items: { r: Role; icon: typeof Users; label: StringKey }[] = [{ r: 'admin', icon: ShieldCheck, label: 'role.admin' }, { r: 'employee', icon: Headset, label: 'role.employee' }];
  return (
    <div className={cx('rolesw', compact && 'rolesw-compact')} data-tour="role-switcher">
      <span className="demo-pill" title={t('demo.roleHint')}><FlaskConical size={12} aria-hidden />{t('demo.label')}</span>
      <div className="seg" role="radiogroup" aria-label={t('demo.switchRole')}>
        {items.map((it) => (
          <button key={it.r} role="radio" aria-checked={role === it.r} className={cx('seg-item', role === it.r && 'on')} onClick={() => nav({ role: it.r, page: ROLE_HOME[it.r] })}>
            <it.icon size={14} aria-hidden /><span className="seg-label">{t(it.label)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const INBOX_ICON: Record<InboxItem['kind'], typeof Bell> = { rec_pending: Hourglass, alert_high: TriangleAlert, notif_accepted: CircleCheck, run_done: Workflow, escalated: ArrowUpRight };
const INBOX_TONE: Record<InboxItem['kind'], string> = { rec_pending: 'warning', alert_high: 'error', notif_accepted: 'success', run_done: 'brand', escalated: 'brand' };

export function Inbox() {
  const { state, view, dispatch, nav, me } = useDemo();
  const { t, fmt, L } = useI18n();
  const [open, setOpen] = useState(false);
  const role = state.route.role;
  const myPending = view.recList.filter((r) => ACTIONABLE(r.type) && r.status === 'pending' && r.assigneeId === me.id).length;
  const items = state.inbox.filter((n) => n.role === role).slice(0, 8);
  const unread = items.filter((n) => !n.read).length;
  const text = (n: InboxItem) => {
    const p: Record<string, string | number> = { ...n.params };
    if (n.kind === 'rec_pending') p.n = myPending;
    const c = DATA.customers.find((x) => x.id === p.id); if (c) p.name = L(c.name);
    return t(`inbox.${n.kind}` as StringKey, p);
  };
  return (
    <Dropdown open={open} setOpen={setOpen} width={340}
      trigger={<IconButton label={unread ? `${t('header.notifications')} ${unread}` : t('header.notifications')} onClick={() => setOpen(!open)} aria-expanded={open}><Bell size={18} /><CountBadge n={unread} tone="danger" decorative /></IconButton>}>
      <div className="row between dd-head">
        <strong className="small strong">{t('header.notifications')}</strong>
        {unread > 0 && <button className="link small" onClick={() => dispatch({ type: 'READ_INBOX', role })}>{t('header.markAllRead')}</button>}
      </div>
      {items.length === 0 && <p className="small muted" style={{ padding: 12 }}>{t('header.noNotifications')}</p>}
      {items.map((n) => {
        const Ic = INBOX_ICON[n.kind];
        return (
          <button key={n.id} className={cx('notif', !n.read && 'unread')} onClick={() => { dispatch({ type: 'READ_INBOX', role }); if (n.target) nav(n.target); setOpen(false); }}>
            <span className={cx('notif-ic', `tone-${INBOX_TONE[n.kind]}`)}><Ic size={16} /></span>
            <span className="col grow" style={{ alignItems: 'flex-start' }}><span className="notif-t">{text(n)}</span><span className="notif-m">{fmt.rel(n.at)}</span></span>
          </button>
        );
      })}
    </Dropdown>
  );
}

function useResetDialog() {
  const { t } = useI18n();
  const { reset } = useDemo();
  const tour = useTour();
  const [open, setOpen] = useState(false);
  const modal = (
    <Modal open={open} onClose={() => setOpen(false)} title={t('demo.resetTitle')} size="sm"
      footer={<><Button onClick={() => setOpen(false)}>{t('common.cancel')}</Button><Button variant="primary" iconStart={<RotateCcw size={16} />} onClick={() => { tour.stop(); reset(); setOpen(false); }}>{t('demo.reset')}</Button></>}>
      <p className="muted">{t('demo.resetBody')}</p>
    </Modal>
  );
  return { open: () => setOpen(true), modal };
}

/** The guided tour's entry point in both workspaces: labelled, accent-coloured, with a short pulse on first arrival. */
function TourButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  const [fresh] = useState(() => { try { return !sessionStorage.getItem('telsense.v2.tourSeen'); } catch { return false; } });
  const go = () => { try { sessionStorage.setItem('telsense.v2.tourSeen', '1'); } catch { /* storage unavailable */ } onClick(); };
  return (
    <button type="button" className={cx('tour-btn', fresh && 'is-fresh')} onClick={go} data-tour="tour-button" aria-label={t('tour.startName')}>
      <span className="tour-btn-ic" aria-hidden><Play size={14} /></span>
      <span className="tour-btn-t tour-btn-long">{t('tour.name')}</span>
      <span className="tour-btn-t tour-btn-short">{t('tour.nameShort')}</span>
    </button>
  );
}

export function HeaderControls() {
  const { lang, setLang, theme, setTheme, t } = useI18n();
  const tour = useTour();
  const resetDlg = useResetDialog();
  const [more, setMore] = useState(false);
  return (
    <>
      <TourButton onClick={() => tour.start()} />
      <span className="hdr-full row gap-2">
        <IconButton label={t('demo.reset')} onClick={resetDlg.open}><RotateCcw size={18} /></IconButton>
        <span className="hdr-sep" />
      </span>
      <button className="btn btn-ghost btn-sm hdr-lang hdr-opt" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} data-tour="lang">
        <Languages size={16} aria-hidden /><span className="sr-only">{t('header.language')}: </span><span lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'EN' : 'عربي'}</span>
      </button>
      <IconButton className="hdr-opt" label={theme === 'light' ? t('header.dark') : t('header.light')} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </IconButton>
      <Inbox />
      <span className="hdr-more">
        <Dropdown open={more} setOpen={setMore} width={240}
          trigger={<IconButton label={t('header.more')} onClick={() => setMore(!more)} aria-expanded={more}><MoreHorizontal size={18} /></IconButton>}>
          <button className="dd-item" onClick={() => { setMore(false); resetDlg.open(); }}><RotateCcw size={16} />{t('demo.reset')}</button>
          {/* very narrow phones: language and theme move here so the header never scrolls sideways (WCAG 1.4.10) */}
          <button className="dd-item dd-narrow" onClick={() => { setMore(false); setLang(lang === 'ar' ? 'en' : 'ar'); }}><Languages size={16} />{t('header.language')}: <span lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'English' : 'العربية'}</span></button>
          <button className="dd-item dd-narrow" onClick={() => { setMore(false); setTheme(theme === 'light' ? 'dark' : 'light'); }}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}{theme === 'light' ? t('header.dark') : t('header.light')}</button>
        </Dropdown>
      </span>
      {resetDlg.modal}
    </>
  );
}

function GlobalSearch() {
  const { state, nav } = useDemo();
  const { t, L } = useI18n();
  const { view } = useDemo();
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return DATA.customers.filter((c) => c.id.toLowerCase().includes(s) || c.name.ar.includes(q.trim()) || c.name.en.toLowerCase().includes(s) || c.msisdnMasked.endsWith(s)).slice(0, 6);
  }, [q]);
  return (
    <div className="dd hdr-search">
      <SearchField value={q} onChange={setQ} placeholder={t('header.search')} label={t('header.search')} />
      {results.length > 0 && (
        <div className="dd-menu dd-start" style={{ inlineSize: 360 }} role="listbox">
          {results.map((c) => (
            <button key={c.id} className="dd-item" onClick={() => { nav({ page: 'customers', id: c.id, role: state.route.role }); setQ(''); }}>
              <Num className="mono muted">{c.id}</Num><span className="ellipsis grow">{L(c.name)}</span><SegmentBadge seg={view.analyses[c.id].segment} size="sm" short />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, nav } = useDemo();
  const { t, L } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const role = state.route.role;
  const groups = useNavGroups(role);
  const user = role === 'admin' ? PERSONAS.admin : PERSONAS.employee;
  const active = state.route.page;
  useEffect(() => { setDrawer(false); }, [state.route.page, state.route.id, role]);
  useEffect(() => {
    if (!drawer) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [drawer]);
  return (
    <div className={cx('shell', collapsed && 'collapsed', drawer && 'drawer-open')}>
      <a href="#main" className="skip">{t('a11y.skip')}</a>
      <div className="sb-scrim" onClick={() => setDrawer(false)} aria-hidden />
      <aside className="sidebar" aria-label={t('nav.label')} id="app-sidebar">
        <div className="sb-brand">
          <a href="#/welcome" className="sb-home" aria-label={t('pub.home')}><span className="logo-full"><Logo /></span><span className="logo-compact"><Logo compact /></span></a>
          <IconButton className="sb-close" label={t('common.close')} onClick={() => setDrawer(false)}><X size={18} /></IconButton>
        </div>
        <div className="sb-mobile-role"><RoleSwitcher /></div>
        <nav className="sb-nav" data-tour="sidebar">
          {groups.map((g) => (
            <div key={g.label} className="sb-sec">
              <div className="sb-group overline">{t(g.label)}</div>
              {g.items.map((it) => (
                <button key={it.page} className={cx('nav', active === it.page && 'on')} onClick={() => nav({ page: it.page })} aria-current={active === it.page ? 'page' : undefined} data-tip={collapsed ? t(it.label) : undefined} data-tour={`nav-${it.page}`}>
                  <it.icon size={18} aria-hidden /><span className="nav-label">{t(it.label)}</span>
                  {it.count ? <CountBadge n={it.count} tone={it.countTone} /> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sb-foot">
          <button className="nav sb-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? t('nav.expand') : t('nav.collapse')} data-tip={collapsed ? t('nav.expand') : undefined}>
            {collapsed ? <PanelLeftOpen size={18} className="flip-rtl" /> : <PanelLeftClose size={18} className="flip-rtl" />}<span className="nav-label">{t('nav.collapse')}</span>
          </button>
          <div className="sb-user">
            <Avatar name={user.name} />
            <div className="sb-user-text"><strong className="ellipsis">{L(user.name)}</strong><span className="ellipsis">{L(user.title)}</span></div>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="header">
          <IconButton className="hdr-menu" label={t('nav.open')} onClick={() => setDrawer(true)} aria-expanded={drawer} aria-controls="app-sidebar"><Menu size={20} /></IconButton>
          <span className="hdr-logo"><Logo /></span>
          <GlobalSearch />
          <div className="end row gap-2">
            <span className="hdr-role"><RoleSwitcher /></span>
            <span className="hdr-sep hdr-role" />
            <HeaderControls />
          </div>
        </header>
        <div className="demo-note" role="note"><FlaskConical size={13} aria-hidden /><span>{t('demo.note')}</span></div>
        <main id="main" className="content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
