import { useMemo, useState } from 'react';
import { ArrowRight, PencilLine, Scale, Send } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA, HERO_ID } from '../store/seed';
import { employeeById, planById, regionById } from '../store/reference';
import type { Notification, Recommendation, RecommendationType } from '../store/types';
import { Alert, Button, Card, cx, EmptyState, Num, PageHeader, Select, Tabs } from '../components/ui';
import { NotifStatusPill, RecStatus, RecTypeChip, SegmentBadge, StageBadge } from '../components/ui/status';
import { HBars } from '../components/charts';
import { notifFor } from '../components/Workflow';
import { Kpi } from '../components/Widgets';
import { ACTIONABLE } from '../services/engine';
import { CustomerCell, Pager, Prov, useScope } from './common';
import { RecNotFound, RecReview } from './RecReview';
import { NotificationsTab } from './Alerts';

/** Lifecycle views of the unified Smart Recommendations workspace (internal review → customer delivery). */
type View = 'pending' | 'approved' | 'scheduled' | 'sent' | 'rejected' | 'noAction' | 'all' | 'log';
const VIEWS: View[] = ['pending', 'approved', 'scheduled', 'sent', 'rejected', 'noAction', 'all', 'log'];
const PAGE = 12;

export function lifecycleOf(r: Recommendation, n: Notification | undefined): Exclude<View, 'all' | 'log'> {
  if (r.status === 'pending' || r.status === 'escalated') return 'pending';
  if (r.status === 'rejected' || r.status === 'expired') return 'rejected';
  if (!ACTIONABLE(r.type)) return 'noAction';
  if (!n || n.status === 'approved' || n.status === 'pending') return 'approved';
  if (n.status === 'scheduled') return 'scheduled';
  return 'sent';
}

export function Recommendations({ id }: { id?: string }) {
  const { view, state } = useDemo();
  const tabFromRoute = VIEWS.includes(state.route.tab as View) ? (state.route.tab as View) : undefined;
  if (id) {
    const rec = view.recList.find((r) => r.id === id);
    return rec ? <RecReview rec={rec} /> : <RecNotFound id={id} />;
  }
  return <RecList initial={tabFromRoute} />;
}

function RecList({ initial }: { initial?: View }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav, me } = useDemo();
  const scope = useScope();
  const isAdmin = state.route.role === 'admin';
  const [tab, setTab] = useState<View>(initial ?? 'pending');
  const [type, setType] = useState<RecommendationType | 'all'>('all');
  const [prio, setPrio] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [page, setPage] = useState(0);
  const set = new Set(scope);
  // recommendations an employee closed as "no action" stay visible so the decision is auditable
  const base = view.recList.filter((r) => (ACTIONABLE(r.type) || (r.status === 'modified' && !!r.decidedAt)) && set.has(r.customerId) && (isAdmin || r.assigneeId === me.id));
  const life = useMemo(() => Object.fromEntries(base.map((r) => [r.id, lifecycleOf(r, notifFor(r, state.notifications))])), [base, state.notifications]); // eslint-disable-line react-hooks/exhaustive-deps
  const inTab = (r: Recommendation, v: View) => v === 'all' || life[r.id] === v;
  const rows = useMemo(() => base.filter((r) => inTab(r, tab) && (type === 'all' || r.type === type) && (prio === 'all' || r.priority === prio))
    .sort((a, b) => (a.customerId === HERO_ID ? -1 : b.customerId === HERO_ID ? 1 : 0) || (a.status === 'escalated' ? -1 : 0) - (b.status === 'escalated' ? -1 : 0) || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])),
  [base, tab, type, prio, life]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = base.filter((r) => life[r.id] === 'pending');
  const byType = Object.entries(pending.reduce((m, r) => { m[r.type] = (m[r.type] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  const revenue = pending.reduce((a, r) => a + r.estimatedBusinessImpact.monthlyRevenueDeltaSar, 0);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const count = (v: View) => (v === 'log' ? state.notifications.filter((n) => set.has(n.customerId)).length : base.filter((r) => inTab(r, v)).length);
  const go = (v: View) => { setTab(v); setPage(0); };
  const open = (r: Recommendation) => nav({ page: 'recommendations', id: r.id });

  // illustrative scenarios from real synthetic customers
  const scenA = view.recList.find((r) => r.type === 'downgrade_plan' || r.type === 'discount_current_plan');
  const scenB = view.recByCustomer[HERO_ID];
  const pool = Object.values(view.analyses).reduce((acc, a) => {
    const allow = planById[DATA.subscriptions[a.customerId].planId].dataAllowanceGb;
    if (allow === null) return acc;
    const diff = allow - a.forecast.predictedCycleUsageGb;
    if (a.segment === 'downgrade_opportunity') acc.unused += Math.max(0, diff);
    if (a.segment === 'upgrade_required') acc.short += Math.max(0, -diff);
    return acc;
  }, { unused: 0, short: 0 });

  return (
    <div className="stack">
      <PageHeader title={t('nav.recommendations')} subtitle={isAdmin ? t('sr.sub') : t('sr.subEmp')} />
      <div className="kpis">
        <Kpi label={t('sr.tab.pending')} value={fmt.num(pending.length)} foot={t('recs.k.escalated', { n: base.filter((r) => r.status === 'escalated').length })} />
        <Kpi label={t('sr.tab.approved')} value={fmt.num(count('approved'))} />
        <Kpi label={t('sr.tab.sent')} value={fmt.num(count('sent'))} foot={t('rv.dl.simTag')} />
        <Kpi label={t('recs.k.revenue')} value={fmt.sarSigned(revenue)} est foot={t('recs.k.perMonth')} />
      </div>

      <div className="grid g-12">
        <Card className={tab === 'log' ? 'span-12' : 'span-8'} pad={false} tour="rec-queue">
          <div className="card-h" style={{ paddingBlockEnd: 0 }}>
            <Tabs className="sr-tabs" value={tab} onChange={go} items={VIEWS.map((v) => ({ value: v, label: t(`sr.tab.${v}` as StringKey), count: count(v) }))} />
          </div>
          {tab === 'log' ? <div className="sr-log"><p className="small muted sr-log-sub">{t('sr.logSub')}</p><NotificationsTab embedded /></div> : <>
            <div className="filterbar">
              <Select sizeSm value={type} onChange={(e) => { setType(e.target.value as RecommendationType); setPage(0); }} aria-label={t('rec.type')}>
                <option value="all">{t('recs.allTypes')}</option>{[...new Set(base.map((r) => r.type))].map((x) => <option key={x} value={x}>{t(`rec.${x}` as StringKey)}</option>)}
              </Select>
              <Select sizeSm value={prio} onChange={(e) => { setPrio(e.target.value as typeof prio); setPage(0); }} aria-label={t('rec.priority')}>
                <option value="all">{t('recs.allPrio')}</option>{(['high', 'medium', 'low'] as const).map((x) => <option key={x} value={x}>{t(`prio.${x}` as StringKey)}</option>)}
              </Select>
            </div>
            {shown.length === 0 ? <EmptyState title={t('recs.empty')} body={t('recs.emptyBody')} /> : (
              <div className="rec-list">
                {shown.map((r) => {
                  const n = notifFor(r, state.notifications);
                  const lc = life[r.id];
                  return (
                    <div key={r.id} className={cx('rec-row', r.customerId === HERO_ID && 'is-hero')} data-tour={r.customerId === HERO_ID ? 'rec-hero' : undefined}>
                      <div className="rec-row-main" role="link" tabIndex={0} onClick={() => open(r)} onKeyDown={(e) => e.key === 'Enter' && open(r)}>
                        <CustomerCell id={r.customerId} sub={L(regionById[customerById[r.customerId].regionId].name)} />
                        <span className="row gap-2 wrap"><RecTypeChip type={r.type} /><SegmentBadge seg={view.analyses[r.customerId].segment} size="sm" short /><span className={`prio-dot p-${r.priority}`}>{t(`prio.${r.priority}` as StringKey)}</span>{r.status !== 'pending' && <RecStatus status={r.status} />}</span>
                        <span className="small">{L(r.option.summary)}</span>
                        <span className="sr-meta small muted">
                          <span className="row gap-1"><StageBadge n={3} />{t('sr.origin')}</span>
                          <span>{t('sr.reviewer', { name: L(employeeById[r.assigneeId].name) })}</span>
                          <span>{t('sr.recipient')}</span>
                          {n && <span className="row gap-1">{t('sr.delivery', { status: '' })}<NotifStatusPill status={n.status} /></span>}
                          {r.requiresEscalation && !isAdmin && r.status === 'pending' && <span className="tone-warning">{t('rec.needsEscalation')}</span>}
                        </span>
                      </div>
                      <div className="row gap-2 wrap dec-btns dec-btns-compact">
                        {lc === 'pending' && (isAdmin || r.status === 'pending')
                          ? <Button size="sm" variant="primary" iconStart={<PencilLine size={16} />} onClick={() => open(r)} data-tour={r.customerId === HERO_ID ? 'approve-btn' : undefined}>{t('sr.review')}</Button>
                          : lc === 'approved' ? <Button size="sm" variant="primary" iconStart={<Send size={16} />} onClick={() => open(r)}>{t('sr.prepare')}</Button>
                            : <Button size="sm" variant="ghost" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => open(r)}>{t('sr.open')}</Button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <Pager page={page} pages={Math.ceil(rows.length / PAGE)} onPage={setPage} total={rows.length} />
          </>}
        </Card>
        {tab !== 'log' && (
          <div className="span-4 stack">
            <Card title={t('sr.flow')}>
              <ol className="sr-flow small">
                {(['origin', 'reviewer', 'approver', 'recipient'] as const).map((k) => <li key={k}><strong>{t(`rv.role.${k}` as StringKey)}</strong><span className="muted">{k === 'origin' ? t('rv.role.originV') : k === 'reviewer' ? t('rv.role.approverReviewer') : k === 'approver' ? t('rv.role.approverAdmin') : t('rv.role.recipientV')}</span></li>)}
              </ol>
              <p className="small muted" style={{ marginBlockStart: 8 }}>{t('sr.flowBody')}</p>
            </Card>
            <Card title={t('recs.byType')} subtitle={t('recs.pendingOnly')}>
              <HBars rows={byType.map(([k, v]) => ({ label: t(`rec.${k}` as StringKey), value: v }))} format={(n) => fmt.num(n)} />
            </Card>
            <Card title={<><Scale size={16} aria-hidden />{t('recs.principle')}</>}>
              <p className="small" style={{ lineHeight: 1.8 }}>{t('recs.principleBody')}</p>
            </Card>
          </div>
        )}
      </div>

      {tab !== 'log' && (
        <div className="grid g-12">
          {scenA && <Scenario className="span-6" k="A" rec={scenA} />}
          <Scenario className="span-6" k="B" rec={scenB} />
          <Card className="span-12" title={t('alloc.title')} actions={<Prov kind="proposed" />} tour="allocation">
            <div className="alloc">
              <div className="alloc-side"><span className="overline">{t('alloc.unused')}</span><Num className="alloc-n">{fmt.gb(Math.round(pool.unused))}</Num><span className="small muted">{t('alloc.unusedSub')}</span></div>
              <ArrowRight size={22} className="flip-rtl muted" aria-hidden />
              <div className="alloc-side"><span className="overline">{t('alloc.short')}</span><Num className="alloc-n">{fmt.gb(Math.round(pool.short))}</Num><span className="small muted">{t('alloc.shortSub')}</span></div>
              <Alert tone="neutral" title={t('alloc.warnTitle')}>{t('alloc.warnBody')}</Alert>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function Scenario({ k, rec, className }: { k: 'A' | 'B'; rec: Recommendation; className?: string }) {
  const { t, L, fmt } = useI18n();
  const { view, nav } = useDemo();
  const a = view.analyses[rec.customerId];
  const plan = planById[DATA.subscriptions[rec.customerId].planId];
  return (
    <Card className={className} title={t(`scen.${k}.title` as StringKey)} subtitle={t(`scen.${k}.sub` as StringKey)} actions={<Prov kind="simulated" />}>
      <div className="scen">
        <div className="scen-row"><span className="muted small">{t('scen.plan')}</span><span className="small strong">{L(plan.name)} · <Num>{plan.dataAllowanceGb === null ? '∞' : fmt.gb(plan.dataAllowanceGb)}</Num> · <Num>{fmt.sar(plan.monthlyPriceSar)}</Num></span></div>
        <div className="scen-row"><span className="muted small">{t('scen.need')}</span><span className="small strong"><Num>{fmt.gb(a.forecast.predictedCycleUsageGb)}</Num></span></div>
        <div className="scen-opts">
          {[rec.option, ...rec.alternatives].slice(0, 3).map((o, i) => (
            <div key={i} className={cx('scen-opt', i === 0 && 'on')}><RecTypeChip type={o.type} /><span className="small">{L(o.summary)}</span></div>
          ))}
        </div>
        <button className="link small" onClick={() => nav({ page: 'customers', id: rec.customerId })}>{t('scen.open', { name: L(customerById[rec.customerId].name) })}</button>
      </div>
    </Card>
  );
}
