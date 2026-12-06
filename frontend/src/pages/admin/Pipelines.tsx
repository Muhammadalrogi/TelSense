import { useMemo, useState } from 'react';
import { Cpu, Filter, GitBranch, RotateCcw, Sparkles, Ticket as TicketIc, Workflow, Scale, Gauge } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { BASELINE, baselineCostPerTicket, MODELS, S3_CLUSTER_THRESHOLD } from '../../store/reference';
import type { Run, StageId } from '../../store/types';
import { aiStats, runTotals } from '../../lib/metrics';
import { Alert, Button, Card, cx, EmptyState, Num, PageHeader, Segmented, SimTag, Tag, useToast } from '../../components/ui';
import { AiChip, CostTier, RunStrip, StageBadge } from '../../components/ui/status';
import { BaselineCompare, InfoNote, PipelineFlow } from '../../components/Widgets';

export function Pipelines({ id }: { id?: string }) {
  return id ? <RunDetail id={id} /> : <PipelinesOverview />;
}

function PipelinesOverview() {
  const { state, nav } = useDemo();
  const { t, fmt } = useI18n();
  const ai = useMemo(() => aiStats(state), [state]);
  const [filter, setFilter] = useState<'all' | 's3' | 'skipped' | 'failed'>('all');
  const [volume, setVolume] = useState(100_000);
  const perTicket = ai.actual / Math.max(1, ai.processed);
  const stageIds: StageId[] = ['s1', 's2', 's3'];
  const runs = useMemo(() => {
    const r = [...state.runs].sort((a, b) => (a.status === 'running' ? -1 : 0) - (b.status === 'running' ? -1 : 0) || b.createdAt - a.createdAt);
    return r.filter((x) => filter === 'all' || (filter === 's3' && x.stages[2].status === 'success') || (filter === 'skipped' && x.stages.some((s) => s.status === 'skipped')) || (filter === 'failed' && x.status === 'failed'));
  }, [state.runs, filter]);
  const live = state.runs.filter((r) => r.status === 'running');

  return (
    <>
      <PageHeader title={t('pipelines.title')} subtitle={t('pipelines.subtitle')} actions={<SimTag />} />

      {live.map((r) => (
        <Alert key={r.id} tone="brand" title={t('pipelines.liveRun', { id: r.id, ticket: r.ticketId })} action={<Button size="sm" variant="primary" onClick={() => nav({ page: 'pipelines', id: r.id })}>{t('pipelines.watch')}</Button>}>
          {t('pipelines.liveBody')}
        </Alert>
      ))}
      {live.length > 0 && <div style={{ blockSize: 16 }} />}

      <Card title={<><Workflow size={16} aria-hidden />{t('pipelines.flowTitle')}</>} subtitle={t('pipelines.flowSub')} className="" >
        <div className="flow">
          {stageIds.map((sid, i) => {
            const s = ai.stages[i];
            return (
              <div key={sid} style={{ display: 'contents' }}>
                {i > 0 && (
                  <div className="flow-conn">
                    <span className="gate"><GitBranch size={12} aria-hidden /></span><div className="line" />
                    <span className="gate-label">{t(i === 1 ? 'gate.a' : 'gate.b')}</span>
                  </div>
                )}
                <div className="flow-node">
                  <div className="flow-h"><StageBadge stage={sid} /><div className="grow"><div className="flow-name">{t(`stage.${sid}` as StringKey)}</div><div className="row gap-2"><CostTier tier={i + 1} /><span className="small muted">{t(`stage.${sid}.tier` as StringKey)}</span></div></div></div>
                  <span className="flow-model"><Cpu size={12} aria-hidden /><bdi dir="ltr">{MODELS[sid].name}</bdi></span>
                  <p className="small muted" style={{ lineHeight: 1.6 }}>{t(`stage.${sid}.desc` as StringKey)}</p>
                  <dl className="flow-metrics">
                    <div><dt>{t('pipelines.reached')}</dt><dd><Num>{fmt.num(s.reached)}</Num></dd></div>
                    <div><dt>{t('pipelines.skipped')}</dt><dd><Num>{fmt.num(s.skipped)}</Num></dd></div>
                    <div><dt>{t('metric.tokens')}</dt><dd><Num>{fmt.tokens(s.tin + s.tout)}</Num></dd></div>
                    <div><dt>{t('metric.cost')}</dt><dd><Num>{fmt.usd(s.cost)}</Num></dd></div>
                  </dl>
                </div>
              </div>
            );
          })}
          <div className="flow-conn dashed"><div className="line" /></div>
          <div className="flow-node is-human"><div className="flow-h"><Sparkles size={18} aria-hidden /><div className="flow-name">{t('pipeline.human')}</div></div><span className="small muted">{t('pipeline.humanBody')}</span></div>
        </div>
      </Card>

      <div className="grid g-12" style={{ marginBlock: 16 }}>
        <Card className="span-7" title={<><Filter size={16} aria-hidden />{t('pipelines.funnel')}</>} subtitle={t('pipelines.funnelSub')}>
          {stageIds.map((sid, i) => {
            const s = ai.stages[i];
            const pct = s.reached / Math.max(1, ai.total);
            return (
              <div className="funnel-row" key={sid}>
                <span className="row gap-2"><StageBadge stage={sid} /><span className="small">{t(`stage.${sid}` as StringKey)}</span></span>
                <span className="funnel-bar"><i style={{ inlineSize: `${Math.max(pct * 100, 6)}%`, opacity: 1 - i * 0.18 }} /><span><Num>{fmt.num(s.reached)}</Num></span></span>
                <span className="row gap-2 small" style={{ justifyContent: 'flex-end' }}><Num className="strong">{fmt.pct(pct)}</Num><CostTier tier={i + 1} /></span>
              </div>
            );
          })}
          <hr className="div" />
          <div className="h4" style={{ fontSize: 13, marginBlockEnd: 8 }}>{t('pipelines.whySkip')}</div>
          <div className="col gap-2">
            {stageIds.slice(1).map((sid, i) => (
              <div key={sid} className="row gap-2 wrap small">
                <StageBadge stage={sid} />
                {Object.entries(ai.stages[i + 1].reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => (
                  <Tag key={r}>{t(`skipShort.${r}` as StringKey)} · <Num>{n}</Num></Tag>
                ))}
              </div>
            ))}
          </div>
          <InfoNote>{t('pipelines.ruleNote', { th: S3_CLUSTER_THRESHOLD })}</InfoNote>
        </Card>

        <Card className="span-5" tour="cost-panel" title={<><Scale size={16} aria-hidden />{t('pipelines.costTitle')}</>} actions={<SimTag />}>
          <div className="col gap-4">
            <div className="row gap-4">
              <div className="col grow"><span className="small muted">{t('cost.savings')}</span><Num className="h4" >{fmt.pct(ai.savingsPct)}</Num><span className="small muted"><Num>{fmt.usd(ai.savings)}</Num></span></div>
              <div className="col grow"><span className="small muted">{t('pipelines.perTicket')}</span><Num className="h4">{fmt.usd4(perTicket)}</Num><span className="small muted">{t('pipelines.vs')} <Num>{fmt.usd4(baselineCostPerTicket)}</Num></span></div>
              <div className="col grow"><span className="small muted">{t('metric.tokens')}</span><Num className="h4">{fmt.tokens(ai.tokens)}</Num><span className="small muted">{t('pipelines.vs')} <Num>{fmt.tokens(ai.baselineTokens)}</Num></span></div>
            </div>
            <BaselineCompare actual={ai.actual} baseline={ai.baseline} />
            <div className="output col gap-2">
              <div className="row between small"><span className="row gap-2"><Gauge size={14} aria-hidden />{t('pipelines.projection')}</span>
                <Segmented label={t('pipelines.projection')} value={String(volume)} onChange={(v) => setVolume(Number(v))} items={[{ value: '10000', label: '10K' }, { value: '100000', label: '100K' }, { value: '1000000', label: '1M' }]} />
              </div>
              <div className="row between small"><span>{t('cost.actual')}</span><Num className="strong">{fmt.usd(perTicket * volume)}</Num></div>
              <div className="row between small"><span>{t('cost.baselineShort')}</span><Num className="strong">{fmt.usd(baselineCostPerTicket * volume)}</Num></div>
            </div>
            <InfoNote>{t('cost.assumptions', { tin: fmt.num(BASELINE.tokensIn), tout: fmt.num(BASELINE.tokensOut) })}</InfoNote>
          </div>
        </Card>
      </div>

      <Card title={t('pipelines.stageTable')} pad={false}>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('col.stage')}</th><th>{t('col.model')}</th><th className="t-end">{t('col.price')}</th><th className="t-end">{t('pipelines.reached')}</th><th className="t-end">{t('metric.tokensIn')}</th><th className="t-end">{t('metric.tokensOut')}</th><th className="t-end">{t('col.avgDuration')}</th><th className="t-end">{t('metric.cost')}</th><th>{t('col.costShare')}</th></tr></thead>
            <tbody>
              {stageIds.map((sid, i) => {
                const s = ai.stages[i];
                return (
                  <tr key={sid}>
                    <td><span className="row gap-2"><StageBadge stage={sid} />{t(`stage.${sid}` as StringKey)}</span></td>
                    <td><Num className="mono">{MODELS[sid].name}</Num></td>
                    <td className="t-end"><Num className="mono">${MODELS[sid].priceIn} / ${MODELS[sid].priceOut}</Num></td>
                    <td className="t-end"><Num>{fmt.num(s.reached)}</Num></td>
                    <td className="t-end"><Num>{fmt.tokens(s.tin)}</Num></td>
                    <td className="t-end"><Num>{fmt.tokens(s.tout)}</Num></td>
                    <td className="t-end"><Num>{fmt.dur(s.avgDur)}</Num></td>
                    <td className="t-end"><Num className="strong">{fmt.usd(s.cost)}</Num></td>
                    <td style={{ minInlineSize: 140 }}><span className="pbar-wrap"><span className="pbar"><i style={{ inlineSize: `${(s.cost / Math.max(1e-9, ai.actual)) * 100}%`, background: 'var(--ts-chart-series-1)' }} /></span><Num className="pbar-val">{fmt.pct(s.cost / Math.max(1e-9, ai.actual))}</Num></span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '8px 20px 16px' }}><InfoNote>{t('pipelines.priceNote')}</InfoNote></div>
      </Card>

      <div style={{ blockSize: 16 }} />
      <Card title={t('pipelines.history')} pad={false} actions={
        <Segmented label={t('common.filter')} value={filter} onChange={setFilter} items={[{ value: 'all', label: t('common.all') }, { value: 's3', label: t('pipelines.withS3') }, { value: 'skipped', label: t('pipelines.withSkips') }, { value: 'failed', label: t('pipelines.failed') }]} />}>
        <RunTable runs={runs.slice(0, 25)} onOpen={(r) => nav({ page: 'pipelines', id: r.id })} />
        <div className="pager"><span>{t('common.showing', { from: runs.length ? 1 : 0, to: Math.min(25, runs.length), total: runs.length })}</span></div>
      </Card>
    </>
  );
}

function RunTable({ runs, onOpen }: { runs: Run[]; onOpen: (r: Run) => void }) {
  const { t, fmt } = useI18n();
  if (!runs.length) return <EmptyState variant="no-results" title={t('empty.noResults')} body={t('empty.noRunsBody')} />;
  return (
    <div className="table-wrap">
      <table className="table compact">
        <thead><tr><th>{t('col.run')}</th><th>{t('col.ticket')}</th><th>{t('col.stages')}</th><th className="t-end">{t('metric.tokens')}</th><th className="t-end">{t('metric.cost')}</th><th className="t-end">{t('metric.duration')}</th><th>{t('col.status')}</th><th className="t-end">{t('col.started')}</th></tr></thead>
        <tbody>
          {runs.map((r) => {
            const tot = runTotals(r);
            return (
              <tr key={r.id} className="clickable" onClick={() => onOpen(r)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen(r)}>
                <td><Num className="mono">{r.id}</Num></td>
                <td><Num className="mono muted">{r.ticketId}</Num></td>
                <td><RunStrip statuses={r.stages.map((s) => s.status)} /></td>
                <td className="t-end"><Num>{fmt.tokens(tot.tin + tot.tout)}</Num></td>
                <td className="t-end"><Num>{fmt.usd4(tot.cost)}</Num></td>
                <td className="t-end"><Num>{fmt.dur(tot.dur)}</Num></td>
                <td><AiChip status={r.status === 'running' ? 'running' : r.status === 'failed' ? 'failed' : 'success'} /></td>
                <td className="t-end muted"><Num>{fmt.rel(r.createdAt)}</Num></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RunDetail({ id }: { id: string }) {
  const { state, nav, dispatch } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const run = state.runs.find((r) => r.id === id);
  if (!run) return <EmptyState title={t('empty.notFound')} body={t('empty.notFoundBody')} action={<Button onClick={() => nav({ page: 'pipelines' })}>{t('common.back')}</Button>} />;
  const ticket = state.tickets.find((x) => x.id === run.ticketId);
  const tot = runTotals(run);
  const g = run.gate;
  const s3 = run.stages[2];
  const plan = state.plans.find((p) => p.runId === run.id);
  const statusChip = run.status === 'running' ? 'running' : run.status === 'failed' ? 'failed' : 'success';

  return (
    <>
      <PageHeader crumbs={[{ label: t('pipelines.title'), onClick: () => nav({ page: 'pipelines' }) }, { label: run.id }]}
        title={<span className="row gap-3"><Num className="mono" >{run.id}</Num><AiChip status={statusChip} /></span>}
        subtitle={ticket && <span className="row gap-2"><TicketIc size={14} aria-hidden /><button className="link" onClick={() => nav({ page: 'ticket', id: ticket.id })}><Num className="mono">{ticket.id}</Num></button> · {L(ticket.title)}</span>}
        actions={<>
          <SimTag />
          {run.status === 'failed' && <Button variant="primary" iconStart={<RotateCcw size={16} />} onClick={() => { dispatch({ type: 'RETRY_RUN', runId: run.id, now: Date.now() }); toast({ tone: 'info', title: t('pipelines.retrying') }); }}>{t('pipelines.retry')}</Button>}
          {plan && <Button onClick={() => nav({ page: 'plans', id: plan.id })}>{t('pipelines.openPlan')}</Button>}
        </>} />

      {run.status === 'failed' && <div style={{ marginBlockEnd: 16 }}><Alert tone="error" title={t('pipelines.failedTitle')}>{t('pipelines.failedBody')}</Alert></div>}

      <Card title={t('pipelines.runFlow')} subtitle={run.status === 'running' ? t('pipelines.runningSub') : t('pipelines.runSub')}>
        <PipelineFlow run={run} ticket={ticket} />
      </Card>

      <div className="grid g-12" style={{ marginBlockStart: 16 }}>
        <Card className="span-7" title={<><GitBranch size={16} aria-hidden />{t('pipelines.routing')}</>}>
          <div className="col gap-3">
            <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
              <StageBadge stage="s2" />
              <div className="small" style={{ lineHeight: 1.7 }}>{run.stages[1].status === 'skipped' ? t(`skip.${run.stages[1].skipReason}` as StringKey, { n: 0, th: S3_CLUSTER_THRESHOLD }) : run.stages[0].status === 'success' ? t('routing.s2ok') : t('routing.pending')}</div>
            </div>
            <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
              <StageBadge stage="s3" />
              <div className="small" style={{ lineHeight: 1.7 }}>
                {s3.status === 'success' ? t('routing.s3run', { n: g?.clusterSize ?? 0, th: S3_CLUSTER_THRESHOLD })
                  : s3.status === 'skipped' ? t(`skip.${s3.skipReason}` as StringKey, { n: g?.clusterSize ?? 0, th: S3_CLUSTER_THRESHOLD })
                  : s3.status === 'running' ? t('routing.s3running') : t('routing.pending')}
              </div>
            </div>
            <dl className="kv" style={{ marginBlockStart: 8 }}>
              <dt>{t('routing.rule')}</dt><dd>{t('routing.ruleText', { th: S3_CLUSTER_THRESHOLD })}</dd>
              {g?.clusterSize !== undefined && <><dt>{t('routing.clusterSize')}</dt><dd><Num>{g.clusterSize} / {g.threshold}</Num></dd></>}
              {g?.confidence !== undefined && <><dt>{t('out.confidence')}</dt><dd><Num>{fmt.pct(g.confidence)}</Num></dd></>}
            </dl>
          </div>
        </Card>
        <Card className="span-5" title={t('pipelines.runCost')} actions={<SimTag short />}>
          <div className="col gap-4">
            <div className="row gap-4">
              <div className="col grow"><span className="small muted">{t('metric.tokens')}</span><Num className="h4">{fmt.num(tot.tin + tot.tout)}</Num></div>
              <div className="col grow"><span className="small muted">{t('metric.cost')}</span><Num className="h4">{fmt.usd4(tot.cost)}</Num></div>
              <div className="col grow"><span className="small muted">{t('metric.duration')}</span><Num className="h4">{fmt.dur(tot.dur)}</Num></div>
            </div>
            <div className="col gap-3">
              <div className="col gap-1"><div className="row between small"><span>{t('cost.thisRun')}</span><Num className="strong">{fmt.usd4(tot.cost)}</Num></div><div className="cmp-bar cmp-actual" style={{ inlineSize: `${Math.max(2, (tot.cost / Math.max(tot.cost, baselineCostPerTicket)) * 100)}%` }} /></div>
              <div className="col gap-1"><div className="row between small"><span>{t('cost.baselineShort')}</span><Num className="strong">{fmt.usd4(baselineCostPerTicket)}</Num></div><div className="cmp-bar cmp-base" style={{ inlineSize: `${(baselineCostPerTicket / Math.max(tot.cost, baselineCostPerTicket)) * 100}%` }} /></div>
            </div>
            <InfoNote>{s3.status === 'success' ? t('cost.runNoteS3') : t('cost.runNoteCheap')}</InfoNote>
          </div>
        </Card>
      </div>

      <div style={{ blockSize: 16 }} />
      <Card title={t('pipelines.log')} pad={false}>
        <div className="table-wrap">
          <table className="table compact">
            <thead><tr><th>{t('col.stage')}</th><th>{t('col.model')}</th><th>{t('col.status')}</th><th className="t-end">{t('metric.tokensIn')}</th><th className="t-end">{t('metric.tokensOut')}</th><th className="t-end">{t('metric.cost')}</th><th className="t-end">{t('metric.duration')}</th><th>{t('col.note')}</th></tr></thead>
            <tbody>
              {run.stages.map((s) => (
                <tr key={s.stage}>
                  <td><StageBadge stage={s.stage} /></td>
                  <td><Num className="mono">{s.model}</Num></td>
                  <td><AiChip status={s.status} /></td>
                  <td className="t-end"><Num>{fmt.num(s.tokensIn)}</Num></td>
                  <td className="t-end"><Num>{fmt.num(s.tokensOut)}</Num></td>
                  <td className="t-end"><Num>{fmt.usd4(s.cost)}</Num></td>
                  <td className="t-end"><Num>{fmt.dur(s.durationMs)}</Num></td>
                  <td className={cx('small', s.status === 'failed' ? '' : 'muted')}>{s.status === 'skipped' ? t(`skipShort.${s.skipReason}` as StringKey) : s.error ? L(s.error) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
