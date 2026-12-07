import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { regionById } from '../store/reference';
import type { RegionId } from '../store/types';
import { Num } from './ui';

/*
 * Simplified schematic of Saudi Arabia's 13 administrative regions.
 * Vertices are approximate [lon, lat] points shared between neighbouring regions so
 * borders line up. Accurate enough for an operational overview; not survey-grade.
 */
type P = [number, number];
const V: Record<string, P> = {
  A: [34.95, 29.35], B: [36.0, 29.2], C: [37.5, 30.0], D: [38.0, 30.5], E: [37.0, 31.5], F: [39.0, 32.15],
  G: [40.4, 31.9], Hh: [42.0, 31.1], I: [44.7, 29.2], J: [46.4, 29.1], K: [47.7, 28.5], L: [48.4, 28.5],
  M: [48.8, 27.6], N: [49.6, 26.9], O: [50.2, 26.2], Pp: [50.1, 25.4], Q: [50.8, 24.8], R: [51.6, 24.25],
  S: [52.6, 22.95], T: [55.2, 22.7], U: [55.67, 22.0], Vv: [55.0, 20.0], W: [52.0, 19.0], X: [49.1, 18.6],
  Y: [46.5, 17.3], Z: [45.2, 17.4], Y1: [44.0, 17.4], Y2: [43.3, 17.5], Y3: [43.0, 16.8], Y4: [42.8, 16.4],
  c1: [42.55, 16.9], c1b: [41.85, 17.9], c1c: [41.35, 18.6], c2: [41.08, 19.13], c3: [40.27, 20.15], c4: [39.17, 21.5],
  c5: [39.0, 22.8], c5b: [38.75, 23.3], c6: [38.06, 24.09], c7: [37.27, 25.05], c8: [36.45, 26.24], c9: [35.69, 27.35], c10: [35.2, 28.1],
  j1: [38.8, 28.9], j2: [40.8, 30.0], j3: [43.2, 29.3], j4: [43.6, 27.6], j5: [44.6, 27.2], j6: [44.8, 25.6], j7: [43.1, 25.0],
  j8: [42.0, 26.5], j9: [39.0, 26.8], j10: [37.9, 25.8], j11: [46.6, 25.9], j12: [48.0, 23.0], j13: [47.0, 20.4], j14: [45.2, 19.6],
  j15: [44.2, 18.6], j16: [42.9, 18.0], j18: [42.6, 20.3], j19: [42.8, 22.5], j20: [41.9, 23.6], j21: [40.3, 23.2],
  b1: [41.0, 20.3], b2: [41.75, 20.35], b3: [41.9, 19.8], b4: [41.3, 19.6],
};
const POLY: Record<RegionId, string[]> = {
  tabuk: ['A', 'B', 'C', 'j1', 'j9', 'j10', 'c7', 'c8', 'c9', 'c10'],
  jawf: ['C', 'D', 'E', 'F', 'j2', 'j1'],
  northern: ['F', 'G', 'Hh', 'I', 'j3', 'j2'],
  hail: ['j1', 'j2', 'j3', 'j4', 'j8', 'j9'],
  qassim: ['j4', 'j5', 'j6', 'j7', 'j8'],
  madinah: ['j9', 'j8', 'j7', 'j20', 'j21', 'c5b', 'c6', 'c7', 'j10'],
  riyadh: ['j5', 'j11', 'j12', 'j13', 'j14', 'j18', 'j19', 'j20', 'j7', 'j6'],
  eastern: ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'Pp', 'Q', 'R', 'S', 'T', 'U', 'Vv', 'W', 'X', 'j13', 'j12', 'j11', 'j5', 'j4', 'j3'],
  makkah: ['j20', 'j19', 'j18', 'b3', 'b2', 'b1', 'b4', 'c1c', 'c2', 'c3', 'c4', 'c5', 'c5b', 'j21'],
  bahah: ['b1', 'b2', 'b3', 'b4'],
  asir: ['c1b', 'c1c', 'b4', 'b3', 'j18', 'j14', 'j15', 'Y1', 'Y2', 'j16'],
  jazan: ['c1', 'c1b', 'j16', 'Y2', 'Y3', 'Y4'],
  najran: ['j13', 'X', 'Y', 'Z', 'Y1', 'j15', 'j14'],
};
const LABEL_AT: Partial<Record<RegionId, P>> = { eastern: [50.2, 22.6], riyadh: [45.2, 23.6], bahah: [41.45, 20.0], jazan: [42.6, 17.25], makkah: [40.6, 21.9], tabuk: [36.9, 27.9], najran: [46.0, 18.3] };

const K = 34; const COS = 0.913; const LON0 = 34.4; const LAT0 = 32.6;
const proj = ([lon, lat]: P): P => [(lon - LON0) * COS * K, (LAT0 - lat) * K];
const W = (56.0 - LON0) * COS * K; const Hh = (LAT0 - 16.0) * K;

function centroid(pts: P[]): P {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]; const [x1, y1] = pts[(i + 1) % pts.length];
    const f = x0 * y1 - x1 * y0; a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  a /= 2;
  return [cx / (6 * a), cy / (6 * a)];
}

export interface RegionDatum { id: RegionId; value: number; display: string; n: number }

/**
 * Choropleth of the 13 regions. Values are shown as text on every region (never colour alone),
 * and the 5-step sequential ramp uses the brand chart tokens. Shows customer analytics — not network coverage.
 */
export function SaudiMap({ data, selected, onSelect, height, tip, label }: {
  data: RegionDatum[]; selected?: RegionId | null; onSelect: (id: RegionId | null) => void; height?: number; tip?: (id: RegionId) => ReactNode; label: string;
}) {
  const { L } = useI18n();
  const [hover, setHover] = useState<RegionId | null>(null);
  const shapes = useMemo(() => (Object.keys(POLY) as RegionId[]).map((id) => {
    const pts = POLY[id].map((k) => proj(V[k]));
    return { id, d: `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join('L')}Z`, c: LABEL_AT[id] ? proj(LABEL_AT[id]!) : centroid(pts) };
  }), []);
  const byId = Object.fromEntries(data.map((d) => [d.id, d])) as Record<RegionId, RegionDatum>;
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals); const max = Math.max(...vals);
  const cls = (v: number) => (max - min < 1e-9 ? 3 : Math.min(5, Math.max(1, Math.ceil(((v - min) / (max - min)) * 5) || 1)));
  const onKey = (e: KeyboardEvent, id: RegionId) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(selected === id ? null : id); } };
  const h = hover ?? null;
  return (
    <div className="map chart" style={{ position: 'relative' }}>
      <svg viewBox={`-6 -6 ${W + 12} ${Hh + 12}`} style={{ maxBlockSize: height }} role="group" aria-label={label}>
        {shapes.map((s) => {
          const d = byId[s.id];
          const k = cls(d.value);
          return (
            <path key={s.id} d={s.d} className={`region${selected === s.id ? ' sel' : ''}`} fill={`var(--ts-chart-seq-${k})`}
              tabIndex={0} role="button" aria-pressed={selected === s.id} aria-label={`${L(regionById[s.id].name)}: ${d.display}`}
              onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(s.id)} onBlur={() => setHover(null)}
              onClick={() => onSelect(selected === s.id ? null : s.id)} onKeyDown={(e) => onKey(e, s.id)} />
          );
        })}
        {shapes.map((s) => {
          const d = byId[s.id];
          const small = s.id === 'bahah' || s.id === 'jazan';
          return (
            <g key={`l-${s.id}`} pointerEvents="none">
              {!small && <text className="rlabel" x={s.c[0]} y={s.c[1] - 2} textAnchor="middle">{L(regionById[s.id].name)}</text>}
              <text className={`rlabel ${small ? 'sm' : 'val'}`} x={s.c[0]} y={s.c[1] + (small ? 4 : 13)} textAnchor="middle">{d.display}</text>
            </g>
          );
        })}
      </svg>
      {h && tip && <div className="chart-tip" style={{ insetBlockStart: 8, insetInlineStart: 8 }}><div className="strong" style={{ marginBlockEnd: 4 }}>{L(regionById[h].name)}</div>{tip(h)}</div>}
      <div className="ramp" style={{ marginBlockStart: 8 }} aria-hidden>
        <div className="ramp-sw">{[1, 2, 3, 4, 5].map((i) => <i key={i} style={{ background: `var(--ts-chart-seq-${i})` }} />)}</div>
        <div className="ramp-l" style={{ inlineSize: 170 }}><Num>{data.find((d) => d.value === min)?.display ?? ''}</Num><Num>{data.find((d) => d.value === max)?.display ?? ''}</Num></div>
      </div>
    </div>
  );
}
