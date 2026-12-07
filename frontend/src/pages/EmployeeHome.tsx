import { ArrowRight } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { customerById, HERO_ID } from '../store/seed';
import { PERSONAS, regionById } from '../store/reference';
import { Button, Card, Num, PageHeader } from '../components/ui';
import { NotifStatusPill, RecTypeChip, SegmentBadge, SeverityPill } from '../components/ui/status';
import { DecisionButtons, useDecision } from '../components/Decision';
import { ActivityFeed, Kpi } from '../components/Widgets';
import { ACTIONABLE } from '../services/engine';
import { CustomerCell, useScope } from './common';
import { AiInsights, RoleIntro } from '../components/AiInsights';

export function EmployeeHome() {
  const { t, L, fmt } = useI18n();
  const { view, state, nav, me } = useDemo();
  const scope = useScope(); const set = new Set(scope);
  const dec = useDecision();
  const mine = view.recList.filter((r) => ACTIONABLE(r.type) && r.assigneeId === me.id);
  const pending = mine.filter((r) => r.status === 'pending').sort((a, b) => (a.customerId === HERO_ID ? -1 : b.customerId === HERO_ID ? 1 : 0) || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]));
  const alerts = view.alertList.filter((a) => set.has(a.customerId) && a.status === 'open' && a.severity === 'high').slice(0, 5);
  const upcoming = state.notifications.filter((n) => set.has(n.customerId) && n.status === 'scheduled').slice(0, 4);
  const today = mine.filter((r) => r.decidedAt && r.decidedAt > Date.now() - 86400000).length;
  return (
    <div className="stack">
      <PageHeader title={t('nav.home')} subtitle={`${L(PERSONAS.employee.name)} · ${t('emp.sub', { regions: PERSONAS.employee.regions.map((r) => L(regionById[r].name)).join(' · ') })}`} />
      <RoleIntro role="employee" />
      <AiInsights scope={scope} role="employee" />
      <div className="kpis" data-tour="kpis">
        <Kpi label={t('emp.k.pending')} value={fmt.num(pending.length)} foot={t('emp.k.high', { n: pending.filter((r) => r.priority === 'high').length })} />
        <Kpi label={t('emp.k.alerts')} value={fmt.num(alerts.length)} />
        <Kpi label={t('emp.k.today')} value={fmt.num(today)} />
        <Kpi label={t('emp.k.limit')} value={fmt.sar(PERSONAS.employee.approvalLimitSar)} foot={t('emp.k.limitFoot')} />
      </div>
      <div className="grid g-12">
        <Card className="span-8" title={t('emp.queue')} subtitle={t('emp.queueSub')} actions={<button className="link small" onClick={() => nav({ page: 'recommendations' })}>{t('common.viewAll')}</button>} pad={false}>
          <div className="rec-list">
            {pending.slice(0, 6).map((r) => (
              <div key={r.id} className="rec-row">
                <div className="rec-row-main" role="button" tabIndex={0} onClick={() => nav({ page: 'customers', id: r.customerId })} onKeyDown={(e) => e.key === 'Enter' && nav({ page: 'customers', id: r.customerId })}>
                  <CustomerCell id={r.customerId} sub={L(regionById[customerById[r.customerId].regionId].name)} />
                  <span className="row gap-2 wrap"><RecTypeChip type={r.type} /><SegmentBadge seg={view.analyses[r.customerId].segment} size="sm" short /><span className={`prio-dot p-${r.priority}`}>{t(`prio.${r.priority}` as StringKey)}</span></span>
                  <span className="small">{L(r.option.summary)}</span>
                </div>
                <DecisionButtons rec={r} open={dec.open} compact />
              </div>
            ))}
            {pending.length === 0 && <p className="small muted" style={{ padding: 20 }}>{t('emp.queueEmpty')}</p>}
          </div>
        </Card>
        <div className="span-4 stack">
          <Card title={t('emp.alerts')} pad={false}>
            <div className="list">{alerts.map((a) => (
              <button key={a.id} className="li" onClick={() => nav({ page: 'customers', id: a.customerId })}>
                <SeverityPill sev={a.severity} /><span className="col grow" style={{ alignItems: 'flex-start' }}><span className="small strong">{L(customerById[a.customerId].name)}</span><span className="small muted">{t(`at.${a.type}` as StringKey)}</span></span><ArrowRight size={14} className="flip-rtl muted" />
              </button>
            ))}{alerts.length === 0 && <p className="small muted" style={{ padding: '0 20px 16px' }}>{t('emp.noAlerts')}</p>}</div>
          </Card>
          <Card title={t('nt.upcoming')} pad={false}>
            <div className="list">{upcoming.map((n) => (
              <div key={n.id} className="li"><span className="col grow" style={{ alignItems: 'flex-start' }}><span className="small strong">{L(customerById[n.customerId].name)}</span><span className="small muted"><Num>{fmt.dateTime(n.scheduledFor ?? 0)}</Num></span></span><NotifStatusPill status={n.status} /></div>
            ))}{upcoming.length === 0 && <p className="small muted" style={{ padding: '0 20px 16px' }}>{t('nt.noUpcoming')}</p>}</div>
          </Card>
          <Card title={t('ov.activity')} pad={false}><ActivityFeed items={state.activity} limit={5} empty={t('ov.activityEmpty')} /></Card>
        </div>
      </div>
      <Button variant="ghost" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'customers', id: HERO_ID })} style={{ alignSelf: 'flex-start' }}>{t('emp.example')}</Button>
      {dec.dialog}
    </div>
  );
}
