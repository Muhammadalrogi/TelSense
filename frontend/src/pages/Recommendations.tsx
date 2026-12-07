import { useMemo, useState } from 'react';
import { ArrowRight, Info, Scale } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA, HERO_ID } from '../store/seed';
import { planById, regionById } from '../store/reference';
import type { Recommendation, RecommendationStatus, RecommendationType } from '../store/types';
import { Alert, Button, Card, cx, Drawer, EmptyState, Num, PageHeader, Select, Tabs } from '../components/ui';
import { RecStatus, RecTypeChip, SegmentBadge } from '../components/ui/status';
import { HBars } from '../components/charts';
import { DecisionButtons, useDecision } from '../components/Decision';
import { WorkflowTracker } from '../components/Workflow';
import { Kpi } from '../components/Widgets';
import { ACTIONABLE } from '../services/engine';
import { CustomerCell, Pager, Prov, useScope } from './common';

type View = 'pending' | 'approved' | 'rejected' | 'all';
const PAGE = 12;

export function Recommendations({ id }: { id?: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav, me } = useDemo();
  const scope = useScope();
  const dec = useDecision();
  const isAdmin = state.route.role === 'admin';
  const [tab, setTab] = useState<View>('pending');
  const [type, setType] = useState<RecommendationType | 'all'>('all');
  const [prio, setPrio] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(id ?? null);
  const set = new Set(scope);
  // recommendations an employee closed as "no action" stay visible (status: modified) so the decision is auditable
  const base = view.recList.filter((r) => (ACTIONABLE(r.type) || (r.status === 'modified' && !!r.decidedAt)) && set.has(r.customerId) && (isAdmin || r.assigneeId === me.id));
  const inTab = (r: Recommendation, v: View) => v === 'all' || (v === 'pending' ? r.status === 'pending' || r.status === 'escalated' : v === 'approved' ? r.status === 'approved' || r.status === 'modified' : r.status === 'rejected' || r.status === 'expired');
  const rows = useMemo(() => base.filter((r) => inTab(r, tab) && (type === 'all' || r.type === type) && (prio === 'all' || r.priority === prio))
    .sort((a, b) => (a.customerId === HERO_ID ? -1 : b.customerId === HERO_ID ? 1 : 0) || (a.status === 'escalated' ? -1 : 0) - (b.status === 'escalated' ? -1 : 0) || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])),
  [base, tab, type, prio]); // eslint-disable-line react-hooks/exhaustive-deps
  const pending = base.filter((r) => r.status === 'pending' || r.status === 'escalated');
  const byType = Object.entries(pending.reduce((m, r) => { m[r.type] = (m[r.type] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  const revenue = pending.reduce((a, r) => a + r.estimatedBusinessImpact.monthlyRevenueDeltaSar, 0);
  const saving = pending.reduce((a, r) => a + (r.estimatedCustomerBenefit.monthlySavingSar ?? 0), 0);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const cur = open ? view.recList.find((r) => r.id === open) : null;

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
      <PageHeader title={t('nav.recommendations')} subtitle={isAdmin ? t('recs.sub') : t('recs.subEmp')} />
      <div className="kpis">
        <Kpi label={t('recs.k.pending')} value={fmt.num(pending.length)} foot={t('recs.k.escalated', { n: base.filter((r) => r.status === 'escalated').length })} />
        <Kpi label={t('recs.k.approved')} value={fmt.num(base.filter((r) => r.status === 'approved' || r.status === 'modified').length)} />
        <Kpi label={t('recs.k.revenue')} value={fmt.sarSigned(revenue)} est foot={t('recs.k.perMonth')} />
        <Kpi label={t('recs.k.saving')} value={fmt.sar(saving)} est foot={t('recs.k.perMonth')} />
      </div>

      <div className="grid g-12">
        <Card className="span-8" pad={false} tour="rec-queue">
          <div className="card-h" style={{ paddingBlockEnd: 0 }}>
            <Tabs value={tab} onChange={(v) => { setTab(v); setPage(0); }} items={(['pending', 'approved', 'rejected', 'all'] as View[]).map((v) => ({ value: v, label: t(`recs.tab.${v}` as StringKey), count: base.filter((r) => inTab(r, v)).length }))} />
          </div>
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
              {shown.map((r) => (
                <div key={r.id} className={cx('rec-row', r.customerId === HERO_ID && 'is-hero')} data-tour={r.customerId === HERO_ID ? 'rec-hero' : undefined}>
                  <div className="rec-row-main" role="button" tabIndex={0} onClick={() => setOpen(r.id)} onKeyDown={(e) => e.key === 'Enter' && setOpen(r.id)}>
                    <CustomerCell id={r.customerId} sub={L(regionById[customerById[r.customerId].regionId].name)} />
                    <span className="row gap-2 wrap"><RecTypeChip type={r.type} /><SegmentBadge seg={view.analyses[r.customerId].segment} size="sm" short /><span className={`prio-dot p-${r.priority}`}>{t(`prio.${r.priority}` as StringKey)}</span>{r.status !== 'pending' && <RecStatus status={r.status} />}</span>
                    <span className="small">{L(r.option.summary)}</span>
                    <span className="small muted row gap-3 wrap">
                      <span>{t('rec.revenue')}: <Num>{fmt.sarSigned(r.estimatedBusinessImpact.monthlyRevenueDeltaSar)}</Num></span>
                      {r.estimatedCustomerBenefit.monthlySavingSar ? <span>{t('rec.saving')}: <Num>{fmt.sar(r.estimatedCustomerBenefit.monthlySavingSar)}</Num></span> : null}
                      <span>{t(`trig.${r.recommendedTiming.action}` as StringKey)}{r.recommendedTiming.sendAt ? <> · <Num>{fmt.date(r.recommendedTiming.sendAt)}</Num></> : null}</span>
                      {r.requiresEscalation && !isAdmin && <span className="tone-warning">{t('rec.needsEscalation')}</span>}
                    </span>
                  </div>
                  <DecisionButtons rec={r} open={dec.open} compact onDetails={() => setOpen(r.id)} />
                </div>
              ))}
            </div>
          )}
          <Pager page={page} pages={Math.ceil(rows.length / PAGE)} onPage={setPage} total={rows.length} />
        </Card>
        <div className="span-4 stack">
          <Card title={t('recs.byType')} subtitle={t('recs.pendingOnly')}>
            <HBars rows={byType.map(([k, v]) => ({ label: t(`rec.${k}` as StringKey), value: v }))} format={(n) => fmt.num(n)} />
          </Card>
          <Card title={<><Scale size={16} aria-hidden />{t('recs.principle')}</>}>
            <p className="small" style={{ lineHeight: 1.8 }}>{t('recs.principleBody')}</p>
          </Card>
        </div>
      </div>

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

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur ? L(customerById[cur.customerId].name) : ''} kicker={cur?.id} size="lg"
        footer={cur && <><Button variant="ghost" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'customers', id: cur.customerId })}>{t('recs.open360')}</Button><span className="grow" /><DecisionButtons rec={cur} open={(r, m) => { dec.open(r, m); }} compact /></>}>
        {cur && <RecDetail r={cur} />}
      </Drawer>
      {dec.dialog}
    </div>
  );
}

function RecDetail({ r }: { r: Recommendation }) {
  const { t, L, fmt } = useI18n();
  const { view } = useDemo();
  const a = view.analyses[r.customerId];
  return (
    <div className="stack">
      <div className="row gap-2 wrap"><RecTypeChip type={r.type} /><RecStatus status={r.status as RecommendationStatus} /><SegmentBadge seg={a.segment} size="sm" /></div>
      <p className="strong">{L(r.option.summary)}</p>
      <WorkflowTracker rec={r} className="wf-compact" />
      <div><div className="field-label">{t('rec.why')}</div><ul className="evlist small">{r.reasons.map((x, i) => <li key={i}><Info size={12} aria-hidden />{L(x)}</li>)}</ul></div>
      <dl className="kv small">
        {ACTIONABLE(r.type) && <>
          <dt>{t('rec.customerBenefit')}</dt><dd>{L(r.estimatedCustomerBenefit.description)}</dd>
          <dt>{t('rec.revenue')}</dt><dd><Num>{fmt.sarSigned(r.estimatedBusinessImpact.monthlyRevenueDeltaSar)}</Num> <span className="tag tag-sim">{t('est.short')}</span></dd>
          <dt>{t('rec.offerCost')}</dt><dd><Num>{fmt.sar(r.estimatedBusinessImpact.offerCostSar)}</Num></dd>
        </>}
        <dt>{t('rec.retention')}</dt><dd>{L(r.estimatedBusinessImpact.retentionValueNote)}</dd>
        <dt>{t('rec.timing')}</dt><dd>{t(`trig.${r.recommendedTiming.action}` as StringKey)}{r.recommendedTiming.sendAt && <> · <Num>{fmt.dateTime(r.recommendedTiming.sendAt)}</Num></>}</dd>
        <dt>{t('c360.confidence')}</dt><dd><Num>{fmt.pct(r.confidence)}</Num></dd>
      </dl>
      {r.alternatives.length > 0 && <div><div className="field-label">{t('rec.alternatives', { n: r.alternatives.length })}</div><ul className="col gap-2">{r.alternatives.map((o, i) => <li key={i} className="row gap-2 small wrap"><RecTypeChip type={o.type} /><span className="muted">{L(o.summary)}</span></li>)}</ul></div>}
      <div><div className="field-label">{t('rec.draft')}</div><p className="quote small">{L(r.notificationDraft)}</p></div>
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
