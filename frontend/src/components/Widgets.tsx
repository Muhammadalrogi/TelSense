import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity as ActivityIc, ArrowDown, ArrowUp, BadgeCheck, Ban, Bot, CircleAlert, CircleCheck, ClipboardList, Cpu, Database, Inbox, Minus, PencilLine,
  Play, Sparkles, UserCheck, Workflow, SkipForward, Info, GitBranch,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { CATEGORIES, MODELS, regionById, S3_CLUSTER_THRESHOLD } from '../store/reference';
import type { Activity, Run, StageRun, Ticket } from '../store/types';
import { cx, Num, SimTag } from './ui';
import { AiChip, CostTier, StageBadge } from './ui/status';

export function Kpi({ label, value, unit, delta, polarity = 'neutral', foot, sim }: {
  label: string; value: ReactNode; unit?: string; delta?: number; polarity?: 'higher' | 'lower' | 'neutral'; foot?: ReactNode; sim?: boolean;
}) {
  const { fmt, t } = useI18n();
  let tone = 'neutral';
  if (delta !== undefined && Math.abs(delta) >= 0.005 && polarity !== 'neutral') {
    const good = polarity === 'higher' ? delta > 0 : delta < 0;
    tone = good ? 'success' : 'error';
  }
  const Arrow = delta === undefined || Math.abs(delta) < 0.005 ? Minus : delta > 0 ? ArrowUp : ArrowDown;
  return (
    <div className="kpi">
      <span className="kpi-l">{label}{sim && <SimTag short />}</span>
      <span className="kpi-v"><Num>{value}</Num>{unit && <small>{unit}</small>}</span>
      <span className="kpi-f">
        {delta !== undefined && <span className={cx('delta', `tone-${tone}`)} title={t('kpi.vsPrev')}><Arrow size={12} aria-hidden /><Num>{fmt.pct(Math.abs(delta))}</Num></span>}
        {foot}
      </span>
    </div>
  );
}

const ACT_ICON: Record<Activity['kind'], typeof Inbox> = {
  ticket_submitted: Inbox, run_started: Play, run_completed: Bot, plan_generated: Sparkles, plan_approved: BadgeCheck, plan_modified: PencilLine,
  plan_rejected: Ban, tasks_assigned: ClipboardList, task_started: ActivityIc, task_done: CircleCheck, ticket_resolved: CircleCheck, run_failed: CircleAlert, source_synced: Database,
};
const ACT_TONE: Partial<Record<Activity['kind'], string>> = { plan_generated: 'brand', plan_approved: 'success', plan_rejected: 'error', task_done: 'success', ticket_resolved: 'success', run_failed: 'error', plan_modified: 'info', run_started: 'brand' };

export function ActivityFeed({ items, limit = 7 }: { items: Activity[]; limit?: number }) {
  const { t, fmt, L } = useI18n();
  return (
    <ul className="timeline" style={{ padding: '0 20px' }}>
      {items.slice(0, limit).map((a) => {
        const Ic = ACT_ICON[a.kind];
        const params = { ...a.params } as Record<string, string | number>;
        if (params.region) params.region = L(regionById[params.region as keyof typeof regionById]?.name);
        if (typeof params.depts === 'string') params.depts = String(params.depts).split(',').map((d) => t(`dept.${d}` as StringKey)).join('، ');
        return (
          <li key={a.id}>
            <span className={cx('tl-dot', `tone-${ACT_TONE[a.kind] ?? 'neutral'}`)}><Ic size={12} aria-hidden /></span>
            <div className="tl-b"><div>{t(`activity.${a.kind}` as StringKey, params)}</div><div className="small muted">{fmt.rel(a.at)}</div></div>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- AI pipeline flow ---------- */
function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, [active]);
  return now;
}

function StageNode({ st, ticket, run }: { st: StageRun; ticket?: Ticket; run: Run }) {
  const { t, fmt, L } = useI18n();
  const now = useNow(st.status === 'running');
  const tier = { s1: 1, s2: 2, s3: 3 }[st.stage];
  const elapsed = st.status === 'running' && st.startedAt ? Math.min(now - st.startedAt, st.plannedMs ?? 0) : 0;
  const pct = st.status === 'running' && st.plannedMs ? (elapsed / st.plannedMs) * 100 : 0;
  return (
    <div className={cx('flow-node', `is-${st.status}`)}>
      <div className="flow-h">
        <StageBadge stage={st.stage} />
        <div className="grow">
          <div className="flow-name">{t(`stage.${st.stage}` as StringKey)}</div>
          <div className="row gap-2"><CostTier tier={tier} /><span className="small muted">{t(`stage.${st.stage}.tier` as StringKey)}</span></div>
        </div>
        <AiChip status={st.status} />
      </div>
      <span className="flow-model"><Cpu size={12} aria-hidden /><bdi dir="ltr">{st.model}</bdi></span>
      {st.status === 'running' && (
        <div className="col gap-1">
          <div className="run-progress"><i style={{ inlineSize: `${pct}%` }} /></div>
          <span className="small muted">{t(`stage.${st.stage}.doing` as StringKey)} · <Num>{fmt.dur(elapsed)}</Num></span>
        </div>
      )}
      {st.status === 'skipped' ? (
        <div className="flow-skip"><SkipForward size={14} aria-hidden /><span>{t(`skip.${st.skipReason ?? 'no_reasoning'}` as StringKey, { n: run.gate?.clusterSize ?? 0, th: S3_CLUSTER_THRESHOLD })}</span></div>
      ) : st.status === 'failed' ? (
        <div className="flow-skip" style={{ color: 'var(--ts-status-error-fg)' }}><CircleAlert size={14} aria-hidden /><span>{L(st.error)}</span></div>
      ) : (
        <dl className="flow-metrics">
          <div><dt>{t('metric.tokensIn')}</dt><dd><Num>{st.status === 'success' ? fmt.num(st.tokensIn) : '—'}</Num></dd></div>
          <div><dt>{t('metric.tokensOut')}</dt><dd><Num>{st.status === 'success' ? fmt.num(st.tokensOut) : '—'}</Num></dd></div>
          <div><dt>{t('metric.cost')}</dt><dd><Num>{st.status === 'success' ? fmt.usd4(st.cost) : '—'}</Num></dd></div>
          <div><dt>{t('metric.duration')}</dt><dd><Num>{st.status === 'success' ? fmt.dur(st.durationMs) : '—'}</Num></dd></div>
        </dl>
      )}
      {st.status === 'success' && ticket && <StageOutput st={st} ticket={ticket} run={run} />}
    </div>
  );
}

function StageOutput({ st, ticket, run }: { st: StageRun; ticket: Ticket; run: Run }) {
  const { t, L, fmt } = useI18n();
  const { state } = useDemo();
  if (st.stage === 's1') return (
    <dl className="output">
      <div className="output-row"><dt>{t('out.language')}</dt><dd>{t('out.arabicSaudi')}</dd></div>
      <div className="output-row"><dt>{t('out.location')}</dt><dd>{L(ticket.district)}</dd></div>
      <div className="output-row"><dt>{t('out.pii')}</dt><dd>{t('out.masked')}</dd></div>
      <div className="output-row"><dt>{t('out.validity')}</dt><dd>{t('out.validUnique')}</dd></div>
    </dl>
  );
  if (st.stage === 's2') {
    const cluster = state.clusters.find((c) => c.id === ticket.clusterId);
    return (
      <dl className="output">
        <div className="output-row"><dt>{t('out.category')}</dt><dd>{L(CATEGORIES[ticket.category].name)}</dd></div>
        <div className="output-row"><dt>{t('out.priority')}</dt><dd>{t(`prio.${ticket.priority}` as StringKey)}</dd></div>
        <div className="output-row"><dt>{t('out.cluster')}</dt><dd>{cluster ? <><Num className="mono">{cluster.id}</Num> · <Num>{cluster.ticketIds.length}</Num> {t('common.tickets')}</> : t('out.noCluster')}</dd></div>
        <div className="output-row"><dt>{t('out.confidence')}</dt><dd><Num>{fmt.pct(run.gate?.confidence ?? 0.9)}</Num></dd></div>
      </dl>
    );
  }
  const plan = state.plans.find((p) => p.runId === run.id);
  return (
    <dl className="output">
      <div className="output-row"><dt>{t('out.plan')}</dt><dd>{plan ? <Num className="mono">{plan.id}</Num> : '—'}</dd></div>
      <div className="output-row"><dt>{t('out.rootCauses')}</dt><dd><Num>{plan?.rootCauses.length ?? 1}</Num></dd></div>
      <div className="output-row"><dt>{t('out.dept')}</dt><dd>{plan ? t(`dept.${plan.actions[0].dept}` as StringKey) : t(`dept.${CATEGORIES[ticket.category].dept}` as StringKey)}</dd></div>
    </dl>
  );
}

function Gate({ label, pass, active }: { label: string; pass: boolean | null; active?: boolean }) {
  return (
    <div className={cx('flow-conn', pass === false && 'muted-c', active && 'active')}>
      <span className="gate" style={pass === true ? { borderColor: 'var(--ts-status-success-fg)' } : undefined}><GitBranch size={12} aria-hidden /></span>
      <div className="line" />
      <span className="gate-label">{label}</span>
    </div>
  );
}

export function PipelineFlow({ run, ticket }: { run: Run; ticket?: Ticket }) {
  const { t } = useI18n();
  const [s1, s2, s3] = run.stages;
  const s2Pass = s2.status === 'skipped' ? false : s1.status === 'success' ? true : null;
  const s3Pass = s3.status === 'skipped' ? false : s2.status === 'success' && s3.status !== 'queued' ? true : null;
  const human = s3.status === 'success';
  return (
    <div className="flow" data-tour="flow">
      <StageNode st={s1} ticket={ticket} run={run} />
      <Gate label={t('gate.a')} pass={s2Pass} active={s2.status === 'running'} />
      <StageNode st={s2} ticket={ticket} run={run} />
      <Gate label={t('gate.b')} pass={s3Pass} active={s3.status === 'running'} />
      <StageNode st={s3} ticket={ticket} run={run} />
      <div className={cx('flow-conn dashed', !human && 'muted-c')}><div className="line" /></div>
      <div className="flow-node is-human" style={!human ? { opacity: 0.55 } : undefined}>
        <div className="flow-h"><UserCheck size={20} aria-hidden /><div className="flow-name">{t('pipeline.human')}</div></div>
        <span className="small muted">{t('pipeline.humanBody')}</span>
      </div>
    </div>
  );
}

/** Actual vs single-advanced-model baseline on ONE shared axis. */
export function BaselineCompare({ actual, baseline }: { actual: number; baseline: number }) {
  const { t, fmt } = useI18n();
  const max = Math.max(actual, baseline, 1e-9);
  return (
    <div className="col gap-3">
      <div className="col gap-1">
        <div className="row between small"><span>{t('cost.actual')}</span><Num className="strong">{fmt.usd(actual)}</Num></div>
        <div className="cmp-bar cmp-actual" style={{ inlineSize: `${(actual / max) * 100}%` }} />
      </div>
      <div className="col gap-1">
        <div className="row between small"><span>{t('cost.baseline', { model: MODELS.s3.name })}</span><Num className="strong">{fmt.usd(baseline)}</Num></div>
        <div className="cmp-bar cmp-base" style={{ inlineSize: '100%' }} />
      </div>
    </div>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return <p className="row gap-2 small muted" style={{ alignItems: 'flex-start' }}><Info size={14} aria-hidden style={{ marginBlockStart: 3 }} /><span>{children}</span></p>;
}

export { Workflow };
