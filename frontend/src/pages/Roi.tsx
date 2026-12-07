import { useState } from 'react';
import { Check, Handshake, RotateCcw } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { Button, Card, cx, Num, PageHeader, Segmented } from '../components/ui';
import { HBars } from '../components/charts';
import { InfoNote, Kpi } from '../components/Widgets';
import { computeRoi, GAINSHARE, PROCESSING_COST_PER_ANALYSIS_SAR, ROI_DEFAULTS, TIERS, type PricingModel, type RoiInput } from '../services/roi';
import { Prov } from './common';

type SliderKey = Exclude<keyof RoiInput, 'model'>;
/** [min, max, step, display multiplier] — fractions are edited as percentages, subscribers in millions. */
const SLIDERS: { key: SliderKey; min: number; max: number; step: number; scale: number }[] = [
  { key: 'subscribers', min: 0.5, max: 30, step: 0.5, scale: 1e6 },
  { key: 'arpu', min: 30, max: 250, step: 5, scale: 1 },
  { key: 'baselineChurn', min: 5, max: 40, step: 1, scale: 0.01 },
  { key: 'churnReduction', min: 0.1, max: 3, step: 0.1, scale: 0.01 },
  { key: 'upgradeRate', min: 0, max: 3, step: 0.1, scale: 0.01 },
  { key: 'upgradeUplift', min: 5, max: 100, step: 5, scale: 1 },
  { key: 'margin', min: 30, max: 90, step: 5, scale: 0.01 },
];

export function Roi() {
  const { t, fmt, lang } = useI18n();
  const [inp, setInp] = useState<RoiInput>(ROI_DEFAULTS);
  const m = computeRoi(inp);

  const sarM = (n: number) => {
    const v = Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1)}${lang === 'ar' ? ' مليون' : 'M'}` : fmt.num(n);
    return lang === 'ar' ? `${v} ر.س` : `SAR ${v}`;
  };
  const sarRaw = (n: number) => (lang === 'ar' ? `${n} ر.س` : `SAR ${n}`); // keeps decimals (fmt.sar rounds)
  const numM = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}${lang === 'ar' ? ' مليون' : 'M'}` : fmt.num(n));
  const pp = (f: number) => `${(f * 100).toFixed(2).replace(/\.?0+$/, '')}${lang === 'ar' ? ' نقطة' : ' pp'}`;
  const x = (n: number) => `${n.toFixed(1)}×`;
  const shown = (k: SliderKey, v: number) => {
    if (k === 'subscribers') return numM(v);
    if (k === 'arpu' || k === 'upgradeUplift') return fmt.sar(v);
    if (k === 'churnReduction') return pp(v);
    return fmt.pct(v, k === 'upgradeRate' ? 1 : 0);
  };

  const formulas: { label: StringKey; expr: string; result: string }[] = [
    { label: 'roi.f.retained', expr: `${numM(inp.subscribers)} × ${pp(m.r)}`, result: fmt.num(m.retained) },
    { label: 'roi.f.retainedRev', expr: `${fmt.num(m.retained)} × ${fmt.sar(inp.arpu)} × 12`, result: sarM(m.retainedRevenue) },
    { label: 'roi.f.upgradeRev', expr: `${numM(inp.subscribers)} × ${fmt.pct(inp.upgradeRate, 1)} × ${fmt.sar(inp.upgradeUplift)} × 12`, result: sarM(m.upgradeRevenue) },
    { label: 'roi.f.contribution', expr: `${sarM(m.grossRevenue)} × ${fmt.pct(inp.margin)}`, result: sarM(m.contribution) },
    inp.model === 'subscription'
      ? { label: 'roi.f.costSub', expr: `${numM(inp.subscribers)} × ${sarRaw(m.tier.perSubYearSar)}`, result: sarM(m.cost) }
      : { label: 'roi.f.costGain', expr: `(${numM(inp.subscribers)} × ${GAINSHARE.fixedPerSubYearSar}) + (${sarM(m.grossRevenue)} × ${fmt.pct(GAINSHARE.sharePct)})`, result: sarM(m.cost) },
    { label: 'roi.f.net', expr: `${sarM(m.contribution)} − ${sarM(m.cost)}`, result: sarM(m.net) },
    { label: 'roi.f.roi', expr: `${sarM(m.net)} ÷ ${sarM(m.cost)}`, result: x(m.roi) },
    { label: 'roi.f.breakeven', expr: t('roi.f.breakevenExpr'), result: pp(m.breakEvenReduction) },
  ];

  return (
    <div className="stack">
      <PageHeader title={t('roi.title')} subtitle={t('roi.sub')}
        actions={<Button variant="ghost" iconStart={<RotateCcw size={16} />} onClick={() => setInp(ROI_DEFAULTS)}>{t('roi.reset')}</Button>} />
      <InfoNote tone="brand">{t('roi.note')}</InfoNote>

      <div className="kpis">
        <Kpi label={t('roi.k.retained')} value={fmt.num(m.retained)} foot={t('roi.k.retainedFoot', { pp: pp(m.r) })} />
        <Kpi label={t('roi.k.gross')} value={sarM(m.grossRevenue)} foot={t('roi.k.grossFoot')} />
        <Kpi label={t('roi.k.cost')} value={sarM(m.cost)} foot={t(inp.model === 'subscription' ? `roi.tier.${m.tier.id}` as StringKey : 'roi.gain.title')} />
        <Kpi label={t('roi.k.roi')} value={x(m.roi)} foot={t('roi.k.roiFoot', { x: x(m.revenueMultiple) })} />
        <Kpi label={t('roi.k.payback')} value={Number.isFinite(m.paybackMonths) ? `${m.paybackMonths.toFixed(1)}` : '—'} unit={t('roi.months')} foot={t('roi.k.breakeven', { pp: pp(m.breakEvenReduction) })} />
      </div>

      <div className="grid g-12">
        <Card className="span-5" title={t('roi.inputs')} subtitle={t('roi.inputsSub')}>
          <div className="stack" style={{ gap: 14 }}>
            <div className="col" style={{ alignItems: 'flex-start', gap: 6 }}>
              <span className="small">{t('roi.model')}</span>
              <Segmented<PricingModel> label={t('roi.model')} value={inp.model} onChange={(model) => setInp({ ...inp, model })}
                items={[{ value: 'subscription', label: t('roi.model.subscription') }, { value: 'gainshare', label: t('roi.model.gainshare') }]} />
            </div>
            {SLIDERS.map((s) => (
              <label key={s.key} className="slider">
                <span className="row between small"><span>{t(`roi.in.${s.key}` as StringKey)}</span><Num className="strong">{shown(s.key, inp[s.key])}</Num></span>
                <input type="range" min={s.min} max={s.max} step={s.step} value={+(inp[s.key] / s.scale).toFixed(4)}
                  onChange={(e) => setInp({ ...inp, [s.key]: Number(e.target.value) * s.scale })} />
              </label>
            ))}
            {inp.churnReduction > inp.baselineChurn && <p className="small muted">{t('roi.capped')}</p>}
          </div>
        </Card>

        <Card className="span-7" title={t('roi.benefitVsCost')} subtitle={t('roi.benefitVsCostSub')} actions={<Prov kind="estimated" />}>
          <HBars format={sarM} rows={[
            { label: t('roi.bar.atRisk'), value: m.revenueAtRisk, color: 'var(--ts-chart-series-3)' },
            { label: t('roi.bar.retained'), value: m.retainedRevenue, color: 'var(--ts-chart-series-1)' },
            { label: t('roi.bar.upgrade'), value: m.upgradeRevenue, color: 'var(--ts-chart-series-1)' },
            { label: t('roi.bar.contribution'), value: m.contribution, color: 'var(--ts-chart-series-2)' },
            { label: t('roi.bar.cost'), value: m.cost, color: 'var(--ts-chart-series-4)' },
          ]} />
          <div className="note" style={{ marginBlockStart: 14 }}>
            <div>
              <strong>{t('roi.headline', { cost: sarM(m.cost), net: sarM(m.net), x: x(m.roi) })}</strong>
              <div className="small muted" style={{ marginBlockStart: 4 }}>{t('roi.headlineSub', { pp: pp(m.breakEvenReduction) })}</div>
            </div>
          </div>

          <h3 className="small strong" style={{ marginBlockStart: 18, marginBlockEnd: 8 }}>{t('roi.formulas')}</h3>
          <div className="table-wrap"><table className="table">
            <tbody>{formulas.map((f) => (
              <tr key={f.label}>
                <td>{t(f.label)}</td>
                <td className="muted"><Num className="mono small">{f.expr}</Num></td>
                <td style={{ textAlign: 'end' }}><Num className="strong">{f.result}</Num></td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="small muted" style={{ marginBlockStart: 8 }}>{t('roi.assumption')}</p>
        </Card>

        <Card className="span-12" title={t('roi.pricing')} subtitle={t('roi.pricingSub')} actions={<Prov kind="proposed" />}>
          <div className="grid g-12">
            {TIERS.map((tr) => {
              const on = inp.model === 'subscription' && m.tier.id === tr.id;
              return (
                <div key={tr.id} className={cx('seg-card', 'span-3', on && 'on')} style={{ cursor: 'default' }}>
                  <div className="row between"><strong>{t(`roi.tier.${tr.id}` as StringKey)}</strong>{on && <span className="tag tag-brand"><Check size={12} aria-hidden />{t('roi.applies')}</span>}</div>
                  <div className="seg-card-n" style={{ marginBlock: 6 }}><Num>{sarRaw(tr.perSubYearSar)}</Num></div>
                  <div className="small muted">{t('roi.perSubYear')}</div>
                  <div className="small" style={{ marginBlockStart: 8 }}>{t(`roi.tier.${tr.id}.band` as StringKey)}</div>
                  <p className="small muted" style={{ marginBlockStart: 6 }}>{t(`roi.tier.${tr.id}.body` as StringKey)}</p>
                </div>
              );
            })}
            <div className={cx('seg-card', 'span-3', inp.model === 'gainshare' && 'on')} style={{ cursor: 'default' }}>
              <div className="row between"><strong className="row gap-1"><Handshake size={15} aria-hidden />{t('roi.gain.title')}</strong>{inp.model === 'gainshare' && <span className="tag tag-brand"><Check size={12} aria-hidden />{t('roi.applies')}</span>}</div>
              <div className="seg-card-n" style={{ marginBlock: 6 }}><Num>{`${fmt.pct(GAINSHARE.sharePct)}`}</Num></div>
              <div className="small muted">{t('roi.gain.share')}</div>
              <div className="small" style={{ marginBlockStart: 8 }}>{t('roi.gain.fixed', { fee: sarRaw(GAINSHARE.fixedPerSubYearSar) })}</div>
              <p className="small muted" style={{ marginBlockStart: 6 }}>{t('roi.gain.body')}</p>
            </div>
          </div>
        </Card>

        <Card className="span-12" title={t('roi.unit')} subtitle={t('roi.unitSub')} actions={<Prov kind="estimated" />}>
          <dl className="kv kv-fit">
            <dt>{t('roi.unit.perAnalysis')}</dt><dd><Num className="strong">{sarRaw(PROCESSING_COST_PER_ANALYSIS_SAR)}</Num></dd>
            <dt>{t('roi.unit.analyses')}</dt><dd><Num>{numM(m.analysesPerYear)}</Num></dd>
            <dt>{t('roi.unit.processing')}</dt><dd><Num>{sarM(m.processingCost)}</Num></dd>
            <dt>{t('roi.unit.margin')}</dt><dd><Num className="strong">{fmt.pct(m.telsenseMargin)}</Num></dd>
          </dl>
          <p className="small muted" style={{ marginBlockStart: 8 }}>{t('roi.unitNote')}</p>
        </Card>
      </div>
    </div>
  );
}
