import { useMemo, useState } from 'react';
import { ArrowRight, BellRing, Gauge, HandCoins, MinusCircle, PlusCircle, ThumbsUp, TriangleAlert } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { regionById } from '../store/reference';
import type { RegionId } from '../store/types';
import { Alert, Button, Card, cx, Num, PageHeader } from '../components/ui';
import { SegmentBadge, segColor } from '../components/ui/status';
import { Donut } from '../components/charts';
import { SaudiMap } from '../components/SaudiMap';
import { REGION_MODES, regionStats, SEGMENTS, type RegionMode, type RegionStat } from '../services/analytics';
import { Prov } from './common';

const MODE_ICON: Record<RegionMode, typeof Gauge> = { upgrade: PlusCircle, downgrade: MinusCircle, usage: Gauge, depletion: TriangleAlert, churn: HandCoins, alerts: BellRing, acceptance: ThumbsUp };

export function Regions({ id }: { id?: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav } = useDemo();
  const [mode, setMode] = useState<RegionMode>('upgrade');
  const sel = (id as RegionId) || null;
  const stats = useMemo(() => regionStats(view, state), [view, state]);
  const display = (s: RegionStat) => (mode === 'usage' ? fmt.gb(Math.round(s.avgUsageGb)) : mode === 'alerts' ? fmt.dec(s.alertsPer100) : mode === 'acceptance' ? (s.acceptancePct === null ? '—' : fmt.pct(s.acceptancePct)) : fmt.pct(s.value[mode]));
  const ranked = [...stats].sort((a, b) => b.value[mode] - a.value[mode]);
  const cur = sel ? stats.find((s) => s.id === sel) : null;
  const prov = mode === 'acceptance' ? 'simulated' : mode === 'usage' || mode === 'alerts' ? 'simulated' : 'proposed';
  return (
    <div className="stack">
      <PageHeader title={t('nav.regions')} subtitle={t('rg.sub')} />
      <Alert tone="neutral">{t('rg.notCoverage')}</Alert>
      <div className="mode-tabs" role="radiogroup" aria-label={t('rg.mode')} data-tour="map-modes">
        {REGION_MODES.map((m) => { const Ic = MODE_ICON[m]; return (
          <button key={m} role="radio" aria-checked={mode === m} className={cx('mode-tab', mode === m && 'on')} onClick={() => setMode(m)}><Ic size={15} aria-hidden />{t(`rg.m.${m}` as StringKey)}</button>
        ); })}
      </div>
      <div className="grid g-12">
        <Card className="span-7" title={t(`rg.m.${mode}` as StringKey)} subtitle={t(`rg.d.${mode}` as StringKey)} actions={<Prov kind={prov} />} tour="map">
          <SaudiMap label={t('rg.mapLabel')} data={stats.map((s) => ({ id: s.id, value: s.value[mode], display: display(s), n: s.customers }))} selected={sel} onSelect={(r) => nav({ page: 'regions', id: r ?? undefined })} height={520}
            tip={(rid) => { const s = stats.find((x) => x.id === rid)!; return (<>
              <div className="row"><span>{t(`rg.m.${mode}` as StringKey)}</span><Num className="strong">{display(s)}</Num></div>
              <div className="row"><span>{t('common.customers')}</span><Num>{s.customers}</Num></div>
              {mode === 'acceptance' && <div className="row"><span>{t('rg.responses')}</span><Num>{s.responded}</Num></div>}
            </>); }} />
        </Card>
        <div className="span-5 stack">
          {cur ? (
            <Card title={L(regionById[cur.id].name)} subtitle={t('rg.analyzed', { n: cur.customers })} actions={<Button size="sm" variant="ghost" onClick={() => nav({ page: 'regions' })}>{t('common.clear')}</Button>}>
              <Donut size={130} thickness={18} data={SEGMENTS.map((s) => ({ key: s, label: <SegmentBadge seg={s} size="sm" short />, value: cur.seg[s], color: segColor(s) }))} center={String(cur.customers)} sub={t('common.customers')} />
              <dl className="kv small" style={{ marginBlockStart: 14 }}>
                <dt>{t('rg.m.usage')}</dt><dd><Num>{fmt.gb(Math.round(cur.avgUsageGb))}</Num></dd>
                <dt>{t('rg.m.depletion')}</dt><dd><Num>{fmt.pct(cur.depletionPct)}</Num></dd>
                <dt>{t('rg.m.churn')}</dt><dd><Num>{fmt.pct(cur.churnPct)}</Num></dd>
                <dt>{t('rg.m.alerts')}</dt><dd><Num>{fmt.dec(cur.alertsPer100)}</Num></dd>
                <dt>{t('rg.m.acceptance')}</dt><dd><Num>{cur.acceptancePct === null ? '—' : fmt.pct(cur.acceptancePct)}</Num></dd>
              </dl>
              {cur.customers < 10 && <p className="small muted" style={{ marginBlockStart: 8 }}>{t('rg.smallN')}</p>}
              <Button style={{ marginBlockStart: 12 }} iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'customers' })}>{t('rg.viewCustomers')}</Button>
            </Card>
          ) : <Card><p className="small muted">{t('rg.pick')}</p></Card>}
          <Card title={t('rg.ranking')} pad={false}>
            <div className="table-wrap"><table className="table compact">
              <thead><tr><th>#</th><th>{t('common.region')}</th><th className="t-end">{t(`rg.m.${mode}` as StringKey)}</th><th className="t-end">n</th></tr></thead>
              <tbody>{ranked.map((s, i) => (
                <tr key={s.id} className={cx('clickable', sel === s.id && 'sel')} onClick={() => nav({ page: 'regions', id: s.id })}>
                  <td><Num>{i + 1}</Num></td><td>{L(regionById[s.id].name)}</td><td className="t-end"><Num className="strong">{display(s)}</Num></td><td className="t-end"><Num className="muted">{s.customers}</Num></td>
                </tr>
              ))}</tbody>
            </table></div>
          </Card>
        </div>
      </div>
      <p className="small muted">{t('rg.normNote')}</p>
    </div>
  );
}
