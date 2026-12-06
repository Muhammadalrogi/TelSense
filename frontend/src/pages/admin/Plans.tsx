import { useEffect, useMemo, useState } from 'react';
import { Ban, BadgeCheck, Building2, ClipboardCheck, FileSearch, Layers, ListChecks, MapPin, PencilLine, Sparkles, Target, Users } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { useDemo, type Assignment } from '../../store/demo';
import { DEPT_IDS, EMPLOYEES, employeeById, regionById } from '../../store/reference';
import { DEMO_PLAN } from '../../store/seed';
import type { DeptId, Plan, PlanAction, PlanStatus } from '../../store/types';
import { Alert, Avatar, Button, Card, Checkbox, cx, EmptyState, Field, Modal, Num, PageHeader, ProgressBar, SegmentedProgress, Select, Tabs, Tag, TextArea, useToast } from '../../components/ui';
import { PlanStamp, PriorityBars, TaskGlyph } from '../../components/ui/status';

export function Plans({ id }: { id?: string }) {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const [tab, setTab] = useState<'all' | PlanStatus>('all');
  const plans = useMemo(() => [...state.plans].sort((a, b) => b.createdAt - a.createdAt), [state.plans]);
  const list = plans.filter((p) => tab === 'all' || p.status === tab || (tab === 'approved' && p.status === 'modified'));
  const selected = plans.find((p) => p.id === id) ?? list[0];
  useEffect(() => { if (!id && selected) nav({ page: 'plans', id: selected.id }); }, [id, selected, nav]);
  const count = (s?: PlanStatus) => plans.filter((p) => !s || p.status === s || (s === 'approved' && p.status === 'modified')).length;

  return (
    <>
      <PageHeader title={t('plans.title')} subtitle={t('plans.subtitle')} />
      <div className="plan-layout">
        <Card pad={false}>
          <div style={{ padding: '0 16px' }}>
            <Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: t('common.all'), count: count() }, { value: 'pending', label: t('plans.pending'), count: count('pending') }, { value: 'approved', label: t('plans.approved'), count: count('approved') }, { value: 'rejected', label: t('plans.rejected'), count: count('rejected') }]} />
          </div>
          <div className="list" style={{ maxBlockSize: 'calc(100vh - 260px)', overflowY: 'auto' }}>
            {list.map((p) => (
              <button key={p.id} className={cx('plan-li', selected?.id === p.id && 'on')} onClick={() => nav({ page: 'plans', id: p.id })}>
                <span className="row gap-2"><Num className="mono muted">{p.id}</Num>{p.isDemo && <Tag tone="brand">{t('common.new')}</Tag>}<span className="end small muted"><Num>{fmt.rel(p.createdAt)}</Num></span></span>
                <span style={{ fontWeight: 500, fontSize: 13.5, lineHeight: 1.55 }}>{L(p.title)}</span>
                <span className="row gap-2 wrap"><PlanStamp status={p.status} /><span className="small muted row gap-1"><Layers size={12} aria-hidden /><Num>{p.ticketIds.length}</Num></span><span className="small muted row gap-1"><MapPin size={12} aria-hidden />{L(regionById[p.region].name)}</span></span>
              </button>
            ))}
            {!list.length && <EmptyState title={t('plans.empty')} body={t('plans.emptyBody')} />}
          </div>
        </Card>
        {selected ? <PlanDetail plan={selected} key={selected.id} /> : <Card><EmptyState title={t('plans.empty')} body={t('plans.emptyBody')} /></Card>}
      </div>
    </>
  );
}

function PlanDetail({ plan }: { plan: Plan }) {
  const { state, dispatch, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<PlanAction[]>(plan.actions);
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const tasks = state.tasks.filter((k) => k.planId === plan.id);
  const done = tasks.filter((k) => k.status === 'done').length;
  const doing = tasks.filter((k) => k.status === 'in_progress').length;
  const actions = edit ? draft : plan.actions;
  const enabledCount = actions.filter((a) => a.enabled).length;

  const approve = (withEdits: boolean) => {
    setBusy(true);
    setTimeout(() => {
      dispatch({ type: 'APPROVE_PLAN', planId: plan.id, actions: withEdits ? draft : undefined, now: Date.now() });
      setBusy(false); setEdit(false);
      toast({ tone: 'success', title: withEdits ? t('plans.approvedEditsToast') : t('plans.approvedToast'), body: t('plans.approvedToastBody', { n: enabledCount }) });
      setAssignOpen(true);
    }, 650);
  };

  return (
    <div className="stack">
      <Card>
        <div className="col gap-3">
          <div className="row gap-2 wrap"><Tag tone="brand" icon={<Sparkles size={12} />}>{t('plans.aiSuggested')}</Tag><Num className="mono muted">{plan.id}</Num><span className="end"><PlanStamp status={plan.status} /></span></div>
          <h2 style={{ fontSize: 18, lineHeight: 1.5, fontWeight: 600 }}>{L(plan.title)}</h2>
          <p className="muted" style={{ lineHeight: 1.7 }}>{L(plan.summary)}</p>
          <div className="row gap-6 wrap small">
            <span className="row gap-2" style={{ minInlineSize: 220 }}><span className="muted">{t('plans.confidence')}</span><span style={{ inlineSize: 120 }}><ProgressBar value={plan.confidence * 100} tone="info" label={t('plans.confidence')} /></span></span>
            <span className="row gap-1"><Layers size={14} aria-hidden /><Num>{plan.ticketIds.length}</Num> {t('plans.supporting')}</span>
            <span className="row gap-1"><MapPin size={14} aria-hidden />{L(regionById[plan.region].name)}</span>
            <span className="row gap-1 muted"><Num>{fmt.dateTime(plan.createdAt)}</Num></span>
          </div>
        </div>
      </Card>

      <Card tour="plan-body" footer={plan.status === 'pending' && (
        <div className="row gap-2 wrap" data-tour="plan-actions">
          <span className="small muted grow">{t('plans.consequence', { n: enabledCount })}</span>
          {edit ? (
            <>
              <Button onClick={() => { setEdit(false); setDraft(plan.actions); }}>{t('common.cancel')}</Button>
              <Button variant="primary" iconStart={<BadgeCheck size={16} />} loading={busy} disabled={!enabledCount} onClick={() => approve(true)}>{t('plans.approveEdits')}</Button>
            </>
          ) : (
            <>
              <Button variant="danger-outline" iconStart={<Ban size={16} />} onClick={() => setReject(true)}>{t('plans.reject')}</Button>
              <Button iconStart={<PencilLine size={16} />} onClick={() => setEdit(true)}>{t('plans.edit')}</Button>
              <Button variant="primary" iconStart={<BadgeCheck size={16} />} loading={busy} onClick={() => approve(false)} data-tour="approve-btn">{t('plans.approve')}</Button>
            </>
          )}
        </div>
      )}>
        <div className="plan-cols">
          <div className="plan-col">
            <h3><Target size={14} aria-hidden />{t('plans.rootCauses')}</h3>
            {plan.rootCauses.map((rc, i) => (
              <div className="rc" key={i}>
                <span className="rc-n"><Num>{i + 1}</Num></span>
                <div className="col gap-1 grow"><span>{L(rc.text)}</span><span style={{ inlineSize: 140 }}><ProgressBar value={rc.confidence * 100} tone="info" label={t('plans.confidence')} /></span></div>
              </div>
            ))}
          </div>
          <div className="plan-col">
            <h3><FileSearch size={14} aria-hidden />{t('plans.evidence')}</h3>
            <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, lineHeight: 1.6 }}>
              {plan.evidence.map((e, i) => <li key={i}>{L(e)}</li>)}
            </ul>
            <div className="row gap-1 wrap" style={{ marginBlockStart: 12 }}>
              {plan.ticketIds.slice(0, 6).map((tid) => <button key={tid} className="tag" onClick={() => nav({ page: 'ticket', id: tid })} style={{ cursor: 'pointer' }}><Num className="mono">{tid}</Num></button>)}
              {plan.ticketIds.length > 6 && <Tag><Num>+{plan.ticketIds.length - 6}</Num></Tag>}
            </div>
          </div>
          <div className="plan-col">
            <h3><ListChecks size={14} aria-hidden />{t('plans.actions')}</h3>
            <div className="col gap-2">
              {actions.map((a, i) => (
                <div key={a.id} className={cx('action-row', !a.enabled && 'off')}>
                  {edit ? <Checkbox checked={a.enabled} onChange={(v) => setDraft((d) => d.map((x, j) => (j === i ? { ...x, enabled: v } : x)))} label={<span className="sr-only">{L(a.text)}</span>} /> : <span className="rc-n"><Num>{i + 1}</Num></span>}
                  <div className="col gap-2 grow">
                    <span>{L(a.text)}</span>
                    {edit ? (
                      <Select sizeSm value={a.dept} onChange={(e) => setDraft((d) => d.map((x, j) => (j === i ? { ...x, dept: e.target.value as DeptId } : x)))} aria-label={t('plans.department')}>
                        {DEPT_IDS.map((d) => <option key={d} value={d}>{t(`dept.${d}` as StringKey)}</option>)}
                      </Select>
                    ) : (
                      <span className="row gap-2 wrap"><Tag icon={<Building2 size={12} />} tone={i === 0 ? 'brand' : undefined}>{t(`dept.${a.dept}` as StringKey)}</Tag><PriorityBars priority={a.priority} /></span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {(plan.status === 'approved' || plan.status === 'modified') && !plan.tasksAssigned && (
        <div data-tour="plan-assign">
          <Alert tone="warning" title={t('plans.assignNeeded')} action={<Button variant="primary" size="sm" iconStart={<Users size={16} />} onClick={() => setAssignOpen(true)}>{t('plans.assignTasks')}</Button>}>{t('plans.assignNeededBody')}</Alert>
        </div>
      )}
      {plan.status === 'rejected' && <Alert tone="error" title={t('plans.rejectedTitle')}>{plan.rejectReason}</Alert>}

      {tasks.length > 0 && (
        <Card title={<><ClipboardCheck size={16} aria-hidden />{t('plans.execution')}</>} actions={<span className="row gap-2 small"><SegmentedProgress done={done} doing={doing} total={tasks.length} /><Num>{done} / {tasks.length}</Num></span>} pad={false}>
          <div className="list">
            {tasks.map((k) => (
              <button key={k.id} className="li" onClick={() => nav({ page: 'tasks', id: k.id })}>
                <TaskGlyph status={k.status} showLabel={false} />
                <span className="grow" style={{ fontWeight: 500 }}>{L(k.title)}</span>
                <span className="small muted">{t(`dept.${k.dept}` as StringKey)}</span>
                <Avatar name={employeeById[k.assigneeId].name} size="sm" />
                <span style={{ inlineSize: 120 }}><ProgressBar value={k.progress} tone={k.status === 'done' ? 'success' : 'info'} /></span>
              </button>
            ))}
          </div>
        </Card>
      )}

      <Modal open={reject} onClose={() => setReject(false)} title={t('plans.rejectTitle')} size="sm"
        footer={<><Button onClick={() => setReject(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => {
          if (reason.trim().length < 5) { setReasonErr(true); return; }
          dispatch({ type: 'REJECT_PLAN', planId: plan.id, reason, now: Date.now() }); setReject(false);
          toast({ tone: 'info', title: t('plans.rejectedToast'), body: t('plans.rejectedToastBody') });
        }}>{t('plans.reject')}</Button></>}>
        <div className="col gap-3">
          <p className="muted small">{t('plans.rejectBody')}</p>
          <Field label={t('plans.rejectReason')} required error={reasonErr ? t('plans.reasonRequired') : undefined} htmlFor="reason">
            <TextArea id="reason" value={reason} onChange={(e) => { setReason(e.target.value); setReasonErr(false); }} invalid={reasonErr} placeholder={t('plans.rejectPlaceholder')} />
          </Field>
        </div>
      </Modal>

      <AssignModal open={assignOpen} onClose={() => setAssignOpen(false)} plan={state.plans.find((p) => p.id === plan.id)!} />
    </div>
  );
}

function AssignModal({ open, onClose, plan }: { open: boolean; onClose: () => void; plan: Plan }) {
  const { state, dispatch } = useDemo();
  const { t, L } = useI18n();
  const toast = useToast();
  const suggested = (actionId: string, dept: DeptId) => DEMO_PLAN.actions.find((a) => a.id === actionId && a.dept === dept)?.assignee ?? EMPLOYEES.find((e) => e.dept === dept)?.id ?? EMPLOYEES[0].id;
  const initial = (): Assignment[] => plan.actions.filter((a) => a.enabled).map((a) => ({ actionId: a.id, dept: a.dept, assigneeId: plan.isDemo ? suggested(a.id, a.dept) : EMPLOYEES.find((e) => e.dept === a.dept)?.id ?? 'e-faisal', dueInD: a.priority === 'high' || a.priority === 'critical' ? 2 : 5 }));
  const [rows, setRows] = useState<Assignment[]>(initial);
  useEffect(() => { if (open) setRows(initial()); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan.id, plan.status]);
  const load = (eid: string) => state.tasks.filter((k) => k.assigneeId === eid && k.status !== 'done').length;
  const set = (i: number, patch: Partial<Assignment>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('assign.title')} tour="assign-dialog"
      footer={<><Button onClick={onClose}>{t('assign.later')}</Button><Button variant="primary" iconStart={<Users size={16} />} onClick={() => {
        dispatch({ type: 'ASSIGN_TASKS', planId: plan.id, assignments: rows, now: Date.now() });
        toast({ tone: 'success', title: t('assign.done', { n: rows.length }), body: t('assign.doneBody') });
        onClose();
      }}>{t('assign.confirm', { n: rows.length })}</Button></>}>
      <div className="col gap-3">
        <p className="muted small">{t('assign.body')}</p>
        {rows.map((r, i) => {
          const action = plan.actions.find((a) => a.id === r.actionId)!;
          const people = EMPLOYEES.filter((e) => e.dept === r.dept);
          const aiDept = action.dept;
          return (
            <div key={r.actionId} className="action-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div className="row gap-2"><span className="rc-n"><Num>{i + 1}</Num></span><span className="grow" style={{ fontWeight: 500 }}>{L(action.text)}</span><PriorityBars priority={action.priority} /></div>
              <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 140px', gap: 12 }}>
                <Field label={t('plans.department')}>
                  <Select sizeSm value={r.dept} onChange={(e) => { const d = e.target.value as DeptId; set(i, { dept: d, assigneeId: EMPLOYEES.find((x) => x.dept === d)?.id ?? r.assigneeId }); }}>
                    {DEPT_IDS.map((d) => <option key={d} value={d}>{t(`dept.${d}` as StringKey)}{d === aiDept ? ` — ${t('assign.aiSuggestion')}` : ''}</option>)}
                  </Select>
                </Field>
                <Field label={t('assign.assignee')}>
                  <Select sizeSm value={r.assigneeId} onChange={(e) => set(i, { assigneeId: e.target.value })}>
                    {(people.length ? people : EMPLOYEES).map((e) => <option key={e.id} value={e.id}>{L(e.name)} · {t('assign.openTasks', { n: load(e.id) })}</option>)}
                  </Select>
                </Field>
                <Field label={t('assign.due')}>
                  <Select sizeSm value={String(r.dueInD)} onChange={(e) => set(i, { dueInD: Number(e.target.value) })}>
                    {[1, 2, 5, 7, 14].map((d) => <option key={d} value={d}>{t('assign.days', { n: d })}</option>)}
                  </Select>
                </Field>
              </div>
              <div className="row gap-2 small muted">
                <Avatar name={employeeById[r.assigneeId].name} size="sm" />{L(employeeById[r.assigneeId].title)}
                <span className="end row gap-2" style={{ inlineSize: 160 }}><ProgressBar value={Math.min(100, load(r.assigneeId) * 12.5)} tone={load(r.assigneeId) <= 4 ? 'success' : load(r.assigneeId) <= 7 ? 'warning' : 'error'} showValue={false} label={t('assign.workload')} /><Num>{load(r.assigneeId)}</Num></span>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
