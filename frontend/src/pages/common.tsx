import { useMemo, type ReactNode } from 'react';
import { Calculator, FlaskConical, Gauge, Info, Ruler } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA } from '../store/seed';
import { planById, PERSONAS } from '../store/reference';
import { Avatar, cx, Num } from '../components/ui';

/** Customer ids visible to the current role (employees see their assigned regions). */
export function useScope(): string[] {
  const { state } = useDemo();
  return useMemo(() => (state.route.role === 'admin' ? DATA.customers : DATA.customers.filter((c) => PERSONAS.employee.regions.includes(c.regionId))).map((c) => c.id), [state.route.role]);
}

export function CustomerCell({ id, sub }: { id: string; sub?: ReactNode }) {
  const { L } = useI18n();
  const c = customerById[id];
  return (
    <span className="row gap-2" style={{ minInlineSize: 0 }}>
      <Avatar name={c.name} size="sm" />
      <span className="col" style={{ minInlineSize: 0, alignItems: 'flex-start' }}>
        <span className="cell-title ellipsis">{L(c.name)}</span>
        <span className="cell-sub"><Num className="mono">{c.id}</Num>{sub && <> · {sub}</>}</span>
      </span>
    </span>
  );
}

export function PlanCell({ planId }: { planId: string }) {
  const { L, fmt, t } = useI18n();
  const p = planById[planId];
  return (
    <span className="col" style={{ alignItems: 'flex-start' }}>
      <span className="cell-title">{L(p.name)}</span>
      <span className="cell-sub"><Num>{p.dataAllowanceGb === null ? t('common.unlimited') : fmt.gb(p.dataAllowanceGb)}</Num> · <Num>{fmt.sar(p.monthlyPriceSar)}</Num></span>
    </span>
  );
}

/** Usage bar: solid = used, hatched = forecast to cycle end, tick = allowance. */
export function UsageBar({ used, predicted, allowance }: { used: number; predicted: number; allowance: number | null }) {
  const { fmt, t } = useI18n();
  const cap = Math.max(allowance ?? predicted, predicted, used, 1);
  const over = allowance !== null && predicted > allowance;
  return (
    <span className="ubar-wrap" title={`${t('c360.used')} ${fmt.gb(used)} · ${t('c360.predicted')} ${fmt.gb(predicted)}`}>
      <span className={cx('ubar', over && 'over')}>
        <i className="ubar-pred" style={{ inlineSize: `${(predicted / cap) * 100}%` }} />
        <i className="ubar-used" style={{ inlineSize: `${(used / cap) * 100}%` }} />
        {allowance !== null && <b style={{ insetInlineStart: `${(allowance / cap) * 100}%` }} />}
      </span>
      <Num className="ubar-v">{`${Math.round(used)}/${allowance ?? '∞'}`}</Num>
    </span>
  );
}

const PROV_ICON = { measured: Ruler, simulated: FlaskConical, estimated: Calculator, proposed: Gauge };
/** Data provenance label — every figure in reports and dashboards declares whether it is measured, simulated, estimated or a proposal. */
export function Prov({ kind }: { kind: 'measured' | 'simulated' | 'estimated' | 'proposed' }) {
  const { t } = useI18n();
  if (kind === 'simulated') return null; // covered once by the global demo-data note in the shell
  const Ic = PROV_ICON[kind];
  return <span className={cx('prov-tag', `prov-${kind}`)} title={t(`prov.${kind}.tip` as StringKey)}><Ic size={12} aria-hidden />{t(`prov.${kind}` as StringKey)}</span>;
}

/** Small source tag for competitor prices: synthetic and unverified; the full explanation is in the tooltip. */
export function IllustrativePrices() {
  const { t } = useI18n();
  return <span className="prov-tag prov-estimated" title={t('mkt.unverifiedBody')}><Info size={12} aria-hidden />{t('mkt.illustrative')}</span>;
}

export function Pager({ page, pages, onPage, total }: { page: number; pages: number; onPage: (n: number) => void; total: number }) {
  const { t } = useI18n();
  return (
    <div className="pager">
      <span className="small muted">{t('common.total', { n: total })}</span>
      <div className="pager-btns">
        <button className="btn btn-secondary btn-sm" disabled={page <= 0} onClick={() => onPage(page - 1)}>{t('common.prev')}</button>
        <Num className="small">{`${page + 1} / ${Math.max(1, pages)}`}</Num>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>{t('common.next')}</button>
      </div>
    </div>
  );
}
