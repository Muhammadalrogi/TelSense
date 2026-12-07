import { useEffect, useMemo, useState } from 'react';
import { Database, FileJson, Play, RotateCcw, ShieldCheck, UserCheck } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA, HERO_ID } from '../store/seed';
import type { PipelineRun, PipelineStage, RunStatus } from '../store/types';
import { Alert, Button, Card, cx, Drawer, Num, PageHeader, Select } from '../components/ui';
import { AiChip, NotifStatusPill, RunStrip, StageBadge } from '../components/ui/status';
import { notifFor } from '../components/Workflow';
import { InfoNote } from '../components/Widgets';
import { CustomerCell, Prov } from './common';

type NodeId = 'sources' | 's1_preparation' | 's2_needs_analysis' | 's3_offer_optimization' | 'human' | 'notify';
const STAGE_N = { s1_preparation: 1, s2_needs_analysis: 2, s3_offer_optimization: 3 } as const;
const STAGE_KEY = { s1_preparation: 's1', s2_needs_analysis: 's2', s3_offer_optimization: 's3' } as const;

export function Pipelines({ id }: { id?: string }) {
  const { t, L, fmt } = useI18n();
  const { state, view, dispatch, nav, can } = useDemo();
  const [cust, setCust] = useState(HERO_ID);
  const [node, setNode] = useState<NodeId | null>(null);
  const run: PipelineRun | undefined = (id && state.runs.find((r) => r.id === id)) || state.runs.find((r) => r.scope === 'customer') || state.runs[0];
  const live = state.runs.find((r) => r.status === 'running' || r.status === 'queued');
  useEffect(() => { if (live && live.id !== id) nav({ page: 'pipelines', id: live.id }); }, [live?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const stage = (s: PipelineStage['stage']) => run?.stages.find((x) => x.stage === s);
  const st = (s: PipelineStage['stage']): RunStatus => stage(s)?.status ?? 'queued';
  const done = run?.status === 'success';
  const rec = run?.customerId ? view.recByCustomer[run.customerId] : null;
  const s4 = { sent: state.notifications.filter((n) => n.sentAt).length, ready: state.notifications.filter((n) => n.status === 'approved').length, failed: state.notifications.filter((n) => n.status === 'failed').length };
  const s4n = rec ? notifFor(rec, state.notifications) : undefined;
  const progress = (s?: PipelineStage) => (s?.status === 'running' && s.startedAt && s.plannedMs ? Math.min(100, ((Date.now() - s.startedAt) / s.plannedMs) * 100) : s?.status === 'success' ? 100 : 0);
  const options = useMemo(() => [HERO_ID, ...DATA.customers.slice(1, 40).map((c) => c.id)], []);

  const Node = ({ nid, title, sub, icon, status, tone, children }: { nid: NodeId; title: string; sub: string; icon: React.ReactNode; status?: RunStatus; tone?: 'human' | 'io' | 'ops'; children?: React.ReactNode }) => (
    <button type="button" className={cx('pnode', tone && `pnode-${tone}`, status && `is-${status}`, node === nid && 'sel')} onClick={() => setNode(nid)} aria-pressed={node === nid}>
      <span className="pnode-h"><span className="pnode-ic">{icon}</span><span className="col grow" style={{ alignItems: 'flex-start', minInlineSize: 0 }}><strong>{title}</strong><span className="small muted">{sub}</span></span>{status && <AiChip status={status} compact />}</span>
      {children}
    </button>
  );
  const Edge = ({ active, dashed }: { active?: boolean; dashed?: boolean }) => <span className={cx('pedge', active && 'active', dashed && 'dashed')} aria-hidden><i /></span>;

  const StageBody = ({ s }: { s: PipelineStage['stage'] }) => {
    const x = stage(s);
    return (
      <>
        <span className="pnode-meta small">
          {s === 's1_preparation' ? <span>{t('pl.rules')}</span> : <span>{t('pl.llmTbd')}</span>}
          {x?.status === 'success' && <Num>{fmt.dur(x.durationMs)}</Num>}
          {x?.tokensIn ? <Num>{`${fmt.tokens(x.tokensIn + (x.tokensOut ?? 0))} tok`}</Num> : null}
        </span>
        {x?.status === 'running' && <span className="run-progress"><i style={{ inlineSize: `${progress(x)}%` }} /></span>}
        {x?.output && <span className="pnode-out small">{L(x.output[0])}</span>}
        {x?.error && <span className="pnode-out small tone-error">{t(`err.${x.error}` as StringKey)}</span>}
      </>
    );
  };

  return (
    <div className="stack">
      <PageHeader title={t('nav.pipelines')} subtitle={t('pl.sub')}
        actions={can('run_pipeline') ? <>
          <Select sizeSm value={cust} onChange={(e) => setCust(e.target.value)} aria-label={t('common.customer')}>
            {options.map((cid) => <option key={cid} value={cid}>{`${cid} · ${L(customerById[cid].name)}`}</option>)}
          </Select>
          <Button variant="primary" iconStart={<Play size={16} />} loading={!!live} onClick={() => dispatch({ type: 'RUN', customerId: cust, now: Date.now() })} data-tour="run-btn">{live ? t('pl.running') : t('pl.run')}</Button>
        </> : null} />

      <Card title={run ? <span className="row gap-2 wrap">{t('pl.canvas')} · <Num className="mono">{run.id}</Num><AiChip status={run.status} /></span> : t('pl.canvas')}
        subtitle={run?.customerId ? <span className="row gap-2">{t('pl.forCustomer')} <button className="link" onClick={() => nav({ page: 'customers', id: run.customerId! })}>{L(customerById[run.customerId].name)}</button></span> : run ? t('pl.batchOf', { n: run.batchSize ?? 0 }) : ''}
        tour="flow">
        <div className="pcanvas">
          <Node nid="sources" title={t('pl.n.sources')} sub={t('pl.n.sourcesSub')} icon={<Database size={16} />} tone="io">
            <span className="pnode-chips">{(['crm', 'usage', 'billing', 'feedback', 'apps', 'market'] as const).map((k) => <span key={k} className={cx('chip-mini', k === 'apps' && 'sim')}>{t(`src.${k}.short` as StringKey)}</span>)}</span>
          </Node>
          <Edge active={st('s1_preparation') === 'running'} />
          {(['s1_preparation', 's2_needs_analysis', 's3_offer_optimization'] as const).map((s, i) => (
            <div key={s} className="pseq">
              <Node nid={s} title={t(`stage.${STAGE_KEY[s]}` as StringKey)} sub={t(`stage.${STAGE_KEY[s]}.sub` as StringKey)} icon={<StageBadge n={STAGE_N[s]} />} status={st(s)}><StageBody s={s} /></Node>
              {i < 2 && <Edge active={st(s) === 'success' && st((['s2_needs_analysis', 's3_offer_optimization'] as const)[i]) === 'running'} dashed={st(s) === 'failed'} />}
            </div>
          ))}
          <Edge active={done} dashed={!done} />
          <Node nid="human" title={t('pl.n.human')} sub={rec ? t(`rs.${rec.status}` as StringKey) : t('pl.n.humanSub')} icon={<UserCheck size={16} />} tone="human" />
          <Edge dashed />
          <Node nid="notify" title={t('stage.s4')} sub={t('stage.s4.sub')} icon={<StageBadge n={4} />} tone="ops">
            <span className="pnode-meta small">{t('stage.s4.kpi', { sent: s4.sent, ready: s4.ready, failed: s4.failed })}</span>
            {s4n && <span className="pnode-out small row gap-1">{t('sr.delivery', { status: '' })}<NotifStatusPill status={s4n.status} /></span>}
          </Node>
        </div>
        <div className="pstage-legend small" aria-hidden>
          <span className="pl-ai">{t('stage.aiOnly')}</span><span className="pl-ops">{t('stage.ops')}</span>
        </div>
        <div className="row gap-4 wrap small muted" style={{ marginBlockStart: 14 }}>
          <span className="row gap-1"><ShieldCheck size={14} aria-hidden />{t('pl.humanNote')}</span>
          <span>{t('pl.clickNode')}</span>
        </div>
      </Card>

      <InfoNote tone="brand">{t('pl.costNote')}</InfoNote>

      <div className="grid g-12">
        <Card className="span-8" title={t('pl.runs')} pad={false}>
          <div className="table-wrap"><table className="table compact rt">
            <thead><tr><th>{t('pl.run')}</th><th>{t('pl.scope')}</th><th>{t('pl.stages')}</th><th>{t('pl.started')}</th><th>{t('pl.duration')}</th><th className="t-end">{t('pl.tokens')}</th></tr></thead>
            <tbody>{state.runs.slice(0, 12).map((r) => (
              <tr key={r.id} className={cx('clickable', run?.id === r.id && 'sel')} onClick={() => nav({ page: 'pipelines', id: r.id })}>
                <td data-label={t('pl.run')}><span className="row gap-2"><Num className="mono">{r.id}</Num><AiChip status={r.status} compact /></span></td>
                <td data-label={t('pl.scope')}>{r.customerId ? <CustomerCell id={r.customerId} /> : <span>{t('pl.batch')} · <Num>{r.batchSize ?? 0}</Num></span>}</td>
                <td data-label={t('pl.stages')}><RunStrip statuses={r.stages.map((s) => s.status)} /></td>
                <td data-label={t('pl.started')}><Num>{fmt.dateTime(r.startedAt)}</Num></td>
                <td data-label={t('pl.duration')}><Num>{r.finishedAt ? fmt.dur(r.finishedAt - r.startedAt) : '—'}</Num></td>
                <td data-label={t('pl.tokens')} className="t-end"><Num>{fmt.tokens(r.stages.reduce((a, s) => a + (s.tokensIn ?? 0) + (s.tokensOut ?? 0), 0))}</Num></td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>
        <Card className="span-4" title={t('pl.why')} actions={<Prov kind="proposed" />}>
          <ul className="evlist small">
            <li><StageBadge n={1} />{t('pl.why1')}</li>
            <li><StageBadge n={2} />{t('pl.why2')}</li>
            <li><StageBadge n={3} />{t('pl.why3')}</li>
            <li><StageBadge n={4} />{t('pl.why4')}</li>
          </ul>
          <p className="small muted" style={{ marginBlockStart: 10 }}>{t('pl.singleModel')}</p>
          {state.runs.some((r) => r.status === 'failed') && <Alert tone="error" title={t('pl.failedTitle')}>{t('pl.failedBody')}</Alert>}
        </Card>
      </div>

      <Drawer open={!!node} onClose={() => setNode(null)} title={node ? t(`pl.d.${node}.title` as StringKey) : ''} kicker={run?.id} size="lg">
        {node && <NodeDetail node={node} run={run} />}
      </Drawer>
    </div>
  );
}

function NodeDetail({ node, run }: { node: NodeId; run?: PipelineRun }) {
  const { t, L, fmt } = useI18n();
  const { view } = useDemo();
  const cid = run?.customerId ?? HERO_ID;
  const a = view.analyses[cid]; const r = view.recByCustomer[cid];
  const s = run?.stages.find((x) => x.stage === node);
  const sample = node === 's1_preparation'
    ? { customerId: cid, regionId: customerById[cid].regionId, subscription: { planId: DATA.subscriptions[cid].planId, cycleStart: new Date(DATA.subscriptions[cid].cycleStart).toISOString().slice(0, 10) }, usageDaily: DATA.usage[cid].slice(-2).map((u) => ({ date: new Date(u.date).toISOString().slice(0, 10), dataGb: u.dataGb })), dataQuality: customerById[cid].dataQuality, isSynthetic: true }
    : node === 's2_needs_analysis'
      ? { id: a.id, segment: a.segment, forecast: { usedToDateGb: a.forecast.usedToDateGb, dailyRateGb: a.forecast.dailyRateGb, predictedCycleUsageGb: a.forecast.predictedCycleUsageGb, depletionDate: a.forecast.depletionDate ? new Date(a.forecast.depletionDate).toISOString().slice(0, 10) : null, method: a.forecast.method, confidence: a.forecast.confidence }, detectedChanges: a.detectedChanges.map((c) => ({ ...c, since: new Date(c.since).toISOString().slice(0, 10) })) }
      : node === 's3_offer_optimization'
        ? { id: r.id, type: r.type, alternatives: r.alternatives.map((x) => x.type), estimatedBusinessImpact: r.estimatedBusinessImpact.monthlyRevenueDeltaSar, isEstimate: true, recommendedTiming: r.recommendedTiming.action, status: r.status }
        : null;
  return (
    <div className="stack">
      <p className="muted">{t(`pl.d.${node}.body` as StringKey)}</p>
      {s && (
        <dl className="kv small">
          <dt>{t('pl.status')}</dt><dd><AiChip status={s.status} /></dd>
          <dt>{t('an.model')}</dt><dd>{s.model ? t('an.modelTbd') : t('pl.noLlm')}</dd>
          <dt>{t('pl.duration')}</dt><dd><Num>{s.durationMs ? fmt.dur(s.durationMs) : '—'}</Num></dd>
          {s.tokensIn !== undefined && <><dt>{t('pl.tokens')}</dt><dd><Num>{`${fmt.num(s.tokensIn)} in · ${fmt.num(s.tokensOut ?? 0)} out`}</Num> <span className="tag tag-sim">{t('sim.short')}</span></dd></>}
          <dt>{t('pl.cost')}</dt><dd className="muted">{t('pl.costTbd')}</dd>
          {s.error && <><dt>{t('pl.error')}</dt><dd className="tone-error">{t(`err.${s.error}` as StringKey)}</dd></>}
          {s.skipReason && <><dt>{t('pl.skip')}</dt><dd>{L(s.skipReason)}</dd></>}
        </dl>
      )}
      {s?.output && <div><div className="field-label">{t('pl.output')}</div><ul className="evlist small">{s.output.map((o, i) => <li key={i}>{L(o)}</li>)}</ul></div>}
      {sample && (
        <div>
          <div className="row gap-2 field-label"><FileJson size={14} aria-hidden />{t('pl.sample')}</div>
          <pre className="code" dir="ltr">{JSON.stringify(sample, null, 2)}</pre>
          <p className="small muted">{t('pl.sampleNote')}</p>
        </div>
      )}
      {node === 'sources' && <ul className="evlist small">{(['crm', 'usage', 'billing', 'plans', 'feedback', 'calls', 'apps', 'market'] as const).map((k) => <li key={k}><Database size={12} aria-hidden />{t(`src.${k}` as StringKey)}</li>)}</ul>}
      {node === 'human' && <Alert tone="brand">{t('pl.humanNote')}</Alert>}
      {node === 'notify' && <>
        <ul className="evlist small">{(['out1', 'out2', 'out3'] as const).map((k) => <li key={k}><StageBadge n={4} />{t(`stage.s4.${k}` as StringKey)}</li>)}</ul>
        <Alert tone="neutral">{t('pl.s4Cost')}</Alert>
      </>}
      {run?.status === 'failed' && <Button iconStart={<RotateCcw size={16} />} disabled>{t('pl.retryNote')}</Button>}
    </div>
  );
}
