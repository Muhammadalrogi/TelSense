import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';

/** Measures the chart container so the SVG viewBox matches real pixels: axis labels stay readable (≥11px) on phones. */
export function useChartWidth(ref: RefObject<HTMLElement>, fallback = 720) {
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => { const cw = Math.round(el.clientWidth); if (cw > 0) setW((o) => (Math.abs(o - cw) > 2 ? cw : o)); };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return Math.max(280, w);
}
import { useI18n } from '../../i18n';
import { cx, Num } from '../ui';

export interface Series { key: string; label: string; color: string; values: number[] }

/**
 * Multi-series line chart. Time flows in reading direction: right→left in Arabic
 * (DESIGN_SYSTEM provisional decision #6), so the geometry is mirrored in code while
 * the SVG itself stays LTR to keep text anchors stable.
 */
export function LineChart({ series, labels, height = 220, format = (n: number) => String(n) }: { series: Series[]; labels: string[]; height?: number; format?: (n: number) => string }) {
  const { dir } = useI18n();
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const W = useChartWidth(ref); const H = height;
  const rtl = dir === 'rtl';
  const P = { t: 12, b: 26, l: rtl ? 12 : 38, r: rtl ? 38 : 12 };
  const vis = series.filter((s) => !hidden[s.key]);
  const max = Math.max(4, ...vis.flatMap((s) => s.values));
  const nice = Math.ceil(max / 4) * 4;
  const n = labels.length;
  const x = (i: number) => { const f = n <= 1 ? 0 : i / (n - 1); const span = W - P.l - P.r; return rtl ? W - P.r - f * span : P.l + f * span; };
  const y = (v: number) => P.t + (1 - v / nice) * (H - P.t - P.b);
  const ticks = [0, nice / 4, nice / 2, (3 * nice) / 4, nice];
  const axisX = rtl ? W - P.r + 8 : P.l - 8;

  return (
    <div className="chart" ref={ref}>
      <div className="legend" style={{ marginBlockEnd: 8 }}>
        {series.map((s) => (
          <button key={s.key} className={cx('legend-i', hidden[s.key] && 'off')} aria-pressed={!hidden[s.key]} onClick={() => setHidden((h) => ({ ...h, [s.key]: !h[s.key] }))}>
            <i style={{ background: s.color }} />{s.label}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.label).join(', ')}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          let best = 0; let bd = Infinity;
          for (let i = 0; i < n; i++) { const d = Math.abs(x(i) - px); if (d < bd) { bd = d; best = i; } }
          setHover(best);
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-l" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text x={axisX} y={y(t) + 4} textAnchor={rtl ? 'start' : 'end'}>{format(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % Math.ceil(n / (W < 480 ? 3 : 6)) === 0 || i === n - 1) && (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle">{l}</text>
        ))}
        {vis.map((s) => (
          <g key={s.key}>
            <path d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x(n - 1)} cy={y(s.values[n - 1])} r={3.5} fill={s.color} />
          </g>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="axis-l" strokeDasharray="3 3" />
            {vis.map((s) => <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} stroke="var(--ts-bg-surface)" strokeWidth={2} />)}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ insetBlockStart: 28, ...(x(hover) / W > 0.5 ? { right: `${(1 - x(hover) / W) * 100 + 2}%` } : { left: `${(x(hover) / W) * 100 + 2}%` }) }}>
          <div className="strong" style={{ marginBlockEnd: 4 }}>{labels[hover]}</div>
          {vis.map((s) => (
            <div key={s.key} className="row"><span className="row gap-2"><i style={{ inlineSize: 8, blockSize: 8, background: s.color, borderRadius: 1, display: 'inline-block' }} />{s.label}</span><Num className="strong">{format(s.values[hover])}</Num></div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars — div based so they grow from inline-start in both directions. */
export function HBars({ rows, max, format }: { rows: { label: ReactNode; value: number; color?: string; sub?: ReactNode }[]; max?: number; format: (n: number) => ReactNode }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div>
      {rows.map((r, i) => (
        <div className="hbar" key={i}>
          <span className="ellipsis">{r.label}</span>
          <span className="hbar-track"><i style={{ inlineSize: `${(r.value / m) * 100}%`, background: r.color ?? 'var(--ts-chart-series-1)' }} /></span>
          <span className="row gap-2" style={{ minInlineSize: 64, justifyContent: 'flex-end' }}><Num className="strong">{format(r.value)}</Num>{r.sub}</span>
        </div>
      ))}
    </div>
  );
}

/** Stacked daily columns (flex → automatically mirrored in RTL). */
export function StackedColumns({ data, keys, height = 140, format, labels }: { data: Record<string, number>[]; keys: { key: string; label: string; color: string }[]; height?: number; format: (n: number) => string; labels: string[] }) {
  const max = useMemo(() => Math.max(1e-9, ...data.map((d) => keys.reduce((s, k) => s + (d[k.key] ?? 0), 0))), [data, keys]);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="chart">
      <div className="cols" style={{ blockSize: height }} onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => (
          <div key={i} className="c" style={{ blockSize: `${(keys.reduce((s, k) => s + (d[k.key] ?? 0), 0) / max) * 100}%` }} onMouseEnter={() => setHover(i)} role="img"
            aria-label={`${labels[i]}: ${keys.map((k) => `${k.label} ${format(d[k.key] ?? 0)}`).join(', ')}`}>
            {keys.map((k) => <i key={k.key} style={{ flex: d[k.key] ?? 0, background: k.color }} />)}
          </div>
        ))}
      </div>
      <div className="row between small muted" style={{ marginBlockStart: 6 }}><span>{labels[0]}</span><span>{labels[labels.length - 1]}</span></div>
      {hover !== null && (
        <div className="chart-tip" style={{ insetBlockStart: -8, insetInlineStart: `${Math.min(70, (hover / data.length) * 100)}%` }}>
          <div className="strong" style={{ marginBlockEnd: 4 }}>{labels[hover]}</div>
          {keys.map((k) => (<div key={k.key} className="row"><span className="row gap-2"><i style={{ inlineSize: 8, blockSize: 8, background: k.color, display: 'inline-block', borderRadius: 1 }} />{k.label}</span><Num>{format(data[hover][k.key] ?? 0)}</Num></div>))}
        </div>
      )}
    </div>
  );
}

/* ======================= V2 charts ======================= */

/**
 * Cycle forecast chart — actual usage is a solid line, the forecast a dashed line with a shaded 80% band,
 * the plan allowance a labelled reference line. Time is mirrored for Arabic like LineChart.
 */
export function ForecastChart({ actual, projection, allowance, start, end, depletion, height = 260, labels }: {
  actual: { date: number; value: number }[]; projection: { date: number; value: number; low: number; high: number }[];
  allowance: number | null; start: number; end: number; depletion: number | null; height?: number;
  labels: { actual: string; forecast: string; band: string; allowance: string; today: string; depletion: string; date: (t: number) => string; gb: (n: number) => string };
}) {
  const { dir } = useI18n();
  const rtl = dir === 'rtl';
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const W = useChartWidth(ref); const H = height;
  const P = { t: 26, b: 28, l: rtl ? 16 : 46, r: rtl ? 46 : 16 };
  const maxV = Math.max(allowance ?? 0, ...projection.map((p) => p.high), ...actual.map((a) => a.value), 1) * 1.08;
  const step = maxV > 400 ? 100 : maxV > 160 ? 50 : maxV > 60 ? 20 : maxV > 24 ? 10 : 5;
  const top = Math.ceil(maxV / step) * step;
  const span = Math.max(1, end - start);
  const x = (t: number) => { const f = (t - start) / span; const w = W - P.l - P.r; return rtl ? W - P.r - f * w : P.l + f * w; };
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const axisX = rtl ? W - P.r + 8 : P.l - 8;
  const pathOf = (pts: { date: number; value: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const band = projection.length > 1 ? `${projection.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.high).toFixed(1)}`).join('')}${[...projection].reverse().map((p) => `L${x(p.date).toFixed(1)},${y(p.low).toFixed(1)}`).join('')}Z` : '';
  const today = projection[0]?.date ?? actual[actual.length - 1]?.date ?? start;
  const all = [...actual.map((a) => ({ ...a, kind: 'a' as const })), ...projection.slice(1).map((p) => ({ ...p, kind: 'f' as const }))];
  const tickDates = W < 480 ? [start, start + span / 2, end] : [start, start + span / 3, start + (2 * span) / 3, end];
  const lastF = projection[projection.length - 1];
  // keep the depletion label inside the plot: flip it to the other side of its marker near the end of the cycle
  const depNearEnd = depletion !== null && (rtl ? x(depletion) < W * 0.4 : x(depletion) > W * 0.6);
  return (
    <div className="chart" ref={ref}>
      <div className="legend" style={{ marginBlockEnd: 8 }}>
        <span className="legend-i"><i style={{ background: 'var(--ts-chart-series-1)' }} />{labels.actual}</span>
        <span className="legend-i"><i className="lg-dash" />{labels.forecast}</span>
        <span className="legend-i"><i style={{ background: 'color-mix(in srgb, var(--ts-chart-series-1) 18%, transparent)' }} />{labels.band}</span>
        {allowance !== null && <span className="legend-i"><i className="lg-ref" />{labels.allowance}</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${labels.actual}, ${labels.forecast}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
          let best = 0; let bd = Infinity; all.forEach((p, i) => { const d = Math.abs(x(p.date) - px); if (d < bd) { bd = d; best = i; } }); setHover(best);
        }}>
        {ticks.map((t) => (<g key={t}><line className="grid-l" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} /><text x={axisX} y={y(t) + 4} textAnchor={rtl ? 'start' : 'end'}>{t}</text></g>))}
        {tickDates.map((t, i) => <text key={i} x={x(t)} y={H - 8} textAnchor={i === 0 ? (rtl ? 'end' : 'start') : i === tickDates.length - 1 ? (rtl ? 'start' : 'end') : 'middle'}>{labels.date(t)}</text>)}
        {band && <path d={band} fill="var(--ts-chart-series-1)" fillOpacity={0.14} stroke="none" />}
        {allowance !== null && (
          <g>
            <line x1={P.l} x2={W - P.r} y1={y(allowance)} y2={y(allowance)} stroke="var(--ts-text-primary)" strokeWidth={1.2} strokeDasharray="2 3" />
            <text x={rtl ? W - P.r - 4 : P.l + 4} y={y(allowance) - 6} textAnchor={rtl ? 'end' : 'start'} className="chart-strong">{labels.allowance} · {labels.gb(allowance)}</text>
          </g>
        )}
        <line x1={x(today)} x2={x(today)} y1={P.t - 10} y2={H - P.b} className="axis-l" strokeDasharray="3 3" />
        <text x={x(today)} y={P.t - 14} textAnchor="middle" className="chart-strong">{labels.today}</text>
        <path d={pathOf(actual)} fill="none" stroke="var(--ts-chart-series-1)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {projection.length > 1 && <path d={pathOf(projection)} fill="none" stroke="var(--ts-chart-series-1)" strokeWidth={2} strokeDasharray="6 5" strokeLinecap="round" />}
        {lastF && <g><circle cx={x(lastF.date)} cy={y(lastF.value)} r={4} fill="var(--ts-bg-surface)" stroke="var(--ts-chart-series-1)" strokeWidth={2} />
          <text x={x(lastF.date) + (rtl ? 8 : -8)} y={y(lastF.value) - 10} textAnchor={rtl ? 'start' : 'end'} className="chart-strong">{labels.gb(lastF.value)}</text></g>}
        {depletion !== null && depletion <= end && (
          <g>
            <line x1={x(depletion)} x2={x(depletion)} y1={y(allowance ?? 0)} y2={H - P.b} stroke="var(--ts-status-error-fg)" strokeWidth={1.5} />
            <rect x={x(depletion) - 5} y={y(allowance ?? 0) - 5} width={10} height={10} fill="var(--ts-status-error-fg)" transform={`rotate(45 ${x(depletion)} ${y(allowance ?? 0)})`} />
            <text x={x(depletion) + (depNearEnd ? (rtl ? 8 : -8) : (rtl ? -8 : 8))} y={H - P.b - 8} textAnchor={depNearEnd ? (rtl ? 'start' : 'end') : (rtl ? 'end' : 'start')} style={{ fill: 'var(--ts-status-error-fg)', fontWeight: 600 }}>{labels.depletion} · {labels.date(depletion)}</text>
          </g>
        )}
        {hover !== null && all[hover] && <circle cx={x(all[hover].date)} cy={y(all[hover].value)} r={4.5} fill="var(--ts-chart-series-1)" stroke="var(--ts-bg-surface)" strokeWidth={2} />}
      </svg>
      {hover !== null && all[hover] && (
        <div className="chart-tip" style={{ insetBlockStart: 30, ...(x(all[hover].date) / W > 0.5 ? { right: `${(1 - x(all[hover].date) / W) * 100 + 2}%` } : { left: `${(x(all[hover].date) / W) * 100 + 2}%` }) }}>
          <div className="strong" style={{ marginBlockEnd: 4 }}>{labels.date(all[hover].date)}</div>
          <div className="row"><span>{all[hover].kind === 'a' ? labels.actual : labels.forecast}</span><Num className="strong">{labels.gb(all[hover].value)}</Num></div>
          {all[hover].kind === 'f' && 'low' in all[hover] && <div className="row"><span>{labels.band}</span><Num>{`${labels.gb((all[hover] as { low: number }).low)} – ${labels.gb((all[hover] as { high: number }).high)}`}</Num></div>}
        </div>
      )}
    </div>
  );
}

/** Donut with an accessible legend (values always printed next to colours). */
export function Donut({ data, size = 160, thickness = 22, center, sub }: { data: { key: string; label: ReactNode; value: number; color: string; mark?: ReactNode }[]; size?: number; thickness?: number; center?: ReactNode; sub?: ReactNode }) {
  const total = Math.max(1e-9, data.reduce((a, d) => a + d.value, 0));
  const r = (size - thickness) / 2; const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="donut">
      <div className="donut-fig" style={{ inlineSize: size, blockSize: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ts-bg-sunken)" strokeWidth={thickness} />
          {data.map((d) => {
            const len = (d.value / total) * c; const off = acc; acc += len;
            return <circle key={d.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color} strokeWidth={thickness} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />;
          })}
        </svg>
        {center && <div className="donut-c"><strong><Num>{center as string}</Num></strong>{sub && <span>{sub}</span>}</div>}
      </div>
      <ul className="donut-legend">
        {data.map((d) => (
          <li key={d.key}><span className="row gap-2">{d.mark ?? <i style={{ background: d.color }} />}{d.label}</span><Num className="strong">{d.value}</Num><Num className="muted">{`${Math.round((d.value / total) * 100)}%`}</Num></li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values, color = 'var(--ts-chart-series-1)', w = 96, h = 28 }: { values: number[]; color?: string; w?: number; h?: number }) {
  const { dir } = useI18n();
  const max = Math.max(...values, 1e-9); const min = Math.min(...values, 0);
  const n = values.length;
  const pts = values.map((v, i) => { const f = n <= 1 ? 0 : i / (n - 1); const xx = dir === 'rtl' ? w - f * w : f * w; return `${xx.toFixed(1)},${(h - 2 - ((v - min) / (max - min || 1)) * (h - 4)).toFixed(1)}`; });
  return <svg className="spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden><polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" /></svg>;
}

/** Plan usage ring: solid = used so far, hatched = forecast to end of cycle; over 100% turns to warning. */
export function UsageRing({ used, predicted, allowance, size = 168, label, sub }: { used: number; predicted: number; allowance: number | null; size?: number; label: ReactNode; sub: ReactNode }) {
  const th = 14; const r = (size - th) / 2; const c = 2 * Math.PI * r;
  const cap = allowance ?? Math.max(predicted, used, 1);
  const fu = Math.min(1, used / cap); const fp = Math.min(1, predicted / cap);
  const over = allowance !== null && predicted > allowance;
  return (
    <div className="ring" style={{ inlineSize: size, blockSize: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden>
        <defs><pattern id="ring-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill={over ? 'var(--ts-status-warning-bg)' : 'var(--ts-bg-sunken)'} /><line x1="0" y1="0" x2="0" y2="5" stroke={over ? 'var(--ts-status-warning-fg)' : 'var(--ts-chart-series-1)'} strokeWidth="2" /></pattern></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ts-bg-sunken)" strokeWidth={th} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ring-hatch)" strokeWidth={th} strokeDasharray={`${fp * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={over ? 'var(--ts-status-warning-fg)' : 'var(--ts-chart-series-1)'} strokeWidth={th} strokeDasharray={`${fu * c} ${c}`} strokeLinecap="butt" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-c"><strong>{label}</strong><span>{sub}</span></div>
    </div>
  );
}

/** Simple vertical bars with value labels (flex-based → mirrors in RTL). */
export function Bars({ rows, height = 150, format }: { rows: { label: ReactNode; value: number; color?: string; pattern?: boolean }[]; height?: number; format: (n: number) => string }) {
  const max = Math.max(1e-9, ...rows.map((r) => r.value));
  return (
    <div className="vbars" style={{ blockSize: height + 44 }}>
      {rows.map((r, i) => (
        <div key={i} className="vbar">
          <Num className="vbar-v">{format(r.value)}</Num>
          <span className="vbar-track" style={{ blockSize: height }}><i className={r.pattern ? 'hatched' : ''} style={{ blockSize: `${(r.value / max) * 100}%`, background: r.pattern ? undefined : r.color ?? 'var(--ts-chart-series-1)' }} /></span>
          <span className="vbar-l">{r.label}</span>
        </div>
      ))}
    </div>
  );
}
