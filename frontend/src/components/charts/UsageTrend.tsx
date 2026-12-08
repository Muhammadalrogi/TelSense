import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useI18n } from '../../i18n';
import { useChartWidth } from './index';

const D = 86_400_000;
export interface UsageBar { date: number; actual: number; forecast: number }

/**
 * Daily or weekly data usage — actual bars solid, forecast bars outlined (dashed).
 * Values are per day / per week (never cumulative), so they are not compared with the plan allowance here;
 * the cumulative view against the allowance is a separate chart.
 */
export function UsageTrendChart({ bars, today, change, depletion, height = 230, labels }: {
  bars: UsageBar[]; today: number; height?: number;
  change?: { since: number; label: string } | null; depletion?: number | null;
  labels: { actual: string; forecast: string; today: string; peak: string; depletion: string; date: (t: number) => string; gb: (n: number) => string; aria: string; weekOf?: (t: number) => string };
}) {
  const { dir } = useI18n();
  const rtl = dir === 'rtl';
  const ref = useRef<HTMLDivElement>(null);
  const W = useChartWidth(ref); const H = height;
  const [hi, setHi] = useState<number | null>(null);
  const P = { t: 44, b: 28, l: rtl ? 12 : 42, r: rtl ? 42 : 12 };
  const n = bars.length;
  const maxV = Math.max(1, ...bars.map((b) => b.actual + b.forecast)) * 1.15;
  const step = maxV > 200 ? 50 : maxV > 80 ? 20 : maxV > 30 ? 10 : maxV > 12 ? 5 : maxV > 5 ? 2 : 1;
  const top = Math.ceil(maxV / step) * step;
  const slot = (W - P.l - P.r) / Math.max(1, n);
  const bw = Math.max(2, Math.min(28, slot * 0.68));
  const xc = (i: number) => (rtl ? W - P.r - (i + 0.5) * slot : P.l + (i + 0.5) * slot);
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const axisX = rtl ? W - P.r + 8 : P.l - 8;
  const idxOf = (t: number) => bars.findIndex((b, i) => t >= b.date && (i === n - 1 || t < bars[i + 1].date));
  const todayI = idxOf(today);
  const changeI = change ? idxOf(change.since) : -1;
  const depI = depletion ? idxOf(depletion) : -1;
  // top peaks among actual bars (at most 2), labelled so the eye lands on them
  const peaks = useMemo(() => bars.map((b, i) => ({ i, v: b.actual })).filter((p) => p.v > 0).sort((a, b) => b.v - a.v).slice(0, 2).map((p) => p.i), [bars]);
  const labelEvery = Math.max(1, Math.ceil(n / (W < 480 ? 4 : 7)));
  const onKey = (e: KeyboardEvent) => {
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'; const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) { e.preventDefault(); setHi((h) => Math.min(n - 1, (h ?? todayI) + 1)); }
    if (e.key === back) { e.preventDefault(); setHi((h) => Math.max(0, (h ?? todayI) - 1)); }
    if (e.key === 'Escape') setHi(null);
  };
  const cur = hi !== null ? bars[hi] : null;
  return (
    <div className="chart utrend" ref={ref}>
      <div className="legend" style={{ marginBlockEnd: 8 }}>
        <span className="legend-i"><i style={{ background: 'var(--ts-chart-series-1)' }} />{labels.actual}</span>
        <span className="legend-i"><i className="lg-outline" />{labels.forecast}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={labels.aria} tabIndex={0} onKeyDown={onKey}
        onBlur={() => setHi(null)} onMouseLeave={() => setHi(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
          const f = rtl ? (W - P.r - px) / slot : (px - P.l) / slot; setHi(Math.max(0, Math.min(n - 1, Math.floor(f))));
        }}>
        {ticks.map((t) => (<g key={t}><line className="grid-l" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} /><text x={axisX} y={y(t) + 4} textAnchor={rtl ? 'start' : 'end'}>{t}</text></g>))}
        {changeI >= 0 && change && (
          <g>
            <rect x={rtl ? P.l : xc(changeI) - slot / 2} y={P.t} width={rtl ? xc(changeI) + slot / 2 - P.l : W - P.r - (xc(changeI) - slot / 2)} height={H - P.t - P.b} fill="var(--ts-status-warning-bg)" opacity={0.45} />
            <text x={xc(changeI) + (rtl ? -6 : 6)} y={P.t + 12} textAnchor={rtl ? 'end' : 'start'} className="chart-strong" style={{ fill: 'var(--ts-status-warning-fg)' }}>{change.label}</text>
          </g>
        )}
        {bars.map((b, i) => {
          const x0 = xc(i) - bw / 2; const ya = y(b.actual); const yf = y(b.actual + b.forecast);
          return (
            <g key={b.date} className={hi === i ? 'is-hi' : undefined} style={{ ['--i' as string]: i }}>
              {b.actual > 0 && <rect className="ut-bar" x={x0} y={ya} width={bw} height={Math.max(0, H - P.b - ya)} rx={Math.min(3, bw / 3)} fill="var(--ts-chart-series-1)" opacity={hi === null || hi === i ? 1 : 0.55} />}
              {b.forecast > 0 && <rect className="ut-bar" x={x0 + 0.75} y={yf} width={bw - 1.5} height={Math.max(0, ya - yf)} rx={Math.min(3, bw / 3)} fill="color-mix(in srgb, var(--ts-chart-series-1) 14%, transparent)" stroke="var(--ts-chart-series-1)" strokeWidth={1.2} strokeDasharray="3 2" opacity={hi === null || hi === i ? 1 : 0.6} />}
            </g>
          );
        })}
        {peaks.map((i) => (
          <g key={`p${i}`}>
            <circle cx={xc(i)} cy={y(bars[i].actual) - 7} r={3} fill="var(--ts-status-error-fg)" />
            {i === peaks[0] && <>
              <text x={xc(i)} y={y(bars[i].actual) - 28} textAnchor="middle" className="muted-t">{labels.peak}</text>
              <text x={xc(i)} y={y(bars[i].actual) - 15} textAnchor="middle" className="chart-strong" direction="ltr">{labels.gb(bars[i].actual)}</text>
            </>}
          </g>
        ))}
        {todayI >= 0 && <g>
          <line x1={xc(todayI) + (rtl ? slot / 2 : -slot / 2)} x2={xc(todayI) + (rtl ? slot / 2 : -slot / 2)} y1={P.t - 12} y2={H - P.b} className="axis-l" strokeDasharray="3 3" />
          <text x={xc(todayI) + (rtl ? slot / 2 : -slot / 2)} y={P.t - 16} textAnchor="middle" className="chart-strong">{labels.today}</text>
        </g>}
        {depI >= 0 && depletion && <g>
          <line x1={xc(depI)} x2={xc(depI)} y1={P.t + 18} y2={H - P.b} stroke="var(--ts-status-error-fg)" strokeWidth={1.5} />
          <text x={xc(depI) + (rtl ? 6 : -6)} y={P.t + 30} textAnchor={rtl ? 'start' : 'end'} style={{ fill: 'var(--ts-status-error-fg)', fontWeight: 600 }}>{labels.depletion}</text>
        </g>}
        {bars.map((b, i) => (i % labelEvery === 0 ? <text key={`l${i}`} x={xc(i)} y={H - 8} textAnchor="middle">{labels.date(b.date)}</text> : null))}
      </svg>
      {cur && hi !== null && (
        <div className="chart-tip" style={{ insetBlockStart: 30, ...(xc(hi) / W > 0.5 ? { right: `${(1 - xc(hi) / W) * 100 + 2}%` } : { left: `${(xc(hi) / W) * 100 + 2}%` }) }} role="status">
          <div className="strong" style={{ marginBlockEnd: 4 }}>{labels.weekOf ? labels.weekOf(cur.date) : labels.date(cur.date)}</div>
          {cur.actual > 0 && <div className="row"><span>{labels.actual}</span><span className="strong num">{labels.gb(cur.actual)}</span></div>}
          {cur.forecast > 0 && <div className="row"><span>{labels.forecast}</span><span className="strong num">{labels.gb(cur.forecast)}</span></div>}
        </div>
      )}
    </div>
  );
}

/** daily bars → weekly buckets (7-day groups ending on the last bar) */
export function toWeekly(daily: UsageBar[]): UsageBar[] {
  const out: UsageBar[] = [];
  for (let end = daily.length; end > 0; end -= 7) {
    const chunk = daily.slice(Math.max(0, end - 7), end);
    out.unshift({ date: chunk[0].date, actual: chunk.reduce((a, b) => a + b.actual, 0), forecast: chunk.reduce((a, b) => a + b.forecast, 0) });
  }
  return out;
}
export const DAY = D;
