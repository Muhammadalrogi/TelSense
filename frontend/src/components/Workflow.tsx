import { Check, Circle, CircleDot, Minus } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { ACTIONABLE } from '../services/engine';
import { SEG_META } from './ui/status';
import { cx, Num } from './ui';
import type { Notification, Recommendation } from '../store/types';

type StepState = 'done' | 'current' | 'waiting' | 'skipped';
interface WfStep { key: 'analysis' | 'recommendation' | 'review' | 'notification' | 'outcome'; state: StepState; detail: string }

const ICON = { done: Check, current: CircleDot, waiting: Circle, skipped: Minus } as const;

/** Latest simulated notification created for a recommendation (newest first in state). */
export function notifFor(rec: Recommendation, list: Notification[]) {
  return list.find((n) => n.recommendationId === rec.id);
}

/**
 * Where a recommendation stands in the end-to-end flow (IA §11):
 * analysis → recommendation → employee review → notification → outcome.
 * State is always written out in text, never conveyed by colour alone.
 */
export function useWorkflow(rec: Recommendation): WfStep[] {
  const { t, fmt } = useI18n();
  const { view, state } = useDemo();
  const a = view.analyses[rec.customerId];
  const n = notifFor(rec, state.notifications);
  const reviewed = rec.status !== 'pending' && rec.status !== 'escalated';
  const noContact = reviewed && (rec.status === 'rejected' || rec.status === 'expired' || !ACTIONABLE(rec.type));
  const steps: WfStep[] = [
    { key: 'analysis', state: 'done', detail: t('wf.d.segment', { seg: SEG_META[a.segment].letter, pct: fmt.pct(a.confidence) }) },
    { key: 'recommendation', state: 'done', detail: t(`rec.${rec.type}` as StringKey) },
    {
      key: 'review', state: reviewed ? 'done' : 'current',
      detail: rec.status === 'pending' ? t('wf.d.awaiting') : rec.status === 'escalated' ? t('wf.d.awaitingAdmin') : t(`rs.${rec.status}` as StringKey),
    },
  ];
  if (!reviewed) {
    steps.push({ key: 'notification', state: 'waiting', detail: t('wf.s.waiting') }, { key: 'outcome', state: 'waiting', detail: t('wf.s.waiting') });
  } else if (noContact) {
    steps.push({ key: 'notification', state: 'skipped', detail: t('wf.d.noContact') }, { key: 'outcome', state: 'done', detail: !ACTIONABLE(rec.type) ? t('rec.no_action') : t(`rs.${rec.status}` as StringKey) });
  } else if (!n) {
    steps.push({ key: 'notification', state: 'current', detail: t('ns.pending') }, { key: 'outcome', state: 'waiting', detail: t('wf.s.waiting') });
  } else {
    const final = n.status === 'accepted' || n.status === 'rejected' || n.status === 'expired';
    const out = n.status === 'sent' || n.status === 'delivered';
    steps.push(
      { key: 'notification', state: n.status === 'scheduled' || n.status === 'pending' || n.status === 'approved' ? 'current' : 'done', detail: n.status === 'scheduled' && n.scheduledFor ? `${t('ns.scheduled')} · ${fmt.dateTime(n.scheduledFor)}` : t(`ns.${n.status}` as StringKey) },
      { key: 'outcome', state: final ? 'done' : out ? 'current' : 'waiting', detail: final ? t(`ns.${n.status}` as StringKey) : out ? t('wf.d.awaitingReply') : t('wf.s.waiting') },
    );
  }
  return steps;
}

export function WorkflowTracker({ rec, className }: { rec: Recommendation; className?: string }) {
  const { t } = useI18n();
  const steps = useWorkflow(rec);
  return (
    <nav className={cx('wf', className)} aria-label={t('wf.title')}>
      <ol className="wf-steps">
        {steps.map((s, i) => {
          const Ic = ICON[s.state];
          return (
            <li key={s.key} className={cx('wf-step', `wf-${s.state}`)} aria-current={s.state === 'current' ? 'step' : undefined}>
              <span className="wf-ic" aria-hidden><Ic size={14} strokeWidth={2.5} /></span>
              <span className="wf-txt">
                <span className="wf-label"><Num className="wf-n">{i + 1}</Num> {t(`wf.${s.key}` as StringKey)}</span>
                <span className="wf-detail">{s.detail}<span className="sr-only"> — {t(`wf.s.${s.state}` as StringKey)}</span></span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
