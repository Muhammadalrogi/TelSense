import { type ReactNode } from 'react';
import {
  ArrowDown, ArrowUp, BadgeCheck, Ban, Bell, CalendarClock, CircleCheck, Database, Info, MailCheck, Minus, PencilLine, Play, Send, Settings2, ArrowUpRight, SignalHigh, Wifi, BatteryFull, MessageSquare,
  Undo2, TriangleAlert, RotateCw, Workflow,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import type { Activity, Lang, NotificationChannel } from '../store/types';
import { customerById } from '../store/seed';
import { cx, Num } from './ui';

export function Kpi({ label, value, unit, delta, polarity = 'neutral', foot, est, tour }: {
  label: string; value: ReactNode; unit?: string; delta?: number; polarity?: 'higher' | 'lower' | 'neutral'; foot?: ReactNode; sim?: boolean; est?: boolean; tour?: string;
}) {
  const { fmt, t } = useI18n();
  let tone = 'neutral';
  if (delta !== undefined && Math.abs(delta) >= 0.005 && polarity !== 'neutral') tone = (polarity === 'higher' ? delta > 0 : delta < 0) ? 'success' : 'error';
  const Arrow = delta === undefined || Math.abs(delta) < 0.005 ? Minus : delta > 0 ? ArrowUp : ArrowDown;
  return (
    <div className="kpi" data-tour={tour}>
      <span className="kpi-l">{label}{est && <span className="tag tag-sim" title={t('est.tooltip')}>{t('est.short')}</span>}</span>
      <span className="kpi-v"><Num>{value as string}</Num>{unit && <small>{unit}</small>}</span>
      <span className="kpi-f">
        {delta !== undefined && <span className={cx('delta', `tone-${tone}`)} title={t('kpi.vsPrev')}><Arrow size={12} aria-hidden /><Num>{fmt.pct(Math.abs(delta))}</Num></span>}
        {foot}
      </span>
    </div>
  );
}

const ACT_ICON: Record<Activity['kind'], typeof Info> = {
  rec_approved: BadgeCheck, rec_modified: PencilLine, rec_rejected: Ban, rec_escalated: ArrowUpRight, notif_prepared: PencilLine, notif_scheduled: CalendarClock, notif_sent: Send, notif_delivered: MailCheck, notif_failed: TriangleAlert, notif_retried: RotateCw,
  notif_accepted: CircleCheck, notif_declined: Ban, rec_undone: Undo2, alert_status: Bell, run_started: Play, run_completed: Workflow, source_synced: Database, policy_changed: Settings2,
};
const ACT_TONE: Partial<Record<Activity['kind'], string>> = { rec_approved: 'success', notif_accepted: 'success', rec_rejected: 'error', notif_declined: 'error', rec_escalated: 'brand', run_completed: 'brand', rec_modified: 'info', notif_failed: 'error' };

export function ActivityFeed({ items, limit = 7, empty }: { items: Activity[]; limit?: number; empty?: string }) {
  const { t, fmt, L } = useI18n();
  if (!items.length) return <p className="small muted" style={{ padding: '4px 20px 12px' }}>{empty ?? t('activity.empty')}</p>;
  return (
    <ul className="timeline" style={{ padding: '0 20px' }}>
      {items.slice(0, limit).map((a) => {
        const Ic = ACT_ICON[a.kind];
        const p: Record<string, string | number> = { ...a.params };
        if (typeof p.customer === 'string' && customerById[p.customer]) p.name = L(customerById[p.customer].name);
        if (typeof p.status === 'string') p.status = t(`as.${p.status}` as StringKey);
        if (typeof p.source === 'string') p.source = t(`src.${p.source}` as StringKey);
        return (
          <li key={a.id}>
            <span className={cx('tl-dot', `tone-${ACT_TONE[a.kind] ?? 'neutral'}`)}><Ic size={12} aria-hidden /></span>
            <div className="tl-b"><div>{t(`activity.${a.kind}` as StringKey, p)}</div><div className="small muted">{fmt.rel(a.at)}</div></div>
          </li>
        );
      })}
    </ul>
  );
}

export function InfoNote({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'warning' }) {
  return <div className={cx('note', `note-${tone}`)}><Info size={15} aria-hidden /><div>{children}</div></div>;
}

/** Realistic phone preview of a simulated SMS / push notification. Nothing is actually sent. */
export function NotificationPreview({ channel, message, lang, when }: { channel: NotificationChannel; message: string; lang: Lang; when?: string }) {
  const { t } = useI18n();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const sender = lang === 'ar' ? 'شركة الاتصالات' : 'Your operator';
  return (
    <div className="phone" aria-label={t('notif.previewLabel')}>
      <div className="phone-notch" aria-hidden />
      <div className="phone-status" dir="ltr" aria-hidden><Num>{when ?? '10:00'}</Num><span className="row gap-1"><SignalHigh size={12} /><Wifi size={12} /><BatteryFull size={14} /></span></div>
      {channel === 'sms' ? (
        <div className="phone-sms" dir={dir} lang={lang}>
          <div className="phone-sms-h"><span className="phone-av" aria-hidden><MessageSquare size={14} /></span><strong>{sender}</strong></div>
          <div className="bubble">{message}</div>
          <span className="phone-meta">{lang === 'ar' ? 'رسالة نصية · محاكاة' : 'Text message · simulated'}</span>
        </div>
      ) : (
        <div className="phone-push" dir={dir} lang={lang}>
          <div className="push-card">
            <div className="push-h"><span className="push-app" aria-hidden><Bell size={12} /></span><strong>{lang === 'ar' ? 'تطبيق المشغل' : 'Operator app'}</strong><span className="end">{lang === 'ar' ? 'الآن' : 'now'}</span></div>
            <div className="push-b">{message}</div>
          </div>
          <span className="phone-meta">{lang === 'ar' ? 'إشعار تطبيق · محاكاة' : 'App push · simulated'}</span>
        </div>
      )}
    </div>
  );
}
