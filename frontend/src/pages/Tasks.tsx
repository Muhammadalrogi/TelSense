import { useMemo, useState } from 'react';
import { CalendarClock, CircleCheck, ClipboardCheck, Columns3, List, Pause, Play, Send, Building2, Link2, Wand2 } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo } from '../store/demo';
import { DEPT_IDS, EMPLOYEES, employeeById, PERSONAS } from '../store/reference';
import { DEMO_RESOLUTION } from '../store/seed';
import type { Task, TaskStatus } from '../store/types';
import { Alert, Avatar, Button, Card, cx, Drawer, EmptyState, Field, Num, PageHeader, ProgressBar, SearchField, Segmented, Select, Tag, TextArea, useToast } from '../components/ui';
import { PriorityBars, TaskGlyph, mapping } from '../components/ui/status';

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'on_hold', 'done'];

export function Tasks({ id, mine }: { id?: string; mine?: boolean }) {
  const { state, nav, dispatch } = useDemo();
  const { t, L, fmt } = useI18n();
  const [view, setView] = useState<'board' | 'list'>(mine ? 'board' : 'list');
  const [dept, setDept] = useState('');
  const [who, setWho] = useState('');
  const [q, setQ] = useState('');
  const [over, setOver] = useState<TaskStatus | null>(null);
  const me = PERSONAS.employee.id;
  const tasks = useMemo(() => state.tasks.filter((k) => (!mine || k.assigneeId === me) && (!dept || k.dept === dept) && (!who || k.assigneeId === who)
    && (!q || L(k.title).toLowerCase().includes(q.toLowerCase()) || k.id.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(!!b.isDemo) - Number(!!a.isDemo) || b.updatedAt - a.updatedAt), [state.tasks, mine, dept, who, q, me, L]);
  const task = id ? state.tasks.find((k) => k.id === id) : undefined;
  const done = tasks.filter((k) => k.status === 'done').length;

  const drop = (status: TaskStatus, taskId: string) => {
    setOver(null);
    const k = state.tasks.find((x) => x.id === taskId);
    if (!k || k.status === status) return;
    if (status === 'done') { nav({ page: 'tasks', id: taskId }); return; }
    dispatch({ type: 'UPDATE_TASK', taskId, status, by: mine ? me : 'admin', now: Date.now() });
  };

  return (
    <>
      <PageHeader title={mine ? t('tasks.myTitle') : t('tasks.title')} subtitle={mine ? t('tasks.mySubtitle') : t('tasks.subtitle')}
        actions={<><span className="row gap-2 small muted" style={{ marginInlineEnd: 8 }}><Num>{done}/{tasks.length}</Num> {t('kpi.tasksDone')}</span>
          <Segmented label={t('tasks.view')} value={view} onChange={setView} items={[{ value: 'list', label: t('tasks.list'), icon: <List size={14} /> }, { value: 'board', label: t('tasks.board'), icon: <Columns3 size={14} /> }]} /></>} />

      <Card pad={false}>
        <div className="filterbar">
          <SearchField sizeSm value={q} onChange={setQ} placeholder={t('tasks.search')} label={t('tasks.search')} />
          {!mine && (
            <>
              <Select sizeSm value={dept} onChange={(e) => setDept(e.target.value)} className={dept ? 'active' : ''} aria-label={t('plans.department')}>
                <option value="">{t('plans.department')}: {t('common.all')}</option>
                {DEPT_IDS.map((d) => <option key={d} value={d}>{t(`dept.${d}` as StringKey)}</option>)}
              </Select>
              <Select sizeSm value={who} onChange={(e) => setWho(e.target.value)} className={who ? 'active' : ''} aria-label={t('assign.assignee')}>
                <option value="">{t('assign.assignee')}: {t('common.all')}</option>
                {EMPLOYEES.map((e) => <option key={e.id} value={e.id}>{L(e.name)}</option>)}
              </Select>
            </>
          )}
          <span className="end small muted">{t('tasks.dragHint')}</span>
        </div>
        {view === 'list' ? (
          tasks.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('col.id')}</th><th>{t('col.task')}</th><th>{t('col.status')}</th><th>{t('col.priority')}</th><th>{t('plans.department')}</th><th>{t('assign.assignee')}</th><th>{t('col.progress')}</th><th className="t-end">{t('assign.due')}</th></tr></thead>
                <tbody>
                  {tasks.map((k) => (
                    <tr key={k.id} className={cx('clickable', k.isDemo && k.status !== 'done' && 'sel')} onClick={() => nav({ page: 'tasks', id: k.id })} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav({ page: 'tasks', id: k.id })}>
                      <td><Num className="mono">{k.id}</Num></td>
                      <td><div className="cell-title ellipsis" style={{ maxInlineSize: 360 }}>{L(k.title)}</div>{k.planId && <div className="cell-sub"><Num className="mono">{k.planId}</Num></div>}</td>
                      <td><TaskGlyph status={k.status} /></td>
                      <td><PriorityBars priority={k.priority} /></td>
                      <td className="small">{t(`dept.${k.dept}` as StringKey)}</td>
                      <td><span className="row gap-2"><Avatar name={employeeById[k.assigneeId].name} size="sm" /><span className="small">{L(employeeById[k.assigneeId].name)}</span></span></td>
                      <td style={{ minInlineSize: 140 }}><ProgressBar value={k.progress} tone={k.status === 'done' ? 'success' : k.status === 'on_hold' ? 'warning' : 'info'} /></td>
                      <td className={cx('t-end small', k.status !== 'done' && k.due < Date.now() ? '' : 'muted')} style={k.status !== 'done' && k.due < Date.now() ? { color: 'var(--ts-status-error-fg)' } : undefined}><Num>{fmt.date(k.due)}</Num></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title={t('tasks.empty')} body={t('tasks.emptyBody')} />
        ) : (
          <div className="board" style={{ padding: 16 }}>
            {STATUSES.map((s) => {
              const col = tasks.filter((k) => k.status === s);
              return (
                <div key={s} className={cx('board-col', over === s && 'over')} onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver(null)}
                  onDrop={(e) => drop(s, e.dataTransfer.getData('text/plain'))}>
                  <div className="board-col-h"><TaskGlyph status={s} /><span className="end small muted"><Num>{col.length}</Num></span></div>
                  {col.map((k) => <TaskCard key={k.id} task={k} onOpen={() => nav({ page: 'tasks', id: k.id })} />)}
                  {!col.length && <p className="small muted" style={{ textAlign: 'center', padding: 12 }}>{t('tasks.colEmpty')}</p>}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Drawer open={!!task} onClose={() => nav({ page: 'tasks' })} kicker={task?.id} title={task ? L(task.title) : ''} size="lg">
        {task && <TaskDetail task={task} mine={!!mine} />}
      </Drawer>
    </>
  );
}

function TaskCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const { t, L, fmt } = useI18n();
  return (
    <button className={cx('tcard', task.isDemo && task.status !== 'done' && 'demo')} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', task.id)} onClick={onOpen} data-tour={task.isDemo ? 'demo-task' : undefined}>
      <span className="row gap-2"><TaskGlyph status={task.status} showLabel={false} /><PriorityBars priority={task.priority} showLabel={false} /><Num className="mono muted">{task.id}</Num>{task.isDemo && <Tag tone="brand">{t('common.new')}</Tag>}</span>
      <span className="tcard-t">{L(task.title)}</span>
      <span className="tcard-m"><Building2 size={12} aria-hidden />{t(`dept.${task.dept}` as StringKey)}{task.planId && <> · <Num className="mono">{task.planId}</Num></>}</span>
      <ProgressBar value={task.progress} tone={task.status === 'done' ? 'success' : task.status === 'on_hold' ? 'warning' : 'info'} />
      <span className="tcard-m"><Avatar name={employeeById[task.assigneeId].name} size="sm" /><span className="grow ellipsis">{L(employeeById[task.assigneeId].name)}</span><CalendarClock size={12} aria-hidden /><Num>{fmt.date(task.due)}</Num></span>
    </button>
  );
}

function TaskDetail({ task, mine }: { task: Task; mine: boolean }) {
  const { state, dispatch, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [res, setRes] = useState('');
  const [resErr, setResErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const by = mine ? PERSONAS.employee.id : 'admin';
  const plan = state.plans.find((p) => p.id === task.planId);
  const upd = (patch: { status?: TaskStatus; progress?: number; note?: string }) => dispatch({ type: 'UPDATE_TASK', taskId: task.id, by, now: Date.now(), ...patch });
  const isDemo = task.isDemo && task.resolvesTickets;
  const tickets = state.tickets.filter((x) => task.ticketIds.includes(x.id));

  const complete = () => {
    if (res.trim().length < 10) { setResErr(true); return; }
    setSaving(true);
    setTimeout(() => {
      const text = isDemo && (res === DEMO_RESOLUTION.ar || res === DEMO_RESOLUTION.en) ? DEMO_RESOLUTION : res;
      dispatch({ type: 'COMPLETE_TASK', taskId: task.id, resolution: text, by, now: Date.now() });
      setSaving(false);
      toast({ tone: 'success', title: t('tasks.doneToast'), body: task.resolvesTickets ? t('tasks.doneToastTickets', { n: tickets.filter((x) => x.status !== 'resolved').length }) : undefined });
    }, 700);
  };

  return (
    <div className="col gap-5" data-tour="task-detail">
      <div className="row gap-3 wrap">
        <TaskGlyph status={task.status} /><PriorityBars priority={task.priority} />
        <Tag icon={<Building2 size={12} />}>{t(`dept.${task.dept}` as StringKey)}</Tag>
        {plan && <button className="tag" style={{ cursor: 'pointer' }} onClick={() => mine ? undefined : nav({ page: 'plans', id: plan.id })}><ClipboardCheck size={12} aria-hidden /><Num className="mono">{plan.id}</Num></button>}
      </div>
      <p className="muted" style={{ lineHeight: 1.7 }}>{L(task.description)}</p>
      <dl className="kv">
        <dt>{t('assign.assignee')}</dt><dd className="row gap-2"><Avatar name={employeeById[task.assigneeId].name} size="sm" />{L(employeeById[task.assigneeId].name)}</dd>
        <dt>{t('assign.due')}</dt><dd><Num>{fmt.dateFull(task.due)}</Num></dd>
        <dt>{t('tasks.created')}</dt><dd><Num>{fmt.dateTime(task.createdAt)}</Num></dd>
        <dt>{t('col.progress')}</dt><dd><ProgressBar value={task.progress} tone={task.status === 'done' ? 'success' : 'info'} /></dd>
        {tickets.length > 0 && <><dt>{t('tasks.linked')}</dt><dd className="row gap-1 wrap">{tickets.slice(0, 8).map((x) => <span key={x.id} className="tag"><Link2 size={11} aria-hidden /><Num className="mono">{x.id}</Num></span>)}{tickets.length > 8 && <Tag><Num>+{tickets.length - 8}</Num></Tag>}</dd></>}
      </dl>

      {task.resolvesTickets && task.status !== 'done' && <Alert tone="info" title={t('tasks.resolvesTitle')}>{t('tasks.resolvesBody', { n: tickets.length })}</Alert>}

      {task.status !== 'done' ? (
        <div className="col gap-3">
          <div className="overline">{t('tasks.update')}</div>
          <div className="row gap-2 wrap">
            {task.status !== 'in_progress' && <Button iconStart={<Play size={16} />} onClick={() => { upd({ status: 'in_progress' }); toast({ tone: 'info', title: t('tasks.startedToast') }); }} variant={task.status === 'todo' ? 'primary' : 'secondary'}>{task.status === 'on_hold' ? t('tasks.resume') : t('tasks.start')}</Button>}
            {task.status === 'in_progress' && <Button iconStart={<Pause size={16} />} onClick={() => upd({ status: 'on_hold' })}>{t('tasks.hold')}</Button>}
            {task.status === 'in_progress' && [25, 50, 75].filter((p) => p > task.progress).map((p) => <Button key={p} size="sm" variant="ghost" onClick={() => upd({ progress: p })}><Num>{p}%</Num></Button>)}
          </div>
          <Field label={t('tasks.resolution')} required helper={t('tasks.resolutionHelp')} error={resErr ? t('tasks.resolutionRequired') : undefined} htmlFor="res" counter={`${res.length} / 600`}>
            <TextArea id="res" value={res} maxLength={600} onChange={(e) => { setRes(e.target.value); setResErr(false); }} invalid={resErr} placeholder={t('tasks.resolutionPlaceholder')} />
          </Field>
          <div className="row gap-2 wrap">
            {isDemo && <Button size="sm" variant="ghost" iconStart={<Wand2 size={14} />} onClick={() => { setRes(L(DEMO_RESOLUTION)); setResErr(false); }}>{t('tasks.useSample')}</Button>}
            <span className="end" />
            <Button variant="primary" iconStart={<CircleCheck size={16} />} loading={saving} onClick={complete} disabled={task.status === 'todo'} data-tour="complete-task">{t('tasks.markDone')}</Button>
          </div>
          {task.status === 'todo' && <p className="small muted">{t('tasks.startFirst')}</p>}
        </div>
      ) : (
        <Alert tone="success" title={t('tasks.completed')}>{L(task.resolution)}</Alert>
      )}

      <div className="col gap-3">
        <div className="overline">{t('tasks.notes')}</div>
        {task.notes.length === 0 && <p className="small muted">{t('tasks.noNotes')}</p>}
        <ul className="timeline">
          {[...task.notes].reverse().map((n, i) => (
            <li key={i}><span className="tl-dot tone-neutral"><Avatar name={n.by === 'admin' ? PERSONAS.admin.name : employeeById[n.by]?.name ?? n.by} size="sm" /></span>
              <div className="tl-b"><div className="small muted">{n.by === 'admin' ? L(PERSONAS.admin.name) : L(employeeById[n.by]?.name)} · <Num>{fmt.rel(n.at)}</Num></div><div style={{ lineHeight: 1.6 }}>{L(n.text)}</div></div></li>
          ))}
        </ul>
        {task.status !== 'done' && (
          <div className="row gap-2">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('tasks.addNote')} aria-label={t('tasks.addNote')} onKeyDown={(e) => { if (e.key === 'Enter' && note.trim()) { upd({ note }); setNote(''); } }} />
            <Button iconStart={<Send size={16} className="flip-rtl" />} disabled={!note.trim()} onClick={() => { upd({ note }); setNote(''); }}>{t('tasks.post')}</Button>
          </div>
        )}
      </div>
      {mapping('task-status', task.status) && null}
    </div>
  );
}
