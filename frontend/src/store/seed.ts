import {
  CATEGORIES, EMPLOYEES, MODELS, PERSONAS, REGIONS, S3_CLUSTER_THRESHOLD, stageCost,
} from './reference';
import type {
  Activity, CategoryId, DataSource, DemoState, DeptId, L10n, Notification, Plan, Priority, RegionId, Run,
  Sentiment, Source, StageRun, Task, Ticket, TicketStatus, TicketType, SkipReason,
} from './types';

export const STATE_VERSION = 3;
const H = 3600_000;
const D = 24 * H;

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Tpl = { cat: CategoryId; title: L10n; body: L10n; sentiment?: Sentiment };

const COMPLAINTS: Tpl[] = [
  { cat: 'mobile_data', title: { ar: 'انقطاع متكرر في الإنترنت المتنقل', en: 'Frequent mobile data drops' },
    body: { ar: 'النت يفصل كل شوي خصوصاً من المغرب لين نص الليل، والسرعة ما تتعدى ١ ميقا مع إن الشريحة 5G.', en: 'Data keeps dropping, especially from sunset until midnight, and speed stays under 1 Mbps even though the SIM is 5G.' } },
  { cat: 'mobile_data', title: { ar: 'بطء شديد في شبكة 5G', en: 'Very slow 5G network' },
    body: { ar: 'الجوال يطلع 5G بس التصفح والفيديو يعلّق، جربت أكثر من جهاز ونفس المشكلة.', en: 'The phone shows 5G but browsing and video keep buffering. I tried several devices with the same result.' } },
  { cat: 'coverage', title: { ar: 'انقطاع المكالمات داخل المنزل', en: 'Calls drop indoors' },
    body: { ar: 'المكالمات تنقطع داخل البيت والإشارة شرطة وحدة، وبرا البيت طبيعية.', en: 'Calls drop inside the house with a single signal bar; outside the house it is normal.' } },
  { cat: 'coverage', title: { ar: 'ضعف التغطية على الطريق السريع', en: 'Weak coverage on the highway' },
    body: { ar: 'بعد المخرج تنقطع التغطية تماماً لمسافة طويلة، وهذا خطير لو صار شي على الطريق.', en: 'After the exit, coverage disappears completely for a long stretch, which is risky in an emergency.' } },
  { cat: 'fiber', title: { ar: 'تأخر تركيب الألياف المنزلية', en: 'Home fiber installation delayed' },
    body: { ar: 'طلبت الألياف من ٣ أسابيع ولين الحين ما جاء الفني، وكل مرة يقولون بكرة.', en: 'I requested fiber three weeks ago and no technician has come yet; every time they say tomorrow.' } },
  { cat: 'fiber', title: { ar: 'انقطاع خدمة الألياف', en: 'Home fiber outage' },
    body: { ar: 'ضوء LOS في الراوتر أحمر من أمس والنت مقطوع تماماً، وعندنا دراسة عن بعد.', en: 'The router LOS light has been red since yesterday and the internet is fully down; we have remote classes.' } },
  { cat: 'billing', title: { ar: 'خصم مكرر في الفاتورة', en: 'Duplicate charge on my bill' },
    body: { ar: 'انخصم مني مبلغ الباقة مرتين هذا الشهر بعد ما شحنت من المحفظة الإلكترونية.', en: 'The bundle fee was charged twice this month after I topped up from my e-wallet.' } },
  { cat: 'billing', title: { ar: 'رسوم خدمات لم أشترك فيها', en: 'Charges for services I did not subscribe to' },
    body: { ar: 'ظهرت في الفاتورة رسوم خدمات إضافية ما طلبتها، وأبي استرجاع المبلغ.', en: 'My bill shows add-on services I never requested and I want a refund.' } },
  { cat: 'customer_care', title: { ar: 'انتظار طويل في مركز الاتصال', en: 'Long wait at the call center' },
    body: { ar: 'انتظرت أكثر من ٤٠ دقيقة على الخط وفي الأخير انقطعت المكالمة بدون رد.', en: 'I waited more than 40 minutes on the line and the call dropped without an answer.' } },
  { cat: 'roaming', title: { ar: 'باقة التجوال لم تتفعل', en: 'Roaming bundle not activated' },
    body: { ar: 'اشتركت في باقة تجوال الخليج قبل السفر، ولما وصلت دبي ما اشتغل النت.', en: 'I subscribed to the GCC roaming bundle before travelling, but data did not work when I arrived in Dubai.' } },
  { cat: 'digital', title: { ar: 'رمز التحقق يصل متأخراً', en: 'Verification code arrives late' },
    body: { ar: 'رمز التحقق في التطبيق يوصل بعد ما تنتهي صلاحيته، وما أقدر أدخل حسابي.', en: 'The app verification code arrives after it expires, so I cannot sign in to my account.' } },
  { cat: 'sim', title: { ar: 'فشل تفعيل eSIM', en: 'eSIM activation failed' },
    body: { ar: 'مسحت رمز QR وطلع خطأ، والشريحة القديمة انقطعت عني.', en: 'I scanned the QR code and got an error, and my old SIM stopped working.' } },
];
const SUGGESTIONS: Tpl[] = [
  { cat: 'digital', title: { ar: 'عرض الاستهلاك لحظياً في التطبيق', en: 'Show live usage in the app' },
    body: { ar: 'ياليت التطبيق يعرض استهلاك البيانات لحظياً مع تنبيه قبل ما تخلص الباقة.', en: 'It would help if the app showed live data usage with an alert before the bundle runs out.' }, sentiment: 'positive' },
  { cat: 'customer_care', title: { ar: 'خيار معاودة الاتصال', en: 'Call-back option' },
    body: { ar: 'بدل الانتظار على الخط، أتمنى خيار يتصلون علي لما يجي دوري.', en: 'Instead of waiting on the line, I would like an option to be called back when it is my turn.' }, sentiment: 'neutral' },
  { cat: 'fiber', title: { ar: 'مواعيد تركيب مسائية', en: 'Evening installation slots' },
    body: { ar: 'أتمنى توفير مواعيد تركيب الألياف بعد الدوام أو يوم السبت.', en: 'Please offer fiber installation appointments after working hours or on Saturdays.' }, sentiment: 'neutral' },
  { cat: 'coverage', title: { ar: 'تغطية أفضل في مناطق التخييم', en: 'Better coverage at camping areas' },
    body: { ar: 'في موسم الشتاء نطلع البر والتغطية ضعيفة، ياليت تزيدون الأبراج المتنقلة.', en: 'In winter we go camping and coverage is weak; please add more mobile towers.' }, sentiment: 'neutral' },
  { cat: 'roaming', title: { ar: 'باقات تجوال مرنة بالأيام', en: 'Flexible day-based roaming' },
    body: { ar: 'أقترح باقات تجوال بالأيام بدل الأسبوعية، تناسب السفرات القصيرة.', en: 'I suggest day-based roaming packs instead of weekly ones to suit short trips.' }, sentiment: 'positive' },
  { cat: 'mobile_data', title: { ar: 'مشاركة البيانات مع العائلة', en: 'Family data sharing' },
    body: { ar: 'نبي خاصية مشاركة رصيد البيانات بين أفراد العائلة من نفس الحساب.', en: 'We would like to share a data balance between family members on the same account.' }, sentiment: 'positive' },
  { cat: 'billing', title: { ar: 'فاتورة مفصلة وواضحة', en: 'Clearer itemised bill' },
    body: { ar: 'أقترح تفصيل الفاتورة بشكل أوضح لكل خدمة مع تاريخ الاشتراك.', en: 'I suggest a clearer bill that itemises each service with its subscription date.' }, sentiment: 'neutral' },
];
const GENERALS: Tpl[] = [
  { cat: 'sim', title: { ar: 'استفسار عن نقل الرقم', en: 'Number porting inquiry' },
    body: { ar: 'كم يستغرق نقل الرقم من مشغل ثاني؟ وهل ينقطع الخط أثناء النقل؟', en: 'How long does porting a number from another operator take, and does the line go down meanwhile?' }, sentiment: 'neutral' },
  { cat: 'customer_care', title: { ar: 'شكر لفريق الدعم', en: 'Thanks to the support team' },
    body: { ar: 'الموظف كان متعاون جداً وحل مشكلتي بسرعة، شكراً لكم.', en: 'The agent was very helpful and solved my issue quickly. Thank you.' }, sentiment: 'positive' },
  { cat: 'coverage', title: { ar: 'توفر 5G في الحي', en: '5G availability in my area' },
    body: { ar: 'متى تتوفر تغطية 5G في حينا؟', en: 'When will 5G coverage be available in my neighbourhood?' }, sentiment: 'neutral' },
  { cat: 'digital', title: { ar: 'تحديث بيانات الهوية', en: 'Updating ID details' },
    body: { ar: 'كيف أحدّث بيانات الهوية من التطبيق بدون زيارة الفرع؟', en: 'How can I update my ID details in the app without visiting a branch?' }, sentiment: 'neutral' },
];

/** complaints, suggestions, general per region — tuned so dominance differs by region. */
const REGION_MIX: Record<RegionId, [number, number, number]> = {
  riyadh: [34, 12, 8], makkah: [18, 16, 6], eastern: [20, 8, 5], madinah: [5, 12, 3], qassim: [4, 10, 2],
  asir: [8, 7, 3], tabuk: [3, 8, 2], hail: [5, 5, 2], northern: [7, 2, 1], jazan: [9, 3, 2],
  najran: [4, 4, 1], bahah: [1, 4, 1], jawf: [6, 2, 1],
};

const SURNAMES: L10n[] = [
  { ar: 'الحربي', en: 'Alharbi' }, { ar: 'القرني', en: 'Alqarni' }, { ar: 'العنزي', en: 'Alanazi' },
  { ar: 'الشهراني', en: 'Alshahrani' }, { ar: 'المالكي', en: 'Almalki' }, { ar: 'البقمي', en: 'Albuqami' },
  { ar: 'الرشيدي', en: 'Alrashidi' }, { ar: 'السهلي', en: 'Alsahli' }, { ar: 'الجهني', en: 'Aljuhani' },
  { ar: 'اليامي', en: 'Alyami' }, { ar: 'الشمري', en: 'Alshammari' }, { ar: 'الخالدي', en: 'Alkhalidi' },
];
const FIRST: L10n[] = [
  { ar: 'محمد', en: 'Mohammed' }, { ar: 'نوف', en: 'Nouf' }, { ar: 'سلطان', en: 'Sultan' }, { ar: 'أمل', en: 'Amal' },
  { ar: 'فهد', en: 'Fahad' }, { ar: 'جواهر', en: 'Jawaher' }, { ar: 'بندر', en: 'Bandar' }, { ar: 'شهد', en: 'Shahad' },
  { ar: 'ياسر', en: 'Yasser' }, { ar: 'منى', en: 'Mona' }, { ar: 'عبدالعزيز', en: 'Abdulaziz' }, { ar: 'غدير', en: 'Ghadeer' },
];

const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];
function weighted<T extends string>(r: () => number, w: [T, number][]): T {
  const total = w.reduce((s, [, n]) => s + n, 0);
  let x = r() * total;
  for (const [v, n] of w) { x -= n; if (x <= 0) return v; }
  return w[w.length - 1][0];
}

export function sentimentFor(type: TicketType, tplSent?: Sentiment): Sentiment {
  return tplSent ?? (type === 'complaint' ? 'negative' : 'neutral');
}

export function summaryFor(cat: CategoryId, type: TicketType): L10n {
  const c = CATEGORIES[cat].name;
  if (type === 'complaint') return { ar: `شكوى تخص ${c.ar}. العميل متأثر ويتوقع حلاً سريعاً؛ لا توجد مؤشرات احتيال أو تكرار.`, en: `Complaint about ${c.en.toLowerCase()}. The customer is affected and expects a quick fix; no fraud or duplicate signals.` };
  if (type === 'suggestion') return { ar: `اقتراح لتحسين ${c.ar}. فكرة قابلة للتطبيق وتتكرر لدى عملاء آخرين.`, en: `Suggestion to improve ${c.en.toLowerCase()}. Actionable and echoed by other customers.` };
  return { ar: `استفسار عام عن ${c.ar}. يمكن الرد عليه من قاعدة المعرفة.`, en: `General inquiry about ${c.en.toLowerCase()}. Answerable from the knowledge base.` };
}

function mkStage(r: () => number, stage: 's1' | 's2' | 's3', at: number): StageRun {
  const ranges = { s1: [600, 1400, 140, 300, 500, 1300], s2: [1500, 2600, 240, 480, 1400, 2900], s3: [9000, 15500, 1500, 3000, 6500, 12500] }[stage];
  const tin = Math.round(ranges[0] + r() * (ranges[1] - ranges[0]));
  const tout = Math.round(ranges[2] + r() * (ranges[3] - ranges[2]));
  const dur = Math.round(ranges[4] + r() * (ranges[5] - ranges[4]));
  return { stage, model: MODELS[stage].name, status: 'success', tokensIn: tin, tokensOut: tout, cost: stageCost(stage, tin, tout), durationMs: dur, startedAt: at };
}
function skipped(stage: 's2' | 's3', reason: SkipReason): StageRun {
  return { stage, model: MODELS[stage].name, status: 'skipped', tokensIn: 0, tokensOut: 0, cost: 0, durationMs: 0, skipReason: reason };
}

export function buildRun(r: () => number, id: string, ticketId: string, at: number,
  route: { s2?: SkipReason | 'fail'; s3?: SkipReason | 'run' }, gate?: Run['gate']): Run {
  const s1 = mkStage(r, 's1', at);
  let s2: StageRun; let s3: StageRun; let status: Run['status'] = 'success';
  if (route.s2 === 'fail') {
    s2 = { ...mkStage(r, 's2', at + s1.durationMs), status: 'failed', tokensOut: 0, cost: 0, error: { ar: 'انتهت مهلة الاستجابة من مزوّد النموذج بعد 30 ثانية.', en: 'Model provider timed out after 30 seconds.' } };
    s2.cost = stageCost('s2', s2.tokensIn, 0);
    s3 = { ...skipped('s3', 'no_reasoning'), status: 'queued', skipReason: undefined };
    status = 'failed';
  } else if (route.s2) {
    s2 = skipped('s2', route.s2); s3 = skipped('s3', route.s2);
  } else {
    s2 = mkStage(r, 's2', at + s1.durationMs);
    s3 = route.s3 === 'run' || route.s3 === undefined ? mkStage(r, 's3', at + s1.durationMs + s2.durationMs) : skipped('s3', route.s3);
  }
  return { id, ticketId, createdAt: at, stages: [s1, s2, s3], status, gate };
}

interface ExplicitSpec {
  region: RegionId; type: TicketType; tpl: Tpl; ageH: number; priority: Priority; source?: Source; districtIdx?: number;
}

export function createSeed(now = Date.now()): DemoState {
  const r = rng(20261206);
  const tickets: Ticket[] = [];
  const runs: Run[] = [];
  let runN = 88100;

  const district = (region: RegionId, idx?: number) => {
    const ds = REGIONS.find((x) => x.id === region)!.districts;
    return idx !== undefined ? ds[idx % ds.length] : pick(r, ds);
  };

  function addTicket(s: ExplicitSpec & { status: TicketStatus; route: { s2?: SkipReason | 'fail'; s3?: SkipReason | 'run' }; gate?: Run['gate']; customerId?: string }) {
    const createdAt = now - s.ageH * H - Math.floor(r() * 50) * 60_000;
    const fn = pick(r, FIRST); const ln = pick(r, SURNAMES);
    const t: Ticket = {
      id: '', type: s.type, priority: s.priority,
      source: s.source ?? weighted<Source>(r, [['customer_portal', 45], ['calls', 20], ['external_platforms', 15], ['surveys', 10], ['manual_import', 10]]),
      region: s.region, district: district(s.region, s.districtIdx), status: s.status, createdAt, updatedAt: createdAt,
      customerId: s.customerId ?? `c-${Math.floor(r() * 1e6)}`,
      customerName: { ar: `${fn.ar} ${ln.ar}`, en: `${fn.en} ${ln.en}` },
      phone: `05•• ••• ${String(1000 + Math.floor(r() * 9000))}`,
      title: s.tpl.title, body: s.tpl.body, sentiment: sentimentFor(s.type, s.tpl.sentiment), category: s.tpl.cat,
      runId: '', aiSummary: summaryFor(s.tpl.cat, s.type), entities: [], history: [],
    };
    const run = buildRun(r, `RUN-${runN++}`, '', createdAt + 4000, s.route, s.gate);
    t.runId = run.id;
    tickets.push(t); runs.push(run);
    return t;
  }

  const tpl = (list: Tpl[], cat: CategoryId, i = 0) => list.filter((x) => x.cat === cat)[i] ?? list.find((x) => x.cat === cat)!;
  const explicitCount: Record<string, number> = {};
  const countExplicit = (region: RegionId, type: TicketType) => { const k = `${region}:${type}`; explicitCount[k] = (explicitCount[k] ?? 0) + 1; };

  /* ---------- Plans with explicit evidence tickets ---------- */
  const plans: Plan[] = [];
  const tasks: Task[] = [];
  const clusters: DemoState['clusters'] = [];
  let taskN = 3301;

  function planTickets(ids: { region: RegionId; cat: CategoryId; ageH: number; prio: Priority; d?: number; customerId?: string }[], status: TicketStatus) {
    return ids.map((x, i) => {
      countExplicit(x.region, 'complaint');
      return addTicket({ region: x.region, type: 'complaint', tpl: tpl(COMPLAINTS, x.cat, i % 2), ageH: x.ageH, priority: x.prio, status, districtIdx: x.d,
        route: { s3: i === 0 ? 'run' : 'existing_plan' }, gate: { clusterSize: ids.length, threshold: S3_CLUSTER_THRESHOLD, confidence: 0.88, priority: x.prio }, customerId: x.customerId });
    });
  }

  function addPlan(p: Omit<Plan, 'ticketIds' | 'runId' | 'createdAt' | 'region'> & { tks: Ticket[]; ageH: number }) {
    const { tks, ageH, ...rest } = p;
    const plan: Plan = { ...rest, ticketIds: tks.map((t) => t.id || ''), runId: tks[0].runId, createdAt: now - ageH * H, region: tks[0].region };
    plans.push(plan);
    (plan as Plan & { _tks: Ticket[] })._tks = tks;
    return plan;
  }
  function addTask(plan: Plan | null, t: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'ticketIds' | 'planId' | 'notes' | 'due'> & { ageH: number; dueInD: number; note?: L10n }) {
    const { ageH, dueInD, note, ...rest } = t;
    const createdAt = now - ageH * H;
    const task: Task = { ...rest, id: `TK-${taskN++}`, planId: plan?.id, ticketIds: [], createdAt, updatedAt: createdAt + Math.min(ageH * H * 0.6, 20 * H), due: now + dueInD * D,
      notes: note ? [{ at: createdAt + 6 * H, by: rest.assigneeId, text: note }] : [] };
    tasks.push(task);
    return task;
  }

  // P1038 — Dammam capacity (approved, in progress) — gives the demo employee existing work
  const p38 = addPlan({ id: 'PL-1038', tks: planTickets([
    { region: 'eastern', cat: 'mobile_data', ageH: 252, prio: 'high', d: 1 }, { region: 'eastern', cat: 'mobile_data', ageH: 246, prio: 'medium', d: 1 },
    { region: 'eastern', cat: 'mobile_data', ageH: 240, prio: 'high', d: 1 }, { region: 'eastern', cat: 'mobile_data', ageH: 230, prio: 'medium', d: 1 },
  ], 'in_progress'), ageH: 228,
    title: { ar: 'ازدحام شبكة البيانات في الدمام – الفيصلية', en: 'Data network congestion in Dammam – Al Faisaliyah' },
    summary: { ar: 'بلاغات بطء متزامنة مع افتتاح مجمع تجاري جديد رفع الحمل على موقعين.', en: 'Slowness reports coincide with a new mall opening that raised load on two sites.' },
    rootCauses: [{ text: { ar: 'زيادة الحمل على الموقع DMM-0217 بعد افتتاح المجمع', en: 'Higher load on site DMM-0217 after the mall opened' }, confidence: 0.84 },
      { text: { ar: 'زوايا هوائيات غير محسّنة للتوزيع الجديد', en: 'Antenna tilts not optimised for the new traffic pattern' }, confidence: 0.58 }],
    evidence: [{ ar: '٤ بلاغات في ٤٨ ساعة من نفس الحي', en: '4 reports within 48 h from the same district' }, { ar: 'ذروة الاستخدام 6–11 مساءً', en: 'Usage peak 6–11 pm' }],
    actions: [
      { id: 'a1', text: { ar: 'إعادة ضبط زوايا الهوائيات في ٣ مواقع', en: 'Re-tilt antennas on 3 sites' }, dept: 'network', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'تفعيل حامل ترددي إضافي في الموقع DMM-0217', en: 'Activate an extra carrier on site DMM-0217' }, dept: 'network', priority: 'high', enabled: true },
      { id: 'a3', text: { ar: 'ترقية وصلة النقل للموقع DMM-0217', en: 'Upgrade backhaul for site DMM-0217' }, dept: 'network', priority: 'medium', enabled: true },
    ], confidence: 0.81, status: 'approved', decidedAt: now - 220 * H, tasksAssigned: true });
  addTask(p38, { title: p38.actions[0].text, description: p38.summary, dept: 'network', assigneeId: 'e-faisal', priority: 'high', status: 'done', progress: 100, ageH: 220, dueInD: -4,
    resolution: { ar: 'تم ضبط الزوايا في المواقع الثلاثة وتحسّن مؤشر الجودة 12٪.', en: 'Tilts adjusted on all three sites; quality KPI improved 12%.' } });
  addTask(p38, { title: p38.actions[1].text, description: p38.summary, dept: 'network', assigneeId: 'e-faisal', priority: 'high', status: 'in_progress', progress: 70, ageH: 220, dueInD: 1,
    note: { ar: 'الترخيص الترددي جاهز، بانتظار نافذة الصيانة الليلية.', en: 'Spectrum license ready; waiting for the overnight maintenance window.' } });
  addTask(p38, { title: p38.actions[2].text, description: p38.summary, dept: 'network', assigneeId: 'e-abdullah', priority: 'medium', status: 'todo', progress: 0, ageH: 220, dueInD: 6 });

  // P1041 — Jeddah fiber delays (approved, in progress)
  const p41 = addPlan({ id: 'PL-1041', tks: planTickets([
    { region: 'makkah', cat: 'fiber', ageH: 290, prio: 'high', d: 0 }, { region: 'makkah', cat: 'fiber', ageH: 270, prio: 'medium', d: 1 },
    { region: 'makkah', cat: 'fiber', ageH: 255, prio: 'medium', d: 0 }, { region: 'makkah', cat: 'fiber', ageH: 210, prio: 'high', d: 1 },
    { region: 'makkah', cat: 'fiber', ageH: 200, prio: 'medium', d: 0 },
  ], 'in_progress'), ageH: 196,
    title: { ar: 'تأخر تركيب الألياف في شمال جدة', en: 'Fiber installation delays in North Jeddah' },
    summary: { ar: 'تراكم طلبات التركيب بسبب نقص الفرق في الفترة المسائية وتأخر تصاريح الحفر.', en: 'Installation backlog caused by fewer evening crews and delayed excavation permits.' },
    rootCauses: [{ text: { ar: 'نقص فرق التركيب المسائية', en: 'Shortage of evening installation crews' }, confidence: 0.79 },
      { text: { ar: 'تأخر تصاريح الحفر من البلدية', en: 'Delayed municipal excavation permits' }, confidence: 0.62 }],
    evidence: [{ ar: '٥ شكاوى خلال أسبوعين، متوسط الانتظار ١٩ يوماً', en: '5 complaints in two weeks; average wait 19 days' }],
    actions: [
      { id: 'a1', text: { ar: 'إعادة جدولة الطلبات المتأخرة في جدة', en: 'Reschedule overdue orders in Jeddah' }, dept: 'field', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'إضافة فرق تركيب مسائية مؤقتة', en: 'Add temporary evening installation crews' }, dept: 'field', priority: 'medium', enabled: true },
      { id: 'a3', text: { ar: 'إشعار العملاء بمواعيد مؤكدة', en: 'Notify customers with confirmed slots' }, dept: 'care', priority: 'medium', enabled: true },
    ], confidence: 0.77, status: 'approved', decidedAt: now - 190 * H, tasksAssigned: true });
  addTask(p41, { title: p41.actions[0].text, description: p41.summary, dept: 'field', assigneeId: 'e-noura', priority: 'high', status: 'in_progress', progress: 60, ageH: 190, dueInD: 2,
    note: { ar: 'تمت جدولة ٣٤ طلباً من أصل ٥٦.', en: '34 of 56 orders rescheduled.' } });
  addTask(p41, { title: p41.actions[1].text, description: p41.summary, dept: 'field', assigneeId: 'e-khalid', priority: 'medium', status: 'todo', progress: 0, ageH: 190, dueInD: 5 });
  addTask(p41, { title: p41.actions[2].text, description: p41.summary, dept: 'care', assigneeId: 'e-majed', priority: 'medium', status: 'done', progress: 100, ageH: 190, dueInD: -1,
    resolution: { ar: 'أُرسلت رسائل بمواعيد مؤكدة لجميع العملاء المتأثرين.', en: 'Confirmed-slot messages sent to all affected customers.' } });

  // P1042 — duplicate wallet charges (approved, done) — one ticket belongs to the demo customer
  const p42 = addPlan({ id: 'PL-1042', tks: planTickets([
    { region: 'riyadh', cat: 'billing', ageH: 480, prio: 'high', d: 2, customerId: PERSONAS.customer.id }, { region: 'eastern', cat: 'billing', ageH: 470, prio: 'medium' },
    { region: 'makkah', cat: 'billing', ageH: 460, prio: 'medium' }, { region: 'riyadh', cat: 'billing', ageH: 455, prio: 'high', d: 3 },
  ], 'resolved'), ageH: 450,
    title: { ar: 'خصومات مكررة بعد الشحن من المحفظة الإلكترونية', en: 'Duplicate charges after e-wallet top-ups' },
    summary: { ar: 'خلل في استدعاء تأكيد الدفع يؤدي لتسجيل العملية مرتين.', en: 'A payment-confirmation callback bug records the transaction twice.' },
    rootCauses: [{ text: { ar: 'إعادة إرسال تأكيد الدفع من بوابة المحفظة', en: 'E-wallet gateway re-sends payment confirmations' }, confidence: 0.9 }],
    evidence: [{ ar: '٤ بلاغات بنفس النمط ومبالغ متطابقة', en: '4 reports with the same pattern and identical amounts' }],
    actions: [
      { id: 'a1', text: { ar: 'عكس الخصومات المكررة للعملاء المتأثرين', en: 'Reverse duplicate charges for affected customers' }, dept: 'billing', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'إصلاح خلل التكامل مع المحفظة', en: 'Fix the e-wallet integration bug' }, dept: 'digital', priority: 'high', enabled: true },
    ], confidence: 0.9, status: 'approved', decidedAt: now - 446 * H, tasksAssigned: true });
  addTask(p42, { title: p42.actions[0].text, description: p42.summary, dept: 'billing', assigneeId: 'e-reem', priority: 'high', status: 'done', progress: 100, ageH: 446, dueInD: -15,
    resolution: { ar: 'تمت إعادة المبالغ لجميع العملاء الأربعة.', en: 'Refunds issued to all four customers.' } });
  addTask(p42, { title: p42.actions[1].text, description: p42.summary, dept: 'digital', assigneeId: 'e-haifa', priority: 'high', status: 'done', progress: 100, ageH: 446, dueInD: -12,
    resolution: { ar: 'تم إصلاح الخلل ونشر التحديث.', en: 'Bug fixed and update deployed.' } });

  // P1045 — roaming (modified, in progress)
  const p45 = addPlan({ id: 'PL-1045', tks: planTickets([
    { region: 'riyadh', cat: 'roaming', ageH: 170, prio: 'medium', d: 2 }, { region: 'makkah', cat: 'roaming', ageH: 150, prio: 'high' },
    { region: 'eastern', cat: 'roaming', ageH: 130, prio: 'medium' },
  ], 'in_progress'), ageH: 124,
    title: { ar: 'فشل تفعيل باقات تجوال الخليج', en: 'GCC roaming bundles failing to activate' },
    summary: { ar: 'إعدادات الشريك في الإمارات لا تتعرف على الباقات الجديدة.', en: 'The UAE partner network does not recognise the new bundles.' },
    rootCauses: [{ text: { ar: 'عدم تحديث ملف الباقات لدى الشريك', en: 'Bundle profile not updated at the partner' }, confidence: 0.73 }],
    evidence: [{ ar: '٣ بلاغات من مسافرين إلى دبي خلال ٥ أيام', en: '3 reports from travellers to Dubai within 5 days' }],
    actions: [
      { id: 'a1', text: { ar: 'مراجعة إعدادات التفعيل مع شريك التجوال', en: 'Review activation settings with the roaming partner' }, dept: 'product', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'تعويض العملاء المتأثرين برصيد بيانات', en: 'Compensate affected customers with data credit' }, dept: 'billing', priority: 'medium', enabled: true },
    ], confidence: 0.73, status: 'modified', decidedAt: now - 120 * H, tasksAssigned: true });
  addTask(p45, { title: p45.actions[0].text, description: p45.summary, dept: 'product', assigneeId: 'e-turki', priority: 'high', status: 'in_progress', progress: 40, ageH: 120, dueInD: 1 });
  addTask(p45, { title: p45.actions[1].text, description: p45.summary, dept: 'billing', assigneeId: 'e-reem', priority: 'medium', status: 'on_hold', progress: 10, ageH: 120, dueInD: 3,
    note: { ar: 'بانتظار تأكيد قائمة العملاء من فريق المنتجات.', en: 'Waiting for the customer list from the Products team.' } });

  // P1043 — Khobar call drops (pending)
  addPlan({ id: 'PL-1043', tks: planTickets([
    { region: 'eastern', cat: 'coverage', ageH: 60, prio: 'high', d: 0 }, { region: 'eastern', cat: 'coverage', ageH: 52, prio: 'high', d: 0 },
    { region: 'eastern', cat: 'coverage', ageH: 40, prio: 'medium', d: 0 }, { region: 'eastern', cat: 'coverage', ageH: 30, prio: 'medium', d: 0 },
    { region: 'eastern', cat: 'coverage', ageH: 26, prio: 'high', d: 0 },
  ], 'pending_approval'), ageH: 25,
    title: { ar: 'انقطاع المكالمات على كورنيش الخبر', en: 'Call drops along Al Khobar Corniche' },
    summary: { ar: 'انقطاعات متكررة في المساء على امتداد الكورنيش مرتبطة بتجمعات الزوار.', en: 'Recurring evening call drops along the corniche linked to visitor crowds.' },
    rootCauses: [{ text: { ar: 'تحميل زائد على خلايا الكورنيش في عطلة نهاية الأسبوع', en: 'Weekend overload on corniche cells' }, confidence: 0.76 },
      { text: { ar: 'تداخل ترددي من موقع مجاور', en: 'Interference from a neighbouring site' }, confidence: 0.48 }],
    evidence: [{ ar: '٥ بلاغات خلال ٧٢ ساعة، ٨٠٪ منها الخميس والجمعة', en: '5 reports in 72 h, 80% on Thursday and Friday' }],
    actions: [
      { id: 'a1', text: { ar: 'نشر برج متنقل (COW) خلال عطلات نهاية الأسبوع', en: 'Deploy a cell-on-wheels (COW) on weekends' }, dept: 'network', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'فحص التداخل الترددي مع الموقع المجاور', en: 'Investigate interference with the neighbouring site' }, dept: 'network', priority: 'medium', enabled: true },
    ], confidence: 0.76, status: 'pending', tasksAssigned: false });

  // P1044 — OTP delays (pending)
  addPlan({ id: 'PL-1044', tks: planTickets([
    { region: 'riyadh', cat: 'digital', ageH: 90, prio: 'high', d: 2 }, { region: 'qassim', cat: 'digital', ageH: 80, prio: 'medium' },
    { region: 'madinah', cat: 'digital', ageH: 66, prio: 'medium' }, { region: 'asir', cat: 'digital', ageH: 58, prio: 'high' },
  ], 'pending_approval'), ageH: 56,
    title: { ar: 'تأخر رموز التحقق في التطبيق', en: 'Delayed verification codes in the app' },
    summary: { ar: 'تأخر رسائل OTP بسبب ضغط على مزوّد الرسائل وقت الذروة.', en: 'OTP messages delayed by SMS-provider throttling at peak time.' },
    rootCauses: [{ text: { ar: 'سقف إرسال منخفض لدى مزوّد الرسائل', en: 'Low throughput cap at the SMS provider' }, confidence: 0.71 }],
    evidence: [{ ar: '٤ بلاغات من ٤ مناطق بنفس التوقيت', en: '4 reports from 4 regions at the same time' }],
    actions: [
      { id: 'a1', text: { ar: 'رفع سقف الإرسال مع المزوّد وتفعيل مزوّد احتياطي', en: 'Raise SMS throughput and enable a fallback provider' }, dept: 'digital', priority: 'high', enabled: true },
      { id: 'a2', text: { ar: 'تمديد صلاحية الرمز إلى 5 دقائق', en: 'Extend code validity to 5 minutes' }, dept: 'digital', priority: 'low', enabled: true },
    ], confidence: 0.71, status: 'pending', tasksAssigned: false });

  // P1039 — rejected
  addPlan({ id: 'PL-1039', tks: planTickets([
    { region: 'hail', cat: 'customer_care', ageH: 340, prio: 'medium' }, { region: 'hail', cat: 'customer_care', ageH: 330, prio: 'low' },
    { region: 'qassim', cat: 'customer_care', ageH: 320, prio: 'medium' },
  ], 'resolved'), ageH: 318,
    title: { ar: 'طول انتظار مركز الاتصال في الشمال', en: 'Long call-center waits in the north' },
    summary: { ar: 'اقتراح بتوسيع فريق الشمال لتقليل زمن الانتظار.', en: 'Proposal to expand the northern team to reduce wait time.' },
    rootCauses: [{ text: { ar: 'نقص موظفين في الوردية المسائية', en: 'Understaffed evening shift' }, confidence: 0.55 }],
    evidence: [{ ar: '٣ بلاغات خلال أسبوع', en: '3 reports within a week' }],
    actions: [{ id: 'a1', text: { ar: 'توظيف ٤ موظفين إضافيين', en: 'Hire 4 additional agents' }, dept: 'care', priority: 'medium', enabled: true }],
    confidence: 0.55, status: 'rejected', decidedAt: now - 300 * H, rejectReason: 'مغطى ضمن مبادرة إعادة توزيع الورديات الحالية / Already covered by the current shift-rebalancing initiative', tasksAssigned: false });

  /* ---------- North-Riyadh cluster that the demo ticket will complete ---------- */
  const clusterTickets: Ticket[] = [];
  const cAges = [62, 50, 41, 30, 18, 7];
  cAges.forEach((ageH, i) => {
    countExplicit('riyadh', 'complaint');
    clusterTickets.push(addTicket({ region: 'riyadh', type: 'complaint', tpl: COMPLAINTS[i % 2], ageH, priority: i % 3 === 0 ? 'high' : 'medium', status: 'processing',
      districtIdx: [0, 1, 0, 3, 1, 0][i], route: { s3: 'below_threshold' }, gate: { clusterSize: i + 1, threshold: S3_CLUSTER_THRESHOLD, confidence: 0.9, priority: 'high' } }));
  });

  /* ---------- Demo customer's own extra ticket ---------- */
  countExplicit('riyadh', 'suggestion');
  addTicket({ region: 'riyadh', type: 'suggestion', tpl: SUGGESTIONS[0], ageH: 140, priority: 'low', status: 'in_progress', source: 'customer_portal', districtIdx: 0,
    route: { s3: 'no_reasoning' }, customerId: PERSONAS.customer.id });

  /* ---------- Fill the rest per region ---------- */
  let failures = 0;
  for (const reg of REGIONS) {
    const mix = REGION_MIX[reg.id];
    (['complaint', 'suggestion', 'general'] as TicketType[]).forEach((type, ti) => {
      const n = Math.max(0, mix[ti] - (explicitCount[`${reg.id}:${type}`] ?? 0));
      for (let i = 0; i < n; i++) {
        const list = type === 'complaint' ? COMPLAINTS : type === 'suggestion' ? SUGGESTIONS : GENERALS;
        const tp = pick(r, list);
        const ageH = Math.floor(Math.pow(r(), 1.35) * 29 * 24) + 1;
        const priority: Priority = type === 'complaint'
          ? weighted<Priority>(r, [['critical', 8], ['high', 28], ['medium', 44], ['low', 20]])
          : type === 'suggestion' ? weighted<Priority>(r, [['medium', 30], ['low', 70]]) : 'low';
        let status: TicketStatus;
        if (ageH > 240) status = r() < 0.88 ? 'resolved' : 'in_progress';
        else if (ageH > 72) status = r() < 0.55 ? 'resolved' : 'in_progress';
        else status = weighted<TicketStatus>(r, [['new', 25], ['in_progress', 45], ['resolved', 30]]);
        let route: { s2?: SkipReason | 'fail'; s3?: SkipReason | 'run' };
        const x = r();
        if (status === 'new' && failures < 2 && type === 'complaint') { route = { s2: 'fail' }; failures++; }
        else if (x < 0.06) route = { s2: 'duplicate' };
        else if (type === 'general' && x < 0.12) route = { s2: 'spam' };
        else if (type === 'general' && x < 0.7) route = { s2: 'no_reasoning' };
        else if (type === 'complaint' && priority === 'critical') route = { s3: 'run' };
        else route = { s3: 'no_reasoning' };
        addTicket({ region: reg.id, type, tpl: tp, ageH, priority, status, route, gate: { confidence: 0.82 + r() * 0.15, priority } });
      }
    });
  }

  /* ---------- IDs in chronological order ---------- */
  tickets.sort((a, b) => a.createdAt - b.createdAt);
  let tn = 24560;
  const runById = Object.fromEntries(runs.map((x) => [x.id, x]));
  for (const t of tickets) {
    t.id = `TS-${tn++}`;
    runById[t.runId].ticketId = t.id;
    // history
    const h: Ticket['history'] = [{ at: t.createdAt, status: 'new' }];
    if (t.status !== 'new') h.push({ at: t.createdAt + 6000, status: 'processing' });
    if (t.status === 'pending_approval') h.push({ at: t.createdAt + 40_000, status: 'pending_approval' });
    if (t.status === 'in_progress' || t.status === 'resolved') h.push({ at: t.createdAt + 2 * H, status: 'in_progress' });
    if (t.status === 'resolved') {
      const at = Math.min(now - H, t.createdAt + (8 + Math.floor((t.createdAt % 97) / 2)) * H);
      h.push({ at, status: 'resolved' });
      t.resolution = { ar: 'تمت معالجة الطلب وإغلاقه بعد التأكد من رضا العميل.', en: 'The request was handled and closed after confirming customer satisfaction.' };
    }
    t.history = h;
    t.updatedAt = h[h.length - 1].at;
    t.entities = [
      { label: { ar: 'الموقع', en: 'Location' }, value: t.district },
      { label: { ar: 'الخدمة', en: 'Service' }, value: CATEGORIES[t.category].name },
    ];
  }
  for (const p of plans) {
    const tks = (p as Plan & { _tks?: Ticket[] })._tks!;
    p.ticketIds = tks.map((t) => t.id);
    tks.forEach((t) => (t.planId = p.id));
    delete (p as Plan & { _tks?: Ticket[] })._tks;
    p.clusterId = `CL-${p.id.slice(3)}`;
    clusters.push({ id: p.clusterId, title: p.title, category: tks[0].category, region: p.region, ticketIds: p.ticketIds });
    tks.forEach((t) => (t.clusterId = p.clusterId));
    for (const task of tasks.filter((k) => k.planId === p.id)) task.ticketIds = p.ticketIds;
  }
  const ruhCluster = {
    id: 'CL-RUH-0412',
    title: { ar: 'تدهور الإنترنت المتنقل شمال الرياض', en: 'Mobile data degradation in North Riyadh' },
    category: 'mobile_data' as CategoryId, region: 'riyadh' as RegionId, ticketIds: clusterTickets.map((t) => t.id),
  };
  clusters.push(ruhCluster);
  clusterTickets.forEach((t) => (t.clusterId = ruhCluster.id));

  /* ---------- Activity & notifications ---------- */
  const activity: Activity[] = [];
  let actN = 1;
  const act = (at: number, kind: Activity['kind'], params: Activity['params']) => activity.push({ id: `A${actN++}`, at, kind, params });
  for (const t of tickets.slice(-10)) act(t.createdAt, 'ticket_submitted', { id: t.id, region: t.region });
  act(now - 25 * H, 'plan_generated', { id: 'PL-1043' });
  act(now - 56 * H, 'plan_generated', { id: 'PL-1044' });
  act(now - 120 * H, 'plan_modified', { id: 'PL-1045' });
  const failedRuns = runs.filter((x) => x.status === 'failed');
  failedRuns.forEach((x) => act(x.createdAt + 30_000, 'run_failed', { id: x.id, ticket: x.ticketId }));
  const doneTasks = tasks.filter((k) => k.status === 'done');
  doneTasks.slice(-2).forEach((k) => act(k.updatedAt, 'task_done', { id: k.id }));
  activity.sort((a, b) => b.at - a.at);

  const notifications: Notification[] = [
    { id: 'N1', at: now - 25 * H, role: 'admin', kind: 'plan_pending', params: { id: 'PL-1043' }, target: { role: 'admin', page: 'plans', id: 'PL-1043' }, read: false },
    { id: 'N2', at: now - 56 * H, role: 'admin', kind: 'plan_pending', params: { id: 'PL-1044' }, target: { role: 'admin', page: 'plans', id: 'PL-1044' }, read: false },
    ...failedRuns.slice(0, 1).map((x, i) => ({ id: `NF${i}`, at: x.createdAt + 30_000, role: 'admin' as const, kind: 'run_failed' as const, params: { id: x.id }, target: { role: 'admin' as const, page: 'pipelines', id: x.id }, read: false })),
    { id: 'N3', at: now - 220 * H, role: 'employee', kind: 'task_assigned', params: { id: tasks[1].id }, target: { role: 'employee', page: 'tasks', id: tasks[1].id }, read: true },
  ];

  const sources: DataSource[] = [
    { id: 'customer_portal', status: 'connected', lastSync: now - 2 * 60_000, volume: tickets.filter((t) => t.source === 'customer_portal').length },
    { id: 'manual_import', status: 'connected', lastSync: now - 26 * H, volume: tickets.filter((t) => t.source === 'manual_import').length },
    { id: 'external_platforms', status: 'connected', lastSync: now - 38 * 60_000, volume: tickets.filter((t) => t.source === 'external_platforms').length, provisional: true },
    { id: 'calls', status: 'error', lastSync: now - 7 * H, volume: tickets.filter((t) => t.source === 'calls').length, provisional: true },
    { id: 'surveys', status: 'connected', lastSync: now - 3 * H, volume: tickets.filter((t) => t.source === 'surveys').length, provisional: true },
  ];

  const permissions: DemoState['permissions'] = {
    view_overview: { admin: true, employee: false, customer: false },
    manage_tickets: { admin: true, employee: false, customer: false },
    view_related_tickets: { admin: true, employee: true, customer: false },
    approve_plans: { admin: true, employee: false, customer: false },
    assign_tasks: { admin: true, employee: false, customer: false },
    update_own_tasks: { admin: true, employee: true, customer: false },
    view_ai_costs: { admin: true, employee: false, customer: false },
    manage_sources: { admin: true, employee: false, customer: false },
    submit_tickets: { admin: false, employee: false, customer: true },
  };

  void EMPLOYEES; void ([] as DeptId[]);
  return {
    version: STATE_VERSION, seededAt: now,
    route: { role: 'admin', page: 'overview' },
    tickets, runs, clusters, plans, tasks, activity, notifications, sources, permissions,
    demo: {},
    counters: { ticket: tn, plan: 1046, task: taskN, run: runN },
  };
}

/* ---------- The demo journey content ---------- */
export const DEMO_TICKET = {
  type: 'complaint' as TicketType,
  category: 'mobile_data' as CategoryId,
  region: 'riyadh' as RegionId,
  district: { ar: 'الرياض – حي الملقا', en: 'Riyadh – Al Malqa' },
  title: { ar: 'ضعف وانقطاع الإنترنت المتنقل في حي الملقا', en: 'Weak and dropping mobile internet in Al Malqa' },
  body: {
    ar: 'من ٣ أيام الإنترنت في حي الملقا ضعيف جداً ويفصل باستمرار، خصوصاً بالليل. السرعة أقل من ١ ميقابت مع إن عندي باقة 5G، وأحتاجه للدوام عن بعد. جربت إعادة تشغيل الجوال وتغيير الإعدادات بدون فايدة.',
    en: 'For 3 days mobile internet in Al Malqa has been very weak and keeps disconnecting, especially at night. Speed is under 1 Mbps although I have a 5G plan, and I need it for remote work. Restarting the phone and changing settings did not help.',
  },
};

export const DEMO_PLAN = {
  title: { ar: 'تدهور الإنترنت المتنقل شمال الرياض (الملقا، النرجس، حطين)', en: 'Mobile data degradation in North Riyadh (Al Malqa, An Narjis, Hittin)' },
  summary: {
    ar: '٧ بلاغات خلال ٧٢ ساعة من ٣ أحياء متجاورة تشير إلى مشكلة سعة في مواقع 5G التي تخدم المنطقة وقت الذروة المسائية، وليست مشكلة في أجهزة العملاء.',
    en: '7 reports within 72 hours from 3 adjacent districts point to a capacity issue on the 5G sites serving the area during the evening peak — not a customer-device issue.',
  },
  rootCauses: [
    { text: { ar: 'ازدحام خلايا موقعي 5G (RUH-N-114 وRUH-N-131) وقت الذروة من 8 إلى 12 مساءً', en: 'Cell congestion on 5G sites RUH-N-114 and RUH-N-131 during the 8 pm–12 am peak' }, confidence: 0.82 },
    { text: { ar: 'سعة وصلة النقل (Backhaul) للموقع RUH-N-114 قريبة من حدها الأقصى', en: 'Backhaul capacity of site RUH-N-114 is close to its limit' }, confidence: 0.64 },
    { text: { ar: 'تحديث برمجي حديث على إعدادات التسليم بين الخلايا (Handover)', en: 'A recent software change to handover parameters' }, confidence: 0.41 },
  ],
  evidence: [
    { ar: '٧ بلاغات متشابهة خلال ٧٢ ساعة، ٨٦٪ منها بين 8 و12 مساءً', en: '7 similar reports within 72 h; 86% between 8 pm and 12 am' },
    { ar: 'كلمات متكررة: «يفصل»، «بطء»، «5G»، «بالليل»', en: 'Recurring terms: "disconnects", "slow", "5G", "at night"' },
    { ar: 'كل البلاغات من ٣ أحياء متجاورة يخدمها الموقعان نفسهما', en: 'All reports come from 3 adjacent districts served by the same two sites' },
    { ar: 'لا توجد بلاغات مماثلة في بقية أحياء الرياض', en: 'No similar reports elsewhere in Riyadh' },
  ],
  actions: [
    { id: 'a1', text: { ar: 'رفع سعة الموقعين بإضافة حامل ترددي (Carrier) وإعادة توزيع الحمل', en: 'Add a carrier on both sites and rebalance the load' }, dept: 'network' as DeptId, priority: 'high' as Priority, enabled: true, assignee: 'e-faisal' },
    { id: 'a2', text: { ar: 'ترقية وصلة النقل للموقع RUH-N-114', en: 'Upgrade the backhaul link for site RUH-N-114' }, dept: 'network' as DeptId, priority: 'medium' as Priority, enabled: true, assignee: 'e-abdullah' },
    { id: 'a3', text: { ar: 'مراجعة إعدادات التسليم بين الخلايا بعد التحديث الأخير', en: 'Review handover parameters after the latest update' }, dept: 'network' as DeptId, priority: 'medium' as Priority, enabled: true, assignee: 'e-sarah' },
    { id: 'a4', text: { ar: 'إبلاغ العملاء المتأثرين بخطة الإصلاح والمدة المتوقعة', en: 'Notify affected customers of the fix and expected timeline' }, dept: 'care' as DeptId, priority: 'low' as Priority, enabled: true, assignee: 'e-majed' },
  ],
  confidence: 0.86,
};

export const DEMO_RESOLUTION = {
  ar: 'تمت إضافة حامل ترددي للموقعين RUH-N-114 وRUH-N-131 وإعادة توزيع الحمل. انخفض الازدحام وقت الذروة من 94٪ إلى 61٪ وعادت السرعات لمعدلها الطبيعي.',
  en: 'An extra carrier was added on sites RUH-N-114 and RUH-N-131 and the load was rebalanced. Peak congestion dropped from 94% to 61% and speeds are back to normal.',
};
