import { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { COMPETITOR_OFFERS, offerById, PLANS, planById, PROVIDERS } from '../store/reference';
import { DATA } from '../store/seed';
import type { Provider } from '../store/types';
import { Alert, Button, Card, cx, IconButton, Num, PageHeader, Select, Tag } from '../components/ui';
import { ProviderBadge } from '../components/ui/status';
import { Prov } from './common';

type Item = { id: string; provider: Provider; name: string; price: number; gb: number | null; min: number | null; benefits: string[]; eligibility: string; internal: boolean };
const SHAPES: Record<Provider, string> = { self: 'M0,-6 L6,0 L0,6 L-6,0 Z', stc: 'M-5,-5 H5 V5 H-5 Z', mobily: 'M0,-6 L6,5 L-6,5 Z', zain: 'M-5.5,0 A5.5,5.5 0 1,0 5.5,0 A5.5,5.5 0 1,0 -5.5,0', mvno_other: 'M-6,-2 H-2 V-6 H2 V-2 H6 V2 H2 V6 H-2 V2 H-6 Z' };
const COLOR: Record<Provider, string> = { self: 'var(--ts-chart-series-1)', stc: 'var(--ts-chart-series-2)', mobily: 'var(--ts-chart-series-3)', zain: 'var(--ts-chart-series-4)', mvno_other: 'var(--ts-chart-series-5)' };

export function Market() {
  const { t, L, fmt, dir } = useI18n();
  const { state } = useDemo();
  const host = state.hostOperator;
  const items: Item[] = useMemo(() => [
    ...PLANS.map((p) => ({ id: p.id, provider: 'self' as Provider, name: L(p.name), price: p.monthlyPriceSar, gb: p.dataAllowanceGb, min: p.voiceMinutes, benefits: p.benefits.map(L), eligibility: t('mkt.allCustomers'), internal: true })),
    ...COMPETITOR_OFFERS.filter((o) => o.provider !== host).map((o) => ({ id: o.id, provider: o.provider as Provider, name: L(o.planName), price: o.monthlyPriceSar, gb: o.dataAllowanceGb, min: o.voiceMinutes, benefits: o.benefits.map(L), eligibility: L(o.eligibility), internal: false })),
  ], [L, t, host]);
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const [sel, setSel] = useState<string[]>(['PLN-100', 'OFR-C-002', 'OFR-C-012', 'OFR-C-024'].filter((x) => byId[x]));
  const [prov, setProv] = useState<Provider | 'all'>('all');
  const [hover, setHover] = useState<string | null>(null);
  const list = items.filter((i) => prov === 'all' || i.provider === prov);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 4 ? s : [...s, id]));
  const competitorMentions = Object.values(DATA.feedback).flat().filter((f) => f.extracted.topics.includes('competitor')).length;

  // scatter
  const W = 640; const H = 300; const P = { l: 48, r: 18, t: 16, b: 34 };
  const capped = items.filter((i) => i.gb !== null);
  const maxGb = 220; const maxP = 500;
  const sx = (gb: number) => { const f = gb / maxGb; return dir === 'rtl' ? W - P.r - f * (W - P.l - P.r) : P.l + f * (W - P.l - P.r); };
  const sy = (p: number) => P.t + (1 - p / maxP) * (H - P.t - P.b);
  const provs: Provider[] = (['self', 'stc', 'mobily', 'zain', 'mvno_other'] as Provider[]).filter((p) => p !== host);
  const h = hover ? byId[hover] : null;

  return (
    <div className="stack">
      <PageHeader title={t('nav.market')} subtitle={t('mkt.sub')} />
      <Alert tone="warning" title={t('mkt.unverifiedTitle')}>{t('mkt.unverifiedBody')}</Alert>

      <Card title={t('mkt.compare')} subtitle={t('mkt.compareSub')} actions={<Tag>{`${sel.length}/4`}</Tag>} pad={false} tour="market-compare">
        <div className="cmp-scroll" tabIndex={0} role="region" aria-label={t('mkt.compare')}>
          <div className="cmp-grid" style={{ gridTemplateColumns: `140px repeat(${Math.max(1, sel.length)}, minmax(170px, 1fr))` }}>
            <div className="cmp-h" />
            {sel.map((id) => { const i = byId[id]; return (
              <div key={id} className={cx('cmp-h', i.internal && 'cmp-on')}>
                <span className="row between"><ProviderBadge p={i.provider} size="sm" /><IconButton size="sm" label={t('common.remove')} onClick={() => toggle(id)}><X size={14} /></IconButton></span>
                <strong>{i.name}</strong>
              </div>
            ); })}
            <div className="cmp-l">{t('off.price')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c', byId[id].internal && 'cmp-on')}><Num className="strong">{fmt.sar(byId[id].price)}</Num><span className="small muted">/{t('common.month')}</span></div>)}
            <div className="cmp-l">{t('off.data')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c', byId[id].internal && 'cmp-on')}><Num>{byId[id].gb === null ? t('common.unlimited') : fmt.gb(byId[id].gb!)}</Num></div>)}
            <div className="cmp-l">{t('off.perGb')}</div>{sel.map((id) => { const i = byId[id]; const best = Math.min(...sel.map((x) => (byId[x].gb ? byId[x].price / byId[x].gb! : Infinity))); const v = i.gb ? i.price / i.gb : null; return <div key={id} className={cx('cmp-c', i.internal && 'cmp-on')}>{v === null ? '—' : <span className="row gap-1"><Num>{fmt.dec(v)}</Num>{v === best && <span className="tag tag-brand"><Check size={11} />{t('mkt.best')}</span>}</span>}</div>; })}
            <div className="cmp-l">{t('off.minutes')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c', byId[id].internal && 'cmp-on')}><Num>{byId[id].min === null ? t('common.unlimited') : fmt.num(byId[id].min!)}</Num></div>)}
            <div className="cmp-l">{t('off.benefits')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c small', byId[id].internal && 'cmp-on')}>{byId[id].benefits.join(' · ') || '—'}</div>)}
            <div className="cmp-l">{t('off.eligibility')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c small', byId[id].internal && 'cmp-on')}>{byId[id].eligibility}</div>)}
            <div className="cmp-l">{t('off.verified')}</div>{sel.map((id) => <div key={id} className={cx('cmp-c small', byId[id].internal && 'cmp-on')}>{byId[id].internal ? <span className="muted">{t('off.internal')}</span> : <span className="tag tag-sim">{t('mkt.notVerified')}</span>}</div>)}
          </div>
        </div>
      </Card>

      <div className="grid g-12">
        <Card className="span-7" title={t('mkt.scatter')} subtitle={t('mkt.scatterSub')} actions={<Prov kind="simulated" />}>
          <div className="chart" style={{ position: 'relative' }}>
            <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t('mkt.scatter')}>
              {[0, 100, 200, 300, 400, 500].map((p) => <g key={p}><line className="grid-l" x1={P.l} x2={W - P.r} y1={sy(p)} y2={sy(p)} /><text x={dir === 'rtl' ? W - P.r + 6 : P.l - 6} y={sy(p) + 4} textAnchor={dir === 'rtl' ? 'start' : 'end'}>{p}</text></g>)}
              {[0, 50, 100, 150, 200].map((g) => <text key={g} x={sx(g)} y={H - 12} textAnchor="middle">{`${g} GB`}</text>)}
              {capped.filter((i) => i.gb! <= maxGb).map((i) => (
                <path key={i.id} d={SHAPES[i.provider]} transform={`translate(${sx(i.gb!)},${sy(i.price)}) scale(${sel.includes(i.id) ? 1.35 : 1})`} fill={COLOR[i.provider]} stroke="var(--ts-bg-surface)" strokeWidth={1.2}
                  style={{ cursor: 'pointer' }} onMouseEnter={() => setHover(i.id)} onMouseLeave={() => setHover(null)} onClick={() => toggle(i.id)} tabIndex={0} role="button" aria-label={`${i.name}: ${fmt.sar(i.price)}, ${fmt.gb(i.gb!)}`} aria-pressed={sel.includes(i.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i.id); } }} />
              ))}
            </svg>
            {h && <div className="chart-tip" style={{ insetBlockStart: 8, insetInlineEnd: 8 }}><div className="strong">{h.name}</div><div className="row"><ProviderBadge p={h.provider} size="sm" /></div><div className="row"><span>{t('off.price')}</span><Num>{fmt.sar(h.price)}</Num></div><div className="row"><span>{t('off.data')}</span><Num>{h.gb === null ? '∞' : fmt.gb(h.gb)}</Num></div></div>}
          </div>
          <div className="legend" style={{ marginBlockStart: 8 }}>{provs.map((p) => <span key={p} className="legend-i"><svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden><path d={SHAPES[p]} fill={COLOR[p]} /></svg><ProviderBadge p={p} size="sm" /></span>)}</div>
        </Card>
        <Card className="span-5" title={t('mkt.pressure')}>
          <dl className="kv">
            <dt>{t('mkt.mentions')}</dt><dd><Num className="strong">{competitorMentions}</Num></dd>
            <dt>{t('mkt.cheaperSimilar')}</dt><dd><Num className="strong">{PLANS.filter((p) => COMPETITOR_OFFERS.some((o) => o.provider !== host && o.dataAllowanceGb !== null && p.dataAllowanceGb !== null && o.dataAllowanceGb >= p.dataAllowanceGb && o.monthlyPriceSar < p.monthlyPriceSar)).length}</Num> / <Num>{PLANS.length}</Num></dd>
            <dt>{t('mkt.lastVerified')}</dt><dd className="muted">{t('mkt.never')}</dd>
            <dt>{t('mkt.source')}</dt><dd className="muted">{t('mkt.sourceTbd')}</dd>
          </dl>
          <p className="small muted" style={{ marginBlockStart: 12 }}>{t('mkt.pressureNote')}</p>
        </Card>
      </div>

      <Card title={t('mkt.all')} pad={false} actions={
        <Select sizeSm value={prov} onChange={(e) => setProv(e.target.value as Provider | 'all')} aria-label={t('mkt.provider')}>
          <option value="all">{t('mkt.allProviders')}</option>{provs.map((p) => <option key={p} value={p}>{p === 'self' ? t('mkt.ours') : L(PROVIDERS[p as 'stc'].name)}</option>)}
        </Select>}>
        <div className="table-wrap"><table className="table compact rt">
          <thead><tr><th>{t('mkt.provider')}</th><th>{t('mkt.plan')}</th><th className="t-end">{t('off.price')}</th><th className="t-end">{t('off.data')}</th><th className="t-end">{t('off.perGb')}</th><th>{t('off.eligibility')}</th><th>{t('off.verified')}</th><th /></tr></thead>
          <tbody>{list.map((i) => (
            <tr key={i.id} className={cx(sel.includes(i.id) && 'sel')}>
              <td data-label={t('mkt.provider')}><ProviderBadge p={i.provider} size="sm" /></td>
              <td data-label={t('mkt.plan')}>{i.name}</td>
              <td data-label={t('off.price')} className="t-end"><Num>{fmt.sar(i.price)}</Num></td>
              <td data-label={t('off.data')} className="t-end"><Num>{i.gb === null ? t('common.unlimited') : fmt.gb(i.gb)}</Num></td>
              <td data-label={t('off.perGb')} className="t-end"><Num>{i.gb ? fmt.dec(i.price / i.gb) : '—'}</Num></td>
              <td data-label={t('off.eligibility')} className="small">{i.eligibility}</td>
              <td data-label={t('off.verified')}>{i.internal ? <span className="small muted">{t('off.internal')}</span> : <span className="tag tag-sim">{t('mkt.notVerified')}</span>}</td>
              <td className="t-end"><Button size="sm" variant={sel.includes(i.id) ? 'secondary' : 'ghost'} iconStart={sel.includes(i.id) ? <Check size={14} /> : <Plus size={14} />} disabled={!sel.includes(i.id) && sel.length >= 4} onClick={() => toggle(i.id)}>{sel.includes(i.id) ? t('mkt.added') : t('mkt.add')}</Button></td>
            </tr>
          ))}</tbody>
        </table></div>
      </Card>
      <span className="sr-only">{String(!!offerById && !!planById)}</span>
      <span className="sr-only">{t('mkt.legend' as StringKey)}</span>
    </div>
  );
}
