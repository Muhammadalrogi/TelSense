import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Ban, Eye, RotateCw, Send, X } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById } from '../store/seed';
import type { AlertSeverity, AlertStatus, AlertType, Notification, NotificationStatus } from '../store/types';
import { Button, Card, cx, EmptyState, IconButton, Num, PageHeader, Select, useToast } from '../components/ui';
import { Dialog, DialogContent } from '../components/ui/shadcn/dialog';
import { AlertStatusPill, NotifStatusPill, SeverityPill } from '../components/ui/status';
import { NotificationPreview } from '../components/Widgets';
import { CustomerCell, Pager, Prov, useScope } from './common';

const PAGE = 14;

export function Alerts() {
  const { t } = useI18n();
  const { state, nav } = useDemo();
  // customer messages moved to Smart Recommendations → Delivery log; keep old deep links working
  useEffect(() => { if (state.route.tab === 'notifications') nav({ page: 'recommendations', tab: 'log' }); }, [state.route.tab]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stack">
      <PageHeader title={t('nav.alerts')} subtitle={t('al.subNew')}
        actions={<Button variant="ghost" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'recommendations', tab: 'log' })}>{t('sr.tab.log')}</Button>} />
      <AlertsTab />
    </div>
  );
}

function Lifecycle({ steps, label }: { steps: { k: string; label: string }[]; label: string }) {
  return (
    <ol className="lifecycle" aria-label={label}>
      {steps.map((s, i) => <li key={s.k}><span className="lc-dot" aria-hidden><Num>{i + 1}</Num></span>{s.label}</li>)}
    </ol>
  );
}

function AlertsTab() {
  const { t, L, fmt } = useI18n();
  const { view, dispatch, nav } = useDemo();
  const scope = useScope();
  const set = new Set(scope);
  const [sev, setSev] = useState<AlertSeverity | 'all'>('all');
  const [type, setType] = useState<AlertType | 'all'>('all');
  const [status, setStatus] = useState<'active' | AlertStatus | 'all'>('active');
  const [page, setPage] = useState(0);
  const all = view.alertList.filter((a) => set.has(a.customerId));
  const rows = useMemo(() => all.filter((a) => (sev === 'all' || a.severity === sev) && (type === 'all' || a.type === type) && (status === 'all' || (status === 'active' ? a.status === 'open' || a.status === 'in_review' : a.status === status)))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]) || b.createdAt - a.createdAt), [all, sev, type, status]);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const counts = (s: AlertSeverity) => all.filter((a) => a.severity === s && (a.status === 'open' || a.status === 'in_review')).length;
  return (
    <>
      <div className="sev-strip">
        {(['high', 'medium', 'low'] as AlertSeverity[]).map((s) => (
          <button key={s} className={cx('sev-card', sev === s && 'on')} onClick={() => { setSev(sev === s ? 'all' : s); setPage(0); }} aria-pressed={sev === s}>
            <SeverityPill sev={s} /><Num className="sev-n">{counts(s)}</Num><span className="small muted">{t('al.active')}</span>
          </button>
        ))}
        <div className="card lc-card"><span className="overline">{t('al.lifecycle')}</span><Lifecycle label={t('al.lifecycle')} steps={(['open', 'in_review', 'actioned'] as AlertStatus[]).map((k) => ({ k, label: t(`as.${k}` as StringKey) }))} /><span className="small muted">{t('al.lifecycleAlt')}</span></div>
      </div>
      <Card pad={false} tour="alerts-table">
        <div className="filterbar">
          <Select sizeSm value={type} onChange={(e) => { setType(e.target.value as AlertType); setPage(0); }} aria-label={t('al.type')}>
            <option value="all">{t('al.allTypes')}</option>{[...new Set(all.map((a) => a.type))].map((x) => <option key={x} value={x}>{t(`at.${x}` as StringKey)}</option>)}
          </Select>
          <Select sizeSm value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(0); }} aria-label={t('common.status')}>
            <option value="active">{t('al.activeOnly')}</option><option value="all">{t('common.all')}</option>
            {(['open', 'in_review', 'actioned', 'dismissed'] as AlertStatus[]).map((x) => <option key={x} value={x}>{t(`as.${x}` as StringKey)}</option>)}
          </Select>
          <span className="end"><Prov kind="proposed" /></span>
        </div>
        {shown.length === 0 ? <EmptyState variant="no-results" title={t('common.noResults')} body={t('common.noResultsBody')} /> : (
          <div className="table-wrap"><table className="table rt">
            <thead><tr><th>{t('al.severity')}</th><th>{t('al.type')}</th><th>{t('common.customer')}</th><th>{t('al.reason')}</th><th>{t('al.created')}</th><th>{t('common.status')}</th><th className="t-end">{t('common.actions')}</th></tr></thead>
            <tbody>{shown.map((a) => (
              <tr key={a.id}>
                <td data-label={t('al.severity')}><SeverityPill sev={a.severity} /></td>
                <td data-label={t('al.type')}><span className="strong small">{t(`at.${a.type}` as StringKey)}</span></td>
                <td data-label={t('common.customer')}><button className="linkish" onClick={() => nav({ page: 'customers', id: a.customerId })}><CustomerCell id={a.customerId} /></button></td>
                <td data-label={t('al.reason')} className="small">{L(a.reason)}{a.evidence.length > 0 && <div className="cell-sub">{a.evidence.slice(0, 2).map((e) => `${t(`ev.${e.metric}` as StringKey)} ${e.value}${e.unit && e.unit !== '%' ? ` ${e.unit}` : e.unit}`).join(' · ')}</div>}</td>
                <td data-label={t('al.created')}><Num>{fmt.rel(a.createdAt)}</Num></td>
                <td data-label={t('common.status')}><AlertStatusPill status={a.status} /></td>
                <td className="t-end">
                  <span className="row gap-1" style={{ justifyContent: 'flex-end' }}>
                    <Button size="sm" onClick={() => nav({ page: 'customers', id: a.customerId })}>{t('al.review')}</Button>
                    {a.status === 'open' && <IconButton size="sm" label={t('al.markReview')} onClick={() => dispatch({ type: 'ALERT_STATUS', id: a.id, status: 'in_review', now: Date.now() })}><Eye size={15} /></IconButton>}
                    {(a.status === 'open' || a.status === 'in_review') && <IconButton size="sm" label={t('al.dismiss')} onClick={() => dispatch({ type: 'ALERT_STATUS', id: a.id, status: 'dismissed', now: Date.now() })}><X size={15} /></IconButton>}
                  </span>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Pager page={page} pages={Math.ceil(rows.length / PAGE)} onPage={setPage} total={rows.length} />
      </Card>
    </>
  );
}

/** Delivery log of customer messages (Stage 04). Rendered inside Smart Recommendations. */
export function NotificationsTab({ embedded }: { embedded?: boolean }) {
  const { t, L, fmt } = useI18n();
  const { state, dispatch, nav } = useDemo();
  const toast = useToast();
  const scope = useScope();
  const set = new Set(scope);
  const [st, setSt] = useState<NotificationStatus | 'all'>('all');
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<Notification | null>(null);
  const all = state.notifications.filter((n) => set.has(n.customerId));
  const rows = all.filter((n) => st === 'all' || n.status === st);
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const upcoming = all.filter((n) => n.status === 'scheduled').sort((a, b) => (a.scheduledFor ?? 0) - (b.scheduledFor ?? 0)).slice(0, 5);
  const statuses: NotificationStatus[] = ['approved', 'scheduled', 'sent', 'delivered', 'failed', 'accepted', 'rejected', 'expired'];
  return (
    <>
      <div className={cx('grid g-12', embedded && 'sr-log-top')}>
        <Card className="span-8" title={t('nt.lifecycle')} actions={<Prov kind="simulated" />}>
          <Lifecycle label={t('nt.lifecycle')} steps={(['approved', 'scheduled', 'sent', 'delivered', 'accepted'] as NotificationStatus[]).map((k) => ({ k, label: t(`ns.${k}` as StringKey) }))} />
          <p className="small muted" style={{ marginBlockStart: 10 }}>{t('nt.simNote')}</p>
        </Card>
        <Card className="span-4" title={t('nt.upcoming')} pad={false}>
          {upcoming.length === 0 ? <p className="small muted" style={{ padding: '0 20px 16px' }}>{t('nt.noUpcoming')}</p> : (
            <div className="list">{upcoming.map((n) => (
              <div key={n.id} className="li"><span className="col grow" style={{ alignItems: 'flex-start' }}><span className="small strong">{L(customerById[n.customerId].name)}</span><span className="small muted">{t(`ch.${n.channel}` as StringKey)} · <Num>{fmt.dateTime(n.scheduledFor ?? 0)}</Num></span></span>
                <Button size="sm" iconStart={<Send size={14} />} onClick={() => { dispatch({ type: 'SEND_NOW', notifId: n.id, now: Date.now() }); toast({ tone: 'success', title: t('dec.toast.sent') }); }}>{t('nt.sendNow')}</Button></div>
            ))}</div>
          )}
        </Card>
      </div>
      <Card pad={false} tour="notif-history">
        <div className="filterbar">
          <Select sizeSm value={st} onChange={(e) => { setSt(e.target.value as NotificationStatus); setPage(0); }} aria-label={t('common.status')}>
            <option value="all">{t('common.all')}</option>{statuses.map((x) => <option key={x} value={x}>{t(`ns.${x}` as StringKey)}</option>)}
          </Select>
          <span className="small muted end">{t('nt.count', { n: rows.length })}</span>
        </div>
        <div className="table-wrap"><table className="table compact rt">
          <thead><tr><th>{t('nt.id')}</th><th>{t('common.customer')}</th><th>{t('nt.channel')}</th><th>{t('nt.trigger')}</th><th>{t('nt.when')}</th><th>{t('common.status')}</th><th className="t-end">{t('common.actions')}</th></tr></thead>
          <tbody>{shown.map((n) => (
            <tr key={n.id}>
              <td data-label={t('nt.id')}><Num className="mono">{n.id}</Num></td>
              <td data-label={t('common.customer')}><button className="linkish" onClick={() => nav({ page: 'customers', id: n.customerId })}><CustomerCell id={n.customerId} /></button></td>
              <td data-label={t('nt.channel')}>{t(`ch.${n.channel}` as StringKey)}</td>
              <td data-label={t('nt.trigger')} className="small">{t(`trig.${n.trigger}` as StringKey)}</td>
              <td data-label={t('nt.when')}><Num>{fmt.dateTime(n.sentAt ?? n.scheduledFor ?? n.createdAt)}</Num></td>
              <td data-label={t('common.status')}><NotifStatusPill status={n.status} /></td>
              <td className="t-end">
                <span className="row gap-1" style={{ justifyContent: 'flex-end' }}>
                  <IconButton size="sm" label={t('dec.preview')} onClick={() => setPreview(n)}><Eye size={15} /></IconButton>
                  {n.status === 'scheduled' && <IconButton size="sm" label={t('nt.sendNow')} onClick={() => dispatch({ type: 'SEND_NOW', notifId: n.id, now: Date.now() })}><Send size={15} /></IconButton>}
                  {n.status === 'failed' && <IconButton size="sm" label={t('sr.retry')} onClick={() => { dispatch({ type: 'RETRY', notifId: n.id, now: Date.now() }); toast({ tone: 'info', title: t('activity.notif_retried', { name: '' }) }); }}><RotateCw size={15} /></IconButton>}
                  {n.recommendationId && <IconButton size="sm" label={t('sr.open')} onClick={() => nav({ page: 'recommendations', id: n.recommendationId })}><ArrowRight size={15} className="flip-rtl" /></IconButton>}
                  {n.status === 'delivered' && <>
                    <IconButton size="sm" label={t('nt.simAccept')} onClick={() => dispatch({ type: 'RESPOND', notifId: n.id, response: 'accepted', now: Date.now() })}><BadgeCheck size={15} /></IconButton>
                    <IconButton size="sm" label={t('nt.simDecline')} onClick={() => dispatch({ type: 'RESPOND', notifId: n.id, response: 'rejected', now: Date.now() })}><Ban size={15} /></IconButton>
                  </>}
                </span>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
        <Pager page={page} pages={Math.ceil(rows.length / PAGE)} onPage={setPage} total={rows.length} />
      </Card>
      <Dialog open={!!preview} onOpenChange={(o) => { if (!o) setPreview(null); }}>
        <DialogContent title={t('dec.previewTitle')} description={preview ? `${L(customerById[preview.customerId].name)} · ${t(`ch.${preview.channel}` as StringKey)} · ${t(`ns.${preview.status}` as StringKey)}` : undefined} size="sm">
          {preview && <div className="center row"><NotificationPreview channel={preview.channel === 'app_push' ? 'app_push' : 'sms'} message={preview.message} lang={preview.language} /></div>}
        </DialogContent>
      </Dialog>
    </>
  );
}
