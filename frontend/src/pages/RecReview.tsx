import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, Ban, BadgeCheck, PencilLine, CalendarClock, Check, CircleAlert, CircleSlash, FileSearch, Info, MessageSquareText, RotateCw, Send, ShieldCheck, TriangleAlert, Undo2, UserRound,
} from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { snapshotForUndo, useDemo } from '../store/demo';
import { ANCHOR, customerById, D, DATA, H } from '../store/seed';
import { employeeById, planById } from '../store/reference';
import type { Lang, NotificationChannel, OfferOption, Recommendation } from '../store/types';
import { ACTIONABLE } from '../services/engine';
import { ADDON_SIZES, addonFloorSar, BENEFITS, draftOf, kindOf, optionOf, planChoices, quote, RULES, validate, type OfferDraft, type Quote } from '../services/offers';
import { channelEligible, composeMessage, createSimulatedMessaging, defaultChannel, MAX_MESSAGE } from '../services/messaging';
import { Alert, Button, Card, Checkbox, cx, EmptyState, Field, Input, Num, PageHeader, Segmented, Select, Switch, Tag, TextArea, useToast } from '../components/ui';
import { NotifStatusPill, RecIcon, RecStatus, RecTypeChip, SegmentBadge, StageBadge } from '../components/ui/status';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/shadcn/popover';
import { Hint } from '../components/ui/shadcn/tooltip';
import { NotificationPreview } from '../components/Widgets';
import { notifFor } from '../components/Workflow';
import { useDecision } from '../components/Decision';
import { Prov, UsageBar } from './common';
import { ROI_DEFAULTS } from '../services/roi';

const toLocal = (t: number) => { const d = new Date(t); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

/**
 * Recommendation review workspace — one place for the whole decision:
 * 1 what TelSense AI found → 2 adjust & approve (employee) → 3 customer message & delivery (Stage 04).
 */
export function RecReview({ rec }: { rec: Recommendation }) {
  const { t, L } = useI18n();
  const { view, state, nav } = useDemo();
  const c = customerById[rec.customerId];
  const a = view.analyses[c.id];
  const plan = planById[DATA.subscriptions[c.id].planId];
  const n = notifFor(rec, state.notifications);
  const reviewer = employeeById[rec.assigneeId];
  const decider = rec.decidedBy ? employeeById[rec.decidedBy] : undefined;
  const decided = rec.status !== 'pending' && rec.status !== 'escalated';
  const noOutreach = !ACTIONABLE(rec.type);
  const step = !decided ? 2 : noOutreach || rec.status === 'rejected' ? 2 : n && n.status !== 'approved' ? 4 : 3;

  return (
    <div className="stack rv">
      <PageHeader
        crumbs={[{ label: t('nav.recommendations'), onClick: () => nav({ page: 'recommendations' }) }, { label: L(c.name) }]}
        title={t('rv.title')}
        subtitle={t('rv.sub')}
        actions={<>
          <Button variant="ghost" iconStart={<ArrowLeft size={16} className="flip-rtl" />} onClick={() => nav({ page: 'recommendations' })}>{t('rv.back')}</Button>
          <Button iconStart={<UserRound size={16} />} onClick={() => nav({ page: 'customers', id: c.id })}>{t('rv.openProfile')}</Button>
        </>}
      />

      {/* who is who: removes the sender/receiver ambiguity */}
      <p className="rv-roles small" aria-label={t('rv.roles')} data-tour="rv-roles">
        <span className="rv-role"><StageBadge n={3} /><span className="muted">{t('rv.role.origin')}:</span> {t('rv.role.originV')}</span>
        <span className="rv-role"><span className="muted">{t('rv.role.reviewer')}:</span> {L(reviewer.name)}</span>
        <span className="rv-role"><span className="muted">{t('rv.role.approver')}:</span> {decider ? L(decider.name) : rec.requiresEscalation ? t('rv.role.approverAdmin') : t('rv.role.approverReviewer')}</span>
        <span className="rv-role"><span className="muted">{t('rv.role.recipient')}:</span> {L(c.name)}</span>
      </p>

      <ol className="rv-steps" aria-label={t('rv.progress')}>
        {(['evidence', 'decide', 'deliver', 'track'] as const).map((k, i) => (
          <li key={k} className={cx('rv-step', i + 1 < step && 'done', i + 1 === step && 'cur')} aria-current={i + 1 === step ? 'step' : undefined}>
            <span className="rv-step-n" aria-hidden>{i + 1 < step ? <Check size={13} strokeWidth={2.5} /> : <Num>{i + 1}</Num>}</span>
            <span>{t(`rv.step.${k}` as StringKey)}</span>
          </li>
        ))}
      </ol>

      <Evidence rec={rec} />
      <Decide rec={rec} />
      <Delivery rec={rec} />
      <p className="small muted rv-foot"><Info size={13} aria-hidden /> {t('rv.foot', { plan: L(plan.name), seg: t(`seg.${a.segment}.short` as StringKey) })}</p>
    </div>
  );
}

/* ---------- 1 · What TelSense AI found ---------- */
function Evidence({ rec }: { rec: Recommendation }) {
  const { t, L, fmt } = useI18n();
  const { view } = useDemo();
  const a = view.analyses[rec.customerId];
  const fc = a.forecast;
  const plan = planById[DATA.subscriptions[rec.customerId].planId];
  const left = fc.depletionDate ? Math.max(0, Math.round((fc.depletionDate - ANCHOR) / D)) : null;
  return (
    <Card title={<span className="row gap-2"><span className="rv-n">1</span>{t('rv.ev.title')}</span>} subtitle={t('rv.ev.sub')} tour="rv-evidence"
      actions={<Popover>
        <PopoverTrigger asChild><Button size="sm" variant="ghost" iconStart={<FileSearch size={16} />} data-tour="rv-evidence-btn">{t('rv.ev.more')}</Button></PopoverTrigger>
        <PopoverContent className="rv-pop">
          <div className="field-label">{t('rv.ev.evidence')}</div>
          <ul className="evlist small">{a.evidence.map((e, i) => <li key={i}><Info size={12} aria-hidden />{L(e)}</li>)}</ul>
          {a.churnIndicators.length > 0 && <><div className="field-label">{t('an.churn')}</div><ul className="evlist small">{a.churnIndicators.map((x, i) => <li key={i}><TriangleAlert size={12} aria-hidden />{L(x.signal)} — <span className="muted">{L(x.evidence)}</span></li>)}</ul></>}
          <p className="small muted">{t('c360.methodNote')}</p>
        </PopoverContent>
      </Popover>}>
      <div className="rv-ev">
        <div className="rv-usage">
          <div className="rv-figs">
            <div><span className="rv-k">{t('rv.ev.used')}</span><Num className="rv-big">{fmt.gb(fc.usedToDateGb)}</Num><Tag>{t('rv.kind.measured')}</Tag></div>
            <div><span className="rv-k">{t('rv.ev.predicted')}</span><Num className="rv-big">{fmt.gb(fc.predictedCycleUsageGb)}</Num><Tag tone="brand">{t('rv.kind.prediction')}</Tag></div>
            <div><span className="rv-k">{t('rv.ev.allowance')}</span><Num className="rv-big">{plan.dataAllowanceGb === null ? t('common.unlimited') : fmt.gb(plan.dataAllowanceGb)}</Num><span className="small muted">{L(plan.name)}</span></div>
          </div>
          <UsageBar used={fc.usedToDateGb} predicted={fc.predictedCycleUsageGb} allowance={plan.dataAllowanceGb} />
          <p className="small">{fc.depletionDate
            ? <span className="tone-error-text row gap-1 wrap"><TriangleAlert size={14} aria-hidden />{t('rv.ev.runsOut', { date: fmt.date(fc.depletionDate), n: left ?? 0, renewal: fmt.date(fc.cycleEnd) })}</span>
            : t('rv.ev.noRunOut', { renewal: fmt.date(fc.cycleEnd) })}</p>
        </div>
        <div className="rv-why">
          <div className="row gap-2 wrap"><SegmentBadge seg={a.segment} size="sm" /><Tag tone="brand">{t('rv.kind.ai')}</Tag></div>
          <p className="ai-expl">{L(a.explanation)}</p>
          <ul className="evlist small">{rec.reasons.map((x, i) => <li key={i}><Check size={12} aria-hidden />{L(x)}</li>)}</ul>
          {a.detectedChanges.length > 0 && <p className="small muted">{a.detectedChanges.map((ch) => `${t(`chg.${ch.type}` as StringKey)}${ch.type !== 'roaming_start' ? ` ${ch.magnitudePct > 0 ? '+' : ''}${ch.magnitudePct}%` : ''}`).join(' · ')}</p>}
        </div>
      </div>
    </Card>
  );
}

/* ---------- 2 · Adjust & approve ---------- */
function Decide({ rec }: { rec: Recommendation }) {
  const { t, L, fmt } = useI18n();
  const { view, state, dispatch, me, can } = useDemo();
  const toast = useToast();
  const dec = useDecision();
  const a = view.analyses[rec.customerId];
  const c = customerById[rec.customerId];
  const ai = view.aiRecs[rec.customerId];
  const choices = useMemo(() => [ai.option, ...ai.alternatives.filter((o) => o.type !== 'keep_plan')], [ai]);
  const [pick, setPick] = useState(0);
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState<OfferDraft>(() => draftOf(rec.option));
  useEffect(() => { setD(draftOf(rec.option)); setPick(0); setEditing(false); }, [rec.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const decided = rec.status !== 'pending' && rec.status !== 'escalated';
  const adminTurn = rec.status === 'escalated' && state.route.role === 'admin';
  const editable = !decided && (rec.status === 'pending' || adminTurn);
  const base = choices[pick] ?? ai.option;
  const edited = optionOf(d, base, c.id);
  // untouched AI option stays byte-identical so "approved original" and "approved modified" are never confused in the audit trail
  const untouched = pick === 0 && JSON.stringify(draftOf(ai.option)) === JSON.stringify(d);
  const final = untouched ? ai.option : edited;
  const isModified = !untouched;
  const qAi = quote(c.id, ai.option, a.forecast);
  const q = quote(c.id, decided ? rec.option : final, a.forecast);
  const issues = validate(c.id, d, q, state.route.role);
  const blocking = issues.some((x) => x.level === 'error');
  const mustEscalate = state.route.role === 'employee' && q.requiresEscalation && !can('approve_above_limit');
  const kind = kindOf(d.type, d);
  const set = (p: Partial<OfferDraft>) => setD((o) => ({ ...o, ...p }));
  const choose = (i: number) => { setPick(i); setD(draftOf(choices[i])); };

  const approve = () => {
    const prev = snapshotForUndo(state);
    const option = final;
    const draft = { ar: composeMessage(c.id, option, a.forecast, 'ar'), en: composeMessage(c.id, option, a.forecast, 'en') };
    if (mustEscalate) {
      dispatch({ type: 'DECIDE', now: Date.now(), input: { recId: rec.id, decision: 'escalated', by: me.id, option, draft } });
      toast({ tone: 'info', title: t('dec.toast.escalated'), body: `${L(c.name)} · ${rec.id}` });
      return;
    }
    dispatch({ type: 'DECIDE', now: Date.now(), input: { recId: rec.id, decision: isModified ? 'modified' : 'approved', by: me.id, option, draft, dispatch: false, channel: defaultChannel(c), language: c.preferredLanguage } });
    toast({ tone: 'success', title: isModified ? t('rv.toast.modified') : t('rv.toast.approved'), body: t('rv.toast.next'),
      action: { label: t('dec.undo'), onClick: () => { dispatch({ type: 'UNDO_DECISION', recId: rec.id, customerId: c.id, prev, now: Date.now() }); toast({ tone: 'info', title: t('dec.toast.undone') }); } } });
    requestAnimationFrame(() => document.querySelector('[data-tour="rv-delivery"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // guided tour: "Do it for me" runs the same handlers a person would use
  const demoEdit = () => {
    setEditing(true);
    if (kind === 'plan') set({ discountPct: 10, durationMonths: 3 });
    else if (kind === 'addon') set({ extraDataGb: ADDON_SIZES.find((g) => g > (d.extraDataGb ?? 0)) ?? RULES.maxExtraGb });
    else if (kind === 'discount') set({ discountPct: Math.min(RULES.maxDiscountPct, d.discountPct + 5) });
    else set({ benefits: [...new Set([...d.benefits, 'priority_care'])] });
  };
  const handlers = useRef({ demoEdit, approve, ok: editable && !blocking });
  handlers.current = { demoEdit, approve, ok: editable && !blocking };
  useEffect(() => {
    const h = (e: Event) => { const k = (e as CustomEvent<string>).detail; if (!handlers.current.ok) return; if (k === 'modify') handlers.current.demoEdit(); if (k === 'approve') handlers.current.approve(); };
    window.addEventListener('telsense:tour', h);
    return () => window.removeEventListener('telsense:tour', h);
  }, []);

  return (
    <Card title={<span className="row gap-2"><span className="rv-n">2</span>{t('rv.dec.title')}</span>} subtitle={editable ? t('rv.dec.sub') : t('rv.dec.subDone')} tour="rv-adjust"
      actions={<RecStatus status={rec.status} />}>
      <div className="rv-dec">
        <div className="stack">
          {editable && !editing && (
            <div className="rv-final">
              <div className="row gap-2 wrap"><RecTypeChip type={rec.type} /><span className="tag tag-brand">{t('rv.dec.aiPick')}</span></div>
              <p className="rv-offer">{L(final.summary)}</p>
              <div><Button iconStart={<PencilLine size={16} />} onClick={() => setEditing(true)} data-tour="rv-edit">{t('rv.dec.edit')}</Button></div>
            </div>
          )}
          {editable && editing && (
            <div>
              <div className="field-label">{t('rv.dec.startFrom')}</div>
              <div className="rv-choices" role="radiogroup" aria-label={t('rv.dec.startFrom')}>
                {choices.map((o, i) => (
                  <button key={i} type="button" role="radio" aria-checked={pick === i} className={cx('rv-choice', pick === i && 'on')} onClick={() => choose(i)}>
                    <span className="opt-ic"><RecIcon type={o.type} /></span>
                    <span className="col" style={{ alignItems: 'flex-start', gap: 2 }}>
                      <span className="small strong">{t(`rec.${o.type}` as StringKey)}{i === 0 && <span className="tag tag-brand rv-ai-tag">{t('rv.dec.aiPick')}</span>}</span>
                      <span className="small muted">{L(o.summary)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {editable ? (editing && (
            <div className="rv-fields" data-tour="rv-fields">
              {kind === 'plan' && (
                <Field label={t('rv.f.plan')} htmlFor="rv-plan">
                  <Select id="rv-plan" value={d.targetPlanId} onChange={(e) => set({ targetPlanId: e.target.value })}>
                    {planChoices(c.id, d.type).map((p) => <option key={p.id} value={p.id}>{`${L(p.name)} · ${p.dataAllowanceGb ?? '∞'} GB · ${fmt.sar(p.monthlyPriceSar)}`}</option>)}
                  </Select>
                </Field>
              )}
              {kind === 'addon' && <>
                <Field label={t('rv.f.extra')} htmlFor="rv-gb" helper={t('rv.f.extraHelp', { min: RULES.minExtraGb, max: RULES.maxExtraGb })}>
                  <Select id="rv-gb" value={String(d.extraDataGb ?? 10)} onChange={(e) => { const gb = Number(e.target.value); const price = d.priceSar ?? 0; set({ extraDataGb: gb, priceSar: price > 0 ? Math.max(price, addonFloorSar(gb)) : price }); }} data-tour="rv-extra">
                    {[...new Set([5, 10, 15, 20, ...ADDON_SIZES, d.extraDataGb ?? 10])].sort((x, y) => x - y).map((g) => <option key={g} value={g}>{`${g} GB`}</option>)}
                  </Select>
                </Field>
                <Field label={t('rv.f.price')} htmlFor="rv-price">
                  <Input id="rv-price" type="number" inputMode="numeric" min={0} step={1} value={d.priceSar ?? 0} onChange={(e) => set({ priceSar: Math.max(0, Number(e.target.value) || 0) })} />
                </Field>
              </>}
              {(kind === 'plan' || kind === 'discount') && (
                <Field label={t('rv.f.discount')} htmlFor="rv-disc" helper={t('rv.f.discountHelp', { max: RULES.maxDiscountPct })}>
                  <div className="rv-range">
                    <input id="rv-disc" type="range" min={0} max={RULES.maxDiscountPct} step={5} value={d.discountPct} onChange={(e) => set({ discountPct: Number(e.target.value) })} aria-valuetext={`${d.discountPct}%`} data-tour="rv-discount" />
                    <Num className="rv-range-v">{`${d.discountPct}%`}</Num>
                  </div>
                </Field>
              )}
              {kind !== 'benefit' && (
                <Field label={t('rv.f.duration')} htmlFor="rv-dur">
                  <Select id="rv-dur" value={String(d.durationMonths)} onChange={(e) => set({ durationMonths: Number(e.target.value) })}>
                    {[1, 2, 3, 6, 12].map((m) => <option key={m} value={m}>{t('rv.f.months', { n: m })}</option>)}
                  </Select>
                </Field>
              )}
              <fieldset className="rv-benefits">
                <legend className="field-label">{t('rv.f.benefits')}</legend>
                {Object.entries(BENEFITS).map(([k, b]) => (
                  <Checkbox key={k} checked={d.benefits.includes(k)} onChange={(v) => set({ benefits: v ? [...d.benefits, k] : d.benefits.filter((x) => x !== k) })}
                    label={<>{L(b.name)} <span className="muted small">· {b.costSar ? t('rv.f.cost', { v: fmt.sar(b.costSar) }) : t('rv.f.noCost')}</span></>} />
                ))}
              </fieldset>
            </div>
          )) : (
            <div className="rv-final">
              <div className="row gap-2 wrap"><RecTypeChip type={rec.type} />{rec.option.edited && <Tag>{t('rv.edited')}</Tag>}</div>
              <p className="strong">{L(rec.option.summary)}</p>
              {rec.status === 'escalated' && state.route.role === 'employee' && <Alert tone="warning">{t('rv.escalatedWait')}</Alert>}
            </div>
          )}

          {issues.length > 0 && editable && (
            <ul className="rv-issues" aria-live="polite">
              {issues.map((x, i) => <li key={i} className={`rv-issue rv-issue-${x.level}`}>{x.level === 'error' ? <CircleAlert size={14} aria-hidden /> : x.level === 'warning' ? <TriangleAlert size={14} aria-hidden /> : <Info size={14} aria-hidden />}{t(x.key as StringKey, x.params)}</li>)}
            </ul>
          )}
        </div>

        <Compare aiOpt={ai.option} finalOpt={decided ? rec.option : final} qAi={qAi} q={q} showFinal={decided ? !!rec.option.edited : isModified} />
      </div>

      <Impact customerId={c.id} q={q} qAi={qAi} after={L((decided ? rec.option : final).summary)} modified={decided ? !!rec.option.edited : isModified} />

      {(editable || rec.status === 'escalated') && (
        <div className="rv-bar" data-tour="rv-decision">
          <span className="small muted grow" aria-live="polite">
            {!editable ? t('rv.escalatedWait') : blocking ? <span className="rv-bar-block"><CircleAlert size={14} aria-hidden />{t('rv.bar.blocked', { reason: t(issues.find((x) => x.level === 'error')!.key as StringKey, issues.find((x) => x.level === 'error')!.params) })}</span> : mustEscalate ? t('rv.bar.escalate') : isModified ? t('rv.bar.modified') : t('rv.bar.original')}
          </span>
          {editable && <>
            <Button variant="ghost" iconStart={<CircleSlash size={16} />} onClick={() => dec.open(rec, 'no_action')}>{t('dec.noAction')}</Button>
            <Button variant="danger-outline" iconStart={<Ban size={16} />} onClick={() => dec.open(rec, 'reject')}>{t('dec.reject')}</Button>
            {isModified && <Button iconStart={<Undo2 size={16} />} onClick={() => { choose(0); setEditing(false); }}>{t('rv.resetAi')}</Button>}
            <Button variant="primary" disabled={blocking} iconStart={mustEscalate ? <ArrowUpRight size={16} /> : <BadgeCheck size={16} />} onClick={approve} data-tour="rv-approve">
              {mustEscalate ? t('dec.escalate') : isModified ? t('rv.approveModified') : t('rv.approveOriginal')}
            </Button>
          </>}
        </div>
      )}
      {dec.dialog}
      <span hidden data-rv-modified={editable && isModified ? '1' : '0'} />
    </Card>
  );
}

function Compare({ aiOpt, finalOpt, qAi, q, showFinal }: { aiOpt: OfferOption; finalOpt: OfferOption; qAi: Quote; q: Quote; showFinal: boolean }) {
  const { t, L, fmt } = useI18n();
  const cap = (x: Quote) => (x.capacityGb === null ? t('common.unlimited') : fmt.gb(x.capacityGb));
  const rows: { k: string; ai: string; me: string; tip?: string }[] = [
    { k: t('rv.c.pays'), ai: `${fmt.sar(qAi.spendAfter)}`, me: fmt.sar(q.spendAfter), tip: t('rv.c.paysTip', { v: fmt.sar(q.spendBefore) }) },
    { k: t('rv.c.saving'), ai: fmt.sarSigned(qAi.customerSavingSar), me: fmt.sarSigned(q.customerSavingSar), tip: t('rv.c.savingTip') },
    { k: t('rv.c.capacity'), ai: `${cap(qAi)} / ${fmt.gb(qAi.predictedGb)}`, me: `${cap(q)} / ${fmt.gb(q.predictedGb)}`, tip: t('rv.c.capacityTip') },
    { k: t('rv.c.revenue'), ai: fmt.sarSigned(qAi.revenueDeltaSar), me: fmt.sarSigned(q.revenueDeltaSar) },
    ...(showFinal ? [
      { k: t('rv.c.cost'), ai: fmt.sar(qAi.offerCostSar), me: fmt.sar(q.offerCostSar) },
      { k: t('rv.c.duration', { n: q.durationMonths }), ai: fmt.sarSigned(qAi.revenueOverDurationSar), me: fmt.sarSigned(q.revenueOverDurationSar) },
    ] : []),
  ];
  return (
    <div className="rv-compare" data-tour="rv-compare">
      <div className="row between gap-2 wrap"><span className="field-label">{t('rv.c.title')}</span><Prov kind="estimated" /></div>
      <div className="table-wrap" tabIndex={0} role="region" aria-label={t('rv.c.title')}>
        <table className="table compact rv-ctable">
          <thead><tr><th scope="col"><span className="sr-only">{t('rv.c.metric')}</span></th><th scope="col">{t('rv.c.ai')}</th>{showFinal && <th scope="col" className="rv-col-me">{t('rv.c.final')}</th>}</tr></thead>
          <tbody>
            <tr><th scope="row" className="small muted">{t('rv.c.offer')}</th><td className="small">{L(aiOpt.summary)}</td>{showFinal && <td className="small rv-col-me">{L(finalOpt.summary)}</td>}</tr>
            {rows.map((r) => (
              <tr key={r.k}>
                <th scope="row" className="small muted">{r.tip ? <Hint label={r.tip}>{r.k}</Hint> : r.k}</th>
                <td><Num>{r.ai}</Num></td>
                {showFinal && <td className={cx('rv-col-me', r.ai !== r.me && 'rv-changed')}><Num>{r.me}</Num></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">{t('rv.c.note')}</p>
    </div>
  );
}


/**
 * Before / after and the two impacts (customer and business). Every money figure is an estimate on sample plan data;
 * contribution uses the proposed margin from the ROI page; revenue at stake is what leaves IF the customer leaves — not a proven retention gain.
 */
function Impact({ customerId, q, qAi, after, modified }: { customerId: string; q: Quote; qAi: Quote; after: string; modified: boolean }) {
  const { t, L, fmt } = useI18n();
  const plan = planById[DATA.subscriptions[customerId].planId];
  const capNow = plan.dataAllowanceGb;
  const cap = (v: number | null) => (v === null ? t('common.unlimited') : fmt.gb(v));
  const m = ROI_DEFAULTS.margin;
  const contrib = (x: Quote) => x.revenueDeltaSar * m - x.offerCostSar / Math.max(1, x.durationMonths);
  const atStake = q.spendBefore * 12;
  const shortNow = capNow !== null && q.predictedGb > capNow;
  const Delta = ({ now, ai, fmtv, invert }: { now: number; ai: number; fmtv: (n: number) => string; invert?: boolean }) => (modified && Math.round(now) !== Math.round(ai)
    ? <span className={cx('imp-delta', (now > ai) !== !!invert ? 'up' : 'down')}>{t('rv.i.vsAi', { v: fmtv(now - ai) })}</span> : null);
  return (
    <section className="imp" data-tour="rv-impact" aria-label={t('rv.i.title')}>
      <div className="row between gap-2 wrap"><h3 className="imp-h">{t('rv.i.title')}</h3><Prov kind="estimated" /></div>
      <div className="imp-ba">
        <div className="imp-card">
          <span className="overline">{t('rv.i.before')}</span>
          <strong>{L(plan.name)}</strong>
          <dl className="imp-kv">
            <dt>{t('rv.i.capacity')}</dt><dd><Num>{cap(capNow)}</Num></dd>
            <dt>{t('rv.i.need')}</dt><dd><Num>{fmt.gb(Math.round(q.predictedGb))}</Num></dd>
            <dt>{t('rv.i.pays')}</dt><dd><Num>{fmt.sar(q.spendBefore)}</Num></dd>
          </dl>
          <span className={cx('imp-flag', shortNow ? 'bad' : 'ok')}>{shortNow ? t('rv.i.shortNow') : t('rv.i.fitsNow')}</span>
        </div>
        <span className="imp-arrow" aria-hidden>→</span>
        <div className="imp-card after">
          <span className="overline">{t('rv.i.after')}</span>
          <strong className="imp-after">{after}</strong>
          <dl className="imp-kv">
            <dt>{t('rv.i.capacity')}</dt><dd><Num>{cap(q.capacityGb)}</Num></dd>
            <dt>{t('rv.i.need')}</dt><dd><Num>{fmt.gb(Math.round(q.predictedGb))}</Num></dd>
            <dt>{t('rv.i.pays')}</dt><dd><Num>{fmt.sar(q.spendAfter)}</Num></dd>
          </dl>
          <span className={cx('imp-flag', q.coversNeed ? 'ok' : 'bad')}>{q.coversNeed ? t('rv.i.covers') : t('rv.i.notCovers')}</span>
        </div>
      </div>
      <div className="imp-grid">
        <div className="imp-col">
          <div className="field-label">{t('rv.i.customer')}</div>
          <div className="imp-tile"><span className="imp-l">{q.customerSavingSar >= 0 ? t('rv.i.saving') : t('rv.i.extraCost')}</span><Num className="imp-v">{fmt.sar(Math.abs(q.customerSavingSar))}</Num><span className="imp-s muted">{t('rv.i.perMonth')}</span><Delta now={q.customerSavingSar} ai={qAi.customerSavingSar} fmtv={fmt.sarSigned} /></div>
          <div className="imp-tile"><span className="imp-l">{t('rv.i.dataFit')}</span><span className="imp-v">{q.coversNeed ? t('rv.i.yes') : t('rv.i.no')}</span><span className="imp-s muted">{q.capacityGb === null ? t('common.unlimited') : t('rv.i.headroom', { gb: fmt.gb(Math.round(q.capacityGb - q.predictedGb)) })}</span></div>
        </div>
        <div className="imp-col">
          <div className="field-label">{t('rv.i.business')}</div>
          <div className="imp-tile"><span className="imp-l">{t('rv.i.revenue')}</span><Num className={cx('imp-v', q.revenueDeltaSar < 0 && 'tone-error-text')}>{fmt.sarSigned(q.revenueDeltaSar)}</Num><span className="imp-s muted">{t('rv.i.perMonth')}</span><Delta now={q.revenueDeltaSar} ai={qAi.revenueDeltaSar} fmtv={fmt.sarSigned} /></div>
          <div className="imp-tile"><span className="imp-l">{t('rv.i.cost')}</span><Num className="imp-v">{fmt.sar(q.offerCostSar)}</Num><span className="imp-s muted">{t('rv.i.overN', { n: q.durationMonths })}</span><Delta now={q.offerCostSar} ai={qAi.offerCostSar} fmtv={fmt.sarSigned} invert /></div>
          <div className="imp-tile"><span className="imp-l"><Hint label={t('rv.i.contribTip', { m: Math.round(m * 100) })}>{t('rv.i.contrib')}</Hint></span><Num className={cx('imp-v', contrib(q) < 0 && 'tone-error-text')}>{fmt.sarSigned(contrib(q))}</Num><span className="imp-s muted">{t('rv.i.perMonth')} · {t('rv.i.proposedMargin', { m: Math.round(m * 100) })}</span><Delta now={contrib(q)} ai={contrib(qAi)} fmtv={fmt.sarSigned} /></div>
          <div className="imp-tile"><span className="imp-l"><Hint label={t('rv.i.atStakeTip')}>{t('rv.i.atStake')}</Hint></span><Num className="imp-v">{fmt.sar(atStake)}</Num><span className="imp-s muted">{t('rv.i.perYear')}</span></div>
        </div>
      </div>
      <p className="small muted">{t('rv.i.note')}</p>
    </section>
  );
}

/* ---------- 3 · Customer message & delivery (Stage 04) ---------- */
function Delivery({ rec }: { rec: Recommendation }) {
  const { t, L, fmt } = useI18n();
  const { view, state, dispatch } = useDemo();
  const toast = useToast();
  const c = customerById[rec.customerId];
  const a = view.analyses[c.id];
  const n = notifFor(rec, state.notifications);
  const svc = useMemo(() => createSimulatedMessaging(dispatch), [dispatch]);
  const [channel, setChannel] = useState<NotificationChannel>(defaultChannel(c));
  const [lang, setLang] = useState<Lang>(c.preferredLanguage);
  const [withName, setWithName] = useState(true);
  const [text, setText] = useState('');
  const [when, setWhen] = useState<'now' | 'recommended' | 'custom'>('now');
  const [custom, setCustom] = useState(toLocal(ANCHOR + D + 10 * H));
  const regen = (l: Lang, nm: boolean) => setText(composeMessage(c.id, rec.option, a.forecast, l, nm));
  useEffect(() => { if (n?.status === 'approved') { setChannel(n.channel); setLang(n.language); regen(n.language, true); setWithName(true); setWhen(rec.recommendedTiming.sendAt ? 'recommended' : 'now'); } }, [n?.id, n?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const decided = rec.status !== 'pending' && rec.status !== 'escalated';
  const title = <span className="row gap-2"><StageBadge n={4} />{t('rv.dl.title')}</span>;
  if (!decided || !n) {
    const why = !decided ? t('rv.dl.locked') : !ACTIONABLE(rec.type) || rec.status === 'rejected' ? t('rv.dl.none') : t('rv.dl.legacy');
    return (
      <Card title={title} subtitle={t('rv.dl.sub')} tour="rv-delivery">
        <div className="rv-locked"><ShieldCheck size={18} aria-hidden /><span>{why}</span></div>
      </Card>
    );
  }

  const eligible = channelEligible(c, channel);
  const sendAt = when === 'now' ? null : when === 'recommended' ? rec.recommendedTiming.sendAt : new Date(custom).getTime();
  const send = async () => {
    const r = await svc.dispatch({ notificationId: n.id, channel, language: lang, message: text.trim(), sendAt });
    toast({ tone: 'success', title: r.status === 'sent' ? t('rv.toast.sent') : t('rv.toast.scheduled', { when: fmt.dateTime(sendAt ?? Date.now()) }), body: t('rv.toast.sim') });
  };

  if (n.status === 'approved') {
    return (
      <Card title={title} subtitle={t('rv.dl.sub')} tour="rv-delivery" actions={<Tag tone="sim">{t('rv.dl.simTag')}</Tag>}>
        <div className="rv-deliver">
          <div className="stack">
            <dl className="kv small rv-recipient">
              <dt>{t('rv.dl.recipient')}</dt><dd>{L(c.name)} · <Num>{c.msisdnMasked}</Num></dd>
              <dt>{t('rv.dl.prefLang')}</dt><dd>{c.preferredLanguage === 'ar' ? 'العربية' : 'English'}</dd>
              <dt>{t('rv.dl.consent')}</dt><dd className="row gap-1 wrap">{(['sms', 'app_push', 'email'] as const).map((k) => <span key={k} className={cx('tag', c.consent[k] ? 'tag-ok' : 'tag-off')}>{c.consent[k] ? <Check size={11} aria-hidden /> : <Ban size={11} aria-hidden />}{t(`ch.${k}` as StringKey)}</span>)}</dd>
              <dt>{t('rv.dl.approvedBy')}</dt><dd>{n.approvedBy ? L(employeeById[n.approvedBy].name) : '—'}</dd>
            </dl>
            <div className="grid g-2">
              <Field label={t('dec.channel')} htmlFor="rv-ch">
                <Select id="rv-ch" value={channel} onChange={(e) => setChannel(e.target.value as NotificationChannel)}>
                  {(['sms', 'app_push', 'email', 'crm'] as NotificationChannel[]).map((ch) => <option key={ch} value={ch}>{t(`ch.${ch}` as StringKey)}{!channelEligible(c, ch) ? ` — ${t('dec.noConsent')}` : ''}</option>)}
                </Select>
              </Field>
              <Field label={t('dec.language')}>
                <Segmented label={t('dec.language')} value={lang} onChange={(l) => { setLang(l); regen(l, withName); }} items={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
              </Field>
            </div>
            {!eligible && <Alert tone="error">{t('dec.consentBlock')}</Alert>}
            <div className="row gap-2"><Switch checked={withName} onChange={(v) => { setWithName(v); regen(lang, v); }} label={t('rv.dl.withName')} /><span className="small">{t('rv.dl.withName')}</span></div>
            <Field label={t('rv.dl.message')} htmlFor="rv-msg" counter={`${text.length}/${MAX_MESSAGE}`} helper={t('rv.dl.messageHelp')}>
              <TextArea id="rv-msg" rows={5} maxLength={MAX_MESSAGE} value={text} onChange={(e) => setText(e.target.value)} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} />
            </Field>
            <Field label={t('dec.timing')}>
              <div className="col gap-2" data-tour="rv-when">
                <Segmented label={t('dec.timing')} value={when} onChange={setWhen} items={[{ value: 'now', label: t('dec.now') }, ...(rec.recommendedTiming.sendAt ? [{ value: 'recommended' as const, label: t('dec.recommended') }] : []), { value: 'custom', label: t('dec.custom') }]} />
                {when === 'recommended' && rec.recommendedTiming.sendAt && <span className="small muted">{t(`trig.${rec.recommendedTiming.action}` as StringKey)} · <Num>{fmt.dateTime(rec.recommendedTiming.sendAt)}</Num></span>}
                {when === 'custom' && <input type="datetime-local" className="input" value={custom} min={toLocal(Date.now())} onChange={(e) => setCustom(e.target.value)} aria-label={t('dec.custom')} />}
              </div>
            </Field>
            <div className="rv-bar">
              <span className="small muted grow">{t('rv.dl.safe')}</span>
              <Button variant="primary" disabled={!eligible || !text.trim()} iconStart={sendAt === null ? <Send size={16} /> : <CalendarClock size={16} />} onClick={send} data-tour="rv-send">
                {sendAt === null ? t('rv.dl.sendNow') : t('rv.dl.schedule')}
              </Button>
            </div>
          </div>
          <div className="rv-phone" data-tour="rv-preview">
            <div className="row gap-2 small muted"><MessageSquareText size={14} aria-hidden />{t('dec.livePreview')}</div>
            <NotificationPreview channel={channel === 'app_push' ? 'app_push' : 'sms'} message={text} lang={lang} />
          </div>
        </div>
      </Card>
    );
  }
  return (
    <Card title={title} subtitle={t('rv.dl.subTrack')} tour="rv-delivery" actions={<Tag tone="sim">{t('rv.dl.simTag')}</Tag>}>
      <div className="rv-deliver">
        <DeliveryTrack recId={rec.id} />
        <div className="rv-phone">
          <NotificationPreview channel={n.channel === 'app_push' ? 'app_push' : 'sms'} message={n.message} lang={n.language} />
        </div>
      </div>
    </Card>
  );
}

/** Delivery status timeline with retry and simulated customer replies. Real and simulated states are always labelled. */
export function DeliveryTrack({ recId }: { recId: string }) {
  const { t, L, fmt } = useI18n();
  const { view, state, dispatch } = useDemo();
  const rec = view.recList.find((r) => r.id === recId)!;
  const n = notifFor(rec, state.notifications)!;
  const svc = useMemo(() => createSimulatedMessaging(dispatch), [dispatch]);
  const c = customerById[n.customerId];
  const steps: { k: string; at: number | null; on: boolean; label: string }[] = [
    { k: 'approved', at: rec.decidedAt ?? null, on: true, label: t('rv.tr.approved', { who: n.approvedBy ? L(employeeById[n.approvedBy].name) : '—' }) },
    { k: 'scheduled', at: n.scheduledFor, on: n.status !== 'approved', label: n.status === 'scheduled' ? t('rv.tr.scheduled', { when: fmt.dateTime(n.scheduledFor ?? 0) }) : t('rv.tr.queued') },
    { k: 'sent', at: n.sentAt, on: !!n.sentAt, label: t('rv.tr.sent', { ch: t(`ch.${n.channel}` as StringKey) }) },
    { k: 'delivered', at: n.deliveredAt, on: !!n.deliveredAt, label: n.status === 'failed' ? t('rv.tr.failed') : t('rv.tr.delivered') },
    { k: 'response', at: n.respondedAt, on: n.status === 'accepted' || n.status === 'rejected', label: n.status === 'accepted' ? t('ns.accepted') : n.status === 'rejected' ? t('ns.rejected') : t('rv.tr.awaiting') },
  ];
  return (
    <div className="stack" data-tour="rv-track">
      <div className="row gap-2 wrap"><span className="small">{t('rv.tr.status')}</span><NotifStatusPill status={n.status} /><span className="small muted">· {L(c.name)} · {t(`ch.${n.channel}` as StringKey)} · {t('rv.tr.attempts', { n: n.attempts ?? 0 })}</span></div>
      <ol className="rv-track">
        {steps.map((s) => (
          <li key={s.k} className={cx(s.on && 'on', s.k === 'delivered' && n.status === 'failed' && 'bad')}>
            <span className="rv-track-dot" aria-hidden>{s.k === 'delivered' && n.status === 'failed' ? <CircleAlert size={12} /> : s.on ? <Check size={12} strokeWidth={2.5} /> : null}</span>
            <span className="col" style={{ alignItems: 'flex-start' }}><span className="small">{s.label}</span>{s.at && s.on ? <Num className="small muted">{fmt.dateTime(s.at)}</Num> : null}</span>
          </li>
        ))}
      </ol>
      {n.status === 'failed' && <Alert tone="error" title={t('rv.tr.failedTitle')} action={<Button size="sm" iconStart={<RotateCw size={14} />} onClick={() => svc.retry(n.id)}>{t('rv.tr.retry')}</Button>}>{t(`rv.fail.${n.failureReason ?? 'unreachable'}` as StringKey)}</Alert>}
      {n.status === 'scheduled' && <div className="row gap-2"><Button size="sm" iconStart={<Send size={14} />} onClick={() => dispatch({ type: 'SEND_NOW', notifId: n.id, now: Date.now() })}>{t('nt.sendNow')}</Button></div>}
      {n.status === 'delivered' && (
        <div className="row gap-2 wrap" data-tour="rv-respond">
          <span className="small muted">{t('rv.tr.simReply')}</span>
          <Button size="sm" iconStart={<BadgeCheck size={14} />} onClick={() => dispatch({ type: 'RESPOND', notifId: n.id, response: 'accepted', now: Date.now() })}>{t('nt.simAccept')}</Button>
          <Button size="sm" variant="ghost" iconStart={<Ban size={14} />} onClick={() => dispatch({ type: 'RESPOND', notifId: n.id, response: 'rejected', now: Date.now() })}>{t('nt.simDecline')}</Button>
        </div>
      )}
      <p className="small muted">{t('rv.tr.note')}</p>
    </div>
  );
}

export function RecNotFound({ id }: { id: string }) {
  const { t } = useI18n();
  const { nav } = useDemo();
  return <EmptyState title={t('rv.notFound')} body={id} action={<Button onClick={() => nav({ page: 'recommendations' })}>{t('rv.back')}</Button>} />;
}
