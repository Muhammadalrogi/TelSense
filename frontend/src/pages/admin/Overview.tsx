import { useMemo, useState } from 'react';
import { ArrowRight, Compass, Lightbulb, Map as MapIc, Sparkles, TriangleAlert, TrendingUp, Layers } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { CATEGORIES, regionById } from '../../store/reference';
import { aiStats, dailyTrend, regionStats, ticketKpis, windowDelta } from '../../lib/metrics';
import { Button, Card, Num, PageHeader, Segmented, SimTag, Tag } from '../../components/ui';
import { PlanStamp, TicketStatusPill, typeColor } from '../../components/ui/status';
import { ActivityFeed, BaselineCompare, Kpi, InfoNote } from '../../components/Widgets';
import { LineChart, HBars } from '../../components/charts';
import { SaudiMap, DOM_FILL } from '../../components/SaudiMap';
import { useTour } from '../../tour/TourContext';

export function Overview() {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const tour = useTour();
  const [period, setPeriod] = useState<'7' | '30'>('30');
  const k = ticketKpis(state);
  const ai = aiStats(state);
  const trend = useMemo(() => dailyTrend(state.tickets, Number(period)), [state.tickets, period]);
  const regions = useMemo(() => regionStats(state.tickets), [state.tickets]);
  const dC = windowDelta(state.tickets, (x) => x.type === 'complaint');
  const dS = windowDelta(state.tickets, (x) => x.type === 'suggestion');
  const dT = windowDelta(state.tickets, () => true);
  const pending = state.plans.filter((p) => p.status === 'pending' || ((p.status === 'approved' || p.status === 'modified') && !p.tasksAssigned));

  const insights = useMemo(() => {
    const out: { icon: typeof Sparkles; tone: string; text: string; go?: () => void }[] = [];
    const ruh = state.clusters.find((c) => c.id === 'CL-RUH-0412');
    const ruhPlan = state.plans.find((p) => p.clusterId === 'CL-RUH-0412');
    if (ruh) out.push({ icon: TriangleAlert, tone: 'warning', text: ruhPlan ? t('insight.clusterPlanned', { n: ruh.ticketIds.length, id: ruhPlan.id }) : t('insight.clusterGrowing', { n: ruh.ticketIds.length, th: 7 }), go: () => nav({ page: 'regions', id: 'riyadh' }) });
    const top = [...regions].sort((a, b) => b.complaints / Math.max(1, b.total) - a.complaints / Math.max(1, a.total))[0];
    out.push({ icon: MapIc, tone: 'error', text: t('insight.regionComplaints', { region: L(regionById[top.id].name), pct: fmt.pct(top.complaints / Math.max(1, top.total)) }), go: () => nav({ page: 'regions', id: top.id }) });
    const sugCats: Record<string, number> = {};
    state.tickets.filter((x) => x.type === 'suggestion').forEach((x) => (sugCats[x.category] = (sugCats[x.category] ?? 0) + 1));
    const topSug = Object.entries(sugCats).sort((a, b) => b[1] - a[1])[0];
    if (topSug) out.push({ icon: Lightbulb, tone: 'success', text: t('insight.suggestions', { cat: L(CATEGORIES[topSug[0] as keyof typeof CATEGORIES].name), n: topSug[1] }) });
    out.push({ icon: Sparkles, tone: 'brand', text: t('insight.routing', { pct: fmt.pct(ai.stages[2].done / Math.max(1, ai.processed)) }), go: () => nav({ page: 'pipelines' }) });
    return out;
  }, [state, regions, ai, t, L, fmt, nav]);

  const labels = trend.map((r) => fmt.date(r.day));

  return (
    <>
      <PageHeader title={t('overview.title')} subtitle={t('overview.subtitle', { n: fmt.num(state.tickets.length) })}
        actions={<Segmented label={t('overview.period')} value={period} onChange={setPeriod} items={[{ value: '7', label: t('overview.7d') }, { value: '30', label: t('overview.30d') }]} />} />

      {!tour.active && (
        <div className="hero" style={{ marginBlockEnd: 16 }}>
          <div className="grow" style={{ position: 'relative', zIndex: 1 }}>
            <h2>{t('hero.title')}</h2>
            <p>{t('hero.body')}</p>
          </div>
          <span className="hero-geo" aria-hidden><i className="sq" /><i className="sq2" /><i className="ln" style={{ right: 40, height: 46 }} /><i className="ln" style={{ right: 28, height: 70 }} /><i className="ln" style={{ right: 180, height: 30 }} /></span>
          <div className="row gap-2" style={{ position: 'relative', zIndex: 1 }}>
            <button className="btn btn-md btn-highlight" onClick={() => tour.start()} data-tour="start-tour"><Compass size={16} aria-hidden /><span>{t('tour.start')}</span></button>
            <button className="btn btn-md btn-onbrand" onClick={() => nav({ role: 'customer', page: 'submit' })}><span>{t('hero.try')}</span></button>
          </div>
        </div>
      )}

      <div className="kpis" data-tour="kpis" style={{ marginBlockEnd: 16 }}>
        <Kpi label={t('kpi.totalTickets')} value={fmt.num(k.total)} delta={dT.delta} foot={<span>{t('kpi.last7')}</span>} />
        <Kpi label={t('kpi.complaints')} value={fmt.num(k.complaints)} delta={dC.delta} polarity="lower" foot={<span>{fmt.pct(k.complaints / k.total)} {t('kpi.ofTotal')}</span>} />
        <Kpi label={t('kpi.suggestions')} value={fmt.num(k.suggestions)} delta={dS.delta} polarity="higher" foot={<span>{fmt.pct(k.suggestions / k.total)} {t('kpi.ofTotal')}</span>} />
        <Kpi label={t('kpi.resolution')} value={fmt.pct(k.resolutionRate)} foot={<span>{t('kpi.avgTime')} <Num>{fmt.hours(k.avgResolutionH)}</Num></span>} />
        <Kpi label={t('kpi.aiProcessed')} value={fmt.pct(k.processedRate)} foot={<span><Num>{fmt.num(k.processed)}</Num> {t('kpi.processedOf')}</span>} />
        <Kpi label={t('kpi.taskCompletion')} value={fmt.pct(k.taskRate)} foot={<span><Num>{k.tasksDone}/{k.tasksTotal}</Num> {t('kpi.tasksDone')}</span>} />
      </div>

      <div className="grid g-12" style={{ marginBlockEnd: 16 }}>
        <Card className="span-8" title={<><TrendingUp size={16} aria-hidden />{t('overview.trend')}</>} subtitle={t('overview.trendSub')}
          actions={<Button size="sm" variant="ghost" iconEnd={<ArrowRight size={14} className="flip-rtl" />} onClick={() => nav({ page: 'reports' })}>{t('common.viewReport')}</Button>}>
          <LineChart labels={labels} format={(n) => fmt.num(n)}
            series={[
              { key: 'complaint', label: t('common.complaints'), color: typeColor('complaint'), values: trend.map((r) => r.complaint) },
              { key: 'suggestion', label: t('common.suggestions'), color: typeColor('suggestion'), values: trend.map((r) => r.suggestion) },
              { key: 'general', label: t('common.general'), color: typeColor('general'), values: trend.map((r) => r.general) },
            ]} />
        </Card>
        <Card className="span-4" title={<><Sparkles size={16} aria-hidden />{t('overview.aiCost')}</>} actions={<SimTag />}>
          <div className="col gap-4">
            <div className="row gap-4">
              <div className="col grow"><span className="small muted">{t('metric.tokens')}</span><Num className="h4">{fmt.tokens(ai.tokens)}</Num></div>
              <div className="col grow"><span className="small muted">{t('metric.cost')}</span><Num className="h4">{fmt.usd(ai.actual)}</Num></div>
              <div className="col grow"><span className="small muted">{t('cost.savings')}</span><Num className="h4" >{fmt.pct(ai.savingsPct)}</Num></div>
            </div>
            <BaselineCompare actual={ai.actual} baseline={ai.baseline} />
            <InfoNote>{t('cost.disclaimer')}</InfoNote>
            <Button size="sm" iconEnd={<ArrowRight size={14} className="flip-rtl" />} onClick={() => nav({ page: 'pipelines' })}>{t('overview.openPipelines')}</Button>
          </div>
        </Card>
      </div>

      <div className="grid g-12" style={{ marginBlockEnd: 16 }}>
        <Card className="span-5" title={<><MapIc size={16} aria-hidden />{t('overview.map')}</>} subtitle={t('overview.mapSub')}
          actions={<Button size="sm" variant="ghost" onClick={() => nav({ page: 'regions' })}>{t('common.explore')}</Button>}>
          <SaudiMap data={regions.map((r) => ({ ...r, value: r.total }))} mode="dominance" onSelect={(id) => nav({ page: 'regions', id: id ?? undefined })} height={300} />
          <div className="map-legend" style={{ marginBlockStart: 8 }}>
            {(['complaint', 'balanced', 'suggestion'] as const).map((d) => <span key={d} className="row gap-2"><span className="sw" style={{ background: DOM_FILL[d] }} />{t(`dom.${d}` as StringKey)}</span>)}
          </div>
        </Card>
        <Card className="span-4" title={<><Sparkles size={16} aria-hidden />{t('overview.insights')}</>} pad={false}>
          {insights.map((ins, i) => (
            <div className="insight" key={i}>
              <span className={`insight-ic tone-${ins.tone}`} style={{ background: 'var(--bg)', color: 'var(--fg)' }}><ins.icon size={15} aria-hidden /></span>
              <div className="col gap-1 grow" style={{ fontSize: 13, lineHeight: 1.6 }}>
                <span>{ins.text}</span>
                {ins.go && <button className="link small" style={{ alignSelf: 'flex-start' }} onClick={ins.go}>{t('common.details')}</button>}
              </div>
            </div>
          ))}
        </Card>
        <Card className="span-3" title={t('overview.pending')} pad={false} actions={<Tag tone="brand">{pending.length}</Tag>}>
          {pending.length === 0 && <p className="small muted" style={{ padding: 20 }}>{t('overview.noPending')}</p>}
          <div className="list">
            {pending.map((p) => (
              <button key={p.id} className="li" onClick={() => nav({ page: 'plans', id: p.id })} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                <span className="row gap-2"><Num className="mono muted">{p.id}</Num>{p.isDemo && <Tag tone="brand">{t('common.new')}</Tag>}</span>
                <span style={{ fontWeight: 500, lineHeight: 1.5 }}>{L(p.title)}</span>
                <span className="row gap-2">{p.status === 'pending' ? <PlanStamp status="pending" /> : <Tag icon={<Layers size={12} />}>{t('plans.needsAssignment')}</Tag>}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid g-12">
        <Card className="span-7" title={t('overview.activity')} pad={false}><div style={{ paddingBlockStart: 8 }}><ActivityFeed items={state.activity} /></div></Card>
        <Card className="span-5" title={t('overview.statusDist')}>
          <HBars format={(n) => fmt.num(n)} rows={k.byStatus.map(([s, n]) => ({ label: <TicketStatusPill status={s} />, value: n, color: `var(--ts-status-${({ new: 'neutral', processing: 'brand', pending_approval: 'warning', in_progress: 'info', resolved: 'success' } as const)[s]}-fg)` }))} />
        </Card>
      </div>
    </>
  );
}
