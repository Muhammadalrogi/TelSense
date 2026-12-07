import type { AppCategory, CompetitorOffer, Employee, L10n, Provider, RegionId, TelecomPlan } from './types';

export const REGIONS: { id: RegionId; name: L10n; districts: L10n[] }[] = [
  { id: 'riyadh', name: { ar: 'الرياض', en: 'Riyadh' }, districts: [
    { ar: 'الرياض – حي الملقا', en: 'Riyadh – Al Malqa' }, { ar: 'الرياض – حي النرجس', en: 'Riyadh – An Narjis' },
    { ar: 'الرياض – العليا', en: 'Riyadh – Al Olaya' }, { ar: 'الرياض – حطين', en: 'Riyadh – Hittin' }, { ar: 'الخرج', en: 'Al Kharj' } ] },
  { id: 'makkah', name: { ar: 'مكة المكرمة', en: 'Makkah' }, districts: [
    { ar: 'جدة – حي الروضة', en: 'Jeddah – Al Rawdah' }, { ar: 'جدة – أبحر الشمالية', en: 'Jeddah – North Obhur' },
    { ar: 'مكة – العزيزية', en: 'Makkah – Al Aziziyah' }, { ar: 'الطائف', en: 'Taif' } ] },
  { id: 'madinah', name: { ar: 'المدينة المنورة', en: 'Madinah' }, districts: [
    { ar: 'المدينة – قباء', en: 'Madinah – Quba' }, { ar: 'ينبع', en: 'Yanbu' } ] },
  { id: 'eastern', name: { ar: 'المنطقة الشرقية', en: 'Eastern Province' }, districts: [
    { ar: 'الخبر – الكورنيش', en: 'Al Khobar – Corniche' }, { ar: 'الدمام – الفيصلية', en: 'Dammam – Al Faisaliyah' },
    { ar: 'الأحساء', en: 'Al Ahsa' }, { ar: 'الجبيل الصناعية', en: 'Jubail Industrial' } ] },
  { id: 'qassim', name: { ar: 'القصيم', en: 'Al Qassim' }, districts: [
    { ar: 'بريدة', en: 'Buraydah' }, { ar: 'عنيزة', en: 'Unaizah' } ] },
  { id: 'asir', name: { ar: 'عسير', en: 'Asir' }, districts: [
    { ar: 'أبها', en: 'Abha' }, { ar: 'خميس مشيط', en: 'Khamis Mushait' } ] },
  { id: 'tabuk', name: { ar: 'تبوك', en: 'Tabuk' }, districts: [
    { ar: 'تبوك', en: 'Tabuk' }, { ar: 'أملج', en: 'Umluj' } ] },
  { id: 'hail', name: { ar: 'حائل', en: 'Hail' }, districts: [ { ar: 'حائل', en: 'Hail' } ] },
  { id: 'northern', name: { ar: 'الحدود الشمالية', en: 'Northern Borders' }, districts: [
    { ar: 'عرعر', en: 'Arar' }, { ar: 'رفحاء', en: 'Rafha' } ] },
  { id: 'jazan', name: { ar: 'جازان', en: 'Jazan' }, districts: [
    { ar: 'جازان', en: 'Jazan' }, { ar: 'صبيا', en: 'Sabya' } ] },
  { id: 'najran', name: { ar: 'نجران', en: 'Najran' }, districts: [
    { ar: 'نجران', en: 'Najran' }, { ar: 'شرورة', en: 'Sharurah' } ] },
  { id: 'bahah', name: { ar: 'الباحة', en: 'Al Bahah' }, districts: [ { ar: 'الباحة', en: 'Al Bahah' } ] },
  { id: 'jawf', name: { ar: 'الجوف', en: 'Al Jawf' }, districts: [
    { ar: 'سكاكا', en: 'Sakaka' }, { ar: 'دومة الجندل', en: 'Dumat Al Jandal' } ] },
];
export const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, (typeof REGIONS)[number]>;


/* ---------- Providers ---------- */
/** STC, Mobily and Zain are referenced only by name. No logos are used; any pricing shown is illustrative and unverified. */
export const PROVIDERS: Record<Exclude<Provider, 'self'>, { name: L10n; short: string }> = {
  stc: { name: { ar: 'stc', en: 'stc' }, short: 'stc' },
  mobily: { name: { ar: 'موبايلي', en: 'Mobily' }, short: 'Mobily' },
  zain: { name: { ar: 'زين', en: 'Zain' }, short: 'Zain' },
  mvno_other: { name: { ar: 'مشغل افتراضي (MVNO)', en: 'MVNO (other)' }, short: 'MVNO' },
};
export const HOST_NAMES: Record<'generic' | 'stc' | 'mobily' | 'zain', L10n> = {
  generic: { ar: 'شبكتنا', en: 'Our network' },
  stc: { ar: 'stc', en: 'stc' },
  mobily: { ar: 'موبايلي', en: 'Mobily' },
  zain: { ar: 'زين', en: 'Zain' },
};

/* ---------- Internal plan catalogue (synthetic, illustrative prices) ---------- */
const P = (id: string, ar: string, en: string, price: number, gb: number | null, min: number | null, benefits: L10n[]): TelecomPlan =>
  ({ id, provider: 'self', name: { ar, en }, monthlyPriceSar: price, dataAllowanceGb: gb, voiceMinutes: min, benefits, isInternal: true, validFrom: Date.UTC(2026, 0, 1) });
export const PLANS: TelecomPlan[] = [
  P('PLN-010', 'أساسية 10', 'Basic 10', 65, 10, 300, [{ ar: '300 دقيقة محلية', en: '300 local minutes' }]),
  P('PLN-025', 'ذكية 25', 'Smart 25', 99, 25, 600, [{ ar: '600 دقيقة', en: '600 minutes' }, { ar: 'واتساب مجاني', en: 'Free WhatsApp' }]),
  P('PLN-050', 'ذكية 50', 'Smart 50', 149, 50, 1000, [{ ar: '1000 دقيقة', en: '1,000 minutes' }, { ar: 'تواصل اجتماعي مجاني', en: 'Free social apps' }]),
  P('PLN-100', 'بلس 100', 'Plus 100', 199, 100, null, [{ ar: 'دقائق محلية غير محدودة', en: 'Unlimited local minutes' }, { ar: '5 GB تجوال خليجي', en: '5 GB GCC roaming' }]),
  P('PLN-150', 'بلس 150', 'Plus 150', 300, 150, null, [{ ar: 'دقائق غير محدودة', en: 'Unlimited minutes' }, { ar: '10 GB تجوال', en: '10 GB roaming' }]),
  P('PLN-200', 'بريميوم 200', 'Premium 200', 349, 200, null, [{ ar: 'دقائق غير محدودة', en: 'Unlimited minutes' }, { ar: '20 GB تجوال', en: '20 GB roaming' }, { ar: 'اشتراك بث', en: 'Streaming subscription' }]),
  P('PLN-UNL', 'بلا حدود', 'Unlimited', 449, null, null, [{ ar: 'بيانات غير محدودة (سياسة استخدام عادل)', en: 'Unlimited data (fair use)' }, { ar: '30 GB تجوال', en: '30 GB roaming' }]),
];
export const planById = Object.fromEntries(PLANS.map((p) => [p.id, p])) as Record<string, TelecomPlan>;

/** Add-on catalogue used by the offer engine (synthetic). */
export const ADDONS = [
  { id: 'ADD-10', gb: 10, priceSar: 30, name: { ar: 'إضافة 10 GB', en: '10 GB add-on' } },
  { id: 'ADD-30', gb: 30, priceSar: 60, name: { ar: 'إضافة 30 GB', en: '30 GB add-on' } },
  { id: 'ADD-50', gb: 50, priceSar: 90, name: { ar: 'إضافة 50 GB', en: '50 GB add-on' } },
];

/* ---------- Public competitor offers — SYNTHETIC & UNVERIFIED ---------- */
const O = (id: string, provider: CompetitorOffer['provider'], ar: string, en: string, price: number, gb: number | null, min: number | null, benefits: L10n[], elig: L10n): CompetitorOffer =>
  ({ id, provider, planName: { ar, en }, monthlyPriceSar: price, dataAllowanceGb: gb, voiceMinutes: min, benefits, eligibility: elig, validUntil: null, sourceUrl: null, lastVerifiedAt: null, isSynthetic: true });
const ALL: L10n = { ar: 'جميع العملاء', en: 'All customers' };
const NEW: L10n = { ar: 'العملاء الجدد فقط', en: 'New customers only' };
const PORT: L10n = { ar: 'عند نقل الرقم', en: 'On number port-in' };
export const COMPETITOR_OFFERS: CompetitorOffer[] = [
  O('OFR-C-001', 'stc', 'باقة مثال 30', 'Example 30', 110, 30, 500, [{ ar: 'تطبيقات تواصل', en: 'Social apps' }], ALL),
  O('OFR-C-002', 'stc', 'باقة مثال 120', 'Example 120', 230, 120, null, [{ ar: 'دقائق غير محدودة', en: 'Unlimited minutes' }], ALL),
  O('OFR-C-003', 'stc', 'باقة مثال غير محدودة', 'Example Unlimited', 470, null, null, [{ ar: 'تجوال 25 GB', en: '25 GB roaming' }], ALL),
  O('OFR-C-004', 'stc', 'عرض نقل 60', 'Port-in 60', 139, 60, 1000, [{ ar: 'شهر مجاني', en: 'First month free' }], PORT),
  O('OFR-C-011', 'mobily', 'باقة مثال 25', 'Example 25', 95, 25, 500, [], ALL),
  O('OFR-C-012', 'mobily', 'باقة مثال 100', 'Example 100', 189, 100, null, [{ ar: 'تواصل مجاني', en: 'Free social' }], ALL),
  O('OFR-C-013', 'mobily', 'باقة مثال 200', 'Example 200', 329, 200, null, [{ ar: 'بث مجاني', en: 'Streaming included' }], ALL),
  O('OFR-C-014', 'mobily', 'عرض جديد 50', 'New-line 50', 119, 50, 800, [{ ar: 'خصم 20% ثلاثة أشهر', en: '20% off for 3 months' }], NEW),
  O('OFR-C-021', 'zain', 'باقة مثال 40', 'Example 40', 125, 40, 600, [], ALL),
  O('OFR-C-022', 'zain', 'باقة مثال 150', 'Example 150', 279, 150, null, [{ ar: 'تجوال خليجي', en: 'GCC roaming' }], ALL),
  O('OFR-C-023', 'zain', 'باقة مثال غير محدودة', 'Example Unlimited', 429, null, null, [{ ar: 'تجوال 20 GB', en: '20 GB roaming' }], ALL),
  O('OFR-C-024', 'zain', 'عرض نقل 100', 'Port-in 100', 169, 100, null, [{ ar: 'بيانات مضاعفة شهرين', en: 'Double data for 2 months' }], PORT),
  O('OFR-C-031', 'mvno_other', 'باقة اقتصادية 20', 'Value 20', 69, 20, 200, [], ALL),
  O('OFR-C-032', 'mvno_other', 'باقة اقتصادية 60', 'Value 60', 129, 60, 500, [{ ar: 'بدون عقد', en: 'No contract' }], ALL),
  O('OFR-C-033', 'mvno_other', 'باقة بيانات 120', 'Data 120', 199, 120, 100, [], NEW),
  O('OFR-C-034', 'mvno_other', 'باقة شباب 80', 'Youth 80', 149, 80, 300, [{ ar: 'تطبيقات ألعاب', en: 'Gaming apps' }], ALL),
];
export const offerById = Object.fromEntries(COMPETITOR_OFFERS.map((o) => [o.id, o])) as Record<string, CompetitorOffer>;

/* ---------- Applications (simulated usage categories) ---------- */
export const APPS: { key: string; name: string; category: AppCategory }[] = [
  { key: 'youtube', name: 'YouTube', category: 'video_streaming' },
  { key: 'tiktok', name: 'TikTok', category: 'social' },
  { key: 'snapchat', name: 'Snapchat', category: 'social' },
  { key: 'instagram', name: 'Instagram', category: 'social' },
  { key: 'netflix', name: 'Netflix', category: 'video_streaming' },
  { key: 'whatsapp', name: 'WhatsApp', category: 'messaging' },
  { key: 'x', name: 'X', category: 'social' },
  { key: 'spotify', name: 'Spotify', category: 'music' },
  { key: 'gaming', name: 'Games', category: 'gaming' },
  { key: 'browsing', name: 'Web', category: 'browsing' },
  { key: 'other', name: 'Other', category: 'other' },
];
export const APP_LABEL: Record<string, L10n> = {
  gaming: { ar: 'الألعاب', en: 'Games' }, browsing: { ar: 'تصفح الويب', en: 'Web browsing' }, other: { ar: 'أخرى', en: 'Other' },
};

/* ---------- People ---------- */
export const EMPLOYEES: Employee[] = [
  { id: 'u-munira', name: { ar: 'منيرة الشمري', en: 'Munira Alshammari' }, title: { ar: 'مديرة تجربة العملاء', en: 'Head of Customer Experience' }, role: 'admin', regions: [], approvalLimitSar: 500 },
  { id: 'u-faisal', name: { ar: 'فيصل العتيبي', en: 'Faisal Alotaibi' }, title: { ar: 'أخصائي احتفاظ بالعملاء', en: 'Retention Specialist' }, role: 'employee', regions: ['riyadh', 'qassim', 'hail', 'eastern'], approvalLimitSar: 40 },
  { id: 'u-sarah', name: { ar: 'سارة القحطاني', en: 'Sarah Alqahtani' }, title: { ar: 'أخصائية عروض', en: 'Offers Specialist' }, role: 'employee', regions: ['makkah', 'madinah', 'bahah', 'tabuk'], approvalLimitSar: 40 },
  { id: 'u-majed', name: { ar: 'ماجد السبيعي', en: 'Majed Alsubaie' }, title: { ar: 'أخصائي تجربة العملاء', en: 'Customer Experience Specialist' }, role: 'employee', regions: ['asir', 'jazan', 'najran', 'northern', 'jawf'], approvalLimitSar: 40 },
];
export const employeeById = Object.fromEntries(EMPLOYEES.map((e) => [e.id, e])) as Record<string, Employee>;
export const PERSONAS = { admin: employeeById['u-munira'], employee: employeeById['u-faisal'] };
export const assigneeFor = (r: RegionId) => EMPLOYEES.find((e) => e.role === 'employee' && e.regions.includes(r))?.id ?? 'u-faisal';

/** The single LLM used by stages 02 and 03 is not yet chosen (AI team decision). */
export const MODEL_TBD = { ar: 'نموذج واحد — يحدده فريق الذكاء الاصطناعي', en: 'Single model — to be decided by AI team' };
