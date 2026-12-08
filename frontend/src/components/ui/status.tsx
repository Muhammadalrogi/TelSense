import {
  ArrowDownRight, ArrowUpRight, BadgeCheck, Ban, Check, CircleDashed, Clock, Gamepad2, Gift, Globe, Hourglass, Layers, Loader, Minus, Percent, Plane,
  PencilLine, Plus, ShieldCheck, SkipForward, Ticket, Swords, TriangleAlert, X, CircleAlert, Info, ArrowUpFromLine, CircleOff, MailCheck, Send, CalendarClock,
} from 'lucide-react';
import tokens from '../../design/tokens.json';
import { useI18n, type StringKey } from '../../i18n';
import { BRAND_ICONS } from '../../assets/brandIcons';
import { HOST_NAMES, PROVIDERS } from '../../store/reference';
import { useDemo } from '../../store/demo';
import type {
  AlertSeverity, AlertStatus, NotificationStatus, Provider, RecommendationStatus, RecommendationType, RunStatus, SegmentCode, Sentiment,
} from '../../store/types';
import { cx, Num } from './index';

type M = { tone?: string; label: { ar: string; en: string } };
const map = tokens.mapping as unknown as Record<string, Record<string, M>>;

const AI_ICON: Record<RunStatus, typeof Check> = { queued: Clock, running: Loader, success: Check, failed: X, skipped: SkipForward };
export function AiChip({ status, compact }: { status: RunStatus; compact?: boolean }) {
  const { lang } = useI18n();
  const m = map['ai-run-status'][status];
  const Ic = AI_ICON[status];
  return (
    <span className={cx('aichip', `tone-${m.tone}`, status === 'skipped' && 'is-skipped', compact && 'is-compact')}>
      <span className="aichip-sq" aria-hidden><Ic size={10} strokeWidth={3} className={status === 'running' ? 'spin' : ''} /></span>
      {!compact && m.label[lang]}
    </span>
  );
}
/** Stage number — 01–03 are AI analysis stages, 04 is the operational delivery stage (drawn outlined to tell them apart). */
export function StageBadge({ n }: { n: 1 | 2 | 3 | 4 }) { return <span className={cx('stage-badge', n === 4 && 'stage-badge-ops')} dir="ltr">{`0${n}`}</span>; }
export function RunStrip({ statuses }: { statuses: RunStatus[] }) {
  return (
    <span className="runstrip" dir="ltr">
      {statuses.map((s, i) => <i key={i} className={cx(`tone-${map['ai-run-status'][s].tone}`, s === 'skipped' && 'is-skipped', s === 'running' && 'is-running')} title={`0${i + 1}`}><Num>{i + 1}</Num></i>)}
    </span>
  );
}

/* ---------- Segments: colour + letter + icon (never colour alone) ---------- */
export const SEG_META: Record<SegmentCode, { letter: string; series: number; tone: string; icon: typeof Check }> = {
  upgrade_required: { letter: 'A', series: 2, tone: 'warning', icon: ArrowUpRight },
  optimal_plan: { letter: 'B', series: 1, tone: 'success', icon: Check },
  downgrade_opportunity: { letter: 'C', series: 3, tone: 'info', icon: ArrowDownRight },
  insufficient_data: { letter: '?', series: 6, tone: 'neutral', icon: CircleDashed },
};
export const segColor = (s: SegmentCode) => `var(--ts-chart-series-${SEG_META[s].series})`;
export function SegmentBadge({ seg, size = 'md', short }: { seg: SegmentCode; size?: 'sm' | 'md'; short?: boolean }) {
  const { t } = useI18n();
  const m = SEG_META[seg];
  return (
    <span className={cx('segb', `segb-${seg}`, size === 'sm' && 'segb-sm')} title={t(`seg.${seg}.def` as StringKey)}>
      <b aria-hidden style={{ background: segColor(seg) }}>{m.letter}</b>
      {short ? t(`seg.${seg}.short` as StringKey) : t(`seg.${seg}` as StringKey)}
    </span>
  );
}

const REC_ICON: Record<RecommendationType, typeof Check> = {
  upgrade_plan: ArrowUpFromLine, downgrade_plan: ArrowDownRight, keep_plan: ShieldCheck, discount_current_plan: Percent, temporary_promotion: Ticket,
  extra_data: Plus, personalized_addon: Layers, roaming_benefit: Plane, service_benefit: Gift, competitive_match: Swords, no_action: Minus,
};
export function RecTypeChip({ type }: { type: RecommendationType }) {
  const { t } = useI18n();
  const Ic = REC_ICON[type];
  return <span className={cx('rtype', `rtype-${type}`)}><Ic size={14} aria-hidden />{t(`rec.${type}` as StringKey)}</span>;
}
export const RecIcon = ({ type, size = 16 }: { type: RecommendationType; size?: number }) => { const Ic = REC_ICON[type]; return <Ic size={size} aria-hidden />; };

const RS_ICON: Record<RecommendationStatus, typeof Check> = { pending: Hourglass, approved: BadgeCheck, modified: PencilLine, escalated: ArrowUpRight, rejected: Ban, expired: CircleOff };
const RS_TONE: Record<RecommendationStatus, string> = { pending: 'warning', approved: 'success', modified: 'info', escalated: 'brand', rejected: 'error', expired: 'neutral' };
export function RecStatus({ status }: { status: RecommendationStatus }) {
  const { t } = useI18n();
  const Ic = RS_ICON[status];
  return <span className={cx('stamp', `tone-${RS_TONE[status]}`)}><Ic size={14} aria-hidden />{t(`rs.${status}` as StringKey)}</span>;
}

const SEV_ICON: Record<AlertSeverity, typeof Check> = { high: TriangleAlert, medium: CircleAlert, low: Info };
const SEV_TONE: Record<AlertSeverity, string> = { high: 'error', medium: 'warning', low: 'info' };
export function SeverityPill({ sev }: { sev: AlertSeverity }) {
  const { t } = useI18n();
  const Ic = SEV_ICON[sev];
  return <span className={cx('sev', `tone-${SEV_TONE[sev]}`)}><Ic size={13} aria-hidden />{t(`sev.${sev}` as StringKey)}</span>;
}
const AS_TONE: Record<AlertStatus, string> = { open: 'warning', in_review: 'brand', actioned: 'success', dismissed: 'neutral', expired: 'neutral' };
export function AlertStatusPill({ status }: { status: AlertStatus }) {
  const { t } = useI18n();
  return <span className={cx('pill', `tone-${AS_TONE[status]}`)}><i aria-hidden />{t(`as.${status}` as StringKey)}</span>;
}
const NS_TONE: Record<NotificationStatus, string> = { pending: 'neutral', approved: 'neutral', scheduled: 'brand', sent: 'info', delivered: 'info', failed: 'error', accepted: 'success', rejected: 'error', expired: 'neutral' };
const NS_ICON: Partial<Record<NotificationStatus, typeof Check>> = { approved: Hourglass, scheduled: CalendarClock, sent: Send, delivered: MailCheck, failed: CircleAlert, accepted: BadgeCheck, rejected: Ban };
export function NotifStatusPill({ status }: { status: NotificationStatus }) {
  const { t } = useI18n();
  const Ic = NS_ICON[status];
  return <span className={cx('pill', `tone-${NS_TONE[status]}`)}>{Ic ? <Ic size={12} aria-hidden /> : <i aria-hidden />}{t(`ns.${status}` as StringKey)}</span>;
}
const SENT_TONE: Record<Sentiment, string> = { negative: 'error', neutral: 'neutral', positive: 'success' };
export function SentimentTag({ s }: { s: Sentiment }) {
  const { t } = useI18n();
  return <span className={cx('sdot', `tone-${SENT_TONE[s]}`)}><i aria-hidden />{t(`sent.${s}` as StringKey)}</span>;
}
export function RiskTag({ risk }: { risk: 'high' | 'medium' | 'low' }) {
  const { t } = useI18n();
  return <span className={cx('sdot', `tone-${risk === 'high' ? 'error' : risk === 'medium' ? 'warning' : 'success'}`)}><i aria-hidden />{t(`risk.${risk}` as StringKey)}</span>;
}

/* ---------- Providers: monogram marks + name (official logos are trademarks; no licence to embed them, so a neutral text mark is used) ---------- */
const PROV_MONO: Record<Provider, string> = { self: '', stc: 'stc', mobily: 'M', zain: 'Z', mvno_other: 'MV' };
export function ProviderBadge({ p, size = 'md' }: { p: Provider; size?: 'sm' | 'md' }) {
  const { L } = useI18n();
  const { state } = useDemo();
  const label = p === 'self' ? L(HOST_NAMES[state.hostOperator]) : L(PROVIDERS[p].name);
  const mono = p === 'self' ? (state.hostOperator === 'generic' ? '' : PROV_MONO[state.hostOperator as Provider]) : PROV_MONO[p];
  return (
    <span className={cx('prov', `prov-${p}`, size === 'sm' && 'prov-sm')}>
      <span className="prov-mark" aria-hidden title={label}>{mono || <i />}</span>{label}
    </span>
  );
}

/* ---------- Applications ---------- */
export function AppIcon({ appKey, size = 28 }: { appKey: string; size?: number }) {
  const b = BRAND_ICONS[appKey];
  if (b) {
    const dark = b.hex === '#000000';
    const snap = appKey === 'snapchat'; // brand yellow needs a filled tile to stay visible
    return (
      <span className={cx('appic', dark && 'appic-mono')} style={{ inlineSize: size, blockSize: size, ...(snap ? { background: b.hex, borderColor: b.hex } : {}) }} aria-hidden>
        <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6}><path d={b.path} fill={dark ? 'currentColor' : snap ? '#000000' : b.hex} /></svg>
      </span>
    );
  }
  const Ic = appKey === 'gaming' ? Gamepad2 : appKey === 'browsing' ? Globe : Layers;
  return <span className="appic appic-generic" style={{ inlineSize: size, blockSize: size }} aria-hidden><Ic size={size * 0.55} /></span>;
}
