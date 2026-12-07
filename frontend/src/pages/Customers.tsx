import { useMemo, useState } from 'react';
import { ArrowDownUp, Download, TriangleAlert } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA, HERO_ID } from '../store/seed';
import { planById, PLANS, REGIONS, regionById } from '../store/reference';
import type { RegionId, SegmentCode } from '../store/types';
import { Button, Card, cx, EmptyState, Num, PageHeader, SearchField, Select, Tag } from '../components/ui';
import { RecStatus, RecTypeChip, RiskTag, SegmentBadge } from '../components/ui/status';
import { SEGMENTS } from '../services/analytics';
import { CustomerCell, Pager, PlanCell, UsageBar, useScope } from './common';

type Sort = 'priority' | 'usage' | 'fit' | 'name';
const PAGE = 15;

export function Customers() {
  const { t, L, fmt } = useI18n();
  const { view, nav, state } = useDemo();
  const scope = useScope();
  const [q, setQ] = useState('');
  const [seg, setSeg] = useState<SegmentCode | 'all'>(() => (state.route.tab as SegmentCode) || 'all');
  const [region, setRegion] = useState<RegionId | 'all'>('all');
  const [plan, setPlan] = useState('all');
  const [risk, setRisk] = useState<'all' | 'depletion' | 'churn' | 'alerts'>('all');
  const [sort, setSort] = useState<Sort>('priority');
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pr = { high: 0, medium: 1, low: 2 };
    const alertIds = new Set(view.alertList.filter((a) => a.status === 'open').map((a) => a.customerId));
    const list = scope.filter((id) => {
      const c = customerById[id]; const a = view.analyses[id]; const sub = DATA.subscriptions[id];
      if (s && !(id.toLowerCase().includes(s) || c.name.ar.includes(q.trim()) || c.name.en.toLowerCase().includes(s) || c.msisdnMasked.includes(s))) return false;
      if (seg !== 'all' && a.segment !== seg) return false;
      if (region !== 'all' && c.regionId !== region) return false;
      if (plan !== 'all' && sub.planId !== plan) return false;
      if (risk === 'depletion' && !(a.forecast.depletionDate && a.forecast.depletionDate < a.forecast.cycleEnd)) return false;
      if (risk === 'churn' && a.churnRisk !== 'high') return false;
      if (risk === 'alerts' && !alertIds.has(id)) return false;
      return true;
    });
    list.sort((x, y) => {
      if (sort === 'name') return L(customerById[x].name).localeCompare(L(customerById[y].name));
      if (sort === 'usage') return view.analyses[y].forecast.usedToDateGb - view.analyses[x].forecast.usedToDateGb;
      if (sort === 'fit') return (view.analyses[y].fitRatio ?? 0) - (view.analyses[x].fitRatio ?? 0);
      if (x === HERO_ID) return -1; if (y === HERO_ID) return 1;
      const rx = view.recByCustomer[x]; const ry = view.recByCustomer[y];
      const px = rx.status === 'pending' ? pr[rx.priority] : 3; const py = ry.status === 'pending' ? pr[ry.priority] : 3;
      return px - py || (view.analyses[y].fitRatio ?? 0) - (view.analyses[x].fitRatio ?? 0);
    });
    return list;
  }, [q, seg, region, plan, risk, sort, scope, view, L]);

  const pages = Math.ceil(rows.length / PAGE);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const reset = (fn: () => void) => { fn(); setPage(0); };
  const exportCsv = () => {
    const head = ['id', 'region', 'plan', 'used_gb', 'predicted_gb', 'fit_ratio', 'segment', 'recommendation', 'status'];
    const lines = rows.map((id) => { const a = view.analyses[id]; const r = view.recByCustomer[id]; return [id, customerById[id].regionId, DATA.subscriptions[id].planId, a.forecast.usedToDateGb, a.forecast.predictedCycleUsageGb, a.fitRatio ?? '', a.segment, r.type, r.status].join(','); });
    const blob = new Blob([`# synthetic demo data\n${head.join(',')}\n${lines.join('\n')}`], { type: 'text/csv' });
    const u = URL.createObjectURL(blob); const el = document.createElement('a'); el.href = u; el.download = 'telsense-customers-synthetic.csv'; el.click(); URL.revokeObjectURL(u);
  };

  return (
    <div className="stack">
      <PageHeader title={state.route.role === 'admin' ? t('nav.customers') : t('nav.myCustomers')} subtitle={t('cust.sub', { n: scope.length })}
        actions={<Button iconStart={<Download size={16} />} onClick={exportCsv}>{t('common.exportCsv')}</Button>} />
      <div className="seg-strip" role="group" aria-label={t('nav.segments')}>
        <button className={cx('seg-pill', seg === 'all' && 'on')} onClick={() => reset(() => setSeg('all'))}>{t('common.all')} <Num>{scope.length}</Num></button>
        {SEGMENTS.map((s) => (
          <button key={s} className={cx('seg-pill', seg === s && 'on')} onClick={() => reset(() => setSeg(s))}>
            <SegmentBadge seg={s} size="sm" short /><Num>{scope.filter((id) => view.analyses[id].segment === s).length}</Num>
          </button>
        ))}
      </div>
      <Card pad={false}>
        <div className="filterbar">
          <SearchField value={q} onChange={(v) => reset(() => setQ(v))} placeholder={t('cust.search')} label={t('cust.search')} sizeSm />
          {state.route.role === 'admin' && (
            <Select sizeSm value={region} onChange={(e) => reset(() => setRegion(e.target.value as RegionId))} aria-label={t('common.region')}>
              <option value="all">{t('common.allRegions')}</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{L(r.name)}</option>)}
            </Select>
          )}
          <Select sizeSm value={plan} onChange={(e) => reset(() => setPlan(e.target.value))} aria-label={t('common.plan')}>
            <option value="all">{t('common.allPlans')}</option>{PLANS.map((p) => <option key={p.id} value={p.id}>{L(p.name)}</option>)}
          </Select>
          <Select sizeSm value={risk} onChange={(e) => reset(() => setRisk(e.target.value as typeof risk))} aria-label={t('cust.signal')}>
            {(['all', 'depletion', 'churn', 'alerts'] as const).map((r) => <option key={r} value={r}>{t(`cust.sig.${r}` as StringKey)}</option>)}
          </Select>
          <span className="end row gap-2 small muted"><ArrowDownUp size={14} aria-hidden />
            <Select sizeSm value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('common.sort')}>
              {(['priority', 'usage', 'fit', 'name'] as Sort[]).map((s) => <option key={s} value={s}>{t(`cust.sort.${s}` as StringKey)}</option>)}
            </Select>
          </span>
        </div>
        {shown.length === 0 ? <EmptyState variant="no-results" title={t('common.noResults')} body={t('common.noResultsBody')} /> : (
          <div className="table-wrap">
            <table className="table rt">
              <thead><tr>
                <th>{t('common.customer')}</th><th>{t('common.region')}</th><th>{t('common.plan')}</th><th>{t('cust.usage')}</th><th>{t('cust.forecast')}</th><th>{t('common.segment')}</th><th>{t('cust.nextAction')}</th><th>{t('cust.risk')}</th>
              </tr></thead>
              <tbody>
                {shown.map((id) => {
                  const c = customerById[id]; const a = view.analyses[id]; const r = view.recByCustomer[id]; const sub = DATA.subscriptions[id];
                  const dep = a.forecast.depletionDate && a.forecast.depletionDate < a.forecast.cycleEnd;
                  return (
                    <tr key={id} className="clickable" onClick={() => nav({ page: 'customers', id })} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav({ page: 'customers', id })} data-tour={id === HERO_ID ? 'hero-row' : undefined}>
                      <td data-label={t('common.customer')}><CustomerCell id={id} /></td>
                      <td data-label={t('common.region')}>{L(regionById[c.regionId].name)}</td>
                      <td data-label={t('common.plan')}><PlanCell planId={sub.planId} /></td>
                      <td data-label={t('cust.usage')}><UsageBar used={a.forecast.usedToDateGb} predicted={a.forecast.predictedCycleUsageGb} allowance={planById[sub.planId].dataAllowanceGb} /></td>
                      <td data-label={t('cust.forecast')}><span className="col" style={{ alignItems: 'flex-start' }}><Num className="strong">{fmt.gb(a.forecast.predictedCycleUsageGb)}</Num>{dep ? <span className="dep-chip sm"><TriangleAlert size={12} aria-hidden /><Num>{fmt.date(a.forecast.depletionDate!)}</Num></span> : <span className="cell-sub">{a.fitRatio !== null ? <>{t('c360.fit')} <Num>{a.fitRatio.toFixed(2)}</Num></> : '—'}</span>}</span></td>
                      <td data-label={t('common.segment')}><SegmentBadge seg={a.segment} size="sm" /></td>
                      <td data-label={t('cust.nextAction')}><span className="col gap-1" style={{ alignItems: 'flex-start' }}><RecTypeChip type={r.type} />{r.type !== 'keep_plan' && r.type !== 'no_action' && r.status !== 'pending' && <RecStatus status={r.status} />}</span></td>
                      <td data-label={t('cust.risk')}><RiskTag risk={a.churnRisk} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pages={pages} onPage={setPage} total={rows.length} />
      </Card>
      <p className="small muted"><Tag tone="sim">{t('sim.synthetic')}</Tag> {t('cust.note')}</p>
    </div>
  );
}
