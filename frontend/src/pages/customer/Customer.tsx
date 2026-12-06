import { useEffect, useRef, useState } from 'react';
import { Check, CircleCheck, Copy, Inbox, Lightbulb, LoaderCircle, MessageSquare, MessageSquareWarning, Paperclip, Plus, Wand2, ArrowRight, Bell, Star } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n';
import { DEMO_TICKET, useDemo } from '../../store/demo';
import { CATEGORIES, PERSONAS, REGIONS, regionById } from '../../store/reference';
import type { CategoryId, CustomerStatus, RegionId, Ticket, TicketType } from '../../store/types';
import { toCustomerStatus } from '../../lib/metrics';
import { Alert, Button, Card, cx, EmptyState, Field, Input, Num, PageHeader, Select, Switch, TextArea, useToast } from '../../components/ui';
import { CustomerStatusPill, TypeTag } from '../../components/ui/status';

export function Submit() {
  const { state, submit, nav } = useDemo();
  const { t, L } = useI18n();
  const [type, setType] = useState<TicketType>('complaint');
  const [category, setCategory] = useState<CategoryId | ''>('');
  const [region, setRegion] = useState<RegionId | ''>(PERSONAS.customer.region);
  const [district, setDistrict] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sample, setSample] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const toast = useToast();
  // If the demo ticket is created elsewhere while this page is open (guided tour "Do it for me"), show its confirmation.
  const prevDemo = useRef(state.demo.ticketId);
  useEffect(() => {
    if (!prevDemo.current && state.demo.ticketId && !doneId) setDoneId(state.demo.ticketId);
    prevDemo.current = state.demo.ticketId;
  }, [state.demo.ticketId, doneId]);

  const fill = () => {
    setType(DEMO_TICKET.type); setCategory(DEMO_TICKET.category); setRegion(DEMO_TICKET.region);
    setDistrict(L(DEMO_TICKET.district)); setTitle(L(DEMO_TICKET.title)); setBody(L(DEMO_TICKET.body)); setSample(true); setErrors({});
  };
  const send = () => {
    const e: Record<string, boolean> = { category: !category, region: !region, title: title.trim().length < 5, body: body.trim().length < 20 };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSending(true);
    setTimeout(() => {
      const isSample = sample && title === L(DEMO_TICKET.title) && body === L(DEMO_TICKET.body);
      const id = submit({ type, category: category as CategoryId, region: region as RegionId, district: isSample ? DEMO_TICKET.district : district || L(regionById[region as RegionId].name),
        title: isSample ? DEMO_TICKET.title : title, body: isSample ? DEMO_TICKET.body : body, sample: isSample });
      setSending(false); setDoneId(id);
      toast({ tone: 'success', title: t('portal.submittedToast'), body: id });
    }, 900);
  };

  if (doneId) return (
    <div data-tour="submit-form"><Card>
      <div className="empty" style={{ paddingBlock: 48 }}>
        <span className="insight-ic tone-success" style={{ inlineSize: 48, blockSize: 48, background: 'var(--bg)', color: 'var(--fg)', borderRadius: 8 }}><CircleCheck size={26} /></span>
        <strong style={{ fontSize: 18 }}>{t('portal.thanks')}</strong>
        <p>{t('portal.thanksBody')}</p>
        <div className="row gap-2" style={{ background: 'var(--ts-bg-sunken)', border: '1px solid var(--ts-border-default)', borderRadius: 6, padding: '10px 16px' }}>
          <span className="small muted">{t('portal.ref')}</span><Num className="mono strong" >{doneId}</Num>
          <button className="iconbtn iconbtn-sm" aria-label={t('portal.copy')} data-tip={t('portal.copy')} onClick={() => { navigator.clipboard?.writeText(doneId); toast({ tone: 'info', title: t('portal.copied') }); }}><Copy size={14} /></button>
        </div>
        <div className="row gap-2" style={{ marginBlockStart: 12 }}>
          <Button variant="primary" iconEnd={<ArrowRight size={16} className="flip-rtl" />} onClick={() => nav({ page: 'ticket', id: doneId })}>{t('portal.track')}</Button>
          <Button onClick={() => { setDoneId(null); setTitle(''); setBody(''); setCategory(''); setSample(false); }}>{t('portal.another')}</Button>
        </div>
      </div>
    </Card></div>
  );

  const types: { v: TicketType; icon: typeof Inbox }[] = [{ v: 'complaint', icon: MessageSquareWarning }, { v: 'suggestion', icon: Lightbulb }, { v: 'general', icon: MessageSquare }];
  return (
    <>
      <PageHeader title={t('portal.submitTitle')} subtitle={t('portal.submitSub')}
        actions={<Button variant="ghost" iconStart={<Wand2 size={16} />} onClick={fill} data-tour="fill-sample">{t('portal.fillSample')}</Button>} />
      {state.demo.ticketId && <div style={{ marginBlockEnd: 16 }}><Alert tone="info" title={t('portal.alreadyDemo')} action={<Button size="sm" onClick={() => nav({ page: 'ticket', id: state.demo.ticketId })}>{t('portal.track')}</Button>}>{t('portal.alreadyDemoBody', { id: state.demo.ticketId })}</Alert></div>}
      <Card tour="submit-form">
        <form className="col gap-5" onSubmit={(e) => { e.preventDefault(); send(); }} noValidate>
          <div className="col gap-2">
            <span className="field-label">{t('portal.type')}<span className="req"> *</span></span>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }} role="radiogroup" aria-label={t('portal.type')}>
              {types.map((x) => (
                <button type="button" key={x.v} role="radio" aria-checked={type === x.v} className={cx('radio-card', type === x.v && 'on')} onClick={() => setType(x.v)}>
                  <x.icon size={18} /><span className="col"><strong>{t(`type.${x.v}` as StringKey)}</strong><span className="small muted">{t(`type.${x.v}.hint` as StringKey)}</span></span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Field label={t('portal.topic')} required error={errors.category ? t('portal.required') : undefined} htmlFor="cat">
              <Select id="cat" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)} aria-invalid={errors.category || undefined}>
                <option value="">{t('portal.choose')}</option>
                {(Object.keys(CATEGORIES) as CategoryId[]).map((c) => <option key={c} value={c}>{L(CATEGORIES[c].name)}</option>)}
              </Select>
            </Field>
            <Field label={t('col.region')} required error={errors.region ? t('portal.required') : undefined} htmlFor="reg">
              <Select id="reg" value={region} onChange={(e) => setRegion(e.target.value as RegionId)}>
                <option value="">{t('portal.choose')}</option>
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{L(r.name)}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={t('portal.district')} helper={t('portal.districtHelp')} htmlFor="dist">
            <Input id="dist" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder={t('portal.districtPh')} />
          </Field>
          <Field label={t('portal.titleLabel')} required error={errors.title ? t('portal.titleErr') : undefined} htmlFor="ttl">
            <Input id="ttl" value={title} onChange={(e) => { setTitle(e.target.value); setSample(false); }} invalid={errors.title} placeholder={t('portal.titlePh')} maxLength={90} />
          </Field>
          <Field label={t('portal.details')} required error={errors.body ? t('portal.bodyErr') : undefined} helper={t('portal.detailsHelp')} htmlFor="body" counter={`${body.length} / 1000`}>
            <TextArea id="body" value={body} onChange={(e) => { setBody(e.target.value); setSample(false); }} invalid={errors.body} maxLength={1000} rows={5} placeholder={t('portal.detailsPh')} />
          </Field>
          <div className="row gap-3 wrap">
            <Button iconStart={<Paperclip size={16} />} onClick={() => toast({ tone: 'info', title: t('portal.attachDemo') })}>{t('portal.attach')}</Button>
            <span className="small muted grow">{t('portal.privacy')}</span>
            <Button type="submit" variant="primary" size="lg" loading={sending} iconStart={<Check size={18} />} data-tour="submit-btn">{t('portal.send')}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}

export function MyTickets() {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const mine = state.tickets.filter((x) => x.customerId === PERSONAS.customer.id).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHeader title={t('portal.myTickets')} subtitle={t('portal.myTicketsSub')} actions={<Button variant="primary" iconStart={<Plus size={16} />} onClick={() => nav({ page: 'submit' })}>{t('portal.submit')}</Button>} />
      {mine.length === 0 ? <Card><EmptyState title={t('portal.none')} body={t('portal.noneBody')} action={<Button variant="primary" onClick={() => nav({ page: 'submit' })}>{t('portal.submit')}</Button>} /></Card> : (
        <div className="col gap-3">
          {mine.map((x) => (
            <Card key={x.id} className="clickable">
              <button className="row gap-4" style={{ background: 'none', border: 0, padding: 0, inlineSize: '100%', textAlign: 'start' }} onClick={() => nav({ page: 'ticket', id: x.id })}>
                <div className="col gap-2 grow">
                  <span className="row gap-2 wrap"><Num className="mono muted">{x.id}</Num><TypeTag type={x.type} /></span>
                  <strong style={{ fontSize: 15 }}>{L(x.title)}</strong>
                  <span className="small muted">{t('portal.submittedOn')} <Num>{fmt.dateFull(x.createdAt)}</Num> · {t('portal.updated')} <Num>{fmt.rel(x.updatedAt)}</Num></span>
                </div>
                <CustomerStatusPill status={toCustomerStatus(x.status)} />
                <ArrowRight size={16} className="flip-rtl muted" aria-hidden />
              </button>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

const STEPS: CustomerStatus[] = ['received', 'in_progress', 'resolved'];

export function TrackTicket({ id }: { id?: string }) {
  const { state, nav } = useDemo();
  const { t, L, fmt } = useI18n();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const ticket = state.tickets.find((x) => x.id === id && x.customerId === PERSONAS.customer.id);
  if (!ticket) return <Card><EmptyState title={t('empty.notFound')} body={t('empty.notFoundBody')} action={<Button onClick={() => nav({ page: 'tickets' })}>{t('common.back')}</Button>} /></Card>;
  const cs = toCustomerStatus(ticket.status);
  const idx = STEPS.indexOf(cs);
  const updates = customerUpdates(ticket);

  return (
    <>
      <PageHeader crumbs={[{ label: t('portal.myTickets'), onClick: () => nav({ page: 'tickets' }) }, { label: ticket.id }]} title={L(ticket.title)}
        subtitle={<span className="row gap-2"><Num className="mono">{ticket.id}</Num> · {t('portal.submittedOn')} <Num>{fmt.dateFull(ticket.createdAt)}</Num></span>}
        actions={<CustomerStatusPill status={cs} />} />
      <div className="stack">
        <Card>
          <ol className="row" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 0 }} aria-label={t('portal.progress')}>
            {STEPS.map((s, i) => (
              <li key={s} className="row grow gap-3" style={{ minInlineSize: 0 }} aria-current={i === idx ? 'step' : undefined}>
                <span className={cx('tl-dot', i <= idx ? (s === 'resolved' ? 'tone-success' : 'tone-info') : 'tone-neutral')} style={{ inlineSize: 32, blockSize: 32 }}>
                  {i < idx || (i === idx && s === 'resolved') ? <Check size={16} /> : i === idx ? <LoaderCircle size={16} className="spin" /> : <Num>{i + 1}</Num>}
                </span>
                <span className="col"><strong style={{ fontSize: 14 }}>{t(`cstatus.${s}` as StringKey)}</strong><span className="small muted">{t(`cstatus.${s}.hint` as StringKey)}</span></span>
                {i < STEPS.length - 1 && <span className="grow" style={{ blockSize: 2, background: i < idx ? 'var(--ts-status-info-fg)' : 'var(--ts-border-default)', marginInline: 12, minInlineSize: 24 }} />}
              </li>
            ))}
          </ol>
        </Card>

        {cs === 'resolved' && ticket.resolution && (
          <Alert tone="success" title={t('portal.resolvedTitle')}>
            <span style={{ lineHeight: 1.7 }}>{L(ticket.resolution)}</span>
          </Alert>
        )}

        <div className="grid g-12">
          <Card className="span-7" title={t('portal.updates')} tour="customer-timeline">
            <ul className="timeline">
              {updates.map((u, i) => (
                <li key={i}>
                  <span className={`tl-dot tone-${u.tone}`}><u.icon size={12} /></span>
                  <div className="tl-b"><strong>{t(u.title)}</strong><div className="small muted"><Num>{fmt.dateTime(u.at)}</Num></div>{u.note && <div style={{ marginBlockStart: 4, lineHeight: 1.6 }}>{u.note}</div>}</div>
                </li>
              ))}
            </ul>
          </Card>
          <div className="span-5 stack">
            <Card title={t('portal.yourMessage')}>
              <div className="quote">{L(ticket.body)}</div>
              <dl className="kv" style={{ marginBlockStart: 12 }}>
                <dt>{t('portal.topic')}</dt><dd>{L(CATEGORIES[ticket.category].name)}</dd>
                <dt>{t('col.region')}</dt><dd>{L(ticket.district)}</dd>
              </dl>
            </Card>
            {cs === 'resolved' && (
              <Card title={t('portal.rate')}>
                <div className="row gap-1" role="radiogroup" aria-label={t('portal.rate')}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} role="radio" aria-checked={rating === n} className="iconbtn iconbtn-md" aria-label={String(n)} onClick={() => { setRating(n); toast({ tone: 'success', title: t('portal.rated') }); }}
                      style={{ color: n <= rating ? 'var(--ts-status-warning-fg)' : undefined }}><Star size={22} fill={n <= rating ? 'currentColor' : 'none'} /></button>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );

  function customerUpdates(tk: Ticket) {
    const out: { at: number; title: StringKey; tone: string; icon: typeof Inbox; note?: string }[] = [];
    let lastCs: CustomerStatus | null = null;
    for (const h of tk.history) {
      const c = toCustomerStatus(h.status);
      if (c === lastCs) continue;
      lastCs = c;
      if (c === 'received') out.push({ at: h.at, title: 'cupd.received', tone: 'neutral', icon: Inbox });
      if (c === 'in_progress') out.push({ at: h.at, title: 'cupd.in_progress', tone: 'info', icon: LoaderCircle });
      if (c === 'resolved') out.push({ at: h.at, title: 'cupd.resolved', tone: 'success', icon: CircleCheck, note: L(tk.resolution) });
    }
    if (tk.status === 'in_progress' && tk.planId) {
      const assigned = tk.history.find((h) => h.status === 'in_progress');
      if (assigned) out.push({ at: assigned.at + 1, title: 'cupd.team', tone: 'brand', icon: Bell });
    }
    return out.sort((a, b) => b.at - a.at);
  }
}

export function Profile() {
  const { t, L } = useI18n();
  const toast = useToast();
  const [sms, setSms] = useState(true);
  const [email, setEmail] = useState(false);
  return (
    <>
      <PageHeader title={t('portal.profile')} subtitle={t('portal.profileSub')} />
      <div className="grid g-12">
        <Card className="span-7" title={t('portal.account')}>
          <dl className="kv">
            <dt>{t('portal.nameLabel')}</dt><dd>{L(PERSONAS.customer.name)}</dd>
            <dt>{t('portal.mobile')}</dt><dd><Num>{PERSONAS.customer.phone}</Num></dd>
            <dt>{t('col.region')}</dt><dd>{L(regionById[PERSONAS.customer.region].name)}</dd>
            <dt>{t('portal.lang')}</dt><dd>{t('portal.langValue')}</dd>
          </dl>
        </Card>
        <Card className="span-5" title={t('portal.notifications')}>
          <div className="col gap-4">
            <label className="row between gap-3"><span>{t('portal.notifySms')}</span><Switch checked={sms} onChange={(v) => { setSms(v); toast({ tone: 'success', title: t('settings.saved') }); }} label={t('portal.notifySms')} /></label>
            <label className="row between gap-3"><span>{t('portal.notifyEmail')}</span><Switch checked={email} onChange={(v) => { setEmail(v); toast({ tone: 'success', title: t('settings.saved') }); }} label={t('portal.notifyEmail')} /></label>
          </div>
        </Card>
      </div>
    </>
  );
}
