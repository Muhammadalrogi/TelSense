import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { CATEGORIES } from '../../store/reference';
import type { CategoryId, TicketType } from '../../store/types';
import { aiStats, dailyTrend, deptPerformance, ticketKpis } from '../../lib/metrics';
import { Button, Card, Num, PageHeader, SimTag, Tabs, useToast, ProgressBar } from '../../components/ui';
import { StageBadge, typeColor } from '../../components/ui/status';
import { HBars, LineChart, StackedColumns } from '../../components/charts';
import { BaselineCompare, InfoNote, Kpi } from '../../components/Widgets';

type Tab = 'resolution' | 'departments' | 'trends' | 'ai' | 'cost';

export function Reports() {
  const { state } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('resolution');
  const k = ticketKpis(state);
  const ai = useMemo(() => aiStats(state), [state]);
  const trend = useMemo(() => dailyTrend(state.tickets, 30), [state.tickets]);
  const depts = deptPerformance(state);

  const byCat = useMemo(() => {
    const out: Record<string, { n: number; h: number; resolved: number }> = {};
    state.tickets.forEach((x) => {
      const o = (out[x.category] ??= { n: 0, h: 0, resolved: 0 });
      o.n++;
      if (x.status === 'resolved') { o.resolved++; o.h += (x.history[x.history.length - 1].at - x.createdAt) / 3600_000; }
    });
    return Object.entries(out).map(([c, v]) => ({ cat: c as CategoryId, ...v, avg: v.resolved ? v.h / v.resolved : 0 })).sort((a, b) => b.n - a.n);
  }, [state.tickets]);

  const costDaily = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const base = start.getTime() - 29 * 86400_000;
    const rows = Array.from({ length: 30 }, (_, i) => ({ day: base + i * 86400_000, s1: 0, s2: 0, s3: 0 }));
    state.runs.forEach((r) => { const i = Math.floor((r.createdAt - base) / 86400_000); if (i >= 0 && i < 30) { rows[i].s1 += r.stages[0].cost; rows[i].s2 += r.stages[1].cost; rows[i].s3 += r.stages[2].cost; } });
    return rows;
  }, [state.runs]);

  return (
    <>
      <PageHeader title={t('reports.title')} subtitle={t('reports.subtitle')}
        actions={<Button iconStart={<Download size={16} />} onClick={() => toast({ tone: 'success', title: t('reports.exported'), body: t('reports.exportedBody') })}>{t('reports.export')}</Button>} />
      <div style={{ marginBlockEnd: 16 }}>
        <Tabs value={tab} onChange={setTab} items={[
          { value: 'resolution', label: t('reports.resolution') }, { value: 'departments', label: t('reports.departments') }, { value: 'trends', label: t('reports.trends') },
          { value: 'ai', label: t('reports.ai') }, { value: 'cost', label: t('reports.cost') }]} />
      </div>

      {tab === 'resolution' && (
        <div className="stack">
          <div className="kpis">
            <Kpi label={t('kpi.resolution')} value={fmt.pct(k.resolutionRate)} />
            <Kpi label={t('kpi.avgTime')} value={fmt.hours(k.avgResolutionH)} />
            <Kpi label={t('reports.open')} value={fmt.num(k.open)} />
            <Kpi label={t('reports.resolvedCount')} value={fmt.num(k.resolved)} />
          </div>
          <div className="grid g-12">
            <Card className="span-6" title={t('reports.resByCat')} subtitle={t('reports.resByCatSub')}>
              <HBars format={(n) => fmt.hours(n)} rows={byCat.map((c) => ({ label: L(CATEGORIES[c.cat].name), value: c.avg }))} />
            </Card>
            <Card className="span-6" title={t('reports.rateByCat')}>
              <HBars max={1} format={(n) => fmt.pct(n)} rows={byCat.map((c) => ({ label: L(CATEGORIES[c.cat].name), value: c.resolved / c.n, color: 'var(--ts-status-success-fg)' }))} />
            </Card>
          </div>
        </div>
      )}

      {tab === 'departments' && (
        <Card title={t('reports.deptTitle')} pad={false}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>{t('plans.department')}</th><th className="t-end">{t('reports.tasks')}</th><th className="t-end">{t('reports.done')}</th><th className="t-end">{t('reports.inProgress')}</th><th className="t-end">{t('reports.overdue')}</th><th>{t('kpi.taskCompletion')}</th></tr></thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d.dept}>
                    <td className="strong">{t(`dept.${d.dept}` as StringKey)}</td>
                    <td className="t-end"><Num>{d.total}</Num></td><td className="t-end"><Num>{d.done}</Num></td><td className="t-end"><Num>{d.inProgress}</Num></td>
                    <td className="t-end" style={d.overdue ? { color: 'var(--ts-status-error-fg)' } : undefined}><Num>{d.overdue}</Num></td>
                    <td style={{ minInlineSize: 200 }}><ProgressBar value={d.rate * 100} tone="success" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'trends' && (
        <div className="grid g-12">
          <Card className="span-8" title={t('overview.trend')}>
            <LineChart labels={trend.map((r) => fmt.date(r.day))} format={(n) => fmt.num(n)} series={(['complaint', 'suggestion', 'general'] as TicketType[]).map((ty) => ({ key: ty, label: t(ty === 'complaint' ? 'common.complaints' : ty === 'suggestion' ? 'common.suggestions' : 'common.general'), color: typeColor(ty), values: trend.map((r) => r[ty]) }))} />
          </Card>
          <Card className="span-4" title={t('reports.volumeByCat')}>
            <HBars format={(n) => fmt.num(n)} rows={byCat.map((c) => ({ label: L(CATEGORIES[c.cat].name), value: c.n }))} />
          </Card>
        </div>
      )}

      {tab === 'ai' && (
        <div className="stack">
          <div className="kpis">
            <Kpi label={t('reports.runs')} value={fmt.num(ai.total)} sim />
            <Kpi label={t('reports.s3Share')} value={fmt.pct(ai.stages[2].done / Math.max(1, ai.processed))} sim />
            <Kpi label={t('reports.failRate')} value={fmt.pct(ai.failed / Math.max(1, ai.total), 1)} sim />
            <Kpi label={t('reports.avgPipeline')} value={fmt.dur(ai.stages.reduce((s, x) => s + x.avgDur * (x.done / Math.max(1, ai.processed)), 0))} sim />
          </div>
          <Card title={t('reports.stageEff')} pad={false}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('col.stage')}</th><th className="t-end">{t('pipelines.reached')}</th><th className="t-end">{t('pipelines.skipped')}</th><th className="t-end">{t('col.avgDuration')}</th><th className="t-end">{t('reports.avgTokens')}</th><th className="t-end">{t('reports.costPerRun')}</th></tr></thead>
                <tbody>
                  {ai.stages.map((s, i) => (
                    <tr key={i}>
                      <td><span className="row gap-2"><StageBadge stage={(['s1', 's2', 's3'] as const)[i]} />{t(`stage.s${i + 1}` as StringKey)}</span></td>
                      <td className="t-end"><Num>{fmt.num(s.reached)}</Num></td><td className="t-end"><Num>{fmt.num(s.skipped)}</Num></td>
                      <td className="t-end"><Num>{fmt.dur(s.avgDur)}</Num></td>
                      <td className="t-end"><Num>{fmt.num((s.tin + s.tout) / Math.max(1, s.done))}</Num></td>
                      <td className="t-end"><Num>{fmt.usd4(s.cost / Math.max(1, s.done))}</Num></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'cost' && (
        <div className="grid g-12">
          <Card className="span-8" title={t('reports.dailyCost')} actions={<SimTag />}>
            <div className="legend" style={{ marginBlockEnd: 8 }}>
              {(['s1', 's2', 's3'] as const).map((s, i) => <span key={s} className="legend-i"><i style={{ background: `var(--ts-chart-series-${[1, 4, 5][i]})` }} />{t(`stage.${s}` as StringKey)}</span>)}
            </div>
            <StackedColumns data={costDaily} labels={costDaily.map((r) => fmt.date(r.day))} format={(n) => fmt.usd4(n)}
              keys={(['s1', 's2', 's3'] as const).map((s, i) => ({ key: s, label: t(`stage.${s}` as StringKey), color: `var(--ts-chart-series-${[1, 4, 5][i]})` }))} />
          </Card>
          <Card className="span-4" title={t('reports.vsBaseline')} actions={<SimTag short />}>
            <div className="col gap-4">
              <BaselineCompare actual={ai.actual} baseline={ai.baseline} />
              <HBars format={(n) => fmt.tokens(n)} rows={ai.stages.map((s, i) => ({ label: t(`stage.s${i + 1}` as StringKey), value: s.tin + s.tout, color: `var(--ts-chart-series-${[1, 4, 5][i]})` }))} />
              <InfoNote>{t('cost.disclaimer')}</InfoNote>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
