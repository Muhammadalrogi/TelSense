import { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById } from '../store/seed';
import type { NotificationChannel } from '../store/types';
import { Button, Card, Num, PageHeader } from '../components/ui';
import { segColor, SEG_META } from '../components/ui/status';
import { Bars, Donut, HBars } from '../components/charts';
import { Kpi } from '../components/Widgets';
import { ACTIONABLE } from '../services/engine';
import { backtest, funnel, portfolio, segmentCounts, SEGMENTS } from '../services/analytics';
import { Prov } from './common';

export function Reports() {
  const { t, fmt } = useI18n();
  const { view, state } = useDemo();
  const k = portfolio(view, state);
  const f = funnel(view, state);
  const bt = useMemo(() => backtest(), []);
  const seg = segmentCounts(view);
  const hist = state.notifications;
  const responded = hist.filter((n) => n.status === 'accepted' || n.status === 'rejected');
  const byChannel = (['sms', 'app_push', 'email', 'crm'] as NotificationChannel[]).map((ch) => ({ ch, n: hist.filter((n) => n.channel === ch).length, acc: hist.filter((n) => n.channel === ch && n.status === 'accepted').length, resp: hist.filter((n) => n.channel === ch && (n.status === 'accepted' || n.status === 'rejected')).length })).filter((x) => x.n);
  const approved = view.recList.filter((r) => ACTIONABLE(r.type) && (r.status === 'approved' || r.status === 'modified'));
  const byTypeImpact = Object.entries(approved.reduce((m, r) => { m[r.type] = (m[r.type] ?? 0) + r.estimatedBusinessImpact.monthlyRevenueDeltaSar; return m; }, {} as Record<string, number>));
  const tokens7 = state.runs.filter((r) => r.scope === 'batch').slice(0, 7).reverse();

  const exportCsv = () => {
    const rows = view.recList.filter((r) => ACTIONABLE(r.type)).map((r) => [r.id, r.customerId, customerById[r.customerId].regionId, r.type, r.status, r.outcome, r.estimatedBusinessImpact.monthlyRevenueDeltaSar, r.estimatedCustomerBenefit.monthlySavingSar ?? 0].join(','));
    const blob = new Blob([`# TelSense synthetic demo — revenue/saving figures are estimates\nid,customer,region,type,status,outcome,est_revenue_delta_sar,est_customer_saving_sar\n${rows.join('\n')}`], { type: 'text/csv' });
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'telsense-recommendations-synthetic.csv'; a.click(); URL.revokeObjectURL(u);
  };

  return (
    <div className="stack">
      <PageHeader title={t('nav.reports')} subtitle={t('rp.sub')} actions={<><Button iconStart={<Download size={16} />} onClick={exportCsv}>{t('common.exportCsv')}</Button><Button variant="ghost" iconStart={<Printer size={16} />} onClick={() => window.print()}>{t('rp.print')}</Button></>} />
      <div className="prov-legend small">
        <span className="muted">{t('rp.legend')}</span><Prov kind="measured" /><Prov kind="simulated" /><Prov kind="estimated" /><Prov kind="proposed" />
      </div>
      <div className="kpis" data-tour="report-kpis">
        <Kpi label={t('rp.k.analyzed')} value={fmt.num(k.analyzed)} foot={<Prov kind="simulated" />} />
        <Kpi label={t('rp.k.mape')} value={fmt.pct(bt.mape, 1)} foot={<><Prov kind="measured" /><span>{t('rp.k.mapeFoot', { n: bt.n })}</span></>} />
        <Kpi label={t('rp.k.acceptance')} value={fmt.pct(k.acceptanceRate)} foot={<><Prov kind="simulated" /><span>{t('rp.k.responses', { n: responded.length })}</span></>} />
        <Kpi label={t('rp.k.revenue')} value={fmt.sarSigned(k.revenueDelta)} foot={<Prov kind="estimated" />} />
        <Kpi label={t('rp.k.saving')} value={fmt.sar(k.customerSaving)} foot={<Prov kind="estimated" />} />
      </div>
      <div className="grid g-12">
        <Card className="span-7" title={t('rp.funnel')} subtitle={t('rp.funnelSub')} actions={<Prov kind="simulated" />}>
          {f.map((s) => (
            <div key={s.key} className="funnel-row">
              <span className="small">{t(`rp.f.${s.key}` as StringKey)}</span>
              <span className="funnel-bar"><i style={{ inlineSize: `${(s.n / Math.max(1, f[0].n)) * 100}%` }} /></span>
              <span className="small"><Num className="strong">{s.n}</Num> <Num className="muted">{`(${fmt.pct(s.n / Math.max(1, f[0].n))})`}</Num></span>
            </div>
          ))}
        </Card>
        <Card className="span-5" title={t('rp.segments')} actions={<Prov kind="simulated" />}>
          <Donut size={140} data={SEGMENTS.map((s) => ({ key: s, label: t(`seg.${s}.short` as StringKey), value: seg[s], color: segColor(s), mark: <b className="seg-letter" style={{ background: segColor(s) }}>{SEG_META[s].letter}</b> }))} center={fmt.num(k.analyzed)} sub={t('ov.customers')} />
        </Card>
        <Card className="span-6" title={t('rp.backtest')} subtitle={t('rp.backtestSub')} actions={<Prov kind="measured" />}>
          <dl className="kv">
            <dt>{t('rp.mape')}</dt><dd><Num className="strong">{fmt.pct(bt.mape, 1)}</Num></dd>
            <dt>{t('rp.within10')}</dt><dd><Num className="strong">{fmt.pct(bt.within10)}</Num></dd>
            <dt>{t('rp.sample')}</dt><dd><Num>{bt.n}</Num></dd>
          </dl>
          <p className="small muted" style={{ marginBlockStart: 10 }}>{t('rp.backtestNote')}</p>
        </Card>
        <Card className="span-6" title={t('rp.channels')} actions={<Prov kind="simulated" />}>
          <HBars rows={byChannel.map((x) => ({ label: t(`ch.${x.ch}` as StringKey), value: x.n, sub: <span className="small muted">{t('rp.accepted')} <Num>{x.resp ? fmt.pct(x.acc / x.resp) : '—'}</Num></span> }))} format={(n) => fmt.num(n)} />
        </Card>
        <Card className="span-6" title={t('rp.impactByType')} subtitle={t('rp.impactSub')} actions={<Prov kind="estimated" />}>
          {byTypeImpact.length === 0 ? <p className="small muted">{t('rp.noApproved')}</p> : <HBars rows={byTypeImpact.map(([ty, v]) => ({ label: t(`rec.${ty}` as StringKey), value: Math.abs(v), color: v < 0 ? 'var(--ts-chart-series-3)' : 'var(--ts-chart-series-1)', sub: <span className="small muted">{v < 0 ? '−' : '+'}</span> }))} format={(n) => fmt.sar(n)} />}
          <p className="small muted" style={{ marginBlockStart: 8 }}>{t('rp.impactNote')}</p>
        </Card>
        <Card className="span-6" title={t('rp.tokens')} subtitle={t('rp.tokensSub')} actions={<Prov kind="simulated" />}>
          <Bars rows={tokens7.map((r) => ({ label: fmt.date(r.startedAt), value: r.stages.reduce((a, s) => a + (s.tokensIn ?? 0) + (s.tokensOut ?? 0), 0) / 1000, pattern: r.status === 'failed' }))} format={(n) => (n ? `${Math.round(n)}K` : '0')} height={130} />
          <p className="small muted" style={{ marginBlockStart: 8 }}>{t('rp.tokensNote')}</p>
        </Card>
      </div>
    </div>
  );
}
