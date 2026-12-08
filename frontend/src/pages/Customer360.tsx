import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CircleDot, Clock, FlaskConical, Globe2, Languages, MapPin, MessageSquare, Minus, Play, ShieldCheck, Smartphone, TriangleAlert, Workflow,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { ANCHOR, customerById, D, DATA, daysBetween } from '../store/seed';
import { APP_LABEL, COMPETITOR_OFFERS, employeeById, planById, PROVIDERS, regionById } from '../store/reference';
import type { OfferOption } from '../store/types';
import { Alert, Avatar, Button, Card, cx, EmptyState, Num, PageHeader, ProgressBar, Segmented, SimTag, Tabs, Tag } from '../components/ui';
import {
  AiChip, AlertStatusPill, AppIcon, NotifStatusPill, ProviderBadge, RecStatus, RecTypeChip, RiskTag, SegmentBadge, SentimentTag, SeverityPill, StageBadge,
} from '../components/ui/status';
import { Donut, ForecastChart, UsageRing } from '../components/charts';
import { toWeekly, UsageTrendChart } from '../components/charts/UsageTrend';
import { DecisionButtons, useDecision } from '../components/Decision';
import { InfoNote } from '../components/Widgets';
import { notifFor, WorkflowTracker } from '../components/Workflow';
import { ACTIONABLE } from '../services/engine';
import { IllustrativePrices, Prov } from './common';

type Tab = 'overview' | 'usage' | 'apps' | 'feedback' | 'analysis' | 'offers' | 'timeline';
const TABS: Tab[] = ['overview', 'usage', 'apps', 'feedback', 'analysis', 'offers', 'timeline'];

export function Customer360({ id, tab }: { id: string; tab?: string }) {
  const { t, L, fmt, lang } = useI18n();
  const { view, state, nav, dispatch, can } = useDemo();
  const c = customerById[id];
  const dec = useDecision();
  if (!c) return <EmptyState title={t('c360.notFound')} body={id} action={<Button onClick={() => nav({ page: 'customers' })}>{t('c360.back')}</Button>} />;
  const a = view.analyses[id];
  const rec = view.recByCustomer[id];
  const sub = DATA.subscriptions[id];
  const plan = planById[sub.planId];
  const fc = a.forecast;
  const cur: Tab = TABS.includes(tab as Tab) ? (tab as Tab) : 'overview';
  const setTab = (v: Tab) => nav({ page: 'customers', id, tab: v === 'overview' ? undefined : v });
  const alerts = view.alertList.filter((x) => x.customerId === id);
  const liveRun = state.runs.find((r) => r.customerId === id && (r.status === 'running' || r.status === 'queued'));
  const daysLeft = fc.depletionDate ? daysBetween(ANCHOR, fc.depletionDate) : null;
  const usedPct = plan.dataAllowanceGb ? fc.usedToDateGb / plan.dataAllowanceGb : null;

  return (
    <div className="stack c360">
      <PageHeader
        crumbs={[{ label: t('nav.customers'), onClick: () => nav({ page: 'customers' }) }, { label: L(c.name) }]}
        title={<span className="row gap-3 wrap"><Avatar name={c.name} size="lg" /><span className="col" style={{ alignItems: 'flex-start' }}><span>{L(c.name)}</span><span className="page-sub row gap-2 wrap"><Num className="mono">{c.id}</Num>·<Num>{c.msisdnMasked}</Num><Tag tone="sim">{t('sim.synthetic')}</Tag></span></span></span>}
        actions={<>
          <Button variant="ghost" iconStart={<ArrowLeft size={16} className="flip-rtl" />} onClick={() => nav({ page: 'customers' })}>{t('c360.back')}</Button>
          {can('run_pipeline') && <Button iconStart={<Play size={16} />} loading={!!liveRun} onClick={() => dispatch({ type: 'RUN', customerId: id, now: Date.now() })} data-tour="rerun">{liveRun ? t('c360.running') : t('c360.rerun')}</Button>}
        </>}
      />

      {/* at a glance: verdict → action → where it stands (decision first, evidence below) */}
      <section className="card c360-sum" aria-labelledby="c360-sum-h" data-tour="c360-summary">
        <h2 id="c360-sum-h" className="sr-only">{t('c360.sum.title')}</h2>
        <div className="c360-sum-grid">
          <div className="sum-i"><span className="overline">{t('c360.sum.segment')}</span><span className="row gap-2 wrap"><SegmentBadge seg={a.segment} />{a.fitRatio !== null && <Tag>{t('c360.fit')} <Num>{a.fitRatio.toFixed(2)}</Num></Tag>}</span></div>
          <div className="sum-i"><span className="overline">{t('c360.sum.depletion')}</span>
            {fc.depletionDate ? <span className="sum-v tone-error-text"><TriangleAlert size={16} aria-hidden />{daysLeft !== null && daysLeft <= 0 ? t('c360.depleted') : t('c360.sum.runsOut', { when: t('c360.inDays', { n: daysLeft ?? 0 }) })} <span className="small muted">(<Num>{fmt.date(fc.depletionDate)}</Num>)</span></span>
              : <span className="sum-v muted">{t('c360.sum.noRunOut')}</span>}
          </div>
          <div className="sum-i"><span className="overline">{t('c360.sum.churn')}</span><RiskTag risk={a.churnRisk} /></div>
          <div className="sum-i sum-action"><span className="overline">{t('c360.sum.action')}</span>
            <span className="row gap-2 wrap"><RecTypeChip type={rec.type} /><RecStatus status={rec.status} /></span>
            <Button size="sm" variant={rec.status === 'pending' && ACTIONABLE(rec.type) ? 'primary' : 'secondary'} iconEnd={<ArrowRight size={16} className="flip-rtl" />}
              onClick={() => (ACTIONABLE(rec.type) || rec.decidedAt ? nav({ page: 'recommendations', id: rec.id }) : document.getElementById('c360-rec')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))}>
              {rec.status === 'pending' ? t('c360.sum.review') : t('c360.sum.viewDecision')}
            </Button>
          </div>
        </div>
        <WorkflowTracker rec={rec} />
      </section>

      {liveRun && <Alert tone="brand" title={t('c360.runTitle')}>{t('c360.runBody')} <button className="link" onClick={() => nav({ page: 'pipelines', id: liveRun.id })}>{t('c360.openRun')}</button></Alert>}

      <div className="grid g-12">
        {/* AI summary */}
        <Card className="span-4" title={t('c360.aiSummary')} actions={<Prov kind="proposed" />} tour="ai-summary">
          <div className="stack" style={{ gap: 12 }}>
            <div className="row gap-2 wrap"><SegmentBadge seg={a.segment} />{a.fitRatio !== null && <Tag>{t('c360.fit')} <Num>{a.fitRatio.toFixed(2)}</Num></Tag>}</div>
            <p className="ai-expl">{L(a.explanation)}</p>
            <div className="row between small"><span className="muted">{t('c360.confidence')}</span><span style={{ inlineSize: '55%' }}><ProgressBar value={a.confidence * 100} tone="brand" label={t('c360.confidence')} /></span></div>
            <div className="row between small"><span className="muted">{t('c360.churnRisk')}</span><RiskTag risk={a.churnRisk} /></div>
            {a.detectedChanges.length > 0 && (
              <div className="col gap-1">
                {a.detectedChanges.map((ch, i) => (
                  <span key={i} className="change small">{ch.type === 'usage_increase' ? <ArrowUpRight size={14} /> : ch.type === 'usage_decrease' ? <ArrowDownRight size={14} /> : <Globe2 size={14} />}
                    {t(`chg.${ch.type}` as StringKey)}{ch.type !== 'roaming_start' && <Num className="strong">{`${ch.magnitudePct > 0 ? '+' : ''}${ch.magnitudePct}%`}</Num>}</span>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* recommendation */}
        <Card className="span-4 rec-card" title={t('c360.recommendation')} actions={<RecStatus status={rec.status} />} tour="rec-card" id="c360-rec">
          <div className="stack" style={{ gap: 12 }}>
            <RecTypeChip type={rec.type} />
            <p className="strong" style={{ lineHeight: 1.6 }}>{L(rec.option.summary)}</p>
            <dl className="kv small">
              {ACTIONABLE(rec.type) && <>
                <dt>{t('rec.customerBenefit')}</dt><dd>{L(rec.estimatedCustomerBenefit.description)}</dd>
                <dt>{t('rec.revenue')}</dt><dd><Num>{fmt.sarSigned(rec.estimatedBusinessImpact.monthlyRevenueDeltaSar)}</Num> <span className="tag tag-sim">{t('est.short')}</span></dd>
                <dt>{t('rec.timing')}</dt><dd>{t(`trig.${rec.recommendedTiming.action}` as StringKey)}{rec.recommendedTiming.sendAt && <> · <Num>{fmt.dateTime(rec.recommendedTiming.sendAt)}</Num></>}</dd>
              </>}
              {rec.decidedAt && <><dt>{t('rec.decided')}</dt><dd><Num>{fmt.dateTime(rec.decidedAt)}</Num></dd></>}
            </dl>
            {rec.decidedAt && rec.status !== 'pending' && <DecisionRecord recId={rec.id} />}
            {rec.status === 'pending' && (rec.type === 'no_action' || rec.type === 'keep_plan') ? <InfoNote>{t('c360.noOutreach')}</InfoNote> : <DecisionButtons rec={rec} open={dec.open} compact />}
            {rec.alternatives.length > 0 && rec.status === 'pending' && (
              <details className="alts">
                <summary className="small strong">{t('rec.alternatives', { n: rec.alternatives.length })}</summary>
                <ul className="col gap-1">{rec.alternatives.map((o, i) => <li key={i} className="small row gap-2"><RecTypeChip type={o.type} /><span className="muted">{L(o.summary)}</span></li>)}</ul>
              </details>
            )}
          </div>
        </Card>
        {/* plan & usage */}
        <Card className="span-4" title={t('c360.plan')} subtitle={`${L(plan.name)} · ${fmt.sar(plan.monthlyPriceSar)}/${t('common.month')}`} tour="plan-card">
          <div className="plan-ring">
            <UsageRing used={fc.usedToDateGb} predicted={fc.predictedCycleUsageGb} allowance={plan.dataAllowanceGb}
              label={<Num>{usedPct !== null ? fmt.pct(usedPct) : fmt.gb(fc.usedToDateGb)}</Num>} sub={plan.dataAllowanceGb ? t('c360.ofAllowance', { gb: fmt.gb(plan.dataAllowanceGb) }) : t('common.unlimited')} />
            <dl className="kv small">
              <dt>{t('c360.used')}</dt><dd><Num className="strong">{fmt.gb(fc.usedToDateGb)}</Num></dd>
              <dt>{t('c360.predicted')}</dt><dd><Num className="strong">{fmt.gb(fc.predictedCycleUsageGb)}</Num></dd>
              <dt>{t('c360.renewal')}</dt><dd><Num>{fmt.date(fc.cycleEnd)}</Num> <span className="muted">({fmt.days(fc.daysRemaining)})</span></dd>
              <dt>{t('c360.depletion')}</dt>
              <dd>{fc.depletionDate ? <span className="dep-chip"><TriangleAlert size={13} aria-hidden /><Num>{fmt.date(fc.depletionDate)}</Num>{daysLeft !== null && <span>· {daysLeft <= 0 ? t('c360.depleted') : t('c360.inDays', { n: daysLeft })}</span>}</span> : <span className="muted">{t('c360.noDepletion')}</span>}</dd>
            </dl>
          </div>
          <div className="ring-legend small muted"><span><i className="sw-used" />{t('c360.used')}</span><span><i className="sw-pred" />{t('c360.forecastToEnd')}</span></div>
        </Card>

      </div>

      {/* identity & provider journey */}
      <section className="card c360-id" data-tour="c360-header">
        <div className="c360-facts">
          <span className="fact"><MapPin size={14} aria-hidden />{L(regionById[c.regionId].name)} · {L(c.city)}</span>
          <span className="fact"><CalendarDays size={14} aria-hidden />{t('c360.tenure')} <Num>{c.tenureMonths ? t('c360.months', { n: c.tenureMonths }) : t('c360.new')}</Num></span>
          <span className="fact"><Smartphone size={14} aria-hidden />{t(`line.${c.lineType}` as StringKey)}</span>
          <span className="fact"><Languages size={14} aria-hidden />{c.preferredLanguage === 'ar' ? 'العربية' : 'English'}</span>
          <span className="fact"><ShieldCheck size={14} aria-hidden />{t('c360.consent')}: {(['sms', 'app_push', 'email'] as const).filter((k) => c.consent[k]).map((k) => t(`ch.${k}` as StringKey)).join(lang === 'ar' ? '، ' : ', ') || '—'}</span>
        </div>
        <div className="journey" aria-label={t('c360.journey')} data-tour="journey">
          <span className="overline">{t('c360.journey')}</span>
          <ol className="journey-steps">
            {c.providerHistory.map((h, i) => (
              <li key={i} className={cx(h.provider === 'self' && 'cur')}>
                <ProviderBadge p={h.provider} />
                <span className="small muted"><Num>{fmt.dateFull(h.from).replace(/^\d+\s/, '')}</Num>{h.to ? <> – <Num>{fmt.dateFull(h.to).replace(/^\d+\s/, '')}</Num></> : <> – {t('c360.now')}</>}</span>
                {i < c.providerHistory.length - 1 && <ArrowRight size={16} className="flip-rtl journey-arrow" aria-hidden />}
              </li>
            ))}
          </ol>
          {c.portedIn && <span className="small muted">{t('c360.portedIn', { from: L(PROVIDERS[c.previousProvider as 'stc'].name) })}</span>}
        </div>
      </section>

      <div className="tabs-scroll"><Tabs value={cur} onChange={setTab} items={TABS.map((v) => ({ value: v, label: t(`c360.tab.${v}` as StringKey), count: v === 'feedback' ? DATA.feedback[id].length : undefined }))} /></div>

      {cur === 'overview' && <OverviewTab id={id} />}
      {cur === 'usage' && <UsageTab id={id} />}
      {cur === 'apps' && <AppsTab id={id} />}
      {cur === 'feedback' && <FeedbackTab id={id} />}
      {cur === 'analysis' && <AnalysisTab id={id} />}
      {cur === 'offers' && <OffersTab id={id} />}
      {cur === 'timeline' && <TimelineTab id={id} />}
      {alerts.length === 0 && cur === 'overview' && null}
      {dec.dialog}
    </div>
  );
}

function useForecastLabels() {
  const { t, fmt } = useI18n();
  return { actual: t('fc.actual'), forecast: t('fc.forecast'), band: t('fc.band'), allowance: t('fc.allowance'), today: t('fc.today'), depletion: t('fc.depletion'), date: fmt.date, gb: (n: number) => fmt.gb(Math.round(n)) };
}
function cumulative(id: string) {
  const sub = DATA.subscriptions[id];
  let acc = 0;
  const pts = [{ date: sub.cycleStart, value: 0 }];
  DATA.usage[id].filter((d) => d.date >= sub.cycleStart).forEach((d) => { acc += d.dataGb; pts.push({ date: d.date + D, value: Math.round(acc * 10) / 10 }); });
  return pts;
}

function OverviewTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const { view, nav } = useDemo();
  const a = view.analyses[id]; const fc = a.forecast;
  const plan = planById[DATA.subscriptions[id].planId];
  const labels = useForecastLabels();
  const alerts = view.alertList.filter((x) => x.customerId === id);
  const fb = DATA.feedback[id];
  const apps = DATA.apps[id].slice(0, 4);
  return (
    <div className="grid g-12">
      <Card className="span-8" title={t('c360.cycleForecast')} subtitle={`${fmt.date(fc.cycleStart)} – ${fmt.date(fc.cycleEnd)}`} actions={<button className="link small" onClick={() => nav({ page: 'customers', id, tab: 'usage' })}>{t('common.details')}</button>}>
        <ForecastChart actual={cumulative(id)} projection={fc.projection} allowance={plan.dataAllowanceGb} start={fc.cycleStart} end={fc.cycleEnd} depletion={fc.depletionDate} height={230} labels={labels} />
      </Card>
      <Card className="span-4" title={t('c360.alerts')} pad={false}>
        {alerts.length === 0 ? <p className="small muted" style={{ padding: '0 20px 16px' }}>{t('c360.noAlerts')}</p> : (
          <div className="list">{alerts.map((x) => (
            <div key={x.id} className="li" style={{ alignItems: 'flex-start' }}>
              <SeverityPill sev={x.severity} />
              <span className="col grow" style={{ alignItems: 'flex-start', gap: 2 }}><span className="small strong">{t(`at.${x.type}` as StringKey)}</span><span className="small muted">{L(x.reason)}</span></span>
              <AlertStatusPill status={x.status} />
            </div>
          ))}</div>
        )}
      </Card>
      <Card className="span-6" title={t('c360.topApps')} actions={<SimTag short />}>
        <ul className="applist">{apps.map((x) => <AppRow key={x.appKey} x={x} total={fc.usedToDateGb} />)}</ul>
      </Card>
      <Card className="span-6" title={t('c360.latestFeedback')} pad={false}>
        {fb.length === 0 ? <p className="small muted" style={{ padding: '0 20px 16px' }}>{t('c360.noFeedback')}</p> : fb.slice(0, 2).map((f) => (
          <div key={f.id} className="insight">
            <span className="insight-ic"><MessageSquare size={15} /></span>
            <div className="col gap-1" style={{ alignItems: 'flex-start' }}>
              <span className="small row gap-2 wrap"><strong>{t(`fb.${f.type}` as StringKey)}</strong><span className="muted">{L(f.channel)} · <Num>{fmt.date(f.receivedAt)}</Num></span><SentimentTag s={f.extracted.sentiment} /></span>
              <span className="quote small">{L(f.text)}</span>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function AppRow({ x, total }: { x: (typeof DATA.apps)[string][number]; total: number }) {
  const { t, L, fmt } = useI18n();
  const trend = x.prevDataGb > 0 ? (x.dataGb - x.prevDataGb) / x.prevDataGb : 0;
  const share = total ? x.dataGb / Math.max(1e-9, total) : 0;
  const name = APP_LABEL[x.appKey] ? L(APP_LABEL[x.appKey]) : x.appName;
  return (
    <li className="app-row">
      <AppIcon appKey={x.appKey} size={34} />
      <span className="col grow" style={{ alignItems: 'flex-start', minInlineSize: 0 }}>
        <span className="row between" style={{ inlineSize: '100%' }}><strong className="small">{name}</strong><Num className="small strong">{fmt.gb(x.dataGb)}</Num></span>
        <span className="app-bar"><i style={{ inlineSize: `${Math.min(100, share * 100)}%` }} /></span>
        <span className="row between small muted" style={{ inlineSize: '100%' }}>
          <span>{t(`appcat.${x.category}` as StringKey)} · <Num>{fmt.pct(share)}</Num></span>
          <span className={cx('trend', trend > 0.05 ? 'up' : trend < -0.05 ? 'down' : '')}>{trend > 0.05 ? <ArrowUpRight size={13} /> : trend < -0.05 ? <ArrowDownRight size={13} /> : <Minus size={13} />}<Num>{`${trend > 0 ? '+' : ''}${Math.round(trend * 100)}%`}</Num></span>
        </span>
      </span>
    </li>
  );
}

function UsageTab({ id }: { id: string }) {
  const { t, fmt, L } = useI18n();
  const { view } = useDemo();
  const a = view.analyses[id]; const fc = a.forecast;
  const plan = planById[DATA.subscriptions[id].planId];
  const labels = useForecastLabels();
  const bills = DATA.billing[id];
  const [mode, setMode] = useState<'daily' | 'weekly' | 'cum'>('daily');
  const [switched, setSwitched] = useState(false);
  const pick = (m: typeof mode) => { setMode(m); if (m !== 'daily') setSwitched(true); };
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent).detail === 'forecast') pick('weekly'); };
    window.addEventListener('telsense:tour', on); return () => window.removeEventListener('telsense:tour', on);
  }, []);
  const today = fc.projection[0]?.date ?? Date.now();
  const fBars = fc.projection.slice(1).map((p, i) => ({ date: fc.projection[i].date, actual: 0, forecast: Math.max(0, p.value - fc.projection[i].value) }));
  const hist = DATA.usage[id].filter((u) => u.date < today).map((u) => ({ date: u.date, actual: u.dataGb, forecast: 0 }));
  const daily = [...hist.slice(-28), ...fBars.slice(0, 30)];
  const weekly = toWeekly([...hist, ...fBars]).slice(-12);
  const ch = a.detectedChanges[0];
  const change = ch ? { since: ch.since, label: `${t(`chg.${ch.type}` as StringKey)} ${ch.magnitudePct > 0 ? '+' : ''}${Math.round(ch.magnitudePct)}%` } : null;
  const cap = plan.dataAllowanceGb;
  const remaining = cap !== null ? Math.max(0, cap - fc.usedToDateGb) : null;
  const gap = cap !== null ? fc.predictedCycleUsageGb - cap : null;
  const tl = { actual: t('fc.actual'), forecast: t('fc.forecast'), today: t('fc.today'), peak: t('c360.peak'), depletion: t('fc.depletion'), date: fmt.date, gb: (n: number) => fmt.gb(Math.round(n * 10) / 10), aria: t('c360.trendAria') };
  return (
    <div className="grid g-12">
      <Card className="span-12" title={t('c360.cycleForecast')} subtitle={t('c360.forecastSub')} actions={<Prov kind="proposed" />} tour="forecast-chart">
        <div className="usage-sum">
          <div><span className="us-l">{t('c360.us.used')}</span><span className="us-v"><Num>{`${fmt.gb(Math.round(fc.usedToDateGb))}`}</Num></span><span className="us-s muted">{cap !== null ? t('c360.us.of', { cap: fmt.gb(cap) }) : t('c360.us.unlimited')}</span></div>
          <div><span className="us-l">{t('c360.us.remaining')}</span><span className="us-v"><Num>{remaining !== null ? fmt.gb(Math.round(remaining)) : '∞'}</Num></span><span className="us-s muted">{t('c360.us.days', { n: fc.daysRemaining })}</span></div>
          <div><span className="us-l">{t('c360.predictedCycle')}</span><span className="us-v"><Num>{fmt.gb(Math.round(fc.predictedCycleUsageGb))}</Num></span>
            {gap !== null && <span className={cx('us-s', gap > 0 ? 'tone-error-text' : 'tone-success-text')}>{gap > 0 ? t('c360.us.short', { gb: fmt.gb(Math.round(gap)) }) : t('c360.us.surplus', { gb: fmt.gb(Math.round(-gap)) })}</span>}</div>
          <div><span className="us-l">{t('c360.us.depletion')}</span><span className="us-v"><Num>{fc.depletionDate ? fmt.date(fc.depletionDate) : '—'}</Num></span><span className="us-s muted">{fc.depletionDate ? t('c360.us.before', { n: Math.max(0, Math.round((fc.cycleEnd - fc.depletionDate) / 86400000)) }) : t('c360.us.noDep')}</span></div>
        </div>
        <div className="usage-head" data-view-switched={switched ? '1' : '0'}>
          <Segmented label={t('c360.view')} value={mode} onChange={pick} items={[{ value: 'daily', label: t('c360.view.daily') }, { value: 'weekly', label: t('c360.view.weekly') }, { value: 'cum', label: t('c360.view.cum') }]} />
          <span className="small muted">{t('c360.confidence')}: <Num>{fmt.pct(fc.confidence)}</Num></span>
        </div>
        {mode === 'cum'
          ? <ForecastChart actual={cumulative(id)} projection={fc.projection} allowance={cap} start={fc.cycleStart} end={fc.cycleEnd} depletion={fc.depletionDate} labels={labels} />
          : <UsageTrendChart key={mode} bars={mode === 'daily' ? daily : weekly} today={today} change={change} depletion={mode === 'daily' ? fc.depletionDate : null}
            labels={{ ...tl, weekOf: mode === 'weekly' ? (d: number) => t('c360.weekOf', { d: fmt.date(d) }) : undefined }} />}
        <p className="small muted" style={{ marginBlockStart: 8 }}>{mode === 'cum' ? t('c360.cumNote') : t('c360.trendNote')}{mode !== 'cum' && change ? ` ${t('c360.changeNote')}` : ''} {t('c360.methodNote')}</p>
      </Card>
      <Card className="span-12" title={t('c360.billing')} subtitle={t('c360.billingSub')} pad={false}>
        <div className="table-wrap"><table className="table compact rt">
          <thead><tr><th>{t('c360.cycle')}</th><th>{t('c360.usedOf')}</th><th>{t('c360.addons')}</th><th className="t-end">{t('c360.total')}</th></tr></thead>
          <tbody>{bills.map((b) => (
            <tr key={b.id}>
              <td data-label={t('c360.cycle')}><Num>{fmt.date(b.cycleStart)}</Num></td>
              <td data-label={t('c360.usedOf')}><Num>{`${Math.round(b.usedGb)} / ${b.allowanceGb ?? '∞'} GB`}</Num></td>
              <td data-label={t('c360.addons')}>{b.addons.length ? <Num>{`${b.addons.length} · ${fmt.sar(b.addonChargeSar)}`}</Num> : '—'}</td>
              <td data-label={t('c360.total')} className="t-end"><Num className="strong">{fmt.sar(b.totalSar)}</Num></td>
            </tr>
          ))}</tbody>
        </table></div>
        <p className="small muted" style={{ padding: '10px 20px 16px' }}>{L(a.planSuitability.assessment)}</p>
      </Card>
    </div>
  );
}

function AppsTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const { view } = useDemo();
  const fc = view.analyses[id].forecast;
  const apps = DATA.apps[id];
  const total = apps.reduce((s, x) => s + x.dataGb, 0);
  const cats = Object.entries(apps.reduce((m, x) => { m[x.category] = (m[x.category] ?? 0) + x.dataGb; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  const top = apps[0];
  return (
    <div className="grid g-12" data-tour="app-usage">
      <Card className="span-7" title={t('apps.title')} subtitle={t('apps.period', { from: fmt.date(fc.cycleStart), to: fmt.date(ANCHOR - D) })} actions={<Tag tone="sim" icon={<FlaskConical size={12} aria-hidden />} title={t('apps.simBody')}>{t('apps.needsApproval')}</Tag>}>
        <ul className="applist">{apps.map((x) => <AppRow key={x.appKey} x={x} total={total} />)}</ul>
      </Card>
      <div className="span-5 stack">
        <Card title={t('apps.byCategory')}>
          <Donut size={150} data={cats.map(([k, v], i) => ({ key: k, label: t(`appcat.${k}` as StringKey), value: Math.round(v), color: `var(--ts-chart-series-${(i % 6) + 1})` }))} center={fmt.gb(Math.round(total))} sub={t('apps.thisCycle')} />
        </Card>
        <Card title={t('apps.insight')}>
          <p className="small" style={{ lineHeight: 1.8 }}>{t('apps.insightBody', { app: APP_LABEL[top.appKey] ? L(APP_LABEL[top.appKey]) : top.appName, pct: fmt.pct(top.dataGb / Math.max(1e-9, total)) })}</p>
        </Card>
      </div>
    </div>
  );
}

function FeedbackTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const fb = DATA.feedback[id];
  if (!fb.length) return <Card><EmptyState title={t('c360.noFeedback')} body={t('c360.noFeedbackBody')} /></Card>;
  return (
    <Card title={t('c360.tab.feedback')} subtitle={t('fb.supporting')} pad={false}>
      {fb.map((f) => (
        <div key={f.id} className="insight">
          <span className="insight-ic"><MessageSquare size={15} /></span>
          <div className="col gap-2 grow" style={{ alignItems: 'flex-start' }}>
            <span className="small row gap-2 wrap"><strong>{t(`fb.${f.type}` as StringKey)}</strong><span className="muted">{L(f.channel)} · <Num>{fmt.dateFull(f.receivedAt)}</Num></span><SentimentTag s={f.extracted.sentiment} /></span>
            <span className="quote">{L(f.text)}</span>
            <span className="row gap-2 wrap small">
              <span className="muted">{t('fb.extracted')}:</span>
              {f.extracted.needs.map((n) => <Tag key={n} tone="brand">{t(`need.${n}` as StringKey)}</Tag>)}
              {f.extracted.topics.map((n) => <Tag key={n}>{t(`topic.${n}` as StringKey)}</Tag>)}
            </span>
          </div>
        </div>
      ))}
    </Card>
  );
}

function AnalysisTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav } = useDemo();
  const a = view.analyses[id]; const rec = view.recByCustomer[id];
  const run = state.runs.find((r) => r.customerId === id) ;
  const c = customerById[id];
  const s4n = notifFor(rec, state.notifications);
  const stages: { n: 1 | 2 | 3; key: string; out: string[]; llm: boolean }[] = [
    { n: 1, key: 's1', llm: false, out: [t('an.s1.o1', { days: c.historyDays, cycles: DATA.billing[id].length, fb: DATA.feedback[id].length }), t('an.s1.o2', { pct: c.dataQuality.completenessPct })] },
    { n: 2, key: 's2', llm: true, out: [L(a.explanation), ...a.reasons.map(L)] },
    { n: 3, key: 's3', llm: true, out: [L(rec.option.summary), ...rec.reasons.map(L)] },
  ];
  return (
    <div className="grid g-12">
      <Card className="span-12" title={<><Workflow size={16} aria-hidden />{t('an.title')}</>} subtitle={t('an.sub')} actions={<button className="link small" onClick={() => nav({ page: 'pipelines', id: run?.id })}>{t('an.openPipeline')}</button>} tour="ai-stages">
        <ol className="sflow">
          {stages.map((s, i) => (
            <li key={s.key} className="sflow-n">
              <div className="sflow-h"><StageBadge n={s.n} /><strong>{t(`stage.${s.key}` as StringKey)}</strong></div>
              <div className="row gap-2 wrap sflow-meta"><AiChip status={run && run.customerId === id ? run.stages[i].status : 'success'} compact /><span className="small muted">{s.llm ? t('an.llm') : t('an.rules')}</span></div>
              <ul className="sflow-out">{s.out.slice(0, 2).map((o, k) => <li key={k}>{o}</li>)}</ul>
            </li>
          ))}
          <li className="sflow-n sflow-ops">
            <div className="sflow-h"><StageBadge n={4} /><strong>{t('stage.s4')}</strong></div>
            <div className="row gap-2 wrap sflow-meta">{s4n ? <NotifStatusPill status={s4n.status} /> : <span className="small muted">{t('wf.s.waiting')}</span>}<span className="small muted">{t('stage.s4.sub')}</span></div>
            <ul className="sflow-out">{(['out1', 'out2'] as const).map((k) => <li key={k}>{t(`stage.s4.${k}` as StringKey)}</li>)}</ul>
          </li>
        </ol>
      </Card>
      <Card className="span-6" title={t('an.evidence')}>
        <ul className="evlist">{a.evidence.map((e, i) => <li key={i}><CircleDot size={12} aria-hidden />{L(e)}</li>)}</ul>
      </Card>
      <Card className="span-6" title={t('an.churn')} actions={<RiskTag risk={a.churnRisk} />}>
        {a.churnIndicators.length === 0 ? <p className="small muted">{t('an.noChurn')}</p> : (
          <ul className="evlist">{a.churnIndicators.map((x, i) => <li key={i}><TriangleAlert size={12} aria-hidden /><span><strong>{L(x.signal)}</strong> — <span className="muted">{L(x.evidence)}</span></span></li>)}</ul>
        )}
        <p className="small muted" style={{ marginBlockStart: 10 }}>{t('an.churnNote')}</p>
      </Card>
      <Card className="span-12" title={t('an.meta')}>
        <dl className="kv small kv-wide">
          <dt>{t('an.analyzedAt')}</dt><dd><Num>{fmt.dateTime(a.createdAt)}</Num></dd>
          <dt>{t('c360.confidence')}</dt><dd><Num>{fmt.pct(a.confidence)}</Num></dd>
          <dt>{t('an.quality')}</dt><dd><Num>{`${c.dataQuality.completenessPct}%`}</Num> · {c.dataQuality.issues.map((x) => t(`dq.${x}` as StringKey)).join(' · ')}</dd>
        </dl>
      </Card>
    </div>
  );
}

function OffersTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const { view } = useDemo();
  const rec = view.recByCustomer[id];
  const plan = planById[DATA.subscriptions[id].planId];
  const fc = view.analyses[id].forecast;
  const need = Math.max(fc.predictedNextCycleUsageGb, fc.predictedCycleUsageGb);
  const comps = COMPETITOR_OFFERS.filter((o) => o.dataAllowanceGb === null ? need > 150 : o.dataAllowanceGb >= need * 0.8 && o.dataAllowanceGb <= need * 1.6).sort((a, b) => a.monthlyPriceSar - b.monthlyPriceSar).slice(0, 3);
  const cols: { key: string; head: React.ReactNode; price?: number; gb: number | null; note: string; o?: OfferOption; tone?: string }[] = [
    { key: 'cur', head: <><span className="overline">{t('off.current')}</span><strong>{L(plan.name)}</strong></>, price: plan.monthlyPriceSar, gb: plan.dataAllowanceGb, note: t('off.currentNote') },
    { key: 'rec', head: <><span className="overline">{t('off.recommended')}</span><RecTypeChip type={rec.option.type} /></>, price: rec.option.priceSar, gb: rec.option.targetPlanId ? planById[rec.option.targetPlanId].dataAllowanceGb : rec.option.extraDataGb ? (plan.dataAllowanceGb ?? 0) + rec.option.extraDataGb : plan.dataAllowanceGb, note: L(rec.option.summary), o: rec.option, tone: 'brand' },
    ...comps.map((o) => ({ key: o.id, head: <><span className="overline"><ProviderBadge p={o.provider} size="sm" /></span><strong>{L(o.planName)}</strong></>, price: o.monthlyPriceSar, gb: o.dataAllowanceGb, note: L(o.eligibility) })),
  ];
  return (
    <div className="stack">
      <Card title={t('off.compare')} subtitle={t('off.need', { gb: fmt.gb(Math.round(need)) })} actions={<IllustrativePrices />} pad={false} tour="offer-compare">
        <div className="cmp-scroll" tabIndex={0} role="region" aria-label={t('off.compare')}>
          <div className="cmp-grid" style={{ gridTemplateColumns: `140px repeat(${cols.length}, minmax(150px, 1fr))` }}>
            <div className="cmp-h" />
            {cols.map((c) => <div key={c.key} className={cx('cmp-h', c.tone && 'cmp-on')}>{c.head}</div>)}
            <div className="cmp-l">{t('off.price')}</div>{cols.map((c) => <div key={c.key} className={cx('cmp-c', c.tone && 'cmp-on')}><Num className="strong">{c.price !== undefined ? fmt.sar(c.price) : '—'}</Num></div>)}
            <div className="cmp-l">{t('off.data')}</div>{cols.map((c) => <div key={c.key} className={cx('cmp-c', c.tone && 'cmp-on')}><Num>{c.gb === null ? t('common.unlimited') : fmt.gb(c.gb ?? 0)}</Num></div>)}
            <div className="cmp-l">{t('off.perGb')}</div>{cols.map((c) => <div key={c.key} className={cx('cmp-c', c.tone && 'cmp-on')}><Num>{c.price !== undefined && c.gb ? fmt.dec(c.price / c.gb) : '—'}</Num></div>)}
            <div className="cmp-l">{t('off.fits')}</div>{cols.map((c) => <div key={c.key} className={cx('cmp-c', c.tone && 'cmp-on')}>{c.gb === null || (c.gb ?? 0) >= need ? <span className="sdot tone-success"><i />{t('common.yes')}</span> : <span className="sdot tone-warning"><i />{t('common.no')}</span>}</div>)}
            <div className="cmp-l">{t('off.notes')}</div>{cols.map((c) => <div key={c.key} className={cx('cmp-c small', c.tone && 'cmp-on')}>{c.note}</div>)}
            <div className="cmp-l">{t('off.verified')}</div>{cols.map((c, i) => <div key={c.key} className={cx('cmp-c small', c.tone && 'cmp-on')}>{i < 2 ? <span className="muted">{t('off.internal')}</span> : <span className="tag tag-sim">{t('mkt.notVerified')}</span>}</div>)}
          </div>
        </div>
      </Card>
    </div>
  );
}

function TimelineTab({ id }: { id: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state } = useDemo();
  const c = customerById[id]; const rec = view.recByCustomer[id];
  type Ev = { at: number; icon: typeof Clock; tone: string; text: string; extra?: React.ReactNode };
  const ev: Ev[] = [];
  c.providerHistory.forEach((h) => ev.push({ at: h.from, icon: CircleDot, tone: 'neutral', text: t('tl.provider', { p: h.provider === 'self' ? L({ ar: 'شبكتنا', en: 'our network' }) : L(PROVIDERS[h.provider as 'stc'].name) }) }));
  DATA.billing[id].forEach((b) => b.addons.forEach((x) => ev.push({ at: x.purchasedAt, icon: CircleDot, tone: 'warning', text: t('tl.addon', { gb: x.dataGb, sar: fmt.sar(x.priceSar) }) })));
  DATA.feedback[id].forEach((f) => ev.push({ at: f.receivedAt, icon: MessageSquare, tone: f.extracted.sentiment === 'negative' ? 'error' : 'neutral', text: `${t(`fb.${f.type}` as StringKey)}: ${L(f.text)}` }));
  view.alertList.filter((x) => x.customerId === id).forEach((x) => ev.push({ at: x.createdAt, icon: TriangleAlert, tone: 'warning', text: t('tl.alert', { type: t(`at.${x.type}` as StringKey) }) }));
  ev.push({ at: view.analyses[id].createdAt, icon: Workflow, tone: 'brand', text: t('tl.analysis') });
  if (rec.decidedAt) ev.push({ at: rec.decidedAt, icon: ShieldCheck, tone: 'success', text: t('tl.decision', { status: t(`rs.${rec.status}` as StringKey) }) });
  state.notifications.filter((n) => n.customerId === id).forEach((n) => ev.push({ at: n.sentAt ?? n.scheduledFor ?? n.createdAt, icon: Smartphone, tone: 'info', text: `${t(`ch.${n.channel}` as StringKey)} · ${n.message.slice(0, 80)}…`, extra: <NotifStatusPill status={n.status} /> }));
  ev.sort((x, y) => y.at - x.at);
  return (
    <Card title={t('c360.tab.timeline')}>
      <ul className="timeline">
        {ev.map((e, i) => (
          <li key={i}>
            <span className={cx('tl-dot', `tone-${e.tone}`)}><e.icon size={12} aria-hidden /></span>
            <div className="tl-b"><div className="row gap-2 wrap">{e.text}{e.extra}</div><div className="small muted"><Num>{fmt.dateFull(e.at)}</Num></div></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default Customer360;
void useMemo;

/** What was decided, by whom, and what happened to the customer notification (visibility of system status). */
function DecisionRecord({ recId }: { recId: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav } = useDemo();
  const rec = view.recList.find((r) => r.id === recId);
  if (!rec || !rec.decidedAt) return null;
  const who = rec.decidedBy ? employeeById[rec.decidedBy] : undefined;
  const n = notifFor(rec, state.notifications);
  return (
    <div className="dec-record small" role="status">
      <span>{t('c360.decidedBy', { who: who ? L(who.name) : '—', when: fmt.dateTime(rec.decidedAt) })}</span>
      {n && <span className="row gap-2 wrap">{t('c360.notifLine', { status: '' })}<NotifStatusPill status={n.status} /><button className="link" onClick={() => nav({ page: 'recommendations', id: rec.id })}>{t('c360.viewNotif')}</button></span>}
    </div>
  );
}
