import { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DEFAULT_POLICY } from '../store/seed';
import { REGIONS } from '../store/reference';
import type { SegmentCode } from '../store/types';
import { Alert, Button, Card, cx, Num, PageHeader } from '../components/ui';
import { RecTypeChip, SegmentBadge, segColor, SEG_META } from '../components/ui/status';
import { segmentCounts, SEGMENTS } from '../services/analytics';
import { CustomerCell, Prov, useScope } from './common';

export function Segments() {
  const { t, L, fmt } = useI18n();
  const { view, state, dispatch, nav, can } = useDemo();
  const scope = useScope();
  const counts = segmentCounts(view, scope);
  const [sel, setSel] = useState<SegmentCode>('upgrade_required');
  const p = state.policy;
  const editable = can('edit_policy');

  const buckets = useMemo(() => {
    const edges = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, Infinity];
    return edges.slice(0, -1).map((lo, i) => {
      const hi = edges[i + 1];
      const ids = scope.filter((id) => { const f = view.analyses[id].fitRatio; return f !== null && f >= lo && f < hi && view.analyses[id].segment !== 'insufficient_data'; });
      const bySeg = SEGMENTS.reduce((m, s) => { m[s] = ids.filter((id) => view.analyses[id].segment === s).length; return m; }, {} as Record<SegmentCode, number>);
      return { label: hi === Infinity ? `≥ ${lo}` : `${lo}–${hi}`, n: ids.length, bySeg };
    });
  }, [scope, view]);
  const maxB = Math.max(1, ...buckets.map((b) => b.n));
  const members = scope.filter((id) => view.analyses[id].segment === sel).sort((a, b) => (view.analyses[b].fitRatio ?? 0) - (view.analyses[a].fitRatio ?? 0)).slice(0, 8);
  const recMix = Object.entries(scope.filter((id) => view.analyses[id].segment === sel).reduce((m, id) => { const r = view.recByCustomer[id].type; m[r] = (m[r] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);

  const slider = (key: 'upgradeFitRatio' | 'downgradeFitRatio' | 'minHistoryDays' | 'depletionDaysBeforeRenewal', min: number, max: number, step: number) => (
    <label className="slider">
      <span className="row between small"><span>{t(`pol.${key}` as StringKey)}</span><Num className="strong">{String(p[key])}</Num></span>
      <input type="range" min={min} max={max} step={step} value={p[key]} disabled={!editable} onChange={(e) => dispatch({ type: 'POLICY', patch: { [key]: Number(e.target.value) }, now: Date.now() })} />
    </label>
  );

  return (
    <div className="stack">
      <PageHeader title={t('nav.segments')} subtitle={t('seg.sub')} />
      <div className="seg-cards" data-tour="seg-cards">
        {SEGMENTS.map((s) => {
          const M = SEG_META[s];
          return (
            <button key={s} className={cx('seg-card', sel === s && 'on')} onClick={() => setSel(s)} aria-pressed={sel === s}>
              <span className="row gap-2"><b className="seg-letter lg" style={{ background: segColor(s) }}>{M.letter}</b><M.icon size={16} aria-hidden /><span className="end" /><Num className="muted small">{fmt.pct(counts[s] / Math.max(1, scope.length))}</Num></span>
              <span className="seg-card-n"><Num>{fmt.num(counts[s])}</Num></span>
              <strong className="small">{t(`seg.${s}` as StringKey)}</strong>
              <span className="small muted">{t(`seg.${s}.def` as StringKey)}</span>
            </button>
          );
        })}
      </div>

      <div className="grid g-12">
        <Card className="span-7" title={t('seg.dist')} subtitle={t('seg.distSub')} actions={<Prov kind="simulated" />}>
          <div className="histo" role="img" aria-label={t('seg.dist')}>
            {buckets.map((b) => (
              <div key={b.label} className="histo-col">
                <Num className="small strong">{b.n}</Num>
                <span className="histo-bar" style={{ blockSize: 160 }}>
                  {SEGMENTS.filter((s) => b.bySeg[s]).map((s) => <i key={s} title={`${t(`seg.${s}.short` as StringKey)}: ${b.bySeg[s]}`} style={{ blockSize: `${(b.bySeg[s] / maxB) * 100}%`, background: segColor(s) }} />)}
                </span>
                <Num className="small muted">{b.label}</Num>
              </div>
            ))}
          </div>
          <div className="legend" style={{ marginBlockStart: 12 }}>{SEGMENTS.slice(0, 3).map((s) => <span key={s} className="legend-i"><b className="seg-letter" style={{ background: segColor(s) }}>{SEG_META[s].letter}</b>{t(`seg.${s}.short` as StringKey)}</span>)}</div>
          <p className="small muted" style={{ marginBlockStart: 8 }}>{t('seg.fitDef')}</p>
        </Card>
        <Card className="span-5" title={<><SlidersHorizontal size={16} aria-hidden />{t('seg.rules')}</>} actions={<Prov kind="proposed" />} tour="policy">
          <Alert tone="warning">{t('seg.rulesWarn')}</Alert>
          <div className="stack" style={{ marginBlockStart: 12, gap: 14 }}>
            {slider('upgradeFitRatio', 0.8, 1.3, 0.05)}
            {slider('downgradeFitRatio', 0.3, 0.7, 0.05)}
            {slider('minHistoryDays', 14, 60, 1)}
            {slider('depletionDaysBeforeRenewal', 0, 10, 1)}
            <div className="row between">
              <span className="small muted">{editable ? t('seg.liveNote') : t('seg.readOnly')}</span>
              {editable && <Button size="sm" variant="ghost" iconStart={<RotateCcw size={14} />} onClick={() => dispatch({ type: 'POLICY', patch: DEFAULT_POLICY, now: Date.now() })}>{t('common.resetDefaults')}</Button>}
            </div>
          </div>
        </Card>

        <Card className="span-7" title={t('seg.members', { seg: t(`seg.${sel}.short` as StringKey) })} actions={<button className="link small" onClick={() => nav({ page: 'customers', tab: sel })}>{t('common.viewAll')}</button>} pad={false}>
          <div className="table-wrap"><table className="table compact rt">
            <thead><tr><th>{t('common.customer')}</th><th>{t('c360.fit')}</th><th>{t('cust.forecast')}</th><th>{t('cust.nextAction')}</th></tr></thead>
            <tbody>{members.map((id) => { const a = view.analyses[id]; return (
              <tr key={id} className="clickable" onClick={() => nav({ page: 'customers', id })}>
                <td data-label={t('common.customer')}><CustomerCell id={id} /></td>
                <td data-label={t('c360.fit')}><Num>{a.fitRatio !== null ? a.fitRatio.toFixed(2) : '—'}</Num></td>
                <td data-label={t('cust.forecast')}><Num>{fmt.gb(a.forecast.predictedCycleUsageGb)}</Num></td>
                <td data-label={t('cust.nextAction')}><RecTypeChip type={view.recByCustomer[id].type} /></td>
              </tr>
            ); })}</tbody>
          </table></div>
          {members.length === 0 && <p className="small muted" style={{ padding: 16 }}>{t('common.noResults')}</p>}
        </Card>
        <Card className="span-5" title={t('seg.recMix')}>
          <ul className="col gap-2">{recMix.map(([k, v]) => <li key={k} className="row between"><RecTypeChip type={k as never} /><Num className="strong">{v}</Num></li>)}</ul>
        </Card>

        <Card className="span-12" title={t('seg.byRegion')} subtitle={t('seg.byRegionSub')} pad={false}>
          <div className="table-wrap"><table className="table compact matrix">
            <thead><tr><th>{t('common.region')}</th>{SEGMENTS.map((s) => <th key={s}><SegmentBadge seg={s} size="sm" short /></th>)}<th className="t-end">{t('common.customers')}</th></tr></thead>
            <tbody>{REGIONS.map((r) => {
              const ids = scope.filter((id) => customerById[id].regionId === r.id); if (!ids.length) return null;
              const sc = segmentCounts(view, ids);
              return (
                <tr key={r.id}>
                  <td>{L(r.name)}</td>
                  {SEGMENTS.map((s) => { const v = sc[s] / ids.length; return <td key={s}><span className="heat" style={{ ['--h' as string]: v, background: `color-mix(in srgb, ${segColor(s)} ${Math.round(Math.min(v, 1) * 45)}%, transparent)` }}><Num>{fmt.pct(v)}</Num></span></td>; })}
                  <td className="t-end"><Num>{ids.length}</Num></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        </Card>
      </div>
    </div>
  );
}
