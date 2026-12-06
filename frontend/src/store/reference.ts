import type { CategoryId, DeptId, Employee, L10n, RegionId, StageId, SkipReason } from './types';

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

export const CATEGORIES: Record<CategoryId, { name: L10n; dept: DeptId }> = {
  mobile_data: { name: { ar: 'الإنترنت المتنقل', en: 'Mobile data' }, dept: 'network' },
  coverage: { name: { ar: 'التغطية والمكالمات', en: 'Coverage & calls' }, dept: 'network' },
  fiber: { name: { ar: 'الألياف المنزلية', en: 'Home fiber' }, dept: 'field' },
  billing: { name: { ar: 'الفواتير والرسوم', en: 'Billing & charges' }, dept: 'billing' },
  customer_care: { name: { ar: 'خدمة العملاء', en: 'Customer care' }, dept: 'care' },
  roaming: { name: { ar: 'التجوال الدولي', en: 'International roaming' }, dept: 'product' },
  digital: { name: { ar: 'التطبيق والقنوات الرقمية', en: 'App & digital channels' }, dept: 'digital' },
  sim: { name: { ar: 'الشرائح وeSIM', en: 'SIM & eSIM' }, dept: 'care' },
};

export const DEPARTMENTS: Record<DeptId, L10n> = {
  network: { ar: 'هندسة الشبكات', en: 'Network Engineering' },
  field: { ar: 'العمليات الميدانية', en: 'Field Operations' },
  billing: { ar: 'الفوترة والتحصيل', en: 'Billing & Collections' },
  care: { ar: 'تجربة وخدمة العملاء', en: 'Customer Care' },
  digital: { ar: 'القنوات الرقمية', en: 'Digital Channels' },
  product: { ar: 'المنتجات والباقات', en: 'Products & Plans' },
};
export const DEPT_IDS = Object.keys(DEPARTMENTS) as DeptId[];

export const EMPLOYEES: Employee[] = [
  { id: 'e-faisal', name: { ar: 'فيصل العتيبي', en: 'Faisal Alotaibi' }, dept: 'network', title: { ar: 'مهندس شبكات راديو أول', en: 'Senior RAN Engineer' } },
  { id: 'e-sarah', name: { ar: 'سارة القحطاني', en: 'Sarah Alqahtani' }, dept: 'network', title: { ar: 'مهندسة تحسين الشبكة', en: 'Network Optimization Engineer' } },
  { id: 'e-abdullah', name: { ar: 'عبدالله الشهري', en: 'Abdullah Alshehri' }, dept: 'network', title: { ar: 'مهندس نقل وربط', en: 'Transmission Engineer' } },
  { id: 'e-noura', name: { ar: 'نورة الدوسري', en: 'Noura Aldosari' }, dept: 'field', title: { ar: 'مشرفة تركيبات الألياف', en: 'Fiber Installation Supervisor' } },
  { id: 'e-khalid', name: { ar: 'خالد الزهراني', en: 'Khalid Alzahrani' }, dept: 'field', title: { ar: 'فني ميداني أول', en: 'Senior Field Technician' } },
  { id: 'e-reem', name: { ar: 'ريم الحربي', en: 'Reem Alharbi' }, dept: 'billing', title: { ar: 'محللة فوترة', en: 'Billing Analyst' } },
  { id: 'e-majed', name: { ar: 'ماجد السبيعي', en: 'Majed Alsubaie' }, dept: 'care', title: { ar: 'قائد فريق خدمة العملاء', en: 'Customer Care Team Lead' } },
  { id: 'e-haifa', name: { ar: 'هيفاء المطيري', en: 'Haifa Almutairi' }, dept: 'digital', title: { ar: 'مالكة منتج التطبيق', en: 'App Product Owner' } },
  { id: 'e-turki', name: { ar: 'تركي الغامدي', en: 'Turki Alghamdi' }, dept: 'product', title: { ar: 'مدير باقات التجوال', en: 'Roaming Plans Manager' } },
  { id: 'e-lama', name: { ar: 'لمى العنزي', en: 'Lama Alanazi' }, dept: 'care', title: { ar: 'أخصائية جودة الخدمة', en: 'Service Quality Specialist' } },
];
export const employeeById = Object.fromEntries(EMPLOYEES.map((e) => [e.id, e])) as Record<string, Employee>;

/** The demo personas used by the role switcher. */
export const PERSONAS = {
  admin: { name: { ar: 'منيرة الشمري', en: 'Munira Alshammari' }, title: { ar: 'مديرة تجربة العملاء', en: 'Head of Customer Experience' } },
  employee: { id: 'e-faisal' },
  customer: { id: 'c-abdulrahman', name: { ar: 'عبدالرحمن السالم', en: 'Abdulrahman Alsalem' }, phone: '05•• ••• 4821', region: 'riyadh' as RegionId },
};

/* ---------- AI orchestration (simulated) ---------- */
export const MODELS: Record<StageId, { name: string; priceIn: number; priceOut: number }> = {
  // USD per 1M tokens — demonstration assumptions only
  s1: { name: 'Llama-3.1-8B-Instruct', priceIn: 0.05, priceOut: 0.08 },
  s2: { name: 'Qwen2.5-32B-Instruct', priceIn: 0.4, priceOut: 1.2 },
  s3: { name: 'DeepSeek-R1', priceIn: 3.0, priceOut: 15.0 },
};
/** Baseline: every ticket goes straight to the advanced model with a full prompt. */
export const BASELINE = { model: MODELS.s3.name, tokensIn: 9200, tokensOut: 2100 };
export const S3_CLUSTER_THRESHOLD = 7;

export function stageCost(stage: StageId, tin: number, tout: number) {
  const m = MODELS[stage];
  return (tin * m.priceIn + tout * m.priceOut) / 1_000_000;
}
export const baselineCostPerTicket = stageCost('s3', BASELINE.tokensIn, BASELINE.tokensOut);

export const SKIP_REASONS: SkipReason[] = ['duplicate', 'spam', 'no_reasoning', 'below_threshold', 'existing_plan'];
