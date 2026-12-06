import { useMemo, useRef, useState, type ReactNode } from 'react';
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
  const W = 720; const H = height;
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
        {labels.map((l, i) => (i % Math.ceil(n / 6) === 0 || i === n - 1) && (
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
          <div key={i} className="c" style={{ blockSize: `${(keys.reduce((s, k) => s + (d[k.key] ?? 0), 0) / max) * 100}%` }} onMouseEnter={() => setHover(i)}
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
