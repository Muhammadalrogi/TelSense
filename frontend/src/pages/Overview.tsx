import { useMemo } from 'react';
import { ArrowRight, Compass, HandCoins } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById } from '../store/seed';
import { regionById } from '../store/reference';
import type { AlertType } from '../store/types';
import { Button, Card, Num, PageHeader } from '../components/ui';
import { AiChip, RecTypeChip, RunStrip, SegmentBadge, segColor, SEG_META } from '../components/ui/status';
import { Donut, HBars, LineChart } from '../components/charts';
import { ActivityFeed, Kpi } from '../components/Widgets';
import { ACTIONABLE } from '../services/engine';
import { dailyUsage, portfolio, regionStats, segmentCounts, SEGMENTS } from '../services/analytics';
import { monthImpact } from '../services/roi';
import { useTour } from '../tour/TourContext';
import { CustomerCell, Prov } from './common';
import { AiInsights, RoleIntro } from '../components/AiInsights';

export function Overview() {
  const { t, L, fmt } = useI18n();
  const { view, state, nav } = useDemo();
  const tour = useTour();
  const k = portfolio(view, state);
  const seg = segmentCounts(view);
  const usage = useMemo(() => dailyUsage(30), []);
  const avg7 = usage.map((_, i) => { const w = usage.slice(Math.max(0, i - 6), i + 1); return w.reduce((a, d) => a + d.gb, 0) / w.length; });
  const queue = view.recList.filter((r) => ACTIONABLE(r.type) && (r.status === 'pending' || r.status === 'escalated'))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]) || (view.analyses[b.customerId].fitRatio ?? 0) - (view.analyses[a.customerId].fitRatio ?? 0)).slice(0, 6);
  const alertTypes = Object.entries(view.alertList.filter((a) => a.status === 'open' || a.status === 'in_review').reduce((m, a) => { m[a.type] = (m[a.type] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  const regions = regionStats(view, state).sort((a, b) => b.segPct.upgrade_required - a.segPct.upgrade_required).slice(0, 6);
  const impact = monthImpact(view);
  const lastRun = state.runs.find((r) => r.scope === 'batch' && r.status === 'success');
  const allIds = useMemo(() => Object.keys(view.analyses), [view.analyses]);
  return (
    <div className="stack">
      <PageHeader title={t('ov.title')} subtitle={t('ov.sub', { date: fmt.dateFull(Date.now()), time: lastRun ? fmt.time(lastRun.finishedAt ?? lastRun.startedAt).slice(0, 5) : '—' })}
        actions={<Button iconStart={<Compass size={16} />} onClick={() => tour.start()}>{t('tour.start')}</Button>} />

      <RoleIntro role="admin" />
      <section className="hero" data-tour="hero">
        <div className="grow">
          <h2>{t('ov.heroTitle', { n: k.pending, d: k.depSoon })}</h2>
          <p>{t('ov.heroBody')}</p>
        </div>
        <div className="row gap-2 wrap">
          <Button className="btn-highlight" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'recommendations' })}>{t('ov.reviewQueue')}</Button>
          <Button className="btn-onbrand" onClick={() => nav({ page: 'customers', id: 'CUS-000123' })}>{t('ov.openExample')}</Button>
        </div>
        <div className="hero-geo" aria-hidden><i className="sq" /><i className="sq2" /><i className="ln" style={{ right: 40, top: 0 }} /><i className="ln" style={{ right: 150, top: 30 }} /></div>
      </section>

      <div className="kpis" data-tour="kpis">
        <Kpi label={t('ov.k.analyzed')} value={fmt.num(k.analyzed)} foot={<Prov kind="simulated" />} />
        <Kpi label={t('seg.upgrade_required.short')} value={fmt.num(seg.upgrade_required)} foot={<Num>{fmt.pct(seg.upgrade_required / k.analyzed)}</Num>} />
        <Kpi label={t('seg.downgrade_opportunity.short')} value={fmt.num(seg.downgrade_opportunity)} foot={<Num>{fmt.pct(seg.downgrade_opportunity / k.analyzed)}</Num>} />
        <Kpi label={t('ov.k.depletion')} value={fmt.num(k.depSoon)} foot={t('ov.k.depletionFoot', { n: k.depletion })} />
        <Kpi label={t('ov.k.pending')} value={fmt.num(k.pending)} foot={t('ov.k.pendingFoot', { n: k.approved })} />
        <Kpi label={t('ov.k.revenue')} value={fmt.sarSigned(k.revenueDelta)} est foot={t('ov.k.revenueFoot')} />
      </div>

      <AiInsights scope={allIds} role="admin" />

      <Card title={t('ov.impact.title')} actions={<><Prov kind="estimated" /><button className="link small row gap-1" onClick={() => nav({ page: 'roi' })}><HandCoins size={14} aria-hidden />{t('ov.impact.link')}</button></>} pad={false}>
        <div className="kpis kpis-inline" style={{ borderBlockEnd: 0, padding: '0 20px 14px' }}>
          <Kpi label={t('ov.impact.approved')} value={fmt.num(impact.approved)} />
          <Kpi label={t('ov.impact.atRisk')} value={fmt.num(impact.atRisk)} />
          <Kpi label={t('ov.impact.revenue')} value={fmt.sarSigned(impact.revenue)} est />
        </div>
      </Card>

      <div className="grid g-12">
        <Card className="span-4" title={t('ov.segments')} actions={<button className="link small" onClick={() => nav({ page: 'segments' })}>{t('common.details')}</button>} tour="segment-donut">
          <Donut data={SEGMENTS.map((s) => ({ key: s, label: t(`seg.${s}.short` as StringKey), value: seg[s], color: segColor(s), mark: <b className="seg-letter" style={{ background: segColor(s) }}>{SEG_META[s].letter}</b> }))} center={fmt.num(k.analyzed)} sub={t('ov.customers')} />
        </Card>
        <Card className="span-8" title={t('ov.usageTrend')} subtitle={t('ov.usageTrendSub')} actions={<Prov kind="simulated" />}>
          <LineChart labels={usage.map((d) => fmt.date(d.date))} format={(n) => fmt.num(n)} height={210}
            series={[{ key: 'd', label: t('ov.dailyGb'), color: 'var(--ts-chart-series-1)', values: usage.map((d) => Math.round(d.gb)) }, { key: 'a', label: t('ov.avg7'), color: 'var(--ts-chart-series-2)', values: avg7.map(Math.round) }]} />
        </Card>

        <Card className="span-7" title={t('ov.queue')} subtitle={t('ov.queueSub')} actions={<button className="link small" onClick={() => nav({ page: 'recommendations' })}>{t('common.viewAll')}</button>} pad={false}>
          <div className="table-wrap"><table className="table rt">
            <thead><tr><th>{t('common.customer')}</th><th>{t('common.segment')}</th><th>{t('cust.nextAction')}</th><th>{t('rec.priority')}</th></tr></thead>
            <tbody>{queue.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => nav({ page: 'customers', id: r.customerId })}>
                <td data-label={t('common.customer')}><CustomerCell id={r.customerId} sub={L(regionById[customerById[r.customerId].regionId].name)} /></td>
                <td data-label={t('common.segment')}><SegmentBadge seg={view.analyses[r.customerId].segment} size="sm" short /></td>
                <td data-label={t('cust.nextAction')}><RecTypeChip type={r.type} /></td>
                <td data-label={t('rec.priority')}><span className={`prio-dot p-${r.priority}`}>{t(`prio.${r.priority}` as StringKey)}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>
        <Card className="span-5" title={t('ov.alertsByType')} actions={<button className="link small" onClick={() => nav({ page: 'alerts' })}>{t('common.viewAll')}</button>}>
          <HBars rows={alertTypes.map(([k2, v], i) => ({ label: t(`at.${k2 as AlertType}` as StringKey), value: v, color: i === 0 ? 'var(--ts-chart-series-2)' : 'var(--ts-chart-series-1)' }))} format={(n) => fmt.num(n)} />
        </Card>

        <Card className="span-5" title={t('ov.regionsUpgrade')} actions={<button className="link small" onClick={() => nav({ page: 'regions' })}>{t('nav.regions')}</button>}>
          <HBars rows={regions.map((r) => ({ label: L(regionById[r.id].name), value: Math.round(r.segPct.upgrade_required * 100), sub: <span className="small muted"><Num>{`n=${r.customers}`}</Num></span> }))} max={100} format={(n) => `${n}%`} />
        </Card>
        <Card className="span-4" title={t('ov.pipeline')} actions={<button className="link small" onClick={() => nav({ page: 'pipelines' })}>{t('common.details')}</button>}>
          {lastRun && (
            <div className="stack" style={{ gap: 10 }}>
              <div className="row between"><Num className="mono">{lastRun.id}</Num><AiChip status={lastRun.status} /></div>
              <RunStrip statuses={lastRun.stages.map((s) => s.status)} />
              <dl className="kv small">
                <dt>{t('pl.customers')}</dt><dd><Num>{fmt.num(lastRun.batchSize ?? 0)}</Num></dd>
                <dt>{t('pl.finished')}</dt><dd><Num>{fmt.dateTime(lastRun.finishedAt ?? lastRun.startedAt)}</Num></dd>
                <dt>{t('pl.tokens')}</dt><dd><Num>{fmt.tokens(lastRun.stages.reduce((a, s) => a + (s.tokensIn ?? 0) + (s.tokensOut ?? 0), 0))}</Num> <span className="tag tag-sim">{t('sim.short')}</span></dd>
              </dl>
              <p className="small muted">{t('ov.pipelineNote')}</p>
            </div>
          )}
        </Card>
        <Card className="span-3" title={t('ov.activity')} pad={false}>
          <ActivityFeed items={state.activity} limit={6} empty={t('ov.activityEmpty')} />
        </Card>
      </div>
    </div>
  );
}
