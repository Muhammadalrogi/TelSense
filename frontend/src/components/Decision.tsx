import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Ban, CalendarClock, Check, Eye, Send, TriangleAlert } from 'lucide-react';
import { useI18n, type StringKey } from '../i18n';
import { useDemo, type Decision } from '../store/demo';
import { ANCHOR, customerById, D, H } from '../store/seed';
import { draftFor } from '../services/engine';
import type { Lang, NotificationChannel, OfferOption, Recommendation } from '../store/types';
import { Alert, Button, cx, Field, Modal, Num, Segmented, Select, TextArea, useToast } from './ui';
import { RecIcon, RecTypeChip } from './ui/status';
import { NotificationPreview } from './Widgets';

export type DecisionMode = 'approve' | 'modify' | 'schedule' | 'reject' | 'preview';

const toLocal = (t: number) => { const d = new Date(t); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

export function OptionCard({ o, on, onClick, primary }: { o: OfferOption; on: boolean; onClick: () => void; primary?: boolean }) {
  const { L, t, fmt } = useI18n();
  return (
    <button type="button" className={cx('opt', on && 'on')} onClick={onClick} role="radio" aria-checked={on}>
      <span className="opt-ic"><RecIcon type={o.type} /></span>
      <span className="col grow" style={{ alignItems: 'flex-start', gap: 2 }}>
        <span className="row gap-2 wrap"><strong className="small">{t(`rec.${o.type}` as StringKey)}</strong>{primary && <span className="tag tag-brand">{t('rec.recommended')}</span>}</span>
        <span className="small">{L(o.summary)}</span>
        {(o.monthlySavingSar || o.priceSar !== undefined) && (
          <span className="small muted row gap-2 wrap">
            {o.priceSar !== undefined && <span>{t('rec.price')}: <Num>{fmt.sar(o.priceSar)}</Num></span>}
            {!!o.monthlySavingSar && <span>{t('rec.saving')}: <Num>{fmt.sar(o.monthlySavingSar)}</Num></span>}
          </span>
        )}
      </span>
      <span className="opt-radio" aria-hidden />
    </button>
  );
}

export function DecisionDialog({ rec, mode, onClose }: { rec: Recommendation | null; mode: DecisionMode; onClose: () => void }) {
  const { t, L, fmt, lang: uiLang } = useI18n();
  const { dispatch, view, state, me, can } = useDemo();
  const toast = useToast();
  const c = rec ? customerById[rec.customerId] : null;
  const options = useMemo(() => (rec ? [rec.option, ...rec.alternatives.filter((a) => a.type !== 'keep_plan')] : []), [rec]);
  const [optIdx, setOptIdx] = useState(0);
  const [channel, setChannel] = useState<NotificationChannel>('sms');
  const [msgLang, setMsgLang] = useState<Lang>('ar');
  const [when, setWhen] = useState<'now' | 'recommended' | 'custom'>('recommended');
  const [custom, setCustom] = useState('');
  const [text, setText] = useState('');
  const [reason, setReason] = useState('not_relevant');
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!rec || !c) return;
    setOptIdx(0);
    setChannel(c.consent.sms ? 'sms' : c.consent.app_push ? 'app_push' : 'crm');
    setMsgLang(c.preferredLanguage);
    setWhen(mode === 'schedule' ? 'custom' : rec.recommendedTiming.sendAt ? 'recommended' : 'now');
    setCustom(toLocal(rec.recommendedTiming.sendAt ?? ANCHOR + D + 10 * H));
    setText(rec.notificationDraft[c.preferredLanguage]);
    setReason('not_relevant'); setNote('');
  }, [rec?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rec || !c) return null;
  const a = view.analyses[c.id];
  const opt = options[optIdx] ?? rec.option;
  const draft = optIdx === 0 ? rec.notificationDraft : draftFor(opt, a.forecast.depletionDate);
  const changedOption = optIdx !== 0;
  const changedText = text.trim() !== draft[msgLang].trim();
  const isEmployee = state.route.role === 'employee';
  const mustEscalate = isEmployee && rec.requiresEscalation && !can('approve_above_limit');
  const consentOk = channel === 'crm' || (channel === 'sms' ? c.consent.sms : channel === 'app_push' ? c.consent.app_push : c.consent.email);
  const sendAt = when === 'now' ? null : when === 'recommended' ? rec.recommendedTiming.sendAt : new Date(custom).getTime();

  const pickOption = (i: number) => { setOptIdx(i); const d = i === 0 ? rec.notificationDraft : draftFor(options[i], a.forecast.depletionDate); setText(d[msgLang]); };
  const pickLang = (l: Lang) => { setMsgLang(l); setText(draft[l]); };

  const submit = (decision: Decision) => {
    const final: Decision = decision === 'approved' && (changedOption || changedText) ? 'modified' : decision;
    const d = { ...draft, [msgLang]: text };
    dispatch({ type: 'DECIDE', now: Date.now(), input: { recId: rec.id, decision: final, by: me.id, option: opt, draft: d, channel, sendAt, language: msgLang, note: decision === 'rejected' ? `${reason}${note ? `: ${note}` : ''}` : note || undefined } });
    const title = final === 'rejected' ? t('dec.toast.rejected') : final === 'escalated' ? t('dec.toast.escalated') : sendAt === null ? t('dec.toast.sent') : t('dec.toast.scheduled', { when: fmt.dateTime(sendAt) });
    toast({ tone: final === 'rejected' ? 'info' : 'success', title, body: `${L(c.name)} · ${rec.id}` });
    onClose();
  };

  if (mode === 'preview') {
    return (
      <Modal open onClose={onClose} title={t('dec.previewTitle')} size="lg" tour="notif-preview"
        footer={<Button onClick={onClose}>{t('common.close')}</Button>}>
        <div className="preview-grid">
          <div className="stack">
            <Field label={t('dec.channel')}><Segmented label={t('dec.channel')} value={channel === 'app_push' ? 'app_push' : 'sms'} onChange={(v) => setChannel(v)} items={[{ value: 'sms', label: t('ch.sms') }, { value: 'app_push', label: t('ch.app_push') }]} /></Field>
            <Field label={t('dec.language')}><Segmented label={t('dec.language')} value={msgLang} onChange={pickLang} items={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} /></Field>
            <Alert tone="neutral">{t('dec.simNote')}</Alert>
          </div>
          <NotificationPreview channel={channel} message={draft[msgLang]} lang={msgLang} />
        </div>
      </Modal>
    );
  }

  if (mode === 'reject') {
    return (
      <Modal open onClose={onClose} title={t('dec.rejectTitle')} size="sm"
        footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="danger" iconStart={<Ban size={16} />} onClick={() => submit('rejected')}>{t('dec.reject')}</Button></>}>
        <div className="stack">
          <p className="small muted">{L(rec.option.summary)}</p>
          <Field label={t('dec.reason')} htmlFor="rej-r">
            <Select id="rej-r" value={reason} onChange={(e) => setReason(e.target.value)}>
              {['not_relevant', 'customer_contacted_recently', 'offer_cost', 'data_issue', 'other'].map((r) => <option key={r} value={r}>{t(`dec.r.${r}` as StringKey)}</option>)}
            </Select>
          </Field>
          <Field label={t('dec.note')} htmlFor="rej-n"><TextArea id="rej-n" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
      </Modal>
    );
  }

  const primaryLabel = mustEscalate ? t('dec.escalate') : sendAt === null ? t('dec.approveSend') : t('dec.approveSchedule');
  return (
    <Modal open onClose={onClose} title={mode === 'modify' ? t('dec.modifyTitle') : mode === 'schedule' ? t('dec.scheduleTitle') : t('dec.approveTitle')} size="lg" tour="decision-dialog"
      footer={<>
        <span className="small muted grow">{changedOption || changedText ? t('dec.willModify') : ''}</span>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        {mustEscalate
          ? <Button variant="primary" iconStart={<ArrowUpRight size={16} />} onClick={() => submit('escalated')}>{primaryLabel}</Button>
          : <Button variant="primary" iconStart={sendAt === null ? <Send size={16} /> : <CalendarClock size={16} />} disabled={!consentOk || !text.trim()} onClick={() => submit('approved')} data-tour="approve-confirm">{primaryLabel}</Button>}
      </>}>
      <div className="dec-grid">
        <div className="stack">
          <div>
            <div className="field-label">{t('dec.option')}</div>
            <div className="col gap-2" role="radiogroup" aria-label={t('dec.option')}>
              {options.map((o, i) => <OptionCard key={i} o={o} on={i === optIdx} primary={i === 0} onClick={() => pickOption(i)} />)}
            </div>
          </div>
          {mustEscalate && <Alert tone="warning" title={t('dec.limitTitle')}>{t('dec.limitBody', { limit: fmt.sar(40), cost: fmt.sar(rec.estimatedBusinessImpact.offerCostSar) })}</Alert>}
          <div className="grid g-2">
            <Field label={t('dec.channel')} htmlFor="d-ch">
              <Select id="d-ch" value={channel} onChange={(e) => setChannel(e.target.value as NotificationChannel)}>
                {(['sms', 'app_push', 'email', 'crm'] as NotificationChannel[]).map((ch) => <option key={ch} value={ch}>{t(`ch.${ch}` as StringKey)}{ch !== 'crm' && !(ch === 'sms' ? c.consent.sms : ch === 'app_push' ? c.consent.app_push : c.consent.email) ? ` — ${t('dec.noConsent')}` : ''}</option>)}
              </Select>
            </Field>
            <Field label={t('dec.language')}>
              <Segmented label={t('dec.language')} value={msgLang} onChange={pickLang} items={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
            </Field>
          </div>
          {!consentOk && <Alert tone="error">{t('dec.consentBlock')}</Alert>}
          <Field label={t('dec.timing')}>
            <div className="col gap-2" data-tour="schedule">
              <Segmented label={t('dec.timing')} value={when} onChange={setWhen} items={[
                { value: 'now', label: t('dec.now') },
                ...(rec.recommendedTiming.sendAt ? [{ value: 'recommended' as const, label: t('dec.recommended') }] : []),
                { value: 'custom', label: t('dec.custom') },
              ]} />
              {when === 'recommended' && rec.recommendedTiming.sendAt && <span className="small muted">{t(`trig.${rec.recommendedTiming.action}` as StringKey)} · <Num>{fmt.dateTime(rec.recommendedTiming.sendAt)}</Num></span>}
              {when === 'custom' && <input type="datetime-local" className="input" value={custom} min={toLocal(Date.now())} onChange={(e) => setCustom(e.target.value)} aria-label={t('dec.custom')} />}
            </div>
          </Field>
          <Field label={t('dec.message')} htmlFor="d-msg" counter={`${text.length}/320`} helper={t('dec.messageHelp')}>
            <TextArea id="d-msg" rows={4} maxLength={320} value={text} onChange={(e) => setText(e.target.value)} dir={msgLang === 'ar' ? 'rtl' : 'ltr'} lang={msgLang} />
          </Field>
        </div>
        <div className="dec-side">
          <div className="row gap-2 small muted"><Eye size={14} aria-hidden />{t('dec.livePreview')}</div>
          <NotificationPreview channel={channel === 'app_push' ? 'app_push' : 'sms'} message={text} lang={msgLang} when={sendAt ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(sendAt) : undefined} />
          <div className="dec-facts">
            <RecTypeChip type={opt.type} />
            <dl className="kv small">
              <dt>{t('rec.customerBenefit')}</dt><dd>{opt.monthlySavingSar ? <Num>{fmt.sar(opt.monthlySavingSar)}</Num> : opt.extraDataGb ? <Num>{fmt.gb(opt.extraDataGb)}</Num> : opt.type === rec.option.type ? L(rec.estimatedCustomerBenefit.description) : '—'}</dd>
              <dt>{t('rec.offerCost')}</dt><dd><Num>{fmt.sar(rec.estimatedBusinessImpact.offerCostSar)}</Num> <span className="tag tag-sim">{t('est.short')}</span></dd>
            </dl>
            <p className="small muted row gap-1"><TriangleAlert size={13} aria-hidden />{t('dec.simNote')}</p>
          </div>
        </div>
      </div>
      <span className="sr-only">{uiLang}</span>
    </Modal>
  );
}

/** Convenience hook: owns the dialog state for a page. */
export function useDecision() {
  const [st, setSt] = useState<{ rec: Recommendation | null; mode: DecisionMode }>({ rec: null, mode: 'approve' });
  const open = (rec: Recommendation, mode: DecisionMode) => setSt({ rec, mode });
  const dialog = <DecisionDialog rec={st.rec} mode={st.mode} onClose={() => setSt({ rec: null, mode: 'approve' })} />;
  return { open, dialog };
}

export function DecisionButtons({ rec, open, compact }: { rec: Recommendation; open: (r: Recommendation, m: DecisionMode) => void; compact?: boolean }) {
  const { t } = useI18n();
  const { state } = useDemo();
  const decided = rec.status !== 'pending' && !(rec.status === 'escalated' && state.route.role === 'admin');
  if (decided) return null;
  return (
    <div className={cx('row gap-2 wrap', compact && 'dec-btns-compact')} data-tour="rec-actions">
      <Button variant="primary" size={compact ? 'sm' : 'md'} iconStart={<Check size={16} />} onClick={() => open(rec, 'approve')} data-tour="approve-btn">{t('dec.approve')}</Button>
      <Button size={compact ? 'sm' : 'md'} onClick={() => open(rec, 'modify')}>{t('dec.modify')}</Button>
      <Button size={compact ? 'sm' : 'md'} iconStart={<CalendarClock size={16} />} onClick={() => open(rec, 'schedule')}>{t('dec.schedule')}</Button>
      <Button size={compact ? 'sm' : 'md'} variant="ghost" iconStart={<Eye size={16} />} onClick={() => open(rec, 'preview')} data-tour="preview-btn">{t('dec.preview')}</Button>
      <Button size={compact ? 'sm' : 'md'} variant="danger-outline" iconStart={<Ban size={16} />} onClick={() => open(rec, 'reject')}>{t('dec.reject')}</Button>
    </div>
  );
}
