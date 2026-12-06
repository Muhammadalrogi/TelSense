import { useMemo } from 'react';
import { ArrowRight, Sparkles, Target } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo } from '../../store/demo';
import { employeeById, PERSONAS } from '../../store/reference';
import { Button, Card, EmptyState, Num, PageHeader, ProgressBar, Tag } from '../../components/ui';
import { PlanStamp, PriorityBars, TaskGlyph } from '../../components/ui/status';
import { Kpi } from '../../components/Widgets';
import { TicketDetail, TicketTable } from '../admin/Tickets';

function useMine() {
  const { state } = useDemo();
  const me = PERSONAS.employee.id;
  return useMemo(() => {
    const tasks = state.tasks.filter((k) => k.assigneeId === me);
    const ticketIds = new Set(tasks.flatMap((k) => k.ticketIds));
    const tickets = state.tickets.filter((x) => ticketIds.has(x.id)).sort((a, b) => b.createdAt - a.createdAt);
    const plans = state.plans.filter((p) => tasks.some((k) => k.planId === p.id));
    return { tasks, tickets, plans };
  }, [state, me]);
}

export function EmployeeDashboard() {
  const { nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const { tasks, tickets, plans } = useMine();
  const emp = employeeById[PERSONAS.employee.id];
  const open = tasks.filter((k) => k.status !== 'done');
  const dueSoon = open.filter((k) => k.due < Date.now() + 2 * 86400_000);
  const done = tasks.filter((k) => k.status === 'done');
  const latestPlan = [...plans].sort((a, b) => b.createdAt - a.createdAt)[0];

  return (
    <>
      <PageHeader title={t('emp.hello', { name: L(emp.name).split(' ')[0] })} subtitle={`${L(emp.title)} · ${t(`dept.${emp.dept}` as StringKey)}`}
        actions={<Button variant="primary" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'tasks' })}>{t('nav.myTasks')}</Button>} />
      <div className="kpis" style={{ marginBlockEnd: 16 }}>
        <Kpi label={t('emp.openTasks')} value={fmt.num(open.length)} />
        <Kpi label={t('emp.dueSoon')} value={fmt.num(dueSoon.length)} />
        <Kpi label={t('emp.completed')} value={fmt.num(done.length)} />
        <Kpi label={t('emp.linkedTickets')} value={fmt.num(tickets.length)} />
      </div>
      <div className="grid g-12">
        <Card className="span-7" title={t('emp.myOpen')} pad={false} actions={<Button size="sm" variant="ghost" onClick={() => nav({ page: 'tasks' })}>{t('common.viewAll')}</Button>}>
          {open.length === 0 ? <EmptyState title={t('emp.allDone')} body={t('emp.allDoneBody')} /> : (
            <div className="list">
              {open.map((k) => (
                <button key={k.id} className="li" onClick={() => nav({ page: 'tasks', id: k.id })} style={{ alignItems: 'flex-start' }}>
                  <TaskGlyph status={k.status} showLabel={false} />
                  <div className="col gap-1 grow">
                    <span className="row gap-2"><span style={{ fontWeight: 600 }}>{L(k.title)}</span>{k.isDemo && <Tag tone="brand">{t('common.new')}</Tag>}</span>
                    <span className="row gap-3 small muted"><Num className="mono">{k.id}</Num><PriorityBars priority={k.priority} /><span>{t('assign.due')} <Num>{fmt.date(k.due)}</Num></span></span>
                  </div>
                  <span style={{ inlineSize: 120 }}><ProgressBar value={k.progress} tone="info" /></span>
                </button>
              ))}
            </div>
          )}
        </Card>
        <Card className="span-5" title={<><Sparkles size={16} aria-hidden />{t('emp.aiAnalysis')}</>} actions={latestPlan && <PlanStamp status={latestPlan.status} />}>
          {latestPlan ? (
            <div className="col gap-3">
              <div className="row gap-2"><Num className="mono muted">{latestPlan.id}</Num><Tag tone="brand">{t('common.aiGenerated')}</Tag></div>
              <strong style={{ lineHeight: 1.6 }}>{L(latestPlan.title)}</strong>
              <p className="small muted" style={{ lineHeight: 1.7 }}>{L(latestPlan.summary)}</p>
              <div className="overline row gap-2"><Target size={12} aria-hidden />{t('plans.rootCauses')}</div>
              {latestPlan.rootCauses.map((rc, i) => (
                <div className="rc" key={i}><span className="rc-n"><Num>{i + 1}</Num></span><div className="col gap-1 grow"><span>{L(rc.text)}</span><span style={{ inlineSize: 140 }}><ProgressBar value={rc.confidence * 100} tone="info" /></span></div></div>
              ))}
            </div>
          ) : <EmptyState title={t('emp.noAnalysis')} body={t('emp.noAnalysisBody')} />}
        </Card>
      </div>
    </>
  );
}

export function EmployeeTickets({ id }: { id?: string }) {
  const { nav } = useDemo();
  const { t } = useI18n();
  const { tickets } = useMine();
  if (id) return <TicketDetail id={id} backPage="tickets" employeeView />;
  return (
    <>
      <PageHeader title={t('nav.relatedTickets')} subtitle={t('emp.ticketsSub')} />
      <Card pad={false}>
        {tickets.length ? <TicketTable tickets={tickets} onOpen={(x) => nav({ page: 'tickets', id: x.id })} /> : <EmptyState title={t('emp.noTickets')} body={t('emp.noTicketsBody')} />}
      </Card>
    </>
  );
}
