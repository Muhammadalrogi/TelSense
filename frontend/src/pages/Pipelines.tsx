import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Compass, ShieldCheck } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, DATA, HERO_ID } from '../store/seed';
import { COMPETITOR_OFFERS, planById } from '../store/reference';
import type { PipelineRun, PipelineStage, RunStatus } from '../store/types';
import { Alert, Button, Card, cx, Num, PageHeader, Select } from '../components/ui';
import { AiChip, NotifStatusPill, RunStrip, StageBadge } from '../components/ui/status';
import { notifFor } from '../components/Workflow';
import { InfoNote } from '../components/Widgets';
import { CustomerCell, Prov } from './common';

type StageNo = 1 | 2 | 3 | 4;
const AI_STAGE = { 1: 's1_preparation', 2: 's2_needs_analysis', 3: 's3_offer_optimization' } as const;
const S4_STEPS = ['review', 'modify', 'approve', 'preview', 'send', 'status'] as const;

/**
 * Analysis workflow — four stages (01 data, 02 needs, 03 market & recommendation, 04 approval & communication).
 * Business language only; run timings and history sit in a collapsed technical section.
 */
export function Pipelines({ id }: { id?: string }) {
  const { t, L, fmt } = useI18n();
  const { state, view, dispatch, nav, can } = useDemo();
  const [cust, setCust] = useState(HERO_ID);
  const [focus, setFocus] = useState<StageNo | null>(null);
  const run: PipelineRun | undefined = (id && state.runs.find((r) => r.id === id)) || state.runs.find((r) => r.scope === 'customer') || state.runs[0];
  const live = state.runs.find((r) => r.status === 'running' || r.status === 'queued');
  useEffect(() => { if (live && live.id !== id) nav({ page: 'pipelines', id: live.id }); }, [live?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const stage = (n: 1 | 2 | 3) => run?.stages.find((x) => x.stage === AI_STAGE[n]);
  const st = (n: 1 | 2 | 3): RunStatus => stage(n)?.status ?? 'queued';
  const cid = run?.customerId ?? HERO_ID;
  const rec = view.recByCustomer[cid];
  const s4n = rec ? notifFor(rec, state.notifications) : undefined;
  const progress = (s?: PipelineStage) => (s?.status === 'running' && s.startedAt && s.plannedMs ? Math.min(100, ((Date.now() - s.startedAt) / s.plannedMs) * 100) : s?.status === 'success' ? 100 : 0);
  const options = useMemo(() => [HERO_ID, ...DATA.customers.slice(1, 40).map((c) => c.id)], []);

  // follow the live run: focus the stage that is currently working
  useEffect(() => {
    if (!live || focus === null) return;
    const idx = live.stages.findIndex((x) => x.status === 'running');
    if (idx >= 0) setFocus((idx + 1) as StageNo);
  }, [live?.stages.map((x) => x.status).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const explore = () => {
    setFocus(1);
    if (can('run_pipeline') && !live) dispatch({ type: 'RUN', customerId: cust, now: Date.now() });
    requestAnimationFrame(() => document.getElementById('flow-detail')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }));
  };

  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent).detail === 'pipeline') explore(); };
    window.addEventListener('telsense:tour', on); return () => window.removeEventListener('telsense:tour', on);
  });

  // stage 04 progress for the selected customer's recommendation
  const s4Step = !rec ? 0 : rec.status === 'pending' || rec.status === 'escalated' ? 0 : ['delivered', 'accepted', 'rejected', 'failed', 'expired'].includes(s4n?.status ?? '') ? 6 : s4n?.status === 'sent' || s4n?.status === 'scheduled' ? 5 : s4n ? 4 : rec.status === 'approved' || rec.status === 'modified' ? 3 : 1;
  const s4Status: RunStatus = s4Step >= 5 ? 'success' : s4Step > 1 ? 'running' : 'queued';

  const Card4 = ({ n }: { n: StageNo }) => {
    const ai = n < 4;
    const s = ai ? stage(n as 1 | 2 | 3) : undefined;
    const status = ai ? st(n as 1 | 2 | 3) : s4Status;
    return (
      <button type="button" className={cx('pnode', !ai && 'pnode-ops', `is-${status}`, focus === n && 'sel')} onClick={() => setFocus(n)} aria-pressed={focus === n} data-tour={`stage-${n}`}>
        <span className="pnode-h"><span className="pnode-ic"><StageBadge n={n} /></span><span className="col grow" style={{ alignItems: 'flex-start', minInlineSize: 0 }}><strong>{t(`stage.s${n}` as StringKey)}</strong><span className="small muted">{t(`stage.s${n}.sub` as StringKey)}</span></span>{ai ? <AiChip status={status} compact /> : null}</span>
        {s?.status === 'running' && <span className="run-progress"><i style={{ inlineSize: `${progress(s)}%` }} /></span>}
        {ai && s?.output && <span className="pnode-out small">{L(s.output[0])}</span>}
        {ai && s?.error && <span className="pnode-out small tone-error">{t(`err.${s.error}` as StringKey)}</span>}
        {!ai && <span className="pnode-out small row gap-1 wrap">{s4n && s4Step > 0 ? <NotifStatusPill status={s4n.status} /> : rec ? <span>{t(`rs.${rec.status}` as StringKey)}</span> : null}</span>}
      </button>
    );
  };
  const Edge = ({ active, dashed }: { active?: boolean; dashed?: boolean }) => <span className={cx('pedge', active && 'active', dashed && 'dashed')} aria-hidden><i /></span>;

  return (
    <div className="stack">
      <PageHeader title={t('nav.pipelines')} subtitle={t('pl.sub')}
        actions={can('run_pipeline') ? <Select sizeSm value={cust} onChange={(e) => setCust(e.target.value)} aria-label={t('common.customer')}>
          {options.map((cid) => <option key={cid} value={cid}>{L(customerById[cid].name)}</option>)}
        </Select> : null} />

      <Card title={t('pl.canvas')}
        subtitle={<span className="row gap-2">{t('pl.forCustomer')} <button className="link" onClick={() => nav({ page: 'customers', id: cid })}>{L(customerById[cid].name)}</button></span>}
        actions={<Button variant="primary" iconStart={<Compass size={16} />} loading={!!live} onClick={explore} data-tour="run-btn">{live ? t('pl.running') : t('pl.explore')}</Button>}
        tour="flow">
        <div className="pcanvas p4">
          <Card4 n={1} /><Edge active={st(1) === 'success' && st(2) === 'running'} dashed={st(1) === 'failed'} />
          <Card4 n={2} /><Edge active={st(2) === 'success' && st(3) === 'running'} dashed={st(2) === 'failed'} />
          <Card4 n={3} /><Edge active={run?.status === 'success'} dashed />
          <Card4 n={4} />
        </div>
        <div className="pstage-legend small">
          <span className="pl-ai">{t('stage.aiOnly')}</span><span className="pl-ops">{t('stage.ops')}</span>
          <span className="row gap-1 muted"><ShieldCheck size={14} aria-hidden />{t('pl.humanNote')}</span>
        </div>
        {focus === null
          ? <p className="small muted" style={{ marginBlockStart: 12 }}>{t('pl.clickNode')}</p>
          : <StageDetail n={focus} cid={cid} run={run} s4Step={s4Step} onMove={setFocus} />}
      </Card>

      <details className="card tech-details">
        <summary className="row gap-2"><ChevronDown size={16} aria-hidden className="tech-chev" /><strong>{t('pl.tech')}</strong><span className="small muted">{t('pl.techSub')}</span></summary>
        <div className="stack" style={{ paddingBlockStart: 12 }}>
          <InfoNote tone="brand">{t('pl.costNote')}</InfoNote>
          <div className="table-wrap"><table className="table compact rt">
            <thead><tr><th>{t('pl.run')}</th><th>{t('pl.scope')}</th><th>{t('pl.stages')}</th><th>{t('pl.started')}</th><th>{t('pl.duration')}</th></tr></thead>
            <tbody>{state.runs.slice(0, 10).map((r) => (
              <tr key={r.id} className={cx('clickable', run?.id === r.id && 'sel')} onClick={() => nav({ page: 'pipelines', id: r.id })}>
                <td data-label={t('pl.run')}><span className="row gap-2"><Num>{fmt.dateTime(r.startedAt)}</Num><AiChip status={r.status} compact /></span></td>
                <td data-label={t('pl.scope')}>{r.customerId ? <CustomerCell id={r.customerId} /> : <span>{t('pl.batch')} · <Num>{r.batchSize ?? 0}</Num></span>}</td>
                <td data-label={t('pl.stages')}><RunStrip statuses={r.stages.map((s) => s.status)} /></td>
                <td data-label={t('pl.started')}><Num>{fmt.dateTime(r.startedAt)}</Num></td>
                <td data-label={t('pl.duration')}><Num>{r.finishedAt ? fmt.dur(r.finishedAt - r.startedAt) : '—'}</Num></td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="small muted">{t('pl.singleModel')}</p>
          <Alert tone="neutral">{t('pl.s4Cost')}</Alert>
          {state.runs.some((r) => r.status === 'failed') && <Alert tone="error" title={t('pl.failedTitle')}>{t('pl.failedBody')}</Alert>}
        </div>
      </details>
    </div>
  );
}

function StageDetail({ n, cid, run, s4Step, onMove }: { n: StageNo; cid: string; run?: PipelineRun; s4Step: number; onMove: (n: StageNo) => void }) {
  const { t, L, fmt, dir } = useI18n();
  const { view, nav } = useDemo();
  const a = view.analyses[cid]; const r = view.recByCustomer[cid];
  const c = customerById[cid]; const plan = planById[DATA.subscriptions[cid].planId];
  const s = n < 4 ? run?.customerId === cid ? run.stages.find((x) => x.stage === AI_STAGE[n as 1 | 2 | 3]) : undefined : undefined;
  const fc = a.forecast; const cap = plan.dataAllowanceGb;
  const gap = cap ? fc.predictedCycleUsageGb - cap : 0;

  const inputs: string[] = ({
    1: ['pl.in.profile', 'pl.in.sub', 'pl.in.usage', 'pl.in.billing', 'pl.in.feedback'],
    2: ['pl.in.prepared', 'pl.in.cycle', 'pl.in.history'],
    3: ['pl.in.needs', 'pl.in.plans', 'pl.in.market'],
    4: ['pl.in.rec', 'pl.in.consent', 'pl.in.channel'],
  } as const)[n].map((k) => t(k as StringKey));

  const results: string[] = n === 1
    ? [t('pl.r.s1a', { days: c.historyDays, bills: DATA.billing[cid].length, notes: DATA.feedback[cid].length }), t('pl.r.s1b', { pct: c.dataQuality.completenessPct })]
    : n === 2
      ? [
        t('pl.r.s2a', { used: fmt.gb(Math.round(fc.usedToDateGb)), pred: fmt.gb(Math.round(fc.predictedCycleUsageGb)), cap: cap ? fmt.gb(cap) : '∞' }),
        cap ? (gap > 0 ? t('pl.r.s2short', { gb: fmt.gb(Math.round(gap)) }) : t('pl.r.s2surplus', { gb: fmt.gb(Math.round(-gap)) })) : t('pl.r.s2unl'),
        ...(fc.depletionDate ? [t('pl.r.s2dep', { date: fmt.date(fc.depletionDate) })] : []),
        ...a.detectedChanges.slice(0, 2).map((x) => `${t(`chg.${x.type}` as StringKey)} ${x.magnitudePct > 0 ? '+' : ''}${Math.round(x.magnitudePct)}%`),
        t('pl.r.s2seg', { seg: t(`seg.${a.segment}` as StringKey) }),
      ]
      : n === 3
        ? (r ? [
          L(r.option.summary),
          t('pl.r.s3alt', { n: r.alternatives.length, m: COMPETITOR_OFFERS.length }),
          L(r.estimatedCustomerBenefit.description),
          t('pl.r.s3biz', { sar: fmt.sar(r.estimatedBusinessImpact.monthlyRevenueDeltaSar) }),
          ...r.reasons.slice(0, 1).map((x) => L(x)),
        ] : [t('pl.r.none')])
        : [];

  const Prev = dir === 'rtl' ? ArrowRight : ArrowLeft; const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  return (
    <section id="flow-detail" className="flow-detail" aria-live="polite" data-tour="flow-detail">
      <div className="flow-steps" role="tablist" aria-label={t('pl.canvas')}>
        {([1, 2, 3, 4] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={k === n} className={cx('flow-step', k === n && 'on', k < n && 'past')} onClick={() => onMove(k)}>
            <StageBadge n={k} /><span>{t(`stage.s${k}` as StringKey)}</span>
          </button>
        ))}
      </div>
      <div className="flow-body">
        <div className="flow-col">
          <div className="field-label">{t('pl.inputs')}</div>
          <ul className="flow-chips">{inputs.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="flow-col grow">
          {n < 4 ? <>
            <div className="field-label row gap-2">{t('pl.output')}{s?.status === 'running' && <AiChip status="running" compact />}</div>
            <ul className="evlist small">{results.map((x, i) => <li key={i}><Check size={12} aria-hidden />{x}</li>)}</ul>
            {n === 3 && <p className="small muted">{t('pl.r.s3note')} <Prov kind="estimated" /></p>}
          </> : <>
            <div className="field-label">{t('pl.s4flow')}</div>
            <ol className="s4-steps">{S4_STEPS.map((k, i) => (
              <li key={k} className={cx(i < s4Step && 'done', i === s4Step && 'now')}><span className="s4-dot" aria-hidden>{i < s4Step ? <Check size={11} /> : i + 1}</span>{t(`pl.s4.${k}` as StringKey)}</li>
            ))}</ol>
            <p className="small muted">{t('stage.s4.sub')}</p>
          </>}
          <p className="flow-why small"><strong>{t('pl.whyMatters')}</strong> {t(`pl.why${n}` as StringKey)}</p>
        </div>
      </div>
      <div className="row gap-2 wrap flow-nav">
        <Button size="sm" variant="ghost" iconStart={<Prev size={14} />} disabled={n === 1} onClick={() => onMove((n - 1) as StageNo)}>{t('common.prev')}</Button>
        {n < 4
          ? <Button size="sm" variant="secondary" iconEnd={<Next size={14} />} onClick={() => onMove((n + 1) as StageNo)}>{t('common.next')}</Button>
          : r && <Button size="sm" variant="primary" onClick={() => nav({ page: 'recommendations', id: r.id })}>{t('pl.openRec')}</Button>}
      </div>
    </section>
  );
}
