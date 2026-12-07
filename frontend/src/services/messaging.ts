/*
 * Stage 04 — Customer engagement & delivery.
 * An operational execution stage (not an AI model): it turns an APPROVED recommendation into a personalised customer message,
 * checks consent and channel eligibility, and sends or schedules it.
 *
 * No messaging provider is configured for TelSense (backend/develop exposes only simulated notification events), so the
 * frontend talks to the MessagingService interface below and the demo uses `createSimulatedMessaging`. Nothing here ever
 * contacts a real customer. Contract: docs/API_CONTRACT_V2_MESSAGING.md (proposed).
 */
import { planById } from '../store/reference';
import { customerById, DATA } from '../store/seed';
import type { Customer, Lang, NotificationChannel, OfferOption, UsageForecast } from '../store/types';
import { BENEFITS, kindOf } from './offers';

export const MESSAGING_MODE: 'simulated' | 'provider' = 'simulated';
export const MAX_MESSAGE = 400;

export interface MessageContext {
  customerName: string; planName: string; remainingGb: number | null; predictedGb: number; renewalDate: number; depletionDate: number | null;
  offer: string; priceSar?: number; durationMonths?: number; savingSar?: number;
}

const fmtDate = (t: number, lang: Lang) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', { day: 'numeric', month: 'long' }).format(t);

/** The customer facts a message may use (authorised fields only — no MSISDN, no location). */
export function messageContext(customerId: string, o: OfferOption, fc: UsageForecast, lang: Lang, includeName: boolean): MessageContext {
  const c = customerById[customerId];
  const plan = planById[DATA.subscriptions[customerId].planId];
  const first = c.name[lang].split(' ')[0];
  return {
    customerName: includeName ? first : '', planName: plan.name[lang],
    remainingGb: plan.dataAllowanceGb === null ? null : Math.max(0, Math.round(plan.dataAllowanceGb - fc.usedToDateGb)),
    predictedGb: Math.round(fc.predictedCycleUsageGb), renewalDate: fc.cycleEnd, depletionDate: fc.depletionDate,
    offer: offerPhrase(o, lang), priceSar: o.priceSar, durationMonths: o.durationMonths, savingSar: o.monthlySavingSar,
  };
}

function offerPhrase(o: OfferOption, lang: Lang): string {
  const ar = lang === 'ar';
  const k = kindOf(o.type, o);
  const extras = (o.benefits ?? []).map((b) => BENEFITS[b]?.name[lang]).filter(Boolean);
  const tail = extras.length ? (ar ? ` مع ${extras.join(' و')}` : ` with ${extras.join(' and ')}`) : '';
  if (k === 'plan' && o.targetPlanId) {
    const t = planById[o.targetPlanId];
    const gb = t.dataAllowanceGb === null ? (ar ? 'بيانات غير محدودة' : 'unlimited data') : `${t.dataAllowanceGb} GB`;
    return (ar ? `باقة ${t.name.ar} (${gb})` : `the ${t.name.en} plan (${gb})`) + (o.discountPct ? (ar ? ` بخصم ${o.discountPct}%` : ` with ${o.discountPct}% off`) : '') + tail;
  }
  if (k === 'addon') return (ar ? `${o.extraDataGb ?? 10} GB إضافية` : `${o.extraDataGb ?? 10} GB of extra data`) + tail;
  if (k === 'discount') return (ar ? `خصم ${o.discountPct ?? 0}% على باقتك الحالية` : `${o.discountPct ?? 0}% off your current plan`) + tail;
  return extras.length ? extras.join(ar ? ' و' : ' and ') : o.summary[lang];
}

/** Personalised message (Stage 04). The employee can edit it before approval; the edited text is what is "sent". */
export function composeMessage(customerId: string, o: OfferOption, fc: UsageForecast, lang: Lang, includeName = true): string {
  const x = messageContext(customerId, o, fc, lang, includeName);
  const ar = lang === 'ar';
  const hello = ar ? (x.customerName ? `عميلنا العزيز ${x.customerName}، ` : 'عميلنا العزيز، ') : (x.customerName ? `Dear ${x.customerName}, ` : 'Dear customer, ');
  const price = x.priceSar !== undefined && x.priceSar > 0 ? (ar ? ` بـ ${x.priceSar} ريال` : ` for SAR ${x.priceSar}`) : (x.priceSar === 0 ? (ar ? ' دون رسوم إضافية' : ' at no extra charge') : '');
  const dur = x.durationMonths && x.durationMonths > 1 ? (ar ? ` لمدة ${x.durationMonths} أشهر` : ` for ${x.durationMonths} months`) : '';
  const k = kindOf(o.type, o);
  const shortage = x.depletionDate && x.depletionDate < x.renewalDate;
  let body: string;
  if (shortage || o.type === 'upgrade_plan' || k === 'addon') {
    body = ar
      ? `تشير توقعات استهلاكك على باقة ${x.planName} إلى احتمال تجاوز مخصص البيانات${x.remainingGb !== null ? ` (المتبقي ${x.remainingGb} GB)` : ''} قبل موعد التجديد في ${fmtDate(x.renewalDate, lang)}. أعددنا لك عرضاً يناسب احتياجك: ${x.offer}${price}${dur}. يمكنك الاطلاع على تفاصيل العرض واختيار ما يناسبك.`
      : `Your usage forecast on the ${x.planName} plan suggests you may run out of data${x.remainingGb !== null ? ` (${x.remainingGb} GB left)` : ''} before your renewal on ${fmtDate(x.renewalDate, lang)}. We have prepared an offer that fits your needs: ${x.offer}${price}${dur}. You can review the details and choose what suits you.`;
  } else if (o.type === 'downgrade_plan' || k === 'discount') {
    body = ar
      ? `لاحظنا أن استهلاكك المتوقع نحو ${x.predictedGb} GB أقل من مخصص باقة ${x.planName}. نقترح عليك ${x.offer}${price}${dur}${x.savingSar ? ` لتوفّر ${x.savingSar} ريال شهرياً` : ''}. يمكنك الاطلاع على التفاصيل واختيار ما يناسبك.`
      : `Your expected usage of about ${x.predictedGb} GB is below your ${x.planName} allowance. We suggest ${x.offer}${price}${dur}${x.savingSar ? `, saving you SAR ${x.savingSar} a month` : ''}. You can review the details and choose what suits you.`;
  } else {
    body = ar
      ? `تقديراً لك على باقة ${x.planName}، أعددنا لك: ${x.offer}${price}${dur}. يمكنك الاطلاع على التفاصيل من التطبيق.`
      : `As a thank-you on your ${x.planName} plan, we have prepared: ${x.offer}${price}${dur}. You can see the details in the app.`;
  }
  return (hello + body).slice(0, MAX_MESSAGE);
}

/** Consent & channel eligibility (consent flags come from the customer profile; CRM is an internal follow-up task). */
export function channelEligible(c: Customer, ch: NotificationChannel) {
  return ch === 'crm' || (ch === 'sms' ? c.consent.sms : ch === 'app_push' ? c.consent.app_push : c.consent.email);
}
export const defaultChannel = (c: Customer): NotificationChannel => (c.consent.sms ? 'sms' : c.consent.app_push ? 'app_push' : c.consent.email ? 'email' : 'crm');

/* ---------- Service seam ---------- */
export interface DeliveryRequest { notificationId: string; channel: NotificationChannel; language: Lang; message: string; sendAt: number | null }
export interface MessagingService {
  readonly mode: 'simulated' | 'provider';
  /** send now (sendAt null) or schedule; resolves with the provider's accepted status */
  dispatch(req: DeliveryRequest): Promise<{ status: 'sent' | 'scheduled' }>;
  retry(notificationId: string): Promise<{ status: 'sent' }>;
}

type DemoDispatch = (a: { type: 'DELIVER'; notifId: string; channel: NotificationChannel; language: Lang; message: string; sendAt: number | null; now: number } | { type: 'RETRY'; notifId: string; now: number }) => void;

/** Demo implementation: updates local state only. Delivery and replies are simulated by the demo clock. */
export function createSimulatedMessaging(dispatch: DemoDispatch): MessagingService {
  return {
    mode: 'simulated',
    async dispatch(req) {
      const now = Date.now();
      dispatch({ type: 'DELIVER', notifId: req.notificationId, channel: req.channel, language: req.language, message: req.message, sendAt: req.sendAt, now });
      return { status: req.sendAt === null || req.sendAt <= now ? 'sent' : 'scheduled' };
    },
    async retry(notificationId) { dispatch({ type: 'RETRY', notifId: notificationId, now: Date.now() }); return { status: 'sent' }; },
  };
}

