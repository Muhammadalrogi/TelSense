import { Fragment, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, ExternalLink, Layers, MapPin, Sparkles, User, Workflow, ClipboardCheck, ListChecks, Clock } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { CATEGORIES, employeeById, REGIONS, regionById } from '../../store/reference';
import type { Priority, Source, Ticket, TicketStatus, TicketType } from '../../store/types';
import { Avatar, Button, Card, cx, EmptyState, Num, PageHeader, SearchField, Select, Tabs, Tag, useToast } from '../../components/ui';
import { AiChip, PlanStamp, PriorityBars, RunStrip, SentimentTag, SourceLabel, TaskGlyph, TicketStatusPill, TypeTag, mapping } from '../../components/ui/status';
import { PipelineFlow } from '../../components/Widgets';

const PRIO_ORDER: Record<Priority, number> = { critical: 4, high: 3, medium: 2, low: 1 };
const PAGE = 15;

export function TicketTable({ tickets, onOpen, compact, highlight }: { tickets: Ticket[]; onOpen: (t: Ticket) => void; compact?: boolean; highlight?: string }) {
  const { t, L, fmt } = useI18n();
  const { state } = useDemo();
  const runs = useMemo(() => Object.fromEntries(state.runs.map((r) => [r.id, r])), [state.runs]);
  return (
    <div className="table-wrap">
      <table className={cx('table', compact && 'compact')}>
        <thead><tr>
          <th>{t('col.id')}</th><th>{t('col.ticket')}</th><th>{t('col.type')}</th><th>{t('col.priority')}</th>
          {!compact && <th>{t('col.source')}</th>}<th>{t('col.region')}</th><th>{t('col.ai')}</th><th>{t('col.status')}</th><th className="t-end">{t('col.created')}</th>
        </tr></thead>
        <tbody>
          {tickets.map((x) => {
            const run = runs[x.runId];
            return (
              <tr key={x.id} className={cx('clickable', x.id === highlight && 'flash')} onClick={() => onOpen(x)} tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onOpen(x)} data-tour={x.id === state.demo.ticketId ? 'demo-row' : undefined}>
                <td><Num className="mono">{x.id}</Num></td>
                <td><div className="cell-title ellipsis">{L(x.title)}</div><div className="cell-sub ellipsis" style={{ maxInlineSize: 320 }}>{L(CATEGORIES[x.category].name)}</div></td>
                <td><TypeTag type={x.type} /></td>
                <td><PriorityBars priority={x.priority} /></td>
                {!compact && <td><SourceLabel source={x.source} /></td>}
                <td className="ellipsis">{L(regionById[x.region].name)}</td>
                <td>{run && <RunStrip statuses={run.stages.map((s) => s.status)} />}</td>
                <td><TicketStatusPill status={x.status} /></td>
                <td className="t-end muted"><Num>{fmt.rel(x.createdAt)}</Num></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Tickets() {
  const { state, nav } = useDemo();
  const { t, L } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState<'all' | TicketType>('all');
  const [q, setQ] = useState('');
  const [prio, setPrio] = useState<'' | Priority>('');
  const [src, setSrc] = useState<'' | Source>('');
  const [reg, setReg] = useState('');
  const [st, setSt] = useState<'' | TicketStatus>('');
  const [sort, setSort] = useState<{ key: 'created' | 'priority'; dir: 1 | -1 }>({ key: 'created', dir: -1 });
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [tab, q, prio, src, reg, st]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.tickets.filter((x) => (tab === 'all' || x.type === tab) && (!prio || x.priority === prio) && (!src || x.source === src) && (!reg || x.region === reg) && (!st || x.status === st)
      && (!s || x.id.toLowerCase().includes(s) || L(x.title).toLowerCase().includes(s) || L(x.body).toLowerCase().includes(s)))
      .sort((a, b) => sort.key === 'created' ? (a.createdAt - b.createdAt) * sort.dir : (PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority]) * sort.dir || b.createdAt - a.createdAt);
  }, [state.tickets, tab, q, prio, src, reg, st, sort, L]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const count = (type?: TicketType) => state.tickets.filter((x) => !type || x.type === type).length;
  const active = [prio, src, reg, st].filter(Boolean).length;

  return (
    <>
      <PageHeader title={t('tickets.title')} subtitle={t('tickets.subtitle')}
        actions={<Button iconStart={<Download size={16} />} onClick={() => toast({ tone: 'success', title: t('tickets.exported'), body: t('tickets.exportedBody', { n: filtered.length }) })}>{t('common.export')}</Button>} />
      <Card pad={false}>
        <div style={{ padding: '0 20px' }}>
          <Tabs value={tab} onChange={setTab} items={[
            { value: 'all', label: t('common.all'), count: count() }, { value: 'complaint', label: t('common.complaints'), count: count('complaint') },
            { value: 'suggestion', label: t('common.suggestions'), count: count('suggestion') }, { value: 'general', label: t('common.general'), count: count('general') }]} />
        </div>
        <div className="filterbar">
          <SearchField sizeSm value={q} onChange={setQ} placeholder={t('tickets.search')} label={t('tickets.search')} />
          <Select sizeSm value={prio} onChange={(e) => setPrio(e.target.value as Priority)} className={prio ? 'active' : ''} aria-label={t('col.priority')}>
            <option value="">{t('col.priority')}: {t('common.all')}</option>
            {(['critical', 'high', 'medium', 'low'] as Priority[]).map((p) => <option key={p} value={p}>{t(`prio.${p}` as StringKey)}</option>)}
          </Select>
          <Select sizeSm value={src} onChange={(e) => setSrc(e.target.value as Source)} className={src ? 'active' : ''} aria-label={t('col.source')}>
            <option value="">{t('col.source')}: {t('common.all')}</option>
            {(['customer_portal', 'manual_import', 'external_platforms', 'calls', 'surveys'] as Source[]).map((s) => <option key={s} value={s}>{L(mapping('ticket-source', s).label)}</option>)}
          </Select>
          <Select sizeSm value={reg} onChange={(e) => setReg(e.target.value)} className={reg ? 'active' : ''} aria-label={t('col.region')}>
            <option value="">{t('col.region')}: {t('common.all')}</option>
            {REGIONS.map((r) => <option key={r.id} value={r.id}>{L(r.name)}</option>)}
          </Select>
          <Select sizeSm value={st} onChange={(e) => setSt(e.target.value as TicketStatus)} className={st ? 'active' : ''} aria-label={t('col.status')}>
            <option value="">{t('col.status')}: {t('common.all')}</option>
            {(['new', 'processing', 'pending_approval', 'in_progress', 'resolved'] as TicketStatus[]).map((s) => <option key={s} value={s}>{L(mapping('ticket-status', s).label)}</option>)}
          </Select>
          {active > 0 && <Button size="sm" variant="ghost" onClick={() => { setPrio(''); setSrc(''); setReg(''); setSt(''); }}>{t('common.clearAll')}</Button>}
          <span className="end row gap-1 small muted">
            {t('common.sort')}:
            <button className="th-sort" onClick={() => setSort((s) => ({ key: 'created', dir: s.key === 'created' ? (-s.dir as 1 | -1) : -1 }))} style={{ fontWeight: sort.key === 'created' ? 600 : 400 }}>
              {t('col.created')}{sort.key === 'created' && (sort.dir === -1 ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
            </button>·
            <button className="th-sort" onClick={() => setSort((s) => ({ key: 'priority', dir: s.key === 'priority' ? (-s.dir as 1 | -1) : -1 }))} style={{ fontWeight: sort.key === 'priority' ? 600 : 400 }}>
              {t('col.priority')}{sort.key === 'priority' && (sort.dir === -1 ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
            </button>
          </span>
        </div>
        {rows.length ? <TicketTable tickets={rows} onOpen={(x) => nav({ page: 'ticket', id: x.id })} highlight={state.demo.ticketId} />
          : <EmptyState variant="no-results" title={t('empty.noResults')} body={t('empty.noResultsBody')} action={<Button size="sm" onClick={() => { setQ(''); setPrio(''); setSrc(''); setReg(''); setSt(''); setTab('all'); }}>{t('common.clearFilters')}</Button>} />}
        <div className="pager">
          <span>{t('common.showing', { from: filtered.length ? page * PAGE + 1 : 0, to: Math.min(filtered.length, (page + 1) * PAGE), total: filtered.length })}</span>
          <div className="pager-btns">
            <button className="pg" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={t('common.prev')}><ChevronLeft size={16} className="flip-rtl" /></button>
            {Array.from({ length: pages }, (_, i) => i).filter((i) => i === 0 || i === pages - 1 || Math.abs(i - page) <= 1).map((i, idx, arr) => (
              <span key={i} className="row">{idx > 0 && arr[idx - 1] !== i - 1 && <span className="muted" style={{ padding: '0 4px' }}>…</span>}
                <button className={cx('pg', i === page && 'on')} onClick={() => setPage(i)} aria-current={i === page ? 'page' : undefined}><Num>{i + 1}</Num></button></span>
            ))}
            <button className="pg" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label={t('common.next')}><ChevronRight size={16} className="flip-rtl" /></button>
          </div>
        </div>
      </Card>
    </>
  );
}

export function TicketDetail({ id, backPage = 'tickets', employeeView }: { id: string; backPage?: string; employeeView?: boolean }) {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const ticket = state.tickets.find((x) => x.id === id);
  if (!ticket) return <EmptyState title={t('empty.notFound')} body={t('empty.notFoundBody')} action={<Button onClick={() => nav({ page: backPage })}>{t('common.back')}</Button>} />;
  const run = state.runs.find((r) => r.id === ticket.runId)!;
  const cluster = state.clusters.find((c) => c.id === ticket.clusterId);
  const related = cluster ? state.tickets.filter((x) => cluster.ticketIds.includes(x.id) && x.id !== ticket.id) : state.tickets.filter((x) => x.category === ticket.category && x.region === ticket.region && x.id !== ticket.id).slice(-4);
  const plan = state.plans.find((p) => p.id === ticket.planId);
  const tasks = state.tasks.filter((k) => k.ticketIds.includes(ticket.id));

  return (
    <>
      <PageHeader crumbs={[{ label: employeeView ? t('nav.relatedTickets') : t('tickets.title'), onClick: () => nav({ page: backPage }) }, { label: ticket.id }]}
        title={<span className="row gap-3 wrap">{L(ticket.title)}</span>}
        subtitle={<span className="row gap-3 wrap" style={{ marginBlockStart: 6 }}><Num className="mono">{ticket.id}</Num><TicketStatusPill status={ticket.status} /><TypeTag type={ticket.type} /><PriorityBars priority={ticket.priority} /></span>}
        actions={!employeeView && <Button iconStart={<Workflow size={16} />} onClick={() => nav({ page: 'pipelines', id: run.id })}>{t('ticket.openRun')}</Button>} />

      <div className="grid g-12">
        <div className="span-8 stack">
          <Card title={t('ticket.original')} subtitle={t('ticket.originalSub')}>
            <div className="quote" lang={typeof ticket.body === 'string' ? undefined : undefined}>{L(ticket.body)}</div>
            <div className="row gap-4 wrap small muted" style={{ marginBlockStart: 12 }}>
              <span className="row gap-1"><User size={14} aria-hidden />{L(ticket.customerName)} · <Num>{ticket.phone}</Num></span>
              <span className="row gap-1"><MapPin size={14} aria-hidden />{L(ticket.district)}</span>
              <SourceLabel source={ticket.source} />
              <span className="row gap-1"><Clock size={14} aria-hidden /><Num>{fmt.dateTime(ticket.createdAt)}</Num></span>
            </div>
          </Card>

          <Card title={<><Sparkles size={16} aria-hidden />{t('ticket.analysis')}</>} actions={<Tag tone="brand">{t('common.aiGenerated')}</Tag>}>
            {run.status === 'running' ? (
              <div className="row gap-2 muted"><AiChip status="running" />{t('ticket.analysing')}</div>
            ) : (
              <div className="col gap-4">
                <p style={{ lineHeight: 1.7 }}>{L(ticket.aiSummary)}</p>
                <dl className="kv">
                  <dt>{t('out.category')}</dt><dd>{L(CATEGORIES[ticket.category].name)}</dd>
                  <dt>{t('ticket.sentiment')}</dt><dd><SentimentTag s={ticket.sentiment} /></dd>
                  <dt>{t('out.dept')}</dt><dd>{t(`dept.${CATEGORIES[ticket.category].dept}` as StringKey)}</dd>
                  {ticket.entities.map((e, i) => <Fragment key={i}><dt>{L(e.label)}</dt><dd>{L(e.value)}</dd></Fragment>)}
                  {cluster && <><dt>{t('out.cluster')}</dt><dd className="row gap-2"><Num className="mono">{cluster.id}</Num><span>{L(cluster.title)}</span></dd></>}
                </dl>
              </div>
            )}
          </Card>

          {!employeeView && (
            <Card title={<><Workflow size={16} aria-hidden />{t('ticket.pipeline')}</>} actions={<Button size="sm" variant="ghost" iconEnd={<ExternalLink size={14} />} onClick={() => nav({ page: 'pipelines', id: run.id })}>{t('common.details')}</Button>}>
              <PipelineFlow run={run} ticket={ticket} />
            </Card>
          )}

          <Card title={<><Layers size={16} aria-hidden />{cluster ? t('ticket.cluster', { n: cluster.ticketIds.length }) : t('ticket.similar')}</>} pad={false}>
            {related.length ? <TicketTable compact tickets={related} onOpen={(x) => nav({ page: employeeView ? 'tickets' : 'ticket', id: x.id })} />
              : <EmptyState title={t('ticket.noRelated')} body={t('ticket.noRelatedBody')} />}
          </Card>
        </div>

        <div className="span-4 stack">
          <Card title={t('ticket.details')}>
            <dl className="kv">
              <dt>{t('col.region')}</dt><dd>{L(regionById[ticket.region].name)}</dd>
              <dt>{t('col.source')}</dt><dd><SourceLabel source={ticket.source} /></dd>
              <dt>{t('col.created')}</dt><dd><Num>{fmt.dateTime(ticket.createdAt)}</Num></dd>
              <dt>{t('ticket.updated')}</dt><dd><Num>{fmt.rel(ticket.updatedAt)}</Num></dd>
              <dt>{t('ticket.aiCost')}</dt><dd><Num>{fmt.usd4(run.stages.reduce((s, x) => s + x.cost, 0))}</Num></dd>
            </dl>
          </Card>
          {plan && (
            <Card title={<><ClipboardCheck size={16} aria-hidden />{t('ticket.plan')}</>} className="clickable">
              <button className="col gap-2" style={{ background: 'none', border: 0, padding: 0, textAlign: 'start', inlineSize: '100%' }} onClick={() => !employeeView && nav({ page: 'plans', id: plan.id })}>
                <span className="row gap-2"><Num className="mono muted">{plan.id}</Num><PlanStamp status={plan.status} /></span>
                <span style={{ fontWeight: 500, lineHeight: 1.6 }}>{L(plan.title)}</span>
              </button>
            </Card>
          )}
          {tasks.length > 0 && (
            <Card title={<><ListChecks size={16} aria-hidden />{t('ticket.tasks')}</>} pad={false}>
              <div className="list">
                {tasks.map((k) => (
                  <div key={k.id} className="li" style={{ alignItems: 'flex-start' }}>
                    <Avatar name={employeeById[k.assigneeId].name} size="sm" />
                    <div className="col gap-1 grow"><span style={{ fontWeight: 500, lineHeight: 1.5 }}>{L(k.title)}</span><span className="row gap-2 small muted">{L(employeeById[k.assigneeId].name)} · <TaskGlyph status={k.status} /></span></div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card title={t('ticket.history')}>
            <ul className="timeline">
              {[...ticket.history].reverse().map((h, i) => {
                const m = mapping('ticket-status', h.status);
                return (
                  <li key={i}>
                    <span className={`tl-dot tone-${m.tone}`}><i style={{ inlineSize: 6, blockSize: 6, borderRadius: '50%', background: 'currentColor' }} /></span>
                    <div className="tl-b"><strong>{L(m.label)}</strong><div className="small muted"><Num>{fmt.dateTime(h.at)}</Num></div>{h.note && <div className="small" style={{ marginBlockStart: 4 }}>{L(h.note)}</div>}</div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
