import { useState } from 'react';
import { ArrowRight, Headset, ShieldCheck, Workflow, X } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { ANCHOR, customerById, D, HERO_ID } from '../store/seed';
import { PERSONAS } from '../store/reference';
import type { Recommendation, Role } from '../store/types';
import { ACTIONABLE } from '../services/engine';
import { cx, Num } from './ui';
import { Hint } from './ui/shadcn/tooltip';

type Kind = 'prediction' | 'finding' | 'calc';

/** Kind label: separates AI findings, predictions and conventional calculated metrics (mentor feedback). */
export function KindTag({ kind, plain }: { kind: Kind; plain?: boolean }) {
  const { t } = useI18n();
  if (plain) return <span className={cx('kind-tag', `kind-${kind}`)}>{t(`ai.k.${kind}` as StringKey)}</span>;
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
  const dep = an.filter((a) => a.forecast.depletionDate && a.forecast.depletionDate < a.forecast.cycleEnd && a.forecast.depletionDate - ANCHOR <= 7 * D); // same rule as portfolio().depSoon
  const chg = an.filter((a) => a.detectedChanges.some((x) => x.type === 'usage_increase' || x.type === 'usage_decrease'));
  const down = an.filter((a) => a.segment === 'downgrade_opportunity');
  const recs = view.recList.filter((r) => set.has(r.customerId) && ACTIONABLE(r.type) && (role === 'admin' || r.assigneeId === me.id));
  const pending = recs.filter((r) => r.status === 'pending' || (role === 'admin' && r.status === 'escalated'));
  const run = state.runs.find((r) => r.status === 'running' || r.status === 'queued') ?? state.runs.find((r) => r.scope === 'batch' && r.status === 'success');
  const running = run && (run.status === 'running' || run.status === 'queued');

  const prio = { high: 0, medium: 1, low: 2 } as const;
  const top = [...pending].sort((a, b) => (a.customerId === HERO_ID ? -1 : b.customerId === HERO_ID ? 1 : 0) || prio[a.priority] - prio[b.priority]
    || (view.analyses[a.customerId].forecast.depletionDate ?? Infinity) - (view.analyses[b.customerId].forecast.depletionDate ?? Infinity)).slice(0, 3);

  const finding = (r: Recommendation): { kind: Kind; text: string } => {
    const a = view.analyses[r.customerId];
    if (a.forecast.depletionDate) { const n = Math.round((a.forecast.depletionDate - ANCHOR) / D); const date = fmt.date(a.forecast.depletionDate); return { kind: 'prediction', text: n <= 0 ? t('ai.f.depletionToday', { date }) : t('ai.f.depletion', { date, n }) }; }
    const up = a.detectedChanges.find((x) => x.type === 'usage_increase');
    if (up) return { kind: 'finding', text: t('ai.f.spike', { pct: up.magnitudePct }) };
    if (a.segment === 'downgrade_opportunity' && a.fitRatio !== null) return { kind: 'finding', text: t('ai.f.down', { pct: Math.round(a.fitRatio * 100) }) };
    if (a.churnIndicators[0]) return { kind: 'finding', text: t('ai.f.churn', { signal: L(a.churnIndicators[0].signal) }) };
    return { kind: 'finding', text: L(a.explanation) };
  };


  return (
    <section className="aiw card" aria-labelledby="aiw-h" data-tour="ai-insights">
      <div className="aiw-head">
        <div className="col gap-1">
          <h2 id="aiw-h" className="aiw-title">{t('ai.title')}</h2>
          <p className="aiw-text">
            {role === 'admin'
              ? t('ai.briefingText', { n: fmt.num(an.length), dep: dep.length, chg: chg.length, down: down.length, pending: pending.length })
              : t('ai.briefingEmp', { dep: dep.length, pending: pending.length })}
          </p>
        </div>
        <span className="aiw-status small muted" role="status">
          {running ? t('ai.status.running') : t('ai.status.success')}
          {run && <> · <Num>{fmt.time(run.finishedAt ?? run.startedAt).slice(0, 5)}</Num></>}
        </span>
      </div>
      <ol className="aiw-items">
        {top.map((r) => {
          const f = finding(r);
          const c = customerById[r.customerId];
          return (
            <li key={r.id} data-tour={r.customerId === HERO_ID ? 'ai-hero' : undefined}>
              <button type="button" className="aiw-item" onClick={() => nav({ page: 'recommendations', id: r.id })}>
                <span className={`prio-dot p-${r.priority}`} aria-label={t(`prio.${r.priority}` as StringKey)} />
                <span className="aiw-name">{L(c.name)}</span>
                <span className="aiw-f"><KindTag kind={f.kind} plain /> {f.text}</span>
                <span className="aiw-go">{t('ai.review')}<ArrowRight size={14} className="flip-rtl" aria-hidden /></span>
              </button>
            </li>
          );
        })}
        {top.length === 0 && <li className="small muted aiw-empty">{t('emp.queueEmpty')}</li>}
      </ol>
      <div className="aiw-foot">
        <span className="small muted">{t('ai.sim')}</span>
        <span className="row gap-3">
          {role === 'admin' && <button className="link small row gap-1" onClick={() => nav({ page: 'pipelines' })}><Workflow size={14} aria-hidden />{t('ai.pipeline')}</button>}
          <button className="link small" onClick={() => nav({ page: 'recommendations' })}>{t('ai.explore')}</button>
        </span>
      </div>
    </section>
  );
}

/** One-line role introduction shown when entering a workspace (matches the actual permissions). */
export function RoleIntro({ role }: { role: Role }) {
  const { t, fmt } = useI18n();
  const key = `telsense.v2.roleIntro.${role}`;
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  if (hidden) return null;
  const Ic = role === 'admin' ? ShieldCheck : Headset;
  const close = () => { try { localStorage.setItem(key, '1'); } catch { /* ignore */ } setHidden(true); };
  return (
    <div className="role-intro" data-tour="role-intro">
      <span className="role-intro-ic" aria-hidden><Ic size={16} /></span>
      <p className="small grow"><strong>{t(`role.intro.${role}K` as StringKey)}</strong> — {t(`role.intro.${role}` as StringKey)}
        <span className="muted"> {role === 'admin' ? t('role.intro.adminCan') : t('role.intro.employeeCan', { limit: fmt.sar(PERSONAS.employee.approvalLimitSar) })}</span></p>
      <button type="button" className="iconbtn" onClick={close} aria-label={t('common.close')}><X size={16} /></button>
    </div>
  );
}
