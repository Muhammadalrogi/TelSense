import { ArrowRight, Headset, ShieldCheck, Workflow } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { ANCHOR, customerById, D, HERO_ID } from '../store/seed';
import { PERSONAS } from '../store/reference';
import type { Recommendation, Role } from '../store/types';
import { ACTIONABLE } from '../services/engine';
import { Button, cx, Num } from './ui';
import { RecTypeChip } from './ui/status';
import { Hint } from './ui/shadcn/tooltip';

type Kind = 'prediction' | 'finding' | 'calc';
const OFFER_TYPES = new Set(['personalized_addon', 'extra_data', 'roaming_benefit', 'service_benefit', 'competitive_match', 'discount_current_plan', 'temporary_promotion']);

/** Kind label: separates AI findings, predictions and conventional calculated metrics (mentor feedback). */
export function KindTag({ kind }: { kind: Kind }) {
  const { t } = useI18n();
  return <Hint label={t('ai.legend')} className={cx('kind-tag', `kind-${kind}`)}>{t(`ai.k.${kind}` as StringKey)}</Hint>;
}

/**
 * TelSense AI insights — the landing screens open on what the analysis found and what to do next.
 * Every figure is derived from the demo data layer (view model); nothing here invents scores or results.
 */
export function AiInsights({ scope, role }: { scope: string[]; role: Role }) {
  const { t, L, fmt } = useI18n();
  const { view, state, nav, me } = useDemo();
  const set = new Set(scope);
  const an = scope.map((id) => view.analyses[id]).filter(Boolean);
  const dep = an.filter((a) => a.forecast.depletionDate && a.forecast.depletionDate - ANCHOR <= 7 * D);
  const chg = an.filter((a) => a.detectedChanges.some((x) => x.type === 'usage_increase' || x.type === 'usage_decrease'));
  const down = an.filter((a) => a.segment === 'downgrade_opportunity');
  const recs = view.recList.filter((r) => set.has(r.customerId) && ACTIONABLE(r.type) && (role === 'admin' || r.assigneeId === me.id));
  const pending = recs.filter((r) => r.status === 'pending' || (role === 'admin' && r.status === 'escalated'));
  const offers = pending.filter((r) => OFFER_TYPES.has(r.type));
  const run = state.runs.find((r) => r.status === 'running' || r.status === 'queued') ?? state.runs.find((r) => r.scope === 'batch' && r.status === 'success');
  const running = run && (run.status === 'running' || run.status === 'queued');

  const prio = { high: 0, medium: 1, low: 2 } as const;
  const top = [...pending].sort((a, b) => (a.customerId === HERO_ID ? -1 : b.customerId === HERO_ID ? 1 : 0) || prio[a.priority] - prio[b.priority]
    || (view.analyses[a.customerId].forecast.depletionDate ?? Infinity) - (view.analyses[b.customerId].forecast.depletionDate ?? Infinity)).slice(0, 3);

  const finding = (r: Recommendation): { kind: Kind; text: string } => {
    const a = view.analyses[r.customerId];
    if (a.forecast.depletionDate) return { kind: 'prediction', text: t('ai.f.depletion', { date: fmt.date(a.forecast.depletionDate), n: Math.max(0, Math.round((a.forecast.depletionDate - ANCHOR) / D)) }) };
    const up = a.detectedChanges.find((x) => x.type === 'usage_increase');
    if (up) return { kind: 'finding', text: t('ai.f.spike', { pct: up.magnitudePct }) };
    if (a.segment === 'downgrade_opportunity' && a.fitRatio !== null) return { kind: 'finding', text: t('ai.f.down', { pct: Math.round(a.fitRatio * 100) }) };
    if (a.churnIndicators[0]) return { kind: 'finding', text: t('ai.f.churn', { signal: L(a.churnIndicators[0].signal) }) };
    return { kind: 'finding', text: L(a.explanation) };
  };

  const metrics: { k: string; v: number; kind: Kind; go: () => void }[] = [
    { k: 'ai.m.depletion', v: dep.length, kind: 'prediction', go: () => nav({ page: 'alerts' }) },
    { k: 'ai.m.changes', v: chg.length, kind: 'finding', go: () => nav({ page: 'alerts' }) },
    { k: 'ai.m.optimize', v: down.length, kind: 'finding', go: () => nav({ page: role === 'admin' ? 'segments' : 'customers' }) },
    { k: 'ai.m.offers', v: offers.length, kind: 'finding', go: () => nav({ page: 'recommendations' }) },
    { k: 'ai.m.pending', v: pending.length, kind: 'calc', go: () => nav({ page: 'recommendations' }) },
  ];

  return (
    <section className="aiw" aria-labelledby="aiw-h" data-tour="ai-insights">
      <div className="aiw-brief">
        <div className="aiw-head">
          <h2 id="aiw-h">{t('ai.title')}</h2>
          <span className="aiw-status" role="status">
            <span className="stage-strip" dir="ltr" aria-hidden><i>01</i><i>02</i><i>03</i></span>
            {running ? t('ai.status.running') : t('ai.status.success')}
            {run && <> · <Num>{t('ai.lastRun', { when: fmt.dateTime(run.finishedAt ?? run.startedAt) })}</Num></>}
          </span>
        </div>
        <p className="aiw-text"><span className="aiw-k">{t('ai.briefing')}</span>
          {role === 'admin'
            ? t('ai.briefingText', { n: fmt.num(an.length), dep: dep.length, chg: chg.length, down: down.length, pending: pending.length })
            : t('ai.briefingEmp', { dep: dep.length, pending: pending.length })}
        </p>
        <div className="aiw-metrics">
          {metrics.map((m) => (
            <button key={m.k} type="button" className="aiw-m" onClick={m.go}>
              <Num className="aiw-mv">{fmt.num(m.v)}</Num>
              <span className="aiw-ml">{t(m.k as StringKey)}</span>
              <span className={cx('aiw-mk', `kind-${m.kind}`)}>{t(`ai.k.${m.kind}` as StringKey)}</span>
            </button>
          ))}
        </div>
        <p className="aiw-sim">{t('ai.sim')}</p>
      </div>

      <div className="aiw-list">
        <div className="row between gap-2 wrap aiw-list-h"><h3 className="small strong">{t('ai.top')}</h3>
          <span className="row gap-2">
            {role === 'admin' && <button className="link small row gap-1" onClick={() => nav({ page: 'pipelines' })}><Workflow size={14} aria-hidden />{t('ai.pipeline')}</button>}
            <button className="link small" onClick={() => nav({ page: 'recommendations' })}>{t('ai.explore')}</button>
          </span>
        </div>
        <ol className="aiw-items">
          {top.map((r) => {
            const f = finding(r);
            const c = customerById[r.customerId];
            return (
              <li key={r.id} className="aiw-item" data-tour={r.customerId === HERO_ID ? 'ai-hero' : undefined}>
                <div className="aiw-item-h">
                  <span className="strong small">{L(c.name)}</span>
                  <span className={`prio-dot p-${r.priority}`}>{t(`prio.${r.priority}` as StringKey)}</span>
                </div>
                <p className="small"><KindTag kind={f.kind} /> {f.text}</p>
                <p className="small muted aiw-ev">{L(r.reasons[0])}</p>
                <div className="row gap-2 wrap aiw-actions">
                  <RecTypeChip type={r.type} />
                  <span className="grow" />
                  <Button size="sm" variant="ghost" onClick={() => nav({ page: 'customers', id: r.customerId })}>{t('ai.profile')}</Button>
                  <Button size="sm" variant="primary" iconEnd={<ArrowRight size={14} className="flip-rtl" />} onClick={() => nav({ page: 'recommendations', id: r.id })}>{t('ai.review')}</Button>
                </div>
              </li>
            );
          })}
          {top.length === 0 && <li className="small muted aiw-item">{t('emp.queueEmpty')}</li>}
        </ol>
      </div>
    </section>
  );
}

/** One-line role introduction shown when entering a workspace (matches the actual permissions). */
export function RoleIntro({ role }: { role: Role }) {
  const { t, fmt } = useI18n();
  const Ic = role === 'admin' ? ShieldCheck : Headset;
  return (
    <div className="role-intro" data-tour="role-intro">
      <span className="role-intro-ic" aria-hidden><Ic size={16} /></span>
      <p className="small"><strong>{t(`role.intro.${role}K` as StringKey)}</strong> — {t(`role.intro.${role}` as StringKey)}
        <span className="muted"> {role === 'admin' ? t('role.intro.adminCan') : t('role.intro.employeeCan', { limit: fmt.sar(PERSONAS.employee.approvalLimitSar) })}</span></p>
    </div>
  );
}

