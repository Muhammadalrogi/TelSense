/*
 * Offer adjustment & economics for the recommendation review workspace (Stage 03 → employee review).
 * Every rule and formula here is a PROPOSED default for the demo (Master Context §9.2 style) — not approved business policy.
 */
import { ADDONS, PERSONAS, PLANS, planById } from '../store/reference';
import { DATA } from '../store/seed';
import type { L10n, OfferOption, RecommendationType, Role, UsageForecast } from '../store/types';

/** Optional personalised benefits the employee may attach (synthetic catalogue, illustrative cost per customer). */
export const BENEFITS: Record<string, { costSar: number; name: L10n }> = {
  streaming_month: { costSar: 12, name: { ar: 'شهر بث مجاني', en: 'One free streaming month' } },
  roaming_1gb: { costSar: 5, name: { ar: '1 GB تجوال خليجي', en: '1 GB GCC roaming' } },
  priority_care: { costSar: 0, name: { ar: 'أولوية في خدمة العملاء', en: 'Priority customer care' } },
};

/** Proposed guardrails for employee edits (editable in a real deployment, not approved values). */
export const RULES = { maxDiscountPct: 30, minDurationMonths: 1, maxDurationMonths: 12, minExtraGb: 5, maxExtraGb: 50, minPriceRatio: 0.4 } as const;

export type OfferKind = 'plan' | 'addon' | 'discount' | 'benefit';
export const kindOf = (type: RecommendationType, o?: Pick<OfferOption, 'targetPlanId'>): OfferKind =>
  type === 'upgrade_plan' || type === 'downgrade_plan' || (type === 'temporary_promotion' && !!o?.targetPlanId) ? 'plan'
    : type === 'discount_current_plan' || type === 'competitive_match' ? 'discount'
      : type === 'service_benefit' || type === 'keep_plan' || type === 'no_action' ? 'benefit' : 'addon';

export interface OfferDraft {
  type: RecommendationType;
  targetPlanId?: string;
  discountPct: number;
  durationMonths: number;
  extraDataGb?: number;
  priceSar?: number;
  benefits: string[];
}

const regularAddonPrice = (gb: number) => Math.ceil(gb / 10) * 30;
/** lowest special price allowed for an add-on (proposed rule) — the engine's suggestions respect it too, so a suggestion can always be approved */
export const addonFloorSar = (gb: number) => Math.round(regularAddonPrice(gb) * RULES.minPriceRatio);
const defaultDuration = (o: OfferOption) => o.durationMonths ?? (o.type === 'discount_current_plan' ? 6 : o.type === 'temporary_promotion' || o.type === 'competitive_match' ? 3 : 1);

export function draftOf(o: OfferOption): OfferDraft {
  return { type: o.type, targetPlanId: o.targetPlanId, discountPct: o.discountPct ?? 0, durationMonths: defaultDuration(o), extraDataGb: o.extraDataGb, priceSar: o.priceSar, benefits: o.benefits ?? [] };
}

const sar = (n: number, ar: boolean) => (ar ? `${n} ريال` : `SAR ${n}`);
const months = (n: number, ar: boolean) => (ar ? (n === 1 ? 'لشهر واحد' : n === 2 ? 'لشهرين' : n <= 10 ? `لـ ${n} أشهر` : `لـ ${n} شهراً`) : n === 1 ? 'for 1 month' : `for ${n} months`);

/** Build the option that will be approved; the summary is regenerated so the queue, message and audit trail all agree. */
export function optionOf(d: OfferDraft, current: OfferOption, customerId: string): OfferOption {
  const kind = kindOf(d.type, d);
  const plan = planById[DATA.subscriptions[customerId].planId];
  const extras = d.benefits.map((b) => BENEFITS[b]?.name).filter(Boolean) as L10n[];
  const plus = (ar: boolean) => (extras.length ? (ar ? ` + ${extras.map((x) => x.ar).join(' + ')}` : ` + ${extras.map((x) => x.en).join(' + ')}`) : '');
  let summary: L10n; let priceSar: number | undefined; let monthlySavingSar: number | undefined;
  if (kind === 'plan' && d.targetPlanId) {
    const t = planById[d.targetPlanId];
    priceSar = Math.round(t.monthlyPriceSar * (1 - d.discountPct / 100));
    monthlySavingSar = Math.max(0, plan.monthlyPriceSar - priceSar) || undefined;
    const gb = t.dataAllowanceGb ?? '∞';
    summary = d.discountPct > 0
      ? { ar: `${d.type === 'downgrade_plan' ? 'الانتقال' : 'ترقية'} إلى ${t.name.ar} (${gb} GB) بخصم ${d.discountPct}% ${months(d.durationMonths, true)} — ${sar(priceSar, true)} شهرياً${plus(true)}`, en: `${d.type === 'downgrade_plan' ? 'Move' : 'Upgrade'} to ${t.name.en} (${gb} GB) with ${d.discountPct}% off ${months(d.durationMonths, false)} — ${sar(priceSar, false)}/month${plus(false)}` }
      : { ar: `${d.type === 'downgrade_plan' ? 'الانتقال' : 'ترقية'} إلى ${t.name.ar} (${gb} GB) بـ ${sar(priceSar, true)} شهرياً${plus(true)}`, en: `${d.type === 'downgrade_plan' ? 'Move' : 'Upgrade'} to ${t.name.en} (${gb} GB) for ${sar(priceSar, false)}/month${plus(false)}` };
  } else if (kind === 'addon') {
    const gb = d.extraDataGb ?? 10; priceSar = d.priceSar ?? 0;
    monthlySavingSar = Math.max(0, regularAddonPrice(gb) - priceSar) || undefined;
    summary = priceSar > 0
      ? { ar: `إضافة ${gb} GB بسعر خاص ${sar(priceSar, true)} ${d.durationMonths > 1 ? months(d.durationMonths, true) : 'حتى التجديد'}${plus(true)}`, en: `${gb} GB add-on at a special ${sar(priceSar, false)} ${d.durationMonths > 1 ? months(d.durationMonths, false) : 'until renewal'}${plus(false)}` }
      : { ar: `${gb} GB إضافية دون رسوم ${d.durationMonths > 1 ? months(d.durationMonths, true) : 'لمرة واحدة'}${plus(true)}`, en: `${gb} GB extra at no charge ${d.durationMonths > 1 ? months(d.durationMonths, false) : 'one-off'}${plus(false)}` };
  } else if (kind === 'discount') {
    priceSar = Math.round(plan.monthlyPriceSar * (1 - d.discountPct / 100));
    monthlySavingSar = plan.monthlyPriceSar - priceSar;
    summary = { ar: `خصم ${d.discountPct}% على الباقة الحالية ${months(d.durationMonths, true)}${plus(true)}`, en: `${d.discountPct}% off the current plan ${months(d.durationMonths, false)}${plus(false)}` };
  } else {
    priceSar = 0;
    summary = extras.length ? { ar: extras.map((x) => x.ar).join(' + '), en: extras.map((x) => x.en).join(' + ') } : current.summary;
  }
  return { ...current, type: d.type, targetPlanId: kind === 'plan' ? d.targetPlanId : current.targetPlanId, discountPct: kind === 'plan' || kind === 'discount' ? d.discountPct : undefined,
    extraDataGb: kind === 'addon' ? d.extraDataGb : current.extraDataGb, priceSar, monthlySavingSar, durationMonths: d.durationMonths, benefits: d.benefits, summary, edited: true };
}

export interface Quote {
  kind: OfferKind;
  /** what the customer pays per month now (average including add-ons) and under the offer */
  spendBefore: number; spendAfter: number; customerSavingSar: number;
  /** operator view, per month and over the offer duration */
  revenueDeltaSar: number; revenueOverDurationSar: number; offerCostSar: number;
  capacityGb: number | null; predictedGb: number; coversNeed: boolean; durationMonths: number;
  requiresEscalation: boolean;
}

const avgSpend = (customerId: string) => {
  const bills = DATA.billing[customerId];
  const plan = planById[DATA.subscriptions[customerId].planId];
  return bills.length ? Math.round(bills.reduce((s, b) => s + b.totalSar, 0) / bills.length) : plan.monthlyPriceSar;
};

/** Estimated economics of an option for one customer (proposed formulas — always shown as estimates). */
export function quote(customerId: string, o: OfferOption, fc: UsageForecast): Quote {
  const plan = planById[DATA.subscriptions[customerId].planId];
  const kind = kindOf(o.type, o);
  const before = avgSpend(customerId);
  const duration = defaultDuration(o);
  const benefitCost = (o.benefits ?? []).reduce((s, b) => s + (BENEFITS[b]?.costSar ?? 0), 0);
  const predicted = Math.round(Math.max(fc.predictedCycleUsageGb, fc.predictedNextCycleUsageGb));
  let after = plan.monthlyPriceSar; let revenue = 0; let cost = benefitCost; let capacity: number | null = plan.dataAllowanceGb;
  if (kind === 'plan' && o.targetPlanId) {
    const t = planById[o.targetPlanId];
    after = o.priceSar ?? t.monthlyPriceSar; revenue = after - plan.monthlyPriceSar; capacity = t.dataAllowanceGb;
  } else if (kind === 'addon') {
    const gb = o.extraDataGb ?? 0; const p = o.priceSar ?? 0;
    after = plan.monthlyPriceSar + p; revenue = p; cost += Math.round(gb * 0.2); capacity = plan.dataAllowanceGb === null ? null : plan.dataAllowanceGb + gb;
  } else if (kind === 'discount') {
    after = o.priceSar ?? plan.monthlyPriceSar; revenue = after - plan.monthlyPriceSar;
  }
  const covers = capacity === null || capacity >= predicted;
  return {
    kind, spendBefore: before, spendAfter: after, customerSavingSar: before - after, revenueDeltaSar: revenue,
    revenueOverDurationSar: revenue * duration, offerCostSar: cost, capacityGb: capacity, predictedGb: predicted, coversNeed: covers, durationMonths: duration,
    requiresEscalation: cost > PERSONAS.employee.approvalLimitSar || revenue < -100,
  };
}

export interface Issue { level: 'error' | 'warning' | 'info'; key: string; params?: Record<string, string | number> }

/** Validate an edited offer against the proposed guardrails and the customer's predicted need. */
export function validate(customerId: string, d: OfferDraft, q: Quote, role: Role): Issue[] {
  const out: Issue[] = [];
  const kind = kindOf(d.type, d);
  if ((kind === 'plan' || kind === 'discount') && (d.discountPct < 0 || d.discountPct > RULES.maxDiscountPct)) out.push({ level: 'error', key: 'rv.v.discount', params: { max: RULES.maxDiscountPct } });
  if (d.durationMonths < RULES.minDurationMonths || d.durationMonths > RULES.maxDurationMonths) out.push({ level: 'error', key: 'rv.v.duration', params: { max: RULES.maxDurationMonths } });
  if (kind === 'addon') {
    const gb = d.extraDataGb ?? 0;
    if (gb < RULES.minExtraGb || gb > RULES.maxExtraGb) out.push({ level: 'error', key: 'rv.v.extra', params: { min: RULES.minExtraGb, max: RULES.maxExtraGb } });
    const floor = addonFloorSar(gb);
    if ((d.priceSar ?? 0) > 0 && (d.priceSar ?? 0) < floor) out.push({ level: 'error', key: 'rv.v.price', params: { floor } });
  }
  if (kind === 'plan' && d.targetPlanId) {
    const cur = planById[DATA.subscriptions[customerId].planId];
    const t = planById[d.targetPlanId];
    if (t.id === cur.id) out.push({ level: 'error', key: 'rv.v.samePlan' });
  }
  if (kind !== 'benefit' && !q.coversNeed) out.push({ level: 'warning', key: 'rv.v.cover', params: { gb: q.predictedGb } });
  if (q.requiresEscalation && role === 'employee') out.push({ level: 'info', key: 'rv.v.escalate', params: { limit: PERSONAS.employee.approvalLimitSar } });
  return out;
}

/** Internal plans the employee may switch to, by direction. */
export function planChoices(customerId: string, type: RecommendationType) {
  const cur = planById[DATA.subscriptions[customerId].planId];
  return PLANS.filter((p) => (type === 'downgrade_plan' ? p.monthlyPriceSar < cur.monthlyPriceSar : p.monthlyPriceSar > cur.monthlyPriceSar));
}
export const ADDON_SIZES = ADDONS.map((a) => a.gb);
