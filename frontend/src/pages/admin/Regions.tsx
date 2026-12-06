import { useMemo, useState } from 'react';
import { Lightbulb, MapPin, MessageSquareWarning, Scale, TriangleAlert, X } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { regionById } from '../../store/reference';
import type { RegionId, TicketType } from '../../store/types';
import { regionStats } from '../../lib/metrics';
import { Button, Card, cx, EmptyState, IconButton, Num, PageHeader, Segmented } from '../../components/ui';
import { typeColor } from '../../components/ui/status';
import { DOM_FILL, SaudiMap } from '../../components/SaudiMap';
import { TicketTable } from './Tickets';
import { InfoNote } from '../../components/Widgets';

export function Regions({ id }: { id?: string }) {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const [mode, setMode] = useState<'dominance' | 'volume'>('dominance');
  const [layer, setLayer] = useState<'all' | TicketType>('all');
  const [period, setPeriod] = useState<'7' | '30'>('30');
  const tickets = useMemo(() => state.tickets.filter((x) => x.createdAt > Date.now() - Number(period) * 86400_000), [state.tickets, period]);
  const stats = useMemo(() => regionStats(tickets), [tickets]);
  const selected = (id as RegionId) || null;
  const sel = stats.find((s) => s.id === selected);
  const valueOf = (s: (typeof stats)[number]) => layer === 'complaint' ? s.complaints : layer === 'suggestion' ? s.suggestions : layer === 'general' ? s.general : s.total;
  const regTickets = useMemo(() => tickets.filter((x) => x.region === selected && (layer === 'all' || x.type === layer)).sort((a, b) => b.createdAt - a.createdAt), [tickets, selected, layer]);
  const ranked = [...stats].sort((a, b) => valueOf(b) - valueOf(a));
  const maxV = Math.max(1, ...stats.map(valueOf));
  const DomIcon = { complaint: MessageSquareWarning, suggestion: Lightbulb, balanced: Scale };

  return (
    <>
      <PageHeader title={t('regions.title')} subtitle={t('regions.subtitle')}
        actions={<Segmented label={t('overview.period')} value={period} onChange={setPeriod} items={[{ value: '7', label: t('overview.7d') }, { value: '30', label: t('overview.30d') }]} />} />
      <div className="grid g-12">
        <Card className="span-8" tour="map" title={<><MapPin size={16} aria-hidden />{t('regions.mapTitle')}</>}
          actions={<div className="row gap-2 wrap">
            <Segmented label={t('regions.colorBy')} value={mode} onChange={setMode} items={[{ value: 'dominance', label: t('regions.dominance') }, { value: 'volume', label: t('regions.volume') }]} />
            {mode === 'volume' && <Segmented label={t('regions.layer')} value={layer} onChange={setLayer} items={[{ value: 'all', label: t('common.all') }, { value: 'complaint', label: t('common.complaints') }, { value: 'suggestion', label: t('common.suggestions') }]} />}
          </div>}>
          <SaudiMap data={stats.map((s) => ({ ...s, value: valueOf(s) }))} mode={mode} selected={selected} onSelect={(r) => nav({ page: 'regions', id: r ?? undefined })} height={520} />
          <div className="row between wrap gap-4" style={{ marginBlockStart: 12 }}>
            {mode === 'dominance' ? (
              <div className="map-legend" role="list" aria-label={t('regions.legend')}>
                {(['complaint', 'balanced', 'suggestion'] as const).map((d) => {
                  const Ic = DomIcon[d];
                  return <span role="listitem" key={d} className="row gap-2"><span className="sw" style={{ background: DOM_FILL[d], backgroundImage: d === 'balanced' ? 'repeating-linear-gradient(45deg, transparent 0 3px, var(--ts-bg-surface) 3px 4.5px)' : d === 'suggestion' ? 'radial-gradient(var(--ts-bg-surface) 1px, transparent 1.4px)' : undefined, backgroundSize: d === 'suggestion' ? '5px 5px' : undefined }} /><Ic size={14} aria-hidden />{t(`dom.${d}` as StringKey)} <span className="small">({t(`dom.${d}.rule` as StringKey)})</span></span>;
                })}
                <span className="row gap-2"><TriangleAlert size={14} style={{ color: 'var(--ts-status-warning-fg)' }} aria-hidden />{t('regions.recurring')}</span>
              </div>
            ) : (
              <div className="row gap-4 wrap">
                <div className="ramp" aria-label={t('regions.legend')}>
                  <div className="ramp-sw">{[1, 2, 3, 4, 5].map((i) => <i key={i} style={{ background: `var(--ts-chart-seq-${i})` }} />)}</div>
                  <div className="ramp-l"><Num>0</Num><Num>{Math.round(maxV / 2)}</Num><Num>{maxV}</Num></div>
                </div>
                <span className="small muted">{t('regions.volumeLegend')}</span>
              </div>
            )}
            <span className="small muted">{t('regions.opacityNote')}</span>
          </div>
        </Card>

        <div className="span-4 stack">
          {sel ? (
            <Card title={<><MapPin size={16} aria-hidden />{L(regionById[sel.id].name)}</>} actions={<IconButton size="sm" label={t('common.close')} onClick={() => nav({ page: 'regions' })}><X size={16} /></IconButton>}>
              <div className="col gap-4">
                <div className="row gap-4">
                  <div className="col grow"><span className="small muted">{t('common.tickets')}</span><Num className="h4">{sel.total}</Num></div>
                  <div className="col grow"><span className="small muted">{t('common.complaints')}</span><Num className="h4">{sel.complaints}</Num></div>
                  <div className="col grow"><span className="small muted">{t('common.suggestions')}</span><Num className="h4">{sel.suggestions}</Num></div>
                </div>
                <div className="col gap-1">
                  <div className="dom-bar"><i style={{ flex: sel.complaints, background: typeColor('complaint') }} /><i style={{ flex: sel.suggestions, background: typeColor('suggestion') }} /><i style={{ flex: sel.general, background: typeColor('general') }} /></div>
                  <div className="row between small muted"><span>{t('regions.complaintShare')} <Num>{fmt.pct(sel.ratio)}</Num></span><span className="row gap-1" style={{ color: DOM_FILL[sel.dominance] }}>{t(`dom.${sel.dominance}` as StringKey)}</span></div>
                </div>
                <dl className="kv">
                  <dt>{t('regions.open')}</dt><dd><Num>{sel.open}</Num></dd>
                  <dt>{t('regions.resolved')}</dt><dd><Num>{sel.resolved}</Num></dd>
                  <dt>{t('regions.recent72')}</dt><dd><Num>{sel.recent}</Num></dd>
                </dl>
                {sel.recent >= 3 && <InfoNote>{t('regions.recurringNote')}</InfoNote>}
              </div>
            </Card>
          ) : (
            <Card><EmptyState title={t('regions.pickTitle')} body={t('regions.pickBody')} icon={<MapPin size={14} />} /></Card>
          )}
          <Card title={t('regions.ranking')} pad={false}>
            <div className="list">
              {ranked.map((s) => (
                <button key={s.id} className={cx('li')} onClick={() => nav({ page: 'regions', id: s.id })} style={selected === s.id ? { background: 'var(--ts-bg-selected)' } : undefined} aria-pressed={selected === s.id}>
                  <span className="sw" style={{ inlineSize: 10, blockSize: 10, borderRadius: 2, background: DOM_FILL[s.dominance], flexShrink: 0 }} aria-hidden />
                  <span style={{ minInlineSize: 110 }}>{L(regionById[s.id].name)}</span>
                  <span className="hbar-track grow"><i style={{ inlineSize: `${(valueOf(s) / maxV) * 100}%`, background: 'var(--ts-chart-series-1)' }} /></span>
                  <Num className="strong" >{valueOf(s)}</Num>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {sel && (
        <div style={{ marginBlockStart: 16 }}>
          <Card title={t('regions.related', { region: L(regionById[sel.id].name) })} pad={false} actions={<Button size="sm" variant="ghost" onClick={() => nav({ page: 'tickets' })}>{t('common.viewAll')}</Button>}>
            {regTickets.length ? <TicketTable tickets={regTickets.slice(0, 10)} onOpen={(x) => nav({ page: 'ticket', id: x.id })} compact highlight={state.demo.ticketId} />
              : <EmptyState variant="no-results" title={t('empty.noResults')} body={t('regions.noTickets')} />}
          </Card>
        </div>
      )}
    </>
  );
}
