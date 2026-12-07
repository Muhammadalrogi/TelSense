/*
 * Deterministic synthetic dataset for the TelSense V2 prototype.
 * Every record is fictional and flagged isSynthetic. Nothing here is real customer, usage, application or market data.
 * The generator is seeded, so every visitor (and every reload on the same day) sees the same customers.
 */
import { ADDONS, APPS, assigneeFor, planById, PLANS, REGIONS } from './reference';
import type {
  ApplicationUsage, BillingRecord, Customer, CustomerFeedback, CustomerUsage, DataSource, DemoState, FeedbackType, L10n,
  Notification, PipelineRun, Policy, Provider, RegionId, Sentiment, Subscription,
} from './types';

export const STATE_VERSION = 21;
export const H = 3600_000;
export const D = 24 * H;

/** "Today" for the demo: local midnight. Usage history runs up to yesterday. */
export const ANCHOR = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); })();
export const NOW0 = ANCHOR + 9 * H + 30 * 60_000; // batch analysis finished 09:30 today

export function addMonths(t: number, n: number) { const d = new Date(t); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return d.getTime(); }
export const daysBetween = (a: number, b: number) => Math.round((b - a) / D);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const R = rng(20261207);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(R() * arr.length)];
const between = (a: number, b: number) => a + R() * (b - a);
function weighted<T>(items: [T, number][]): T { const total = items.reduce((s, [, w]) => s + w, 0); let x = R() * total; for (const [v, w] of items) { if ((x -= w) <= 0) return v; } return items[items.length - 1][0]; }
const gauss = () => { const u = R() || 1e-9; const v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- names ---------- */
const FIRST: [string, string][] = [['عبدالله', 'Abdullah'], ['محمد', 'Mohammed'], ['نورة', 'Noura'], ['سارة', 'Sarah'], ['فهد', 'Fahad'], ['ريم', 'Reem'], ['خالد', 'Khalid'], ['لمى', 'Lama'], ['سلطان', 'Sultan'], ['هيفاء', 'Haifa'], ['تركي', 'Turki'], ['جود', 'Joud'], ['ماجد', 'Majed'], ['العنود', 'Alanoud'], ['يوسف', 'Yousef'], ['دانة', 'Dana'], ['بندر', 'Bandar'], ['أمل', 'Amal'], ['عمر', 'Omar'], ['رهف', 'Rahaf'], ['سعود', 'Saud'], ['شهد', 'Shahad'], ['نايف', 'Naif'], ['غادة', 'Ghada'], ['راكان', 'Rakan'], ['منى', 'Mona'], ['زياد', 'Ziyad'], ['أسماء', 'Asma'], ['مشاري', 'Mishari'], ['وعد', 'Waad']];
const LAST: [string, string][] = [['العتيبي', 'Alotaibi'], ['القحطاني', 'Alqahtani'], ['الشهري', 'Alshehri'], ['الدوسري', 'Aldosari'], ['الزهراني', 'Alzahrani'], ['الحربي', 'Alharbi'], ['المطيري', 'Almutairi'], ['الغامدي', 'Alghamdi'], ['العنزي', 'Alanazi'], ['السبيعي', 'Alsubaie'], ['الشمري', 'Alshammari'], ['المالكي', 'Almalki'], ['البلوي', 'Albalawi'], ['الرشيدي', 'Alrashidi'], ['اليامي', 'Alyami'], ['الجهني', 'Aljohani'], ['الأحمدي', 'Alahmadi'], ['العمري', 'Alomari'], ['الفيفي', 'Alfaifi'], ['السالم', 'Alsalem']];

/* ---------- archetypes ---------- */
type Arch = 'hero' | 'upgrade_heavy' | 'upgrade_addon' | 'spike' | 'optimal' | 'downgrade' | 'roamer' | 'new' | 'competitor';
const ARCH_W: [Arch, number][] = [['upgrade_heavy', 18], ['upgrade_addon', 8], ['spike', 7], ['optimal', 32], ['downgrade', 17], ['roamer', 4], ['new', 7], ['competitor', 7]];
const APP_MIX: Record<string, Record<string, number>> = {
  streamer: { youtube: 30, tiktok: 15, netflix: 17, snapchat: 7, instagram: 8, whatsapp: 4, x: 3, spotify: 2, gaming: 4, browsing: 6, other: 4 },
  social: { tiktok: 27, snapchat: 18, instagram: 16, youtube: 13, whatsapp: 6, x: 6, netflix: 3, spotify: 2, gaming: 2, browsing: 4, other: 3 },
  gamer: { gaming: 34, youtube: 20, tiktok: 12, snapchat: 7, whatsapp: 5, instagram: 5, x: 3, netflix: 4, spotify: 2, browsing: 4, other: 4 },
  business: { whatsapp: 18, browsing: 26, youtube: 14, x: 10, instagram: 6, tiktok: 4, snapchat: 3, spotify: 6, netflix: 3, gaming: 1, other: 9 },
};

export interface Gen {
  customers: Customer[];
  subscriptions: Record<string, Subscription>;
  usage: Record<string, CustomerUsage[]>;
  apps: Record<string, ApplicationUsage[]>;
  billing: Record<string, BillingRecord[]>;
  feedback: Record<string, CustomerFeedback[]>;
  arch: Record<string, Arch>;
}

const FB: Record<string, { type: FeedbackType; sentiment: Sentiment; needs: string[]; topics: string[]; text: L10n; channel: L10n }[]> = {
  upgrade: [
    { type: 'complaint', sentiment: 'negative', needs: ['more_data'], topics: ['allowance', 'addons'], text: { ar: 'الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات.', en: 'My plan runs out before the end of the month and I have to buy add-ons.' }, channel: { ar: 'تطبيق الخدمة الذاتية', en: 'Self-service app' } },
    { type: 'call_transcript', sentiment: 'negative', needs: ['more_data'], topics: ['allowance'], text: { ar: 'العميل يسأل عن باقة أكبر لأن البيانات تنتهي بسرعة بسبب الفيديو.', en: 'Customer asked about a bigger plan because data runs out quickly due to video.' }, channel: { ar: 'مركز الاتصال', en: 'Call centre' } },
  ],
  downgrade: [
    { type: 'complaint', sentiment: 'negative', needs: ['lower_price'], topics: ['price', 'value'], text: { ar: 'أدفع على باقة كبيرة وما أستهلك نصفها.', en: 'I pay for a big plan and don’t use half of it.' }, channel: { ar: 'استبيان ما بعد الفاتورة', en: 'Post-bill survey' } },
    { type: 'survey', sentiment: 'neutral', needs: ['lower_price'], topics: ['value'], text: { ar: 'السعر مرتفع مقارنة باستخدامي.', en: 'The price is high compared with my usage.' }, channel: { ar: 'استبيان', en: 'Survey' } },
  ],
  competitor: [
    { type: 'general', sentiment: 'negative', needs: ['lower_price'], topics: ['competitor', 'price'], text: { ar: 'شفت عرض أرخص عند شركة ثانية بنفس البيانات، أفكر أنقل رقمي.', en: 'I saw a cheaper offer elsewhere with the same data; thinking of porting my number.' }, channel: { ar: 'المحادثة الفورية', en: 'Live chat' } },
  ],
  roamer: [
    { type: 'suggestion', sentiment: 'neutral', needs: ['roaming'], topics: ['roaming'], text: { ar: 'أسافر كثيراً للعمل وأحتاج تجوالاً أوفر.', en: 'I travel often for work and need better-value roaming.' }, channel: { ar: 'تطبيق الخدمة الذاتية', en: 'Self-service app' } },
  ],
  spike: [
    { type: 'call_transcript', sentiment: 'neutral', needs: ['more_data'], topics: ['usage_change'], text: { ar: 'استهلاكي زاد هذا الشهر بسبب العمل عن بُعد.', en: 'My usage went up this month because I’m working remotely.' }, channel: { ar: 'مركز الاتصال', en: 'Call centre' } },
  ],
  positive: [
    { type: 'survey', sentiment: 'positive', needs: [], topics: ['satisfaction'], text: { ar: 'الخدمة ممتازة والباقة مناسبة لي.', en: 'Great service and the plan suits me.' }, channel: { ar: 'استبيان', en: 'Survey' } },
    { type: 'suggestion', sentiment: 'positive', needs: ['family_sharing'], topics: ['features'], text: { ar: 'أتمنى إضافة مشاركة البيانات مع العائلة.', en: 'I wish I could share data with family members.' }, channel: { ar: 'تطبيق الخدمة الذاتية', en: 'Self-service app' } },
  ],
};

const DATA_FOR_UNL = 260; // reference size used to synthesise usage for unlimited plans

export function generate(): Gen {
  const g: Gen = { customers: [], subscriptions: {}, usage: {}, apps: {}, billing: {}, feedback: {}, arch: {} };
  const regionW: [RegionId, number][] = [['riyadh', 26], ['makkah', 25], ['eastern', 15], ['madinah', 7], ['asir', 7], ['qassim', 5], ['jazan', 5], ['tabuk', 3], ['hail', 2.5], ['najran', 2], ['jawf', 1.5], ['northern', 1.2], ['bahah', 1.3]];
  const N = 240;
  for (let i = 0; i < N; i++) {
    const hero = i === 0;
    const id = hero ? 'CUS-000123' : `CUS-${String(100000 + ((i * 7919) % 899999)).padStart(6, '0')}`;
    const arch: Arch = hero ? 'hero' : weighted(ARCH_W);
    const regionId: RegionId = hero ? 'riyadh' : weighted(regionW);
    const reg = REGIONS.find((r) => r.id === regionId)!;
    const [fa, fe] = hero ? ['عبدالرحمن', 'Abdulrahman'] : pick(FIRST);
    const [la, le] = hero ? ['السالم', 'Alsalem'] : pick(LAST);

    // plan by archetype
    const planId = hero ? 'PLN-150' : arch === 'downgrade' ? weighted([['PLN-100', 3], ['PLN-150', 3], ['PLN-200', 2], ['PLN-UNL', 1], ['PLN-050', 2]])
      : arch === 'upgrade_heavy' ? weighted([['PLN-025', 3], ['PLN-050', 4], ['PLN-100', 3], ['PLN-010', 2]])
      : arch === 'new' ? weighted([['PLN-025', 2], ['PLN-050', 3], ['PLN-100', 2]])
      : weighted([['PLN-010', 1], ['PLN-025', 2], ['PLN-050', 3], ['PLN-100', 3], ['PLN-150', 2], ['PLN-200', 1], ['PLN-UNL', 1]]);
    const plan = planById[planId];
    const allowance = plan.dataAllowanceGb ?? DATA_FOR_UNL;

    const fit = hero ? 1.2 : arch === 'upgrade_heavy' ? between(1.12, 1.6) : arch === 'upgrade_addon' ? between(0.96, 1.08) : arch === 'spike' ? between(0.55, 0.7)
      : arch === 'downgrade' ? between(0.16, 0.44) : arch === 'competitor' ? between(0.5, 0.85) : arch === 'new' ? between(0.4, 1.3) : between(0.58, 0.9);

    const cycleStartDay = hero ? 21 : 1 + Math.floor(R() * 28);
    let cycleStart = new Date(ANCHOR); cycleStart.setDate(cycleStartDay);
    let cs = cycleStart.getTime(); if (cs > ANCHOR) cs = addMonths(cs, -1);
    const renewal = addMonths(cs, 1);
    const historyDays = hero ? 90 : arch === 'new' ? Math.round(between(9, 26)) : 90;
    const tenure = hero ? 26 : arch === 'new' ? 0 : Math.round(between(2, 84));

    // usage
    const days: CustomerUsage[] = [];
    const baseRate = (allowance * fit) / 30;
    const spikeFrom = arch === 'spike' ? ANCHOR - Math.round(between(7, 11)) * D : Infinity;
    const roamFrom = arch === 'roamer' ? ANCHOR - Math.round(between(5, 10)) * D : Infinity;
    const heroRamp = (t: number) => (t < ANCHOR - 36 * D ? 0.82 : 1);
    for (let k = historyDays; k >= 1; k--) {
      const t = ANCHOR - k * D;
      const dow = new Date(t).getDay();
      const wk = dow === 4 || dow === 5 ? 1.22 : dow === 6 ? 1.08 : 0.94;
      let v = baseRate * wk * Math.max(0.35, 1 + gauss() * 0.22);
      if (hero) v = 6.0 * heroRamp(t) * wk * Math.max(0.6, 1 + gauss() * 0.12);
      if (t >= spikeFrom) v *= between(1.9, 2.5);
      const roaming = t >= roamFrom ? r2(between(0.4, 1.6)) : 0;
      days.push({ date: t, dataGb: r2(Math.max(0.02, v)), voiceMinutes: Math.round(Math.max(0, between(8, 45) + gauss() * 10)), smsCount: Math.round(between(0, 4)), roamingDataGb: roaming });
    }
    g.usage[id] = days;

    // provider journey
    const prevProv: Provider | null = hero ? 'zain' : arch === 'competitor' ? null : R() < 0.32 ? pick(['stc', 'mobily', 'zain', 'mvno_other'] as Provider[]) : null;
    const joined = ANCHOR - tenure * 30 * D;
    const history: Customer['providerHistory'] = [];
    if (prevProv) {
      if (R() < 0.25 && !hero) { const p0 = pick((['stc', 'mobily', 'zain'] as Provider[]).filter((p) => p !== prevProv)); history.push({ provider: p0, from: joined - 40 * 30 * D, to: joined - 18 * 30 * D }); }
      history.push({ provider: prevProv, from: joined - 18 * 30 * D, to: joined });
    }
    history.push({ provider: 'self', from: joined, to: null });

    const issues: string[] = ['application_usage_unavailable'];
    if (arch === 'new') issues.push('short_history');
    if (R() < 0.08) issues.push('missing_billing_cycle');
    const completeness = arch === 'new' ? Math.round(between(55, 72)) : Math.round(between(86, 99));

    const cust: Customer = {
      id, name: { ar: `${fa} ${la}`, en: `${fe} ${le}` }, msisdnMasked: `05${Math.floor(R() * 10)} ••• ${String(Math.floor(1000 + R() * 8999))}`,
      regionId, city: hero ? reg.districts[1] : pick(reg.districts), tenureMonths: tenure, lineType: R() < 0.82 || hero ? 'postpaid' : 'prepaid',
      currentProvider: 'self', previousProvider: prevProv, portedIn: !!prevProv, providerHistory: history,
      preferredLanguage: R() < 0.86 || hero ? 'ar' : 'en', consent: { sms: hero || R() < 0.93, email: R() < 0.7, app_push: hero || R() < 0.8 },
      declaredNeeds: hero ? [{ ar: 'بث الفيديو', en: 'Video streaming' }, { ar: 'عمل عن بُعد', en: 'Remote work' }] : arch === 'roamer' ? [{ ar: 'تجوال', en: 'Roaming' }] : arch === 'downgrade' ? [{ ar: 'سعر أقل', en: 'Lower price' }] : [],
      dataQuality: { completenessPct: hero ? 96 : completeness, issues }, historyDays, isSynthetic: true, createdAt: joined,
    };
    g.customers.push(cust);
    g.arch[id] = arch;
    g.subscriptions[id] = { id: `SUB-${id.slice(4)}`, customerId: id, planId, startDate: joined, cycleStartDay, cycleStart: cs, renewalDate: renewal, status: 'active' };

    // billing — last 3 completed cycles
    const bills: BillingRecord[] = [];
    for (let c = 3; c >= 1; c--) {
      const s = addMonths(cs, -c); const e = addMonths(cs, -c + 1);
      const used = days.filter((d) => d.date >= s && d.date < e).reduce((a, d) => a + d.dataGb, 0);
      if (used === 0) continue;
      const addons: BillingRecord['addons'] = [];
      if (plan.dataAllowanceGb !== null) {
        let over = used - plan.dataAllowanceGb;
        let k = 0;
        while (over > 0 && k < 4) { const a = over > 25 ? ADDONS[1] : ADDONS[0]; addons.push({ name: a.name.en, dataGb: a.gb, priceSar: a.priceSar, purchasedAt: s + Math.min(27, 18 + k * 3) * D }); over -= a.gb; k++; }
      }
      const addonSar = addons.reduce((a, x) => a + x.priceSar, 0);
      bills.push({ id: `BIL-${id.slice(4)}-${c}`, customerId: id, cycleStart: s, cycleEnd: e, planChargeSar: plan.monthlyPriceSar, addonChargeSar: addonSar, addons, totalSar: plan.monthlyPriceSar + addonSar, usedGb: r1(used), allowanceGb: plan.dataAllowanceGb });
    }
    g.billing[id] = bills;

    // application usage (simulated)
    const mixKey = hero ? 'streamer' : arch === 'roamer' ? 'business' : pick(['streamer', 'social', 'social', 'gamer', 'business']);
    const mix = APP_MIX[mixKey];
    const elapsed = Math.max(1, daysBetween(cs, ANCHOR));
    const usedCycle = days.filter((d) => d.date >= cs).reduce((a, d) => a + d.dataGb, 0);
    const prevS = addMonths(cs, -1);
    const usedPrevSame = days.filter((d) => d.date >= prevS && d.date < prevS + elapsed * D).reduce((a, d) => a + d.dataGb, 0);
    const tot = Object.values(mix).reduce((a, b) => a + b, 0);
    g.apps[id] = APPS.map((a) => {
      const sh = (mix[a.key] ?? 1) / tot;
      const drift = 1 + gauss() * 0.18 + (hero && a.key === 'youtube' ? 0.25 : 0);
      return { customerId: id, periodStart: cs, periodEnd: ANCHOR, category: a.category, appName: a.name, appKey: a.key, dataGb: r2(usedCycle * sh * drift), prevDataGb: r2(usedPrevSame * sh), source: 'synthetic' as const };
    }).sort((a, b) => b.dataGb - a.dataGb);

    // feedback
    const fbKey = hero ? 'upgrade' : arch === 'upgrade_heavy' || arch === 'upgrade_addon' ? (R() < 0.55 ? 'upgrade' : null) : arch === 'downgrade' ? (R() < 0.45 ? 'downgrade' : null)
      : arch === 'competitor' ? 'competitor' : arch === 'roamer' ? 'roamer' : arch === 'spike' ? (R() < 0.5 ? 'spike' : null) : R() < 0.22 ? 'positive' : null;
    g.feedback[id] = [];
    if (fbKey) {
      const list = FB[fbKey];
      const n = hero ? 2 : 1;
      for (let f = 0; f < n; f++) {
        const tpl = list[f % list.length];
        g.feedback[id].push({ id: `FBK-${id.slice(4)}-${f}`, customerId: id, type: tpl.type, text: tpl.text, receivedAt: ANCHOR - (hero ? (f ? 22 : 9) : Math.round(between(2, 40))) * D + 18 * H, channel: tpl.channel, extracted: { needs: tpl.needs, sentiment: tpl.sentiment, topics: tpl.topics } });
      }
      if (arch === 'competitor' && R() < 0.5) g.feedback[id].push({ id: `FBK-${id.slice(4)}-x`, customerId: id, ...FB.downgrade[1], receivedAt: ANCHOR - 50 * D, extracted: { needs: ['lower_price'], sentiment: 'neutral', topics: ['value'] } });
    }
  }
  return g;
}

export const DATA = generate();
export const customerById = Object.fromEntries(DATA.customers.map((c) => [c.id, c])) as Record<string, Customer>;
export const HERO_ID = 'CUS-000123';

/* ---------- Initial mutable state ---------- */
export const DEFAULT_POLICY: Policy = {
  minHistoryDays: 30, upgradeFitRatio: 1.0, downgradeFitRatio: 0.5, downgradeCycles: 2, depletionDaysBeforeRenewal: 3, addonCyclesForUpgrade: 2, spikePct: 40, rateWindowDays: 7,
};

export const SOURCES0: DataSource[] = [
  { id: 'crm', status: 'connected', records: 240, lastSync: NOW0 - 2 * H, qualityPct: 97, enabled: true, validation: 'available' },
  { id: 'usage', status: 'connected', records: 240 * 90, lastSync: NOW0 - 30 * 60_000, qualityPct: 99, enabled: true, validation: 'available' },
  { id: 'billing', status: 'connected', records: 712, lastSync: NOW0 - 3 * H, qualityPct: 95, enabled: true, validation: 'available' },
  { id: 'plans', status: 'connected', records: PLANS.length, lastSync: NOW0 - 26 * H, qualityPct: 100, enabled: true, validation: 'available' },
  { id: 'feedback', status: 'connected', records: 118, lastSync: NOW0 - 50 * 60_000, qualityPct: 91, enabled: true, validation: 'available' },
  { id: 'calls', status: 'degraded', records: 46, lastSync: NOW0 - 19 * H, qualityPct: 78, enabled: true, validation: 'available' },
  { id: 'apps', status: 'connected', records: 240 * 11, lastSync: NOW0 - 6 * H, qualityPct: 70, enabled: true, validation: 'requires_validation' },
  { id: 'market', status: 'connected', records: 16, lastSync: NOW0 - 2 * D, qualityPct: 60, enabled: true, validation: 'requires_validation' },
];

const STAGE_OUT = {
  s1: [{ ar: 'توحيد 4 مصادر في ملف واحد', en: 'Unified 4 sources into one profile' }, { ar: 'اكتمال البيانات 96%', en: 'Data completeness 96%' }],
};

export function batchRun(id: string, at: number, size: number, failed = false): PipelineRun {
  const st = (stage: PipelineRun['stages'][number]['stage'], ms: number, tin?: number, tout?: number): PipelineRun['stages'][number] =>
    ({ stage, status: 'success', model: stage === 's1_preparation' ? null : 'TBD', tokensIn: tin, tokensOut: tout, durationMs: ms, startedAt: at });
  if (failed) {
    return { id, customerId: null, scope: 'batch', batchSize: size, status: 'failed', trigger: 'schedule', startedAt: at, finishedAt: at + 42_000, isSimulated: true,
      stages: [{ stage: 's1_preparation', status: 'failed', model: null, durationMs: 42_000, startedAt: at, error: 'billing_feed_timeout' },
        { stage: 's2_needs_analysis', status: 'skipped', model: 'TBD', durationMs: 0, skipReason: { ar: 'توقفت المرحلة السابقة', en: 'Upstream stage failed' } },
        { stage: 's3_offer_optimization', status: 'skipped', model: 'TBD', durationMs: 0, skipReason: { ar: 'توقفت المرحلة السابقة', en: 'Upstream stage failed' } }] };
  }
  return { id, customerId: null, scope: 'batch', batchSize: size, status: 'success', trigger: 'schedule', startedAt: at, finishedAt: at + 21 * 60_000, isSimulated: true,
    stages: [st('s1_preparation', 4 * 60_000), st('s2_needs_analysis', 8 * 60_000, size * 1800, size * 350), st('s3_offer_optimization', 9 * 60_000, Math.round(size * 0.62) * 2600, Math.round(size * 0.62) * 520)] };
}

function seedRuns(): PipelineRun[] {
  const runs: PipelineRun[] = [];
  for (let d = 0; d < 7; d++) {
    const at = ANCHOR - d * D + 9 * H + 9 * 60_000;
    if (d === 3) { runs.push(batchRun(`RUN-9${String(10 - d).padStart(4, '0')}F`, at - 15 * 60_000, 240, true)); }
    runs.push(batchRun(`RUN-9${String(10 - d).padStart(4, '0')}`, at, 240));
  }
  return runs;
}

/** Historical simulated notifications (previous cycles) so outcome reports have something to show. */
function seedHistory(): Notification[] {
  const out: Notification[] = [];
  const hr = rng(77);
  const msgs = [
    'استهلاكك هذا الشهر أعلى من المعتاد. أضف 30 GB بسعر خاص حتى تاريخ التجديد.',
    'لاحظنا أن باقتك أكبر من احتياجك. يمكنك الانتقال إلى باقة أوفر مع الاحتفاظ بمزاياك.',
    'هدية لك: 10 GB إضافية هذا الشهر تقديراً لولائك.',
  ];
  const cs = DATA.customers.slice(1);
  for (let i = 0; i < 84; i++) {
    const c = cs[Math.floor(hr() * cs.length)];
    const at = ANCHOR - Math.round(4 + hr() * 70) * D + 10 * H;
    const roll = hr();
    const status: Notification['status'] = roll < 0.38 ? 'accepted' : roll < 0.62 ? 'delivered' : roll < 0.78 ? 'rejected' : roll < 0.92 ? 'expired' : 'sent';
    out.push({ id: `NTF-H${String(4000 + i)}`, customerId: c.id, recommendationId: `REC-H${4000 + i}`, channel: hr() < 0.7 ? 'sms' : 'app_push', trigger: hr() < 0.5 ? 'mid_cycle' : 'pre_renewal',
      language: c.preferredLanguage, message: msgs[i % msgs.length], status, scheduledFor: at, sentAt: at, deliveredAt: status === 'sent' ? null : at + 40_000,
      respondedAt: status === 'accepted' || status === 'rejected' ? at + Math.round(hr() * 30) * H : null, createdAt: at - 3 * H, isSimulated: true });
  }
  return out.sort((a, b) => (b.sentAt ?? 0) - (a.sentAt ?? 0));
}

export const PERMISSIONS0: DemoState['permissions'] = {
  view_customers: { admin: true, employee: true },
  approve_recs: { admin: true, employee: true },
  approve_above_limit: { admin: true, employee: false },
  edit_policy: { admin: true, employee: false },
  manage_sources: { admin: true, employee: false },
  view_market: { admin: true, employee: true },
  view_reports: { admin: true, employee: false },
  run_pipeline: { admin: true, employee: false },
};

export function initialState(): DemoState {
  return {
    version: STATE_VERSION,
    route: { role: 'admin', page: 'overview' },
    policy: { ...DEFAULT_POLICY },
    hostOperator: 'generic',
    recs: {},
    alerts: {},
    notifications: seedHistory(),
    runs: seedRuns(),
    activity: [],
    inbox: [],
    sources: SOURCES0.map((s) => ({ ...s })),
    permissions: JSON.parse(JSON.stringify(PERMISSIONS0)),
    seen: {},
  };
}

export { assigneeFor, STAGE_OUT };
