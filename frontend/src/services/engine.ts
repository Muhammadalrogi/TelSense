/*
 * MOCK analysis engine — stands in for the AI & Backend team's future services.
 * Forecasting, segmentation and offer rules follow the PROPOSED logic in Master Context §9–§11.
 * All thresholds come from `Policy` (initial values for discussion, editable in Settings) — none are approved production rules.
 * Replace this module with real API calls; the UI only depends on the returned shapes (see services/api.ts).
 */
import { ADDONS, assigneeFor, COMPETITOR_OFFERS, PLANS, planById, PERSONAS } from '../store/reference';
import { addonFloorSar } from './offers';
import { ANCHOR, D, DATA, daysBetween, H, NOW0 } from '../store/seed';
import type {
  Alert, AlertType, Customer, CustomerAnalysis, DetectedChange, L10n, NotificationTrigger, OfferOption, Policy, Recommendation,
  RecommendationType, SegmentCode, UsageForecast,
} from '../store/types';

const r1 = (n: number) => Math.round(n * 10) / 10;
const fmtD = (t: number, lang: 'ar' | 'en') => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', { day: 'numeric', month: 'short' }).format(t);
const L = (ar: string, en: string): L10n => ({ ar, en });
export const FORECAST_METHOD = 'weighted_daily_rate_v0 (proposed)';

/* ---------- Forecast (§9.3) ---------- */
export function forecast(c: Customer, p: Policy): UsageForecast {
  const sub = DATA.subscriptions[c.id];
  const plan = planById[sub.planId];
  const days = DATA.usage[c.id];
  const cycleDays = daysBetween(sub.cycleStart, sub.renewalDate);
  const elapsed = Math.max(0, daysBetween(sub.cycleStart, ANCHOR));
  const remaining = Math.max(0, cycleDays - elapsed);
  const inCycle = days.filter((d) => d.date >= sub.cycleStart);
  const used = inCycle.reduce((a, d) => a + d.dataGb, 0);
  const win = days.slice(-Math.max(3, p.rateWindowDays));
  let wsum = 0; let vsum = 0;
  win.forEach((d, i) => { const w = i + 1; wsum += w; vsum += w * d.dataGb; });
  const rate = wsum ? vsum / wsum : 0;
  const last14 = days.slice(-14).map((d) => d.dataGb);
  const mean = last14.reduce((a, b) => a + b, 0) / Math.max(1, last14.length);
  const sd = Math.sqrt(last14.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, last14.length));
  const last28 = days.slice(-28);
  const avg28 = last28.reduce((a, d) => a + d.dataGb, 0) / Math.max(1, last28.length);
  const predicted = used + rate * remaining;
  const nextDays = daysBetween(sub.renewalDate, new Date(sub.renewalDate).setMonth(new Date(sub.renewalDate).getMonth() + 1));
  const predictedNext = (0.6 * rate + 0.4 * avg28) * nextDays;
  let depletion: number | null = null;
  const allow = plan.dataAllowanceGb;
  if (allow !== null && rate > 0 && predicted > allow) {
    depletion = used >= allow ? ANCHOR : ANCHOR + Math.ceil((allow - used) / rate) * D;
  }
  const cv = mean ? sd / mean : 1;
  const confidence = Math.max(0.3, Math.min(0.92, 0.45 + 0.4 * Math.min(1, c.historyDays / 60) - 0.25 * cv));
  const projection = Array.from({ length: remaining + 1 }, (_, d) => {
    const v = used + rate * d; const band = 1.28 * sd * Math.sqrt(d);
    return { date: ANCHOR + d * D, value: r1(v), low: r1(Math.max(used, v - band)), high: r1(v + band) };
  });
  return {
    customerId: c.id, cycleStart: sub.cycleStart, cycleEnd: sub.renewalDate, usedToDateGb: r1(used), dailyRateGb: r1(rate), predictedCycleUsageGb: r1(predicted),
    predictedNextCycleUsageGb: r1(predictedNext), depletionDate: depletion, method: FORECAST_METHOD, confidence: Math.round(confidence * 100) / 100,
    projection, daysElapsed: elapsed, daysRemaining: remaining, cycleDays,
  };
}

/* ---------- Analysis & segmentation (§9.2) ---------- */
export function analyse(c: Customer, p: Policy): CustomerAnalysis {
  const sub = DATA.subscriptions[c.id];
  const plan = planById[sub.planId];
  const fc = forecast(c, p);
  const bills = DATA.billing[c.id];
  const fb = DATA.feedback[c.id];
  const days = DATA.usage[c.id];
  const allow = plan.dataAllowanceGb;
  const fit = allow ? fc.predictedCycleUsageGb / allow : null;
  const prevCycleFits = bills.slice(-p.downgradeCycles).map((b) => (b.allowanceGb ? b.usedGb / b.allowanceGb : null));
  const addonCycles = bills.slice(-3).filter((b) => b.addons.length > 0).length;
  const daysBeforeRenewal = fc.depletionDate ? daysBetween(fc.depletionDate, fc.cycleEnd) : 0;

  // detected changes
  const changes: DetectedChange[] = [];
  const last7 = days.slice(-7); const base = days.slice(-35, -7);
  const a7 = last7.reduce((a, d) => a + d.dataGb, 0) / Math.max(1, last7.length);
  const ab = base.reduce((a, d) => a + d.dataGb, 0) / Math.max(1, base.length);
  if (base.length >= 14 && ab > 0) {
    const pct = Math.round(((a7 - ab) / ab) * 100);
    if (pct >= p.spikePct) changes.push({ type: 'usage_increase', magnitudePct: pct, since: ANCHOR - 7 * D });
    else if (pct <= -p.spikePct) changes.push({ type: 'usage_decrease', magnitudePct: pct, since: ANCHOR - 7 * D });
  }
  const roam7 = last7.reduce((a, d) => a + d.roamingDataGb, 0);
  if (roam7 > 0 && base.every((d) => d.roamingDataGb === 0)) {
    const since = last7.find((d) => d.roamingDataGb > 0)?.date ?? ANCHOR;
    changes.push({ type: 'roaming_start', magnitudePct: 100, since });
  }

  // segment
  let segment: SegmentCode; const reasons: L10n[] = [];
  if (c.historyDays < p.minHistoryDays || c.dataQuality.completenessPct < 70) {
    segment = 'insufficient_data';
    reasons.push(L(`سجل الاستخدام ${c.historyDays} يوماً فقط (الحد المقترح ${p.minHistoryDays})`, `Only ${c.historyDays} days of usage history (proposed minimum ${p.minHistoryDays})`));
    if (c.dataQuality.completenessPct < 70) reasons.push(L(`اكتمال البيانات ${c.dataQuality.completenessPct}%`, `Data completeness ${c.dataQuality.completenessPct}%`));
  } else if (allow !== null && (fit! >= p.upgradeFitRatio || (fc.depletionDate && daysBeforeRenewal > p.depletionDaysBeforeRenewal) || addonCycles >= p.addonCyclesForUpgrade)) {
    segment = 'upgrade_required';
    if (fit! >= p.upgradeFitRatio) reasons.push(L(`نسبة الملاءمة المتوقعة ${fit!.toFixed(2)} ≥ ${p.upgradeFitRatio}`, `Predicted fit ratio ${fit!.toFixed(2)} ≥ ${p.upgradeFitRatio}`));
    if (fc.depletionDate && daysBeforeRenewal > p.depletionDaysBeforeRenewal) reasons.push(L(`نفاد متوقع قبل التجديد بـ ${daysBeforeRenewal} أيام`, `Expected depletion ${daysBeforeRenewal} days before renewal`));
    if (addonCycles >= p.addonCyclesForUpgrade) reasons.push(L(`شراء إضافات في ${addonCycles} من آخر 3 دورات`, `Add-ons bought in ${addonCycles} of the last 3 cycles`));
  } else if (
    (allow !== null && fit! <= p.downgradeFitRatio && prevCycleFits.length >= p.downgradeCycles && prevCycleFits.every((f) => f !== null && f <= p.downgradeFitRatio))
    || (allow === null && fc.predictedCycleUsageGb < 100)
  ) {
    segment = 'downgrade_opportunity';
    reasons.push(allow === null
      ? L(`استهلاك متوقع ${r1(fc.predictedCycleUsageGb)} GB على باقة غير محدودة`, `Predicted ${r1(fc.predictedCycleUsageGb)} GB on an unlimited plan`)
      : L(`نسبة الملاءمة ≤ ${p.downgradeFitRatio} لآخر ${p.downgradeCycles} دورات والدورة الحالية`, `Fit ratio ≤ ${p.downgradeFitRatio} for the last ${p.downgradeCycles} cycles and the current one`));
  } else {
    segment = 'optimal_plan';
    reasons.push(fit !== null ? L(`نسبة الملاءمة المتوقعة ${fit.toFixed(2)} ضمن النطاق`, `Predicted fit ratio ${fit.toFixed(2)} within range`) : L('الاستهلاك يناسب الباقة غير المحدودة', 'Usage suits the unlimited plan'));
  }

  // churn indicators (signals, not predictions)
  const churn: CustomerAnalysis['churnIndicators'] = [];
  const comp = fb.find((f) => f.extracted.topics.includes('competitor'));
  if (comp) churn.push({ signal: L('ذكر عرضاً منافساً', 'Mentioned a competitor offer'), evidence: comp.text });
  const neg = fb.find((f) => f.extracted.sentiment === 'negative' && !f.extracted.topics.includes('competitor'));
  if (neg) churn.push({ signal: L('ملاحظة سلبية حديثة', 'Recent negative feedback'), evidence: neg.text });
  if (addonCycles >= 2) churn.push({ signal: L('إضافات متكررة', 'Repeated add-on purchases'), evidence: L(`${addonCycles} دورات من 3`, `${addonCycles} of 3 cycles`) });
  if (c.portedIn && c.tenureMonths < 6) churn.push({ signal: L('انتقل حديثاً من مشغل آخر', 'Recently ported in'), evidence: L(`مدة الاشتراك ${c.tenureMonths} أشهر`, `Tenure ${c.tenureMonths} months`) });
  const churnRisk = comp || churn.length >= 3 ? 'high' : churn.length >= 1 ? 'medium' : 'low';

  // evidence & explanation
  const evidence: L10n[] = [];
  evidence.push(L(`الاستهلاك حتى الآن ${fc.usedToDateGb} GB خلال ${fc.daysElapsed} يوماً`, `${fc.usedToDateGb} GB used in ${fc.daysElapsed} days`));
  evidence.push(L(`المعدل اليومي ${fc.dailyRateGb} GB`, `Daily rate ${fc.dailyRateGb} GB`));
  if (addonCycles) evidence.push(L(`شراء إضافات بيانات في ${addonCycles} دورات خلال 90 يوماً`, `Bought data add-ons in ${addonCycles} cycles within 90 days`));
  changes.forEach((ch) => evidence.push(ch.type === 'roaming_start' ? L('بدء استخدام التجوال خلال الأسبوع الماضي', 'Roaming started in the last week') : L(`تغيّر الاستهلاك ${ch.magnitudePct > 0 ? '+' : ''}${ch.magnitudePct}% مقارنة بالأسابيع الأربعة السابقة`, `Usage changed ${ch.magnitudePct > 0 ? '+' : ''}${ch.magnitudePct}% vs the prior four weeks`)));
  fb.slice(0, 1).forEach((f) => evidence.push(L(`ملاحظة العميل: «${f.text.ar}»`, `Customer feedback: “${f.text.en}”`)));

  let explanation: L10n;
  const allowTxt = allow === null ? L('غير محدودة', 'unlimited') : L(`${allow} GB`, `${allow} GB`);
  if (segment === 'upgrade_required') explanation = fc.depletionDate
    ? L(`يُتوقع نفاد بيانات الباقة (${allowTxt.ar}) في ${fmtD(fc.depletionDate, 'ar')}، أي قبل التجديد بـ ${daysBeforeRenewal} أيام، ويُتوقع استهلاك ${fc.predictedCycleUsageGb} GB في الدورة.`, `Data on the ${allowTxt.en} plan is expected to run out on ${fmtD(fc.depletionDate, 'en')}, ${daysBeforeRenewal} days before renewal; predicted cycle usage is ${fc.predictedCycleUsageGb} GB.`)
    : L(`الاستهلاك قريب من سعة الباقة ويشتري العميل إضافات بشكل متكرر.`, `Usage is close to the allowance and the customer repeatedly buys add-ons.`);
  else if (segment === 'downgrade_opportunity') explanation = L(`يستخدم العميل نحو ${Math.round((fit ?? fc.predictedCycleUsageGb / 260) * 100)}% من سعة باقته بشكل متكرر؛ باقة أصغر قد تناسبه بسعر أقل.`, `The customer consistently uses about ${Math.round((fit ?? fc.predictedCycleUsageGb / 260) * 100)}% of the allowance; a smaller plan may suit them at a lower price.`);
  else if (segment === 'insufficient_data') explanation = L('لا تكفي البيانات الحالية لتصنيف موثوق؛ يُعاد التحليل بعد اكتمال دورة فوترة.', 'Not enough data for a reliable classification; re-analyse after a full billing cycle.');
  else explanation = L('الباقة الحالية تناسب الاستهلاك المتوقع.', 'The current plan matches the predicted usage.');

  const assessment = allow === null ? L('باقة غير محدودة', 'Unlimited plan')
    : fit! >= 1 ? L(`الاستهلاك المتوقع يتجاوز السعة بنحو ${Math.round(fc.predictedCycleUsageGb - allow)} GB`, `Predicted usage exceeds the allowance by about ${Math.round(fc.predictedCycleUsageGb - allow)} GB`)
      : L(`يُتوقع استخدام ${Math.round(fit! * 100)}% من السعة`, `Expected to use ${Math.round(fit! * 100)}% of the allowance`);

  return {
    id: `ANL-${c.id.slice(4)}`, customerId: c.id, runId: 'RUN-90010', segment, fitRatio: fit !== null ? Math.round(fit * 100) / 100 : null, forecast: fc,
    detectedChanges: changes, planSuitability: { fitRatio: fit, assessment }, churnIndicators: churn, churnRisk, evidence, reasons, explanation,
    confidence: segment === 'insufficient_data' ? Math.min(0.4, fc.confidence) : fc.confidence, createdAt: NOW0, prevCycleFits, addonCyclesLast3: addonCycles,
  };
}

/* ---------- Offer optimisation (§10) ---------- */
const smallestPlanFor = (gb: number) => PLANS.find((p) => p.dataAllowanceGb !== null && p.dataAllowanceGb >= gb) ?? PLANS[PLANS.length - 1];
const cheapestCompetitor = (gb: number | null) => COMPETITOR_OFFERS
  .filter((o) => (gb === null ? o.dataAllowanceGb === null : o.dataAllowanceGb !== null && o.dataAllowanceGb >= gb * 0.85 && o.dataAllowanceGb <= gb * 1.3))
  .sort((a, b) => a.monthlyPriceSar - b.monthlyPriceSar)[0];

export function recommend(c: Customer, a: CustomerAnalysis): Recommendation {
  const sub = DATA.subscriptions[c.id];
  const plan = planById[sub.planId];
  const fc = a.forecast;
  const allow = plan.dataAllowanceGb;
  const bills = DATA.billing[c.id];
  const avgSpend = bills.length ? bills.reduce((s, b) => s + b.totalSar, 0) / bills.length : plan.monthlyPriceSar;
  const roaming = a.detectedChanges.some((x) => x.type === 'roaming_start');
  const negative = DATA.feedback[c.id].some((f) => f.extracted.sentiment === 'negative');
  let opt: OfferOption; const alts: OfferOption[] = []; const reasons: L10n[] = [];
  let benefit: Recommendation['estimatedCustomerBenefit']; let impact: Recommendation['estimatedBusinessImpact'];
  let timing: Recommendation['recommendedTiming'] = { action: 'scheduled', sendAt: ANCHOR + D + 10 * H };
  const note = (ar: string, en: string) => L(ar, en);

  const upgradeOpt = (): OfferOption => {
    const t = smallestPlanFor(Math.max(fc.predictedNextCycleUsageGb, fc.predictedCycleUsageGb) * 1.05);
    return { type: 'upgrade_plan', targetPlanId: t.id, priceSar: t.monthlyPriceSar, summary: L(`ترقية إلى ${t.name.ar} (${t.dataAllowanceGb ?? '∞'} GB) بـ ${t.monthlyPriceSar} ريال`, `Upgrade to ${t.name.en} (${t.dataAllowanceGb ?? '∞'} GB) for SAR ${t.monthlyPriceSar}`) };
  };

  if (a.segment === 'upgrade_required' && allow !== null) {
    const shortfall = Math.max(5, fc.predictedCycleUsageGb - allow);
    const addon = ADDONS.find((x) => x.gb >= shortfall) ?? ADDONS[ADDONS.length - 1];
    const special = Math.max(Math.round(addon.priceSar * 0.5), addonFloorSar(addon.gb));
    const regular = Math.ceil(shortfall / 10) * 30;
    const addonOpt: OfferOption = { type: 'personalized_addon', offerId: addon.id, extraDataGb: addon.gb, priceSar: special, monthlySavingSar: Math.max(0, regular - special),
      summary: L(`إضافة ${addon.gb} GB بسعر خاص ${special} ريال حتى التجديد`, `${addon.gb} GB add-on at a special SAR ${special} until renewal`) };
    const up = upgradeOpt();
    const upTarget = planById[up.targetPlanId!];
    const big = shortfall > allow * 0.35 || a.addonCyclesLast3 >= 2;
    if (!big) {
      opt = addonOpt; alts.push(up);
      alts.push({ type: 'temporary_promotion', extraDataGb: 10, priceSar: 0, summary: L('10 GB مجانية لمرة واحدة', 'One-off 10 GB at no charge') });
      reasons.push(note(`العجز المتوقع نحو ${Math.round(shortfall)} GB فقط، والإضافة أوفر للعميل من الترقية`, `Expected shortfall is only about ${Math.round(shortfall)} GB; an add-on is cheaper for the customer than upgrading`));
      benefit = { monthlySavingSar: addonOpt.monthlySavingSar, extraDataGb: addon.gb, description: L(`يتجنب شراء إضافات بالسعر العادي (${regular} ريال)`, `Avoids buying add-ons at the regular price (SAR ${regular})`) };
      impact = { monthlyRevenueDeltaSar: special, offerCostSar: Math.round(addon.gb * 0.2), retentionValueNote: L('يقلل عدم الرضا المرتبط بالنفاد', 'Reduces dissatisfaction from running out'), isEstimate: true };
    } else {
      opt = up; alts.push(addonOpt);
      alts.push({ type: 'temporary_promotion', targetPlanId: upTarget.id, discountPct: 15, priceSar: Math.round(upTarget.monthlyPriceSar * 0.85), summary: L(`الترقية مع خصم 15% لثلاثة أشهر`, `Upgrade with 15% off for 3 months`) });
      const saving = Math.round(avgSpend - upTarget.monthlyPriceSar);
      reasons.push(note(`الاستهلاك المتوقع ${fc.predictedNextCycleUsageGb} GB للدورة القادمة يتجاوز السعة الحالية ${allow} GB`, `Predicted next-cycle usage of ${fc.predictedNextCycleUsageGb} GB exceeds the current ${allow} GB`));
      if (a.addonCyclesLast3) reasons.push(note(`متوسط الإنفاق مع الإضافات ${Math.round(avgSpend)} ريال شهرياً`, `Average spend including add-ons is SAR ${Math.round(avgSpend)} per month`));
      benefit = saving > 0
        ? { monthlySavingSar: saving, extraDataGb: upTarget.dataAllowanceGb === null ? undefined : upTarget.dataAllowanceGb - allow, description: L(`بيانات أكثر بتكلفة أقل من الإنفاق الحالي مع الإضافات`, `More data for less than the current spend with add-ons`) }
        : upTarget.dataAllowanceGb === null
          ? { description: L('بيانات غير محدودة (استخدام عادل) دون انقطاع', 'Unlimited data (fair use) without interruption') }
          : { extraDataGb: upTarget.dataAllowanceGb - allow, description: L(`سعة إضافية ${upTarget.dataAllowanceGb - allow} GB دون انقطاع`, `${upTarget.dataAllowanceGb - allow} GB more capacity without interruption`) };
      impact = { monthlyRevenueDeltaSar: upTarget.monthlyPriceSar - plan.monthlyPriceSar, offerCostSar: 0, retentionValueNote: L('ملاءمة أفضل تقلل احتمال الانتقال', 'Better fit lowers switching likelihood'), isEstimate: true };
    }
    if (roaming) alts.push({ type: 'roaming_benefit', extraDataGb: 5, priceSar: 25, summary: L('باقة تجوال 5 GB بسعر مخفض', '5 GB roaming pack at a reduced price') });
    if (fc.depletionDate) timing = { action: 'mid_cycle', sendAt: Math.max(ANCHOR + D, fc.depletionDate - 3 * D) + 10 * H };
  } else if (a.segment === 'downgrade_opportunity') {
    const target = smallestPlanFor(Math.max(8, fc.predictedNextCycleUsageGb * 1.3));
    const t = target.monthlyPriceSar < plan.monthlyPriceSar ? target : PLANS[Math.max(0, PLANS.indexOf(plan) - 1)];
    const down: OfferOption = { type: 'downgrade_plan', targetPlanId: t.id, priceSar: t.monthlyPriceSar, monthlySavingSar: plan.monthlyPriceSar - t.monthlyPriceSar,
      summary: L(`الانتقال إلى ${t.name.ar} (${t.dataAllowanceGb} GB) بـ ${t.monthlyPriceSar} ريال`, `Move to ${t.name.en} (${t.dataAllowanceGb} GB) for SAR ${t.monthlyPriceSar}`) };
    const disc: OfferOption = { type: 'discount_current_plan', discountPct: 15, priceSar: Math.round(plan.monthlyPriceSar * 0.85), monthlySavingSar: Math.round(plan.monthlyPriceSar * 0.15),
      summary: L(`خصم 15% على الباقة الحالية لستة أشهر`, `15% off the current plan for 6 months`) };
    reasons.push(note(`يستخدم العميل ${Math.round((a.fitRatio ?? fc.predictedCycleUsageGb / 260) * 100)}% من السعة في المتوسط`, `The customer uses ${Math.round((a.fitRatio ?? fc.predictedCycleUsageGb / 260) * 100)}% of the allowance on average`));
    if (a.churnRisk !== 'low') {
      opt = down; alts.push(disc, { type: 'keep_plan', summary: L('الإبقاء على الباقة دون تواصل', 'Keep the plan, no outreach') });
      reasons.push(note('مؤشرات عدم رضا عن السعر — خفض الباقة يحمي العلاقة على المدى الطويل', 'Price-dissatisfaction signals — right-sizing protects the long-term relationship'));
      benefit = { monthlySavingSar: down.monthlySavingSar, description: L(`يوفّر ${down.monthlySavingSar} ريال شهرياً مع سعة كافية`, `Saves SAR ${down.monthlySavingSar} per month with enough capacity`) };
      impact = { monthlyRevenueDeltaSar: -(down.monthlySavingSar ?? 0), offerCostSar: 0, retentionValueNote: L('خسارة إيراد محدودة مقابل تقليل خطر فقدان العميل', 'Limited revenue loss in exchange for lower churn risk'), isEstimate: true };
    } else {
      opt = disc; alts.push(down, { type: 'keep_plan', summary: L('الإبقاء على الباقة دون تواصل', 'Keep the plan, no outreach') });
      reasons.push(note('لا مؤشرات عدم رضا — خصم مؤقت يحافظ على الإيراد ويزيد القيمة للعميل', 'No dissatisfaction signals — a temporary discount keeps revenue while adding value'));
      benefit = { monthlySavingSar: disc.monthlySavingSar, description: L(`خصم ${disc.monthlySavingSar} ريال شهرياً`, `SAR ${disc.monthlySavingSar} off per month`) };
      impact = { monthlyRevenueDeltaSar: -(disc.monthlySavingSar ?? 0), offerCostSar: 0, retentionValueNote: L('يحافظ على إيراد أعلى من الخفض المباشر', 'Keeps more revenue than a direct downgrade'), isEstimate: true };
    }
    timing = { action: 'pre_renewal', sendAt: Math.max(ANCHOR + D, sub.renewalDate - 5 * D) + 10 * H };
  } else if (a.segment === 'optimal_plan') {
    const comp = cheapestCompetitor(allow);
    if (a.churnRisk === 'high' && comp && comp.monthlyPriceSar < plan.monthlyPriceSar) {
      const pct = Math.min(25, Math.ceil(((plan.monthlyPriceSar - comp.monthlyPriceSar) / plan.monthlyPriceSar) * 100));
      opt = { type: 'competitive_match', discountPct: pct, offerId: comp.id, priceSar: Math.round(plan.monthlyPriceSar * (1 - pct / 100)), monthlySavingSar: Math.round(plan.monthlyPriceSar * pct / 100),
        summary: L(`خصم ${pct}% على الباقة الحالية لمقاربة عرض منافس مماثل`, `${pct}% off the current plan to approach a comparable competitor offer`) };
      alts.push({ type: 'service_benefit', summary: L('اشتراك بث مجاني لثلاثة أشهر', '3-month streaming subscription at no charge'), priceSar: 0 }, { type: 'extra_data', extraDataGb: 20, priceSar: 0, summary: L('20 GB إضافية شهرياً لثلاثة أشهر', '20 GB extra per month for 3 months') });
      reasons.push(note('العميل ذكر عرضاً منافساً بسعر أقل لسعة مماثلة', 'The customer mentioned a cheaper competitor offer with similar data'));
      reasons.push(note('مقارنة الأسعار تعتمد على بيانات سوق غير موثقة', 'Price comparison uses unverified market data'));
      benefit = { monthlySavingSar: opt.monthlySavingSar, description: L(`يقارب سعر العرض المنافس دون الحاجة لنقل الرقم`, `Close to the competitor price without porting`) };
      impact = { monthlyRevenueDeltaSar: -(opt.monthlySavingSar ?? 0), offerCostSar: 0, retentionValueNote: L('يقلل خطر نقل الرقم إلى منافس', 'Reduces the risk of porting to a competitor'), isEstimate: true };
      timing = { action: 'employee_reviewed', sendAt: null };
    } else if (roaming) {
      opt = { type: 'roaming_benefit', extraDataGb: 5, priceSar: 25, summary: L('باقة تجوال 5 GB بسعر مخفض 25 ريال', '5 GB roaming pack at a reduced SAR 25') };
      alts.push({ type: 'keep_plan', summary: L('بدون إجراء', 'No action') });
      reasons.push(note('بدأ العميل استخدام التجوال هذا الأسبوع', 'The customer started roaming this week'));
      benefit = { extraDataGb: 5, description: L('تجوال أوفر من التسعيرة العادية', 'Cheaper than standard roaming rates') };
      impact = { monthlyRevenueDeltaSar: 25, offerCostSar: 4, retentionValueNote: L('ميزة مخصصة في وقت الحاجة', 'Timely personalised benefit'), isEstimate: true };
      timing = { action: 'automatic_policy', sendAt: ANCHOR + 12 * H };
    } else if (negative) {
      opt = { type: 'service_benefit', priceSar: 0, summary: L('اشتراك بث مجاني لشهر تقديراً لملاحظاتك', 'One free month of streaming in appreciation of feedback') };
      alts.push({ type: 'extra_data', extraDataGb: 10, priceSar: 0, summary: L('10 GB هدية لمرة واحدة', 'One-off 10 GB gift') });
      reasons.push(note('ملاحظة سلبية حديثة رغم ملاءمة الباقة', 'Recent negative feedback despite a good plan fit'));
      benefit = { description: L('قيمة إضافية دون تغيير الباقة', 'Extra value without changing the plan') };
      impact = { monthlyRevenueDeltaSar: 0, offerCostSar: 12, retentionValueNote: L('يعالج عدم الرضا مبكراً', 'Addresses dissatisfaction early'), isEstimate: true };
    } else if (a.detectedChanges.some((x) => x.type === 'usage_increase')) {
      opt = { type: 'extra_data', extraDataGb: 10, priceSar: 0, summary: L('10 GB هدية لمرة واحدة مع متابعة الاستهلاك', 'One-off 10 GB gift while monitoring usage') };
      alts.push({ type: 'keep_plan', summary: L('المتابعة دون تواصل', 'Monitor without outreach') });
      reasons.push(note('ارتفاع مفاجئ في الاستهلاك لكن الباقة ما زالت مناسبة', 'Sudden usage increase but the plan still fits'));
      benefit = { extraDataGb: 10, description: L('يتجنب النفاد إذا استمر الارتفاع', 'Avoids running out if the increase continues') };
      impact = { monthlyRevenueDeltaSar: 0, offerCostSar: 2, retentionValueNote: L('لفتة استباقية منخفضة التكلفة', 'Low-cost proactive gesture'), isEstimate: true };
    } else {
      opt = { type: 'keep_plan', summary: L('الإبقاء على الباقة الحالية — لا حاجة للتواصل', 'Keep the current plan — no outreach needed') };
      reasons.push(note('الباقة مناسبة ولا توجد مؤشرات تستدعي إجراءً', 'The plan fits and no signals require action'));
      benefit = { description: L('لا تغيير', 'No change') };
      impact = { monthlyRevenueDeltaSar: 0, offerCostSar: 0, retentionValueNote: L('—', '—'), isEstimate: true };
      timing = { action: 'scheduled', sendAt: null };
    }
  } else {
    const need = Math.max(0, 30 - c.historyDays);
    opt = { type: 'no_action', summary: L(`لا إجراء — جمع ${need} يوماً إضافية من البيانات`, `No action — collect ${need} more days of data`) };
    reasons.push(...a.reasons);
    benefit = { description: L('—', '—') };
    impact = { monthlyRevenueDeltaSar: 0, offerCostSar: 0, retentionValueNote: L('—', '—'), isEstimate: true };
    timing = { action: 'scheduled', sendAt: null };
  }

  const draft = draftFor(opt, fc.depletionDate);
  const priority: Recommendation['priority'] = (fc.depletionDate && fc.depletionDate - ANCHOR <= 5 * D) || a.churnRisk === 'high' ? 'high' : opt.type === 'keep_plan' || opt.type === 'no_action' ? 'low' : a.segment === 'optimal_plan' ? 'low' : 'medium';
  const limit = PERSONAS.employee.approvalLimitSar;
  const requiresEscalation = impact.offerCostSar > limit || impact.monthlyRevenueDeltaSar < -100;
  return {
    id: `REC-${c.id.slice(4)}`, customerId: c.id, analysisId: a.id, type: opt.type, option: opt, alternatives: alts, reasons,
    estimatedCustomerBenefit: benefit, estimatedBusinessImpact: impact, recommendedTiming: timing, notificationDraft: draft, priority,
    confidence: a.confidence, status: 'pending', outcome: 'none', assigneeId: assigneeFor(c.regionId), requiresEscalation, createdAt: NOW0 + 4000,
  };
}

export function draftFor(o: OfferOption, depletion: number | null): L10n {
  switch (o.type) {
    case 'personalized_addon': return L(`استهلاكك هذا الشهر أعلى من المعتاد${depletion ? ` وقد تنفد بياناتك قبل ${fmtD(depletion, 'ar')}` : ''}. أضف ${o.extraDataGb} GB بسعر خاص ${o.priceSar} ريال حتى تاريخ التجديد.`, `Your usage is higher than usual this month${depletion ? ` and your data may run out before ${fmtD(depletion, 'en')}` : ''}. Add ${o.extraDataGb} GB for a special price of SAR ${o.priceSar} until renewal.`);
    case 'upgrade_plan': { const p = planById[o.targetPlanId!]; return L(`لاحظنا أن باقتك الحالية لا تكفي استخدامك. انتقل إلى ${p.name.ar} (${p.dataAllowanceGb ?? 'غير محدودة'} GB) بـ ${p.monthlyPriceSar} ريال شهرياً واستمتع دون انقطاع.`, `We noticed your plan doesn’t cover your usage. Move to ${p.name.en} (${p.dataAllowanceGb ?? 'unlimited'} GB) for SAR ${p.monthlyPriceSar}/month and stay connected.`); }
    case 'downgrade_plan': { const p = planById[o.targetPlanId!]; return L(`باقتك أكبر من احتياجك. يمكنك الانتقال إلى ${p.name.ar} وتوفير ${o.monthlySavingSar} ريال شهرياً مع بيانات كافية.`, `Your plan is bigger than you need. Switch to ${p.name.en} and save SAR ${o.monthlySavingSar}/month with enough data.`); }
    case 'discount_current_plan': return L(`تقديراً لك: خصم ${o.discountPct}% على باقتك الحالية لستة أشهر.`, `A thank-you: ${o.discountPct}% off your current plan for 6 months.`);
    case 'competitive_match': return L(`عرض خاص لك: خصم ${o.discountPct}% على باقتك الحالية بنفس المزايا.`, `A special offer for you: ${o.discountPct}% off your current plan with the same benefits.`);
    case 'roaming_benefit': return L(`رحلة سعيدة! أضف ${o.extraDataGb} GB تجوال بسعر مخفض ${o.priceSar} ريال.`, `Have a good trip! Add ${o.extraDataGb} GB of roaming for a reduced SAR ${o.priceSar}.`);
    case 'service_benefit': return L('شكراً لملاحظاتك. أضفنا لك شهراً مجانياً من خدمة البث.', 'Thanks for your feedback. We’ve added a free month of streaming for you.');
    case 'extra_data': case 'temporary_promotion': return L(`هدية لك: ${o.extraDataGb ?? 10} GB إضافية هذا الشهر.`, `A gift for you: ${o.extraDataGb ?? 10} GB extra this month.`);
    default: return L('—', '—');
  }
}

/* ---------- Alerts (§11) ---------- */
const ALERT_CODE: Record<AlertType, string> = { data_depletion_risk: 'DEP', usage_spike: 'SPK', overprovisioned: 'OVR', competitor_offer: 'CMP', repeated_addons: 'ADD', negative_feedback_price_fit: 'NEG', needs_change: 'CHG', offer_available: 'OFR', churn_risk: 'CHR' };
export function alertsFor(c: Customer, a: CustomerAnalysis, rec: Recommendation): Alert[] {
  const out: Alert[] = [];
  const fc = a.forecast;
  const add = (type: AlertType, severity: Alert['severity'], reason: L10n, evidence: Alert['evidence'], hoursAgo = 2) =>
    out.push({ id: `ALR-${c.id.slice(4)}-${ALERT_CODE[type]}`, customerId: c.id, type, severity, reason, evidence, status: 'open', createdAt: NOW0 - hoursAgo * H, recommendationId: rec.type !== 'keep_plan' && rec.type !== 'no_action' ? rec.id : undefined });
  if (fc.depletionDate && fc.depletionDate < fc.cycleEnd) {
    const left = daysBetween(ANCHOR, fc.depletionDate);
    const plan = planById[DATA.subscriptions[c.id].planId];
    add('data_depletion_risk', left <= 5 ? 'high' : 'medium',
      L(`يُتوقع نفاد البيانات في ${fmtD(fc.depletionDate, 'ar')} قبل التجديد في ${fmtD(fc.cycleEnd, 'ar')}`, `Data expected to run out on ${fmtD(fc.depletionDate, 'en')}, before renewal on ${fmtD(fc.cycleEnd, 'en')}`),
      [{ metric: 'dailyRate', value: fc.dailyRateGb, unit: 'GB/day' }, { metric: 'remaining', value: r1(Math.max(0, (plan.dataAllowanceGb ?? 0) - fc.usedToDateGb)), unit: 'GB' }, { metric: 'daysBeforeRenewal', value: daysBetween(fc.depletionDate, fc.cycleEnd), unit: 'days' }], 1);
  }
  const spike = a.detectedChanges.find((x) => x.type === 'usage_increase');
  if (spike) add('usage_spike', spike.magnitudePct >= 80 ? 'high' : 'medium', L(`ارتفاع مفاجئ في الاستهلاك بنسبة ${spike.magnitudePct}% خلال 7 أيام`, `Sudden ${spike.magnitudePct}% usage increase over 7 days`), [{ metric: 'changePct', value: spike.magnitudePct, unit: '%' }], 5);
  if (a.segment === 'downgrade_opportunity') add('overprovisioned', 'low', L('الباقة أكبر من الاحتياج بشكل متكرر', 'Plan consistently larger than needed'), [{ metric: 'fitRatio', value: a.fitRatio ?? 0, unit: '' }], 20);
  if (a.addonCyclesLast3 >= 2) add('repeated_addons', 'medium', L(`شراء إضافات في ${a.addonCyclesLast3} من آخر 3 دورات`, `Add-ons bought in ${a.addonCyclesLast3} of the last 3 cycles`), [{ metric: 'addonCycles', value: a.addonCyclesLast3, unit: 'cycles' }], 26);
  const fb = DATA.feedback[c.id];
  if (fb.some((f) => f.extracted.topics.includes('competitor'))) add('competitor_offer', 'high', L('العميل ذكر عرضاً منافساً', 'Customer mentioned a competitor offer'), [{ metric: 'mentions', value: 1, unit: '' }], 8);
  if (fb.some((f) => f.extracted.sentiment === 'negative' && (f.extracted.topics.includes('price') || f.extracted.topics.includes('allowance')))) add('negative_feedback_price_fit', 'medium', L('ملاحظة سلبية عن السعر أو سعة الباقة', 'Negative feedback about price or allowance'), [{ metric: 'feedback', value: 1, unit: '' }], 30);
  if (a.churnRisk === 'high' && !fb.some((f) => f.extracted.topics.includes('competitor'))) add('churn_risk', 'high', L('عدة مؤشرات على احتمال الانتقال', 'Several signals of switching likelihood'), [{ metric: 'signals', value: a.churnIndicators.length, unit: '' }], 12);
  if (a.detectedChanges.some((x) => x.type === 'roaming_start')) add('needs_change', 'low', L('بدأ استخدام التجوال — احتياج جديد', 'Roaming started — a new need'), [{ metric: 'roamingGb7d', value: r1(DATA.usage[c.id].slice(-7).reduce((s, d) => s + d.roamingDataGb, 0)), unit: 'GB' }], 6);
  if (rec.type === 'service_benefit' || rec.type === 'roaming_benefit') add('offer_available', 'low', L('عرض مخصص متاح لهذا العميل', 'A personalised offer is available'), [], 3);
  return out;
}

/* ---------- Whole-portfolio computation (memoised per policy) ---------- */
export interface Model {
  analyses: Record<string, CustomerAnalysis>;
  recs: Record<string, Recommendation>;
  alerts: Alert[];
}
let cacheKey = ''; let cache: Model | null = null;
export function computeModel(p: Policy): Model {
  const key = JSON.stringify(p);
  if (cache && key === cacheKey) return cache;
  const analyses: Model['analyses'] = {}; const recs: Model['recs'] = {}; const alerts: Alert[] = [];
  for (const c of DATA.customers) {
    const a = analyse(c, p); analyses[c.id] = a;
    const r = recommend(c, a); recs[c.id] = r;
    alerts.push(...alertsFor(c, a, r));
  }
  cacheKey = key; cache = { analyses, recs, alerts };
  return cache;
}

export const ACTIONABLE = (t: RecommendationType) => t !== 'keep_plan' && t !== 'no_action';
export const TRIGGERS: NotificationTrigger[] = ['employee_reviewed', 'scheduled', 'mid_cycle', 'pre_renewal', 'automatic_policy'];
