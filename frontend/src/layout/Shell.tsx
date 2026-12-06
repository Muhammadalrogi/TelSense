import { useMemo, useState, type ReactNode } from 'react';
import {
  BarChart3, Bell, ClipboardCheck, Compass, Database, LayoutDashboard, ListChecks, Map, Moon, PanelLeftClose, PanelLeftOpen,
  RotateCcw, Settings, Sun, Ticket, Workflow, Languages, ShieldCheck, UserRound, Headset, Plus, Inbox, CircleCheck, CircleAlert, Hourglass, ClipboardList, FlaskConical, Check,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { employeeById, PERSONAS } from '../store/reference';
import type { Notification, Role } from '../store/types';
import { Avatar, Button, CountBadge, cx, Dropdown, IconButton, Modal, Num, SearchField } from '../components/ui';
import { useTour } from '../tour/TourContext';

export function Logo({ compact }: { compact?: boolean }) {
  return compact ? (
    <span className="row" dir="ltr" style={{ inlineSize: 28, overflow: 'hidden' }} aria-label="TelSense">
      <img src="/brand/logo-primary-light.png" alt="" className="logo logo-light" style={{ maxInlineSize: 'none', objectFit: 'cover', objectPosition: 'left' }} />
      <img src="/brand/logo-reversed-dark.png" alt="" className="logo logo-dark" style={{ maxInlineSize: 'none' }} />
    </span>
  ) : (
    <span className="row" aria-label="TelSense" dir="ltr">
      <img src="/brand/logo-primary-light.png" alt="TelSense" className="logo logo-light" />
      <img src="/brand/logo-reversed-dark.png" alt="TelSense" className="logo logo-dark" />
    </span>
  );
}

type NavItem = { page: string; icon: typeof Ticket; label: StringKey; count?: number; countTone?: 'brand' | 'muted' };

export function useNav(role: Role): NavItem[] {
  const { state } = useDemo();
  const pending = state.plans.filter((p) => p.status === 'pending').length;
  const unassigned = state.plans.filter((p) => (p.status === 'approved' || p.status === 'modified') && !p.tasksAssigned).length;
  const myOpen = state.tasks.filter((t) => t.assigneeId === PERSONAS.employee.id && t.status !== 'done').length;
  if (role === 'admin') return [
    { page: 'overview', icon: LayoutDashboard, label: 'nav.overview' },
    { page: 'tickets', icon: Ticket, label: 'nav.tickets', count: state.tickets.filter((t) => t.status === 'new').length, countTone: 'muted' },
    { page: 'sources', icon: Database, label: 'nav.sources' },
    { page: 'pipelines', icon: Workflow, label: 'nav.pipelines', count: state.runs.filter((r) => r.status === 'running').length, countTone: 'brand' },
    { page: 'plans', icon: ClipboardCheck, label: 'nav.plans', count: pending + unassigned, countTone: 'brand' },
    { page: 'tasks', icon: ListChecks, label: 'nav.tasks' },
    { page: 'regions', icon: Map, label: 'nav.regions' },
    { page: 'reports', icon: BarChart3, label: 'nav.reports' },
  ];
  if (role === 'employee') return [
    { page: 'dashboard', icon: LayoutDashboard, label: 'nav.myDashboard' },
    { page: 'tickets', icon: Ticket, label: 'nav.relatedTickets' },
    { page: 'tasks', icon: ListChecks, label: 'nav.myTasks', count: myOpen, countTone: 'brand' },
  ];
  return [];
}

export const ROLE_HOME: Record<Role, string> = { admin: 'overview', employee: 'dashboard', customer: 'tickets' };

export function RoleSwitcher() {
  const { state, nav } = useDemo();
  const { t } = useI18n();
  const role = state.route.role;
  const items: { r: Role; icon: typeof Ticket; label: StringKey }[] = [
    { r: 'admin', icon: ShieldCheck, label: 'role.admin' }, { r: 'employee', icon: Headset, label: 'role.employee' }, { r: 'customer', icon: UserRound, label: 'role.customer' },
  ];
  return (
    <div className="rolesw" data-tour="role-switcher">
      <span className="demo-pill" title={t('demo.roleHint')}><FlaskConical size={12} aria-hidden />{t('demo.label')}</span>
      <div className="seg" role="radiogroup" aria-label={t('demo.switchRole')}>
        {items.map((it) => (
          <button key={it.r} role="radio" aria-checked={role === it.r} className={cx('seg-item', role === it.r && 'on')} onClick={() => nav({ role: it.r, page: ROLE_HOME[it.r] })}>
            <it.icon size={14} aria-hidden />{t(it.label)}
          </button>
        ))}
      </div>
    </div>
  );
}

function notifText(n: Notification, t: (k: StringKey, p?: Record<string, string | number>) => string) {
  return t(`notif.${n.kind}` as StringKey, n.params);
}
const NOTIF_ICON = { plan_pending: Hourglass, task_assigned: ClipboardList, status_update: Inbox, run_failed: CircleAlert, ticket_resolved: CircleCheck };
const NOTIF_TONE = { plan_pending: 'warning', task_assigned: 'brand', status_update: 'info', run_failed: 'error', ticket_resolved: 'success' };

export function Notifications() {
  const { state, dispatch, nav } = useDemo();
  const { t, fmt } = useI18n();
  const [open, setOpen] = useState(false);
  const role = state.route.role;
  const items = state.notifications.filter((n) => n.role === role).slice(0, 8);
  const unread = items.filter((n) => !n.read).length;
  return (
    <Dropdown open={open} setOpen={setOpen} width={360}
      trigger={<IconButton label={t('header.notifications')} onClick={() => setOpen(!open)} aria-expanded={open}><Bell size={18} /><CountBadge n={unread} tone="danger" /></IconButton>}>
      <div className="row between dd-head">
        <strong className="small strong">{t('header.notifications')}</strong>
        {unread > 0 && <button className="link small" onClick={() => dispatch({ type: 'READ_NOTIFS', role })}>{t('header.markAllRead')}</button>}
      </div>
      {items.length === 0 && <p className="small muted" style={{ padding: 12 }}>{t('header.noNotifications')}</p>}
      {items.map((n) => {
        const Ic = NOTIF_ICON[n.kind];
        return (
          <button key={n.id} className={cx('notif', !n.read && 'unread')} onClick={() => { dispatch({ type: 'READ_NOTIF', id: n.id }); if (n.target) nav(n.target); setOpen(false); }}>
            <span className={cx('notif-ic', `tone-${NOTIF_TONE[n.kind]}`)}><Ic size={16} /></span>
            <span className="col grow" style={{ alignItems: 'flex-start' }}><span className="notif-t">{notifText(n, t)}</span><span className="notif-m">{fmt.rel(n.at)}</span></span>
          </button>
        );
      })}
    </Dropdown>
  );
}

export function HeaderControls() {
  const { lang, setLang, theme, setTheme, t } = useI18n();
  const { reset } = useDemo();
  const tour = useTour();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <IconButton label={t('tour.restart')} onClick={() => tour.start()} data-tour="tour-button"><Compass size={18} /></IconButton>
      <IconButton label={t('demo.reset')} onClick={() => setConfirm(true)}><RotateCcw size={18} /></IconButton>
      <span className="hdr-sep" />
      <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label={t('header.language')} data-tour="lang">
        <Languages size={16} aria-hidden /><span lang={lang === 'ar' ? 'en' : 'ar'}>{lang === 'ar' ? 'EN' : 'عربي'}</span>
      </button>
      <IconButton label={theme === 'light' ? t('header.dark') : t('header.light')} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </IconButton>
      <Notifications />
      <Modal open={confirm} onClose={() => setConfirm(false)} title={t('demo.resetTitle')} size="sm"
        footer={<><Button onClick={() => setConfirm(false)}>{t('common.cancel')}</Button><Button variant="primary" iconStart={<RotateCcw size={16} />} onClick={() => { tour.stop(); reset(); setConfirm(false); }}>{t('demo.reset')}</Button></>}>
        <p className="muted">{t('demo.resetBody')}</p>
      </Modal>
    </>
  );
}

function GlobalSearch() {
  const { state, nav } = useDemo();
  const { t, L } = useI18n();
  const [q, setQ] = useState('');
  const role = state.route.role;
  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const s = q.trim().toLowerCase();
    return state.tickets.filter((x) => x.id.toLowerCase().includes(s) || L(x.title).toLowerCase().includes(s)).slice(-6).reverse();
  }, [q, state.tickets, L]);
  return (
    <div className="dd">
      <SearchField value={q} onChange={setQ} placeholder={t('header.search')} label={t('header.search')} />
      {results.length > 0 && (
        <div className="dd-menu dd-start" style={{ inlineSize: 360 }} role="listbox">
          {results.map((r) => (
            <button key={r.id} className="dd-item" onClick={() => { nav({ page: role === 'employee' ? 'tickets' : 'ticket', id: r.id, role: role === 'customer' ? 'admin' : role }); setQ(''); }}>
              <Num className="mono muted">{r.id}</Num><span className="ellipsis">{L(r.title)}</span>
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
  const role = state.route.role;
  const items = useNav(role);
  const emp = employeeById[PERSONAS.employee.id];
  const user = role === 'admin' ? { name: PERSONAS.admin.name, title: PERSONAS.admin.title } : { name: emp.name, title: emp.title };
  const active = state.route.page === 'ticket' ? 'tickets' : state.route.page;
  return (
    <div className={cx('shell', collapsed && 'collapsed')}>
      <aside className="sidebar" aria-label={t('nav.label')}>
        <div className="sb-brand"><span className="logo-full"><Logo /></span><span className="logo-compact"><Logo compact /></span></div>
        <div className="sb-group overline">{role === 'admin' ? t('nav.adminWorkspace') : t('nav.employeeWorkspace')}</div>
        <nav className="sb-nav" data-tour="sidebar">
          {items.map((it) => (
            <button key={it.page} className={cx('nav', active === it.page && 'on')} onClick={() => nav({ page: it.page })} aria-current={active === it.page ? 'page' : undefined} data-tip={collapsed ? t(it.label) : undefined} data-tour={`nav-${it.page}`}>
              <it.icon size={18} aria-hidden /><span className="nav-label">{t(it.label)}</span>
              {it.count ? <CountBadge n={it.count} tone={it.countTone} /> : null}
            </button>
          ))}
        </nav>
        <div className="sb-foot">
          <button className={cx('nav', active === 'settings' && 'on')} onClick={() => nav({ page: 'settings' })} data-tip={collapsed ? t('nav.settings') : undefined}>
            <Settings size={18} aria-hidden /><span className="nav-label">{t('nav.settings')}</span>
          </button>
          <button className="nav" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? t('nav.expand') : t('nav.collapse')} data-tip={collapsed ? t('nav.expand') : undefined}>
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
          <GlobalSearch />
          <div className="end row gap-2">
            <RoleSwitcher />
            <span className="hdr-sep" />
            <HeaderControls />
          </div>
        </header>
        <main id="main" className="content">{children}</main>
      </div>
    </div>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const { state, nav } = useDemo();
  const { t } = useI18n();
  const page = state.route.page === 'ticket' ? 'tickets' : state.route.page;
  return (
    <div className="portal">
      <header className="portal-bar">
        <div className="portal-bar-in">
          <Logo />
          <span className="tag">{t('portal.name')}</span>
          <nav className="portal-nav">
            <button className={cx('nav', page === 'tickets' && 'on')} onClick={() => nav({ page: 'tickets' })} data-tour="portal-tickets"><Inbox size={16} aria-hidden />{t('portal.myTickets')}</button>
            <button className={cx('nav', page === 'profile' && 'on')} onClick={() => nav({ page: 'profile' })}><UserRound size={16} aria-hidden />{t('portal.profile')}</button>
          </nav>
          <div className="end row gap-2">
            <Button variant="primary" size="sm" iconStart={<Plus size={16} />} onClick={() => nav({ page: 'submit' })} data-tour="portal-submit">{t('portal.submit')}</Button>
            <span className="hdr-sep" />
            <RoleSwitcher />
            <span className="hdr-sep" />
            <HeaderControls />
          </div>
        </div>
      </header>
      <main id="main" className="portal-content">{children}</main>
    </div>
  );
}

export { Check };
