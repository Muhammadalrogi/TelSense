import {
  BadgeCheck, Ban, Check, Clock, Globe, Hourglass, Lightbulb, Loader, MessageSquare, MessageSquareWarning, PencilLine,
  Phone, SkipForward, Star, X, ClipboardList, FileUp, Sparkles,
} from 'lucide-react';
import tokens from '../../design/tokens.json';
import { useI18n } from '../../i18n';
import type { CustomerStatus, PlanStatus, Priority, RunStatus, Sentiment, Source, TaskStatus, TicketStatus, TicketType } from '../../store/types';
import { cx, Num } from './index';

/** Status mappings come straight from tokens.json (single source of truth). */
type M = { tone?: string; icon?: string; glyph?: string; bars?: number; chartSeries?: number; label: { ar: string; en: string } };
const map = tokens.mapping as unknown as Record<string, Record<string, M>>;
export const mapping = (family: string, key: string): M => map[family][key];

export function useMapLabel() {
  const { lang } = useI18n();
  return (family: string, key: string) => map[family]?.[key]?.label[lang] ?? key;
}

export function TicketStatusPill({ status }: { status: TicketStatus }) {
  const { lang } = useI18n();
  const m = mapping('ticket-status', status);
  return <span className={cx('pill', `tone-${m.tone}`)}><i aria-hidden />{m.label[lang]}</span>;
}
export function CustomerStatusPill({ status }: { status: CustomerStatus }) {
  const { lang } = useI18n();
  const m = mapping('customer-ticket-status', status);
  return <span className={cx('pill pill-lg', `tone-${m.tone}`)}><i aria-hidden />{m.label[lang]}</span>;
}

const AI_ICON: Record<RunStatus, typeof Check> = { queued: Clock, running: Loader, success: Check, failed: X, skipped: SkipForward };
export function AiChip({ status, compact }: { status: RunStatus; compact?: boolean }) {
  const { lang } = useI18n();
  const m = mapping('ai-run-status', status);
  const Ic = AI_ICON[status];
  return (
    <span className={cx('aichip', `tone-${m.tone}`, status === 'skipped' && 'is-skipped', compact && 'is-compact')}>
      <span className="aichip-sq" aria-hidden><Ic size={10} strokeWidth={3} className={status === 'running' ? 'spin' : ''} /></span>
      {!compact && m.label[lang]}
    </span>
  );
}

export function TaskGlyph({ status, showLabel = true }: { status: TaskStatus; showLabel?: boolean }) {
  const { lang } = useI18n();
  const m = mapping('task-status', status);
  return (
    <span className={cx('taskst', `tone-${m.tone}`)} title={m.label[lang]}>
      <span className={cx('glyph', `g-${status}`)} aria-hidden>{status === 'done' && <Check size={10} strokeWidth={3} />}</span>
      {showLabel && m.label[lang]}
    </span>
  );
}

const PLAN_ICON: Record<PlanStatus, typeof Check> = { pending: Hourglass, approved: BadgeCheck, modified: PencilLine, rejected: Ban };
export function PlanStamp({ status }: { status: PlanStatus }) {
  const { lang } = useI18n();
  const m = mapping('plan-approval-status', status);
  const Ic = PLAN_ICON[status];
  return <span className={cx('stamp', `tone-${m.tone}`)}><Ic size={14} aria-hidden />{m.label[lang]}</span>;
}

export function PriorityBars({ priority, showLabel = true }: { priority: Priority; showLabel?: boolean }) {
  const { lang } = useI18n();
  const m = mapping('priority', priority);
  return (
    <span className={cx('prio', `tone-${m.tone}`)} title={m.label[lang]}>
      <span className="bars" dir="ltr" aria-hidden>{[1, 2, 3, 4].map((i) => <i key={i} className={i <= (m.bars ?? 0) ? 'on' : ''} />)}</span>
      {showLabel ? m.label[lang] : <span className="sr-only">{m.label[lang]}</span>}
    </span>
  );
}

const TYPE_ICON: Record<TicketType, typeof Check> = { complaint: MessageSquareWarning, suggestion: Lightbulb, general: MessageSquare };
export function TypeTag({ type }: { type: TicketType }) {
  const { lang } = useI18n();
  const m = mapping('ticket-type', type);
  const Ic = TYPE_ICON[type];
  return <span className="ttype"><i style={{ background: `var(--ts-chart-series-${m.chartSeries})` }} aria-hidden /><Ic size={14} aria-hidden />{m.label[lang]}</span>;
}
export const typeColor = (type: TicketType) => `var(--ts-chart-series-${mapping('ticket-type', type).chartSeries})`;

const SRC_ICON: Record<Source, typeof Check> = { customer_portal: Globe, external_platforms: Star, calls: Phone, surveys: ClipboardList, manual_import: FileUp };
export function SourceLabel({ source }: { source: Source }) {
  const { lang } = useI18n();
  const m = mapping('ticket-source', source);
  const Ic = SRC_ICON[source];
  return <span className="src"><Ic size={14} aria-hidden />{m.label[lang]}</span>;
}
export const SourceIcon = ({ source, size = 18 }: { source: Source; size?: number }) => { const Ic = SRC_ICON[source]; return <Ic size={size} aria-hidden />; };

export function SentimentTag({ s }: { s: Sentiment }) {
  const { lang } = useI18n();
  const m = mapping('sentiment', s);
  return <span className={cx('sdot', `tone-${m.tone}`)}><i aria-hidden />{m.label[lang]}</span>;
}

export function StageBadge({ stage }: { stage: 's1' | 's2' | 's3' }) {
  return <span className="stage-badge" dir="ltr">{stage.toUpperCase()}</span>;
}
export function CostTier({ tier }: { tier: number }) {
  return <span className="tier" dir="ltr" aria-label={`cost tier ${tier}`}>{[1, 2, 3].map((i) => <b key={i} className={i <= tier ? 'on' : ''}>$</b>)}</span>;
}
/** RunStageStrip — three LTR squares tinted by each stage status */
export function RunStrip({ statuses }: { statuses: RunStatus[] }) {
  return (
    <span className="runstrip" dir="ltr">
      {statuses.map((s, i) => <i key={i} className={cx(`tone-${mapping('ai-run-status', s).tone}`, s === 'skipped' && 'is-skipped', s === 'running' && 'is-running')} title={`S${i + 1}`}><Num>{i + 1}</Num></i>)}
    </span>
  );
}
export { Sparkles };
