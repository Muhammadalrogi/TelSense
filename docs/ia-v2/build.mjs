#!/usr/bin/env node
/**
 * Builds docs/TelSense_Information_Architecture_User_Flows_V2.0.pdf
 * HTML is composed here (Arabic RTL, brand tokens, IBM Plex, lucide icons from frontend/node_modules)
 * and printed with a local headless Chrome. No extra dependencies.
 *   node docs/ia-v2/build.mjs [--html-only]
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const FE = join(ROOT, 'frontend');
const OUT_HTML = join(HERE, 'ia-v2.html');
const OUT_PDF = join(ROOT, 'docs', 'TelSense_Information_Architecture_User_Flows_V2.0.pdf');

/* ---------- icons ---------- */
const ICON_DIR = join(FE, 'node_modules/lucide-react/dist/esm/icons');
function ic(name, size = 18, cls = '') {
  let src = readFileSync(join(ICON_DIR, `${name}.mjs`), 'utf8');
  const m = src.match(/const __iconData = (\{[\s\S]*?\n\});/);
  if (!m) { // alias module → follow the re-export
    const ref = [...src.matchAll(/from '\.\/([\w-]+)\.mjs'/g)].map((x) => x[1]).find((x) => x !== 'createLucideIcon');
    if (!ref) throw new Error(`icon ${name} not found`);
    return ic(ref, size, cls);
  }
  // eslint-disable-next-line no-new-func
  const arr = new Function(`return ${m[1]}`)().node;
  const inner = arr.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

const font = (pkg, file) => pathToFileURL(join(FE, 'node_modules/@fontsource', pkg, 'files', file)).href;
const logo = pathToFileURL(join(FE, 'public/brand/logo-primary-light.png')).href;
const logoDark = pathToFileURL(join(FE, 'public/brand/logo-reversed-dark.png')).href;

/* ---------- helpers ---------- */
let pageNo = 0;
const TOTAL = 14;
function page(title, kicker, body, { dark = false } = {}) {
  pageNo++;
  return `<section class="page${dark ? ' dark' : ''}">
    <header class="ph"><div><span class="kicker">${kicker}</span><h2>${title}</h2></div><img src="${dark ? logoDark : logo}" class="ph-logo" alt="TelSense"/></header>
    <div class="pb">${body}</div>
    <footer class="pf"><span>TelSense V2 · معمارية المعلومات ومسارات المستخدم</span><span class="geo"><i></i><i></i></span><span class="num">${pageNo} / ${TOTAL}</span></footer>
  </section>`;
}
const chip = (t, cls = '') => `<span class="chip ${cls}">${t}</span>`;
const en = (t) => `<bdi class="en">(${t})</bdi>`;
const arrow = (cls = '') => `<span class="arr ${cls}">${ic('arrow-left', 18)}</span>`;
const node = (icon, t, sub = '', cls = '') => `<div class="node ${cls}"><span class="node-ic">${ic(icon, 18)}</span><div><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;

/* ---------- pages ---------- */
const pages = [];

// 1 Cover
pageNo++;
pages.push(`<section class="page cover">
  <div class="cover-geo"><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i></div>
  <img src="${logoDark}" class="cover-logo" alt="TelSense"/>
  <div class="cover-body">
    <span class="kicker light">الإصدار 2.0 · 7 ديسمبر 2026</span>
    <h1>معمارية المعلومات<br/>ومسارات المستخدم</h1>
    <p class="cover-en">Information Architecture &amp; User Flows — V2</p>
    <p class="cover-lead">منصة داخلية لشركات الاتصالات تفهم احتياج كل عميل، وتتنبأ باستهلاكه، وتقترح له الباقة أو العرض الأنسب في الوقت المناسب.</p>
    <div class="cover-chips">${chip('التحدي 1.1 · اختيار الباقة المناسبة', 'on-dark')}${chip('التحدي 1.2 · التنبؤ بتغيّر الاستخدام', 'on-dark')}${chip('المسار 01 · تحليل احتياجات العملاء', 'on-dark ghost')}</div>
  </div>
  <div class="cover-foot"><span>فريق Knights</span><span>الحالة: مقترح للمراجعة — الواجهة منفّذة ببيانات محاكاة</span><span class="num">1 / ${TOTAL}</span></div>
</section>`);

// 2 Scope
pages.push(page('نطاق المنتج في V2', 'نظرة عامة', `
  <div class="principle">${ic('target', 22)}<div><b>الباقة أو العرض المناسب، للعميل المناسب، في الوقت المناسب</b><small>The right plan or offer, for the right customer, at the right time</small></div></div>
  <div class="steps5">
    ${node('database', 'توحيد البيانات', 'الملف، الاستخدام، الفوترة، الملاحظات')}${arrow()}
    ${node('chart-spline', 'التنبؤ بالاستهلاك', 'نهاية الدورة وتاريخ النفاد')}${arrow()}
    ${node('layers', 'تقييم ملاءمة الباقة', 'A · B · C · غير كافٍ')}${arrow()}
    ${node('scale', 'مقارنة السوق', 'باقات داخلية وعروض المنافسين')}${arrow()}
    ${node('sparkles', 'توصية قابلة للتفسير', 'يعتمدها الموظف ثم إشعار', 'hl')}
  </div>
  <div class="cols3">
    <div class="box in"><h3>${ic('circle-check', 18)} داخل النطاق</h3><ul>
      <li>مساحتا عمل: المدير والموظف</li><li>ملف العميل الشامل ${en('Customer 360°')}</li><li>التنبؤ وكشف التغيّر المفاجئ</li><li>تقسيم العملاء وتوصيات العروض</li><li>التنبيهات والإشعارات الاستباقية</li><li>الخريطة الجغرافية والتقارير</li></ul></div>
    <div class="box sup"><h3>${ic('message-square-text', 18)} بيانات داعمة</h3><ul>
      <li>الشكاوى والاقتراحات</li><li>الاستبيانات وتفضيلات العميل</li><li>ملاحظات خدمة العملاء</li></ul>
      <p class="note">تظهر داخل ملف العميل لفهم الاحتياج — وليست مسار عمل مستقل.</p></div>
    <div class="box out"><h3>${ic('circle-slash', 18)} خارج النطاق</h3><ul>
      <li>إدارة التذاكر ومهام حل الشكاوى</li><li>بوابة العملاء المستقلة</li><li>برنامج الولاء واستبدال الفوترة</li><li>الوصول لمحتوى التطبيقات الخاص</li></ul></div>
  </div>`));

// 3 Roles
pages.push(page('الأدوار والصلاحيات', 'المستخدمون', `
  <div class="cols2">
    <div class="role"><div class="role-h">${ic('shield-check', 22)}<div><b>المدير ${en('Admin')}</b><small>رؤية المؤسسة كاملة والسياسات</small></div></div>
      <div class="tags">${['لوحة المؤسسة', 'التقسيم', 'التحليل الجغرافي', 'مسارات الذكاء الاصطناعي', 'سياسات التوصية والإشعار', 'التقارير والأثر', 'إدارة المستخدمين', 'مصادر البيانات'].map((t) => chip(t)).join('')}</div></div>
    <div class="role"><div class="role-h">${ic('headset', 22)}<div><b>الموظف ${en('Employee')}</b><small>العمل اليومي على العملاء</small></div></div>
      <div class="tags">${['البحث عن العملاء', 'ملف العميل الشامل', 'توصياتي', 'التنبيهات الاستباقية', 'معاينة وجدولة الإشعار', 'سجل إجراءاتي'].map((t) => chip(t)).join('')}</div></div>
  </div>
  <table class="matrix"><thead><tr><th>الصلاحية</th><th>المدير</th><th>الموظف</th></tr></thead><tbody>
    ${[['لوحة المؤسسة والتقارير والخريطة', 'y', '—'], ['العملاء وملف العميل الشامل', 'y', 'y'], ['اعتماد توصية ضمن الحد المسموح', 'y', 'y'], ['اعتماد توصية تتجاوز الحد', 'y', 'تصعيد للمدير'], ['جدولة إشعار (محاكاة)', 'y', 'y'], ['تفعيل الإرسال التلقائي', 'y', '—'], ['تعديل عروض السوق', 'y', 'عرض فقط'], ['المستخدمون والسياسات ومصادر البيانات', 'y', '—']]
      .map(([a, b, c]) => `<tr><td>${a}</td><td>${b === 'y' ? `<span class="yes">${ic('check', 14)}</span>` : b}</td><td>${c === 'y' ? `<span class="yes">${ic('check', 14)}</span>` : `<span class="muted">${c}</span>`}</td></tr>`).join('')}
  </tbody></table>
  <p class="note">${ic('flask-conical', 14)} مبدّل الأدوار في الشريط العلوي أداة عرض فقط. حد اعتماد الموظف ${en('Approval limit')} قيمة مقترحة قابلة للضبط من الإعدادات.</p>`));

// 4 Sitemap
const group = (icon, t, items) => `<div class="sm-group"><div class="sm-h">${ic(icon, 18)}<b>${t}</b></div>${items.map(([i, a, e, sub]) => `<div class="sm-item">${ic(i, 16)}<span><b>${a}</b> <bdi class="en">${e}</bdi>${sub ? `<small>${sub}</small>` : ''}</span></div>`).join('')}</div>`;
pages.push(page('خريطة المنصة', 'الهيكل', `
  <div class="sm-root">${ic('layout-grid', 18)} مساحة عمل TelSense <bdi class="en">Admin / Employee workspace</bdi></div>
  <div class="sm-line"></div>
  <div class="sm">
    ${group('activity', 'المتابعة', [['layout-dashboard', 'لوحة التحكم', 'Overview'], ['map', 'التحليل الجغرافي', 'Regional Insights'], ['chart-column', 'التقارير', 'Reports']])}
    ${group('users', 'العملاء', [['contact', 'العملاء', 'Customers', '↳ ملف العميل الشامل Customer 360°'], ['layers', 'شرائح العملاء', 'Segmentation'], ['bell-ring', 'التنبيهات والإجراءات', 'Alerts & Actions']])}
    ${group('brain-circuit', 'الذكاء', [['sparkles', 'التوصيات والعروض', 'Recommendations & Offers'], ['scale', 'تحليل السوق', 'Market Intelligence'], ['workflow', 'مسارات الذكاء الاصطناعي', 'AI Pipelines']])}
    ${group('settings-2', 'النظام', [['database', 'مصادر البيانات', 'Data Sources'], ['settings', 'الإعدادات', 'Settings']])}
  </div>
  <div class="cols2 tight">
    <div class="box"><h3>${ic('headset', 16)} قائمة الموظف</h3><p class="flowline">مساحتي ← العملاء ← التنبيهات ← التوصيات ← السوق ← الإعدادات</p></div>
    <div class="box"><h3>${ic('link', 16)} الروابط</h3><p class="flowline"><bdi class="en mono">#/admin/customers/CUS-000123</bdi> · <bdi class="en mono">#/admin/regions/riyadh</bdi></p></div>
  </div>`));

// 5 Page hierarchy
const rows = [
  ['layout-dashboard', 'لوحة التحكم', 'مؤشرات بالشرائح، المنبهات، التوفير والأثر · اتجاه الاستخدام الفعلي مقابل المتوقع · توزيع الشرائح · لمحة جغرافية · أحدث نتائج الذكاء', 'كل مؤشر ← صفحته'],
  ['contact', 'العملاء', 'بحث وفلاتر (الشريحة، المنطقة، الباقة، الخطر، حالة التوصية) · جدول قابل للفرز يتحول لبطاقات في الجوال', 'العميل ← ملفه الشامل'],
  ['layers', 'شرائح العملاء', 'الشرائح الأربع وتعريفها · التوزيع والاتجاه · مقارنة المناطق · الفرص التقديرية · القواعد المقترحة', 'الشريحة ← قائمة العملاء'],
  ['workflow', 'مسارات الذكاء', 'ثلاث مراحل مترابطة + مراجعة بشرية · المدخلات والمخرجات · الحالة والسجل · التوكنز والتكلفة والمدة · البيانات الناقصة', 'التشغيل ← فاحص المرحلة'],
  ['scale', 'تحليل السوق', 'عروض STC وموبايلي وزين والمشغلين الافتراضيين (توضيحية) · حداثة البيانات والمصدر · مقارنة جنبًا إلى جنب', 'العرض ← المقارنة'],
  ['sparkles', 'التوصيات والعروض', 'قائمة حسب الحالة · مزيج أنواع الإجراءات · فائدة العميل مقابل الأثر التجاري · السيناريوهات', 'التوصية ← لوحة القرار'],
  ['bell-ring', 'التنبيهات والإجراءات', 'مركز التنبيهات بالأولوية والأدلة والإجراء والتوقيت · سجل الإشعارات ومعاينتها والإرسال المحاكى', 'التنبيه ← العميل'],
  ['map', 'التحليل الجغرافي', 'خريطة 13 منطقة · سبعة أوضاع · نسب مطبّعة · لوحة المنطقة', 'المنطقة ← عملاؤها'],
  ['chart-column', 'التقارير', 'التقسيم، دقة التنبؤ، القبول، التوفير، الإيراد، تكلفة العروض والذكاء، جودة البيانات — مع وسم مقيس/محاكى/تقديري', '—'],
  ['database', 'مصادر البيانات', 'ثمانية مصادر: الحالة، الاكتمال، آخر مزامنة، سجل الاستيراد', '—'],
  ['settings', 'الإعدادات', 'المستخدمون والأدوار · حدود الاعتماد · سياسة التوصية · سياسة الإشعار · اللغة والمظهر', '—'],
];
pages.push(page('هرمية الصفحات والمزايا', 'الهيكل', `
  <table class="hier"><thead><tr><th style="width:20%">الصفحة</th><th>أهم المحتوى</th><th style="width:17%">الانتقال</th></tr></thead><tbody>
  ${rows.map(([i, a, b, c]) => `<tr><td><span class="row-ic">${ic(i, 15)}</span><b>${a}</b></td><td>${b}</td><td class="muted">${c}</td></tr>`).join('')}
  </tbody></table>`));

// 6 Customer 360
pages.push(page('ملف العميل الشامل', 'التجربة الأساسية · Customer 360°', `
  <div class="c360">
    <div class="c360-head">
      <span class="avatar">${ic('user-round', 20)}</span>
      <div class="grow"><b class="mono-en">CUS-000123</b> <span class="muted">· الرياض · 26 شهرًا</span><div class="journey">${chip('زين')} ${ic('arrow-left', 14)} ${chip('STC', 'brand')} <span class="muted small">رحلة المزوّد</span></div></div>
      ${chip('A · يحتاج ترقية', 'seg-a')} ${chip('نسبة الملاءمة 1.2', 'ghost')}
    </div>
    <div class="c360-tabs">${['نظرة عامة', 'الاستخدام والتنبؤ', 'استهلاك التطبيقات', 'الملاحظات', 'تحليل الذكاء', 'العروض', 'السجل'].map((t, i) => `<span class="${i === 0 ? 'on' : ''}">${t}</span>`).join('')}</div>
    <div class="c360-grid">
      <div class="cell"><h4>${ic('gauge', 15)} الباقة الحالية</h4><div class="ring"><span>87%</span></div><small>150 GB · 300 ريال · التجديد 21 ديسمبر · النفاد المتوقع 14 ديسمبر</small></div>
      <div class="cell"><h4>${ic('chart-spline', 15)} الاستخدام والتنبؤ</h4><svg viewBox="0 0 220 80" class="spark"><polyline points="0,60 30,56 60,52 90,47 120,40 150,33" class="act"/><polyline points="150,33 180,24 210,14" class="fc"/><line x1="0" y1="20" x2="220" y2="20" class="lim"/></svg><small>خط متصل = فعلي · متقطع = متوقع · أفقي = سعة الباقة</small></div>
      <div class="cell"><h4>${ic('smartphone', 15)} التطبيقات ${chip('محاكاة', 'sim')}</h4>${['يوتيوب 38%', 'تيك توك 24%', 'سناب شات 14%', 'نتفليكس 11%', 'أخرى 13%'].map((t, i) => `<div class="mini-bar"><span>${t}</span><i style="width:${[38, 24, 14, 11, 13][i] * 2.2}%"></i></div>`).join('')}</div>
      <div class="cell hl"><h4>${ic('sparkles', 15)} التوصية المقترحة</h4><div class="cmp"><div><small>الحالي</small><b>150 GB</b><span>300 ريال</span></div>${ic('arrow-left', 16)}<div class="to"><small>المقترح</small><b>+30 GB</b><span>30 ريال</span></div></div><small>اعتماد · تعديل · رفض · جدولة الإشعار</small></div>
    </div>
  </div>
  <div class="cols3 tight">
    <div class="box"><h3>${ic('search-check', 16)} تحليل الذكاء</h3><p>الشريحة، الملاءمة، التغيّرات، مؤشرات الخطر، الأدلة، وما ينقص من بيانات.</p></div>
    <div class="box"><h3>${ic('message-square-text', 16)} الملاحظات</h3><p>الشكاوى والاقتراحات والاستبيانات ← احتياجات مستخرجة تدعم التحليل.</p></div>
    <div class="box"><h3>${ic('history', 16)} السجل</h3><p>التنبيهات، الإشعارات، تغييرات الباقة، وقرارات الموظفين.</p></div>
  </div>`));

// 7 Pipeline
const stage = (n, t, e, ins, outs) => `<div class="stage"><div class="stage-h"><span class="sn">${n}</span><div><b>${t}</b><bdi class="en">${e}</bdi></div></div><div class="io"><small>المدخلات</small>${ins.map((x) => chip(x)).join('')}</div><div class="io"><small>المخرجات</small>${outs.map((x) => chip(x, 'brand')).join('')}</div></div>`;
pages.push(page('معالجة الذكاء الاصطناعي على ثلاث مراحل', 'المعمارية · مقترحة', `
  <div class="pipe">
    ${stage('01', 'جمع البيانات وتجهيزها', 'Data Collection & Preparation', ['الملف الشخصي', 'الاستخدام', 'الفوترة', 'الشكاوى والاستبيانات'], ['ملف موحّد', 'مؤشرات الجودة', 'إخفاء البيانات الحساسة'])}
    ${arrow('big')}
    ${stage('02', 'تحليل احتياج العميل', 'Customer Needs Analysis', ['الملف الموحّد'], ['التنبؤ', 'التغيّرات المفاجئة', 'الملاءمة', 'الشريحة', 'الأدلة'])}
    ${arrow('big')}
    ${stage('03', 'ذكاء السوق وتحسين العرض', 'Market Intelligence & Offer Optimization', ['التحليل', 'الباقات', 'عروض المنافسين', 'السياسات'], ['توصية + بديل', 'التوقيت', 'مسودة الرسالة'])}
    ${arrow('big')}
    <div class="stage human"><div class="stage-h">${ic('user-check', 22)}<div><b>مراجعة الموظف</b><bdi class="en">Human in the loop</bdi></div></div><p>اعتماد · تعديل · رفض · تصعيد</p></div>
  </div>
  <div class="cols3 tight">
    <div class="box"><h3>${ic('cpu', 16)} نموذج رئيسي واحد</h3><p>المقترح: نموذج واحد عبر المراحل. الاختيار النهائي للنموذج والمزوّد ❓ لفريق الذكاء الاصطناعي.</p></div>
    <div class="box"><h3>${ic('code', 16)} الكود الحتمي أولًا</h3><p>التجميع وتحويل الوحدات والمتوسطات بالكود؛ النموذج لفهم النص ودمج الأدلة والشرح.</p></div>
    <div class="box"><h3>${ic('info', 16)} الشفافية</h3><p>تُعرض التوكنز والتكلفة والمدة حيث تتوفر. لا نقول إن تقسيم المراحل يخفض التكلفة تلقائيًا.</p></div>
  </div>`));

// 8 Segmentation
const seg = (cls, code, t, e, d, rule) => `<div class="segc ${cls}"><span class="segcode">${code}</span><b>${t}</b><bdi class="en">${e}</bdi><p>${d}</p><div class="rule">${rule}</div></div>`;
pages.push(page('تقسيم العملاء', 'التحليل', `
  <div class="segs">
    ${seg('a', 'A', 'يحتاج ترقية', 'Upgrade Required', 'احتياجه الفعلي أو المتوقع أكبر من باقته.', 'الملاءمة ≥ 1.0 · نفاد قبل التجديد · إضافات متكررة')}
    ${seg('b', 'B', 'باقته مناسبة', 'Optimal Plan', 'باقته متوافقة مع احتياجه بشكل معقول.', 'ما عدا ذلك')}
    ${seg('c', 'C', 'فرصة تخفيض', 'Downgrade Opportunity', 'باقته أكبر بكثير من احتياجه.', 'الملاءمة ≤ 0.5 لدورتين أو أكثر')}
    ${seg('u', '?', 'بيانات غير كافية', 'Insufficient Data', 'لا يمكن التصنيف بثقة.', 'أقل من دورة كاملة أو جودة منخفضة')}
  </div>
  <div class="fitbar"><div class="fb-track"><i class="z c"></i><i class="z b"></i><i class="z a"></i></div><div class="fb-l"><span>0</span><span>0.5</span><span>1.0</span><span>1.5+</span></div>
    <p class="formula"><bdi class="en mono">fitRatio = predictedCycleUsageGb ÷ planAllowanceGb</bdi></p></div>
  <p class="note">${ic('triangle-alert', 14)} الحدود مقترحة للنقاش وغير معتمدة — تُضبط من الإعدادات ← سياسة التوصية، ويجب معايرتها على بيانات حقيقية.</p>`));

// 9 Market + optimization
pages.push(page('تحليل السوق وتحسين العروض الذكي', 'الذكاء', `
  <div class="cols2">
    <div class="scen"><div class="scen-h">${chip('سيناريو A', 'seg-c')}<b>باقة أكبر من الاحتياج</b></div>
      <div class="cmp big"><div><small>الحالي</small><b>100 GB</b><span>200 ريال</span><em>يستخدم 20 GB</em></div>${ic('arrow-left', 20)}<div class="to"><small>البديل</small><b>50 GB</b><span>100 ريال</span><em>أو خصم على الحالية</em></div></div>
      <div class="tradeoff"><span class="good">${ic('user-round', 14)} يوفّر العميل 100 ريال/شهر</span><span class="warn">${ic('building-2', 14)} الإيراد −100 ريال مقابل احتفاظ أعلى</span></div></div>
    <div class="scen"><div class="scen-h">${chip('سيناريو B', 'seg-a')}<b>باقة أقل من الاحتياج</b></div>
      <div class="cmp big"><div><small>الحالي</small><b>150 GB</b><span>300 ريال</span><em>يحتاج 180 GB</em></div>${ic('arrow-left', 20)}<div class="to"><small>المقترح</small><b>+30 GB</b><span>إضافة مخصّصة</span><em>أو ترقية / عرض مخصّص</em></div></div>
      <div class="tradeoff"><span class="good">${ic('user-round', 14)} يتجنب النفاد والإضافات الغالية</span><span class="good">${ic('building-2', 14)} إيراد إضافي بتكلفة منخفضة</span></div></div>
  </div>
  <div class="acts">${[['arrow-up-circle', 'ترقية'], ['arrow-down-circle', 'تخفيض'], ['circle-check', 'إبقاء'], ['badge-percent', 'خصم على الحالية'], ['plus-circle', 'بيانات إضافية'], ['package-plus', 'إضافة مخصّصة'], ['timer', 'عرض مؤقت'], ['plane', 'مزايا تجوال'], ['swords', 'مجاراة منافس'], ['minus-circle', 'لا إجراء']].map(([i, t]) => `<span class="act">${ic(i, 16)}${t}</span>`).join('')}</div>
  <div class="cols2 tight">
    <div class="box"><h3>${ic('scale', 16)} تحليل السوق</h3><p>عروض STC وموبايلي وزين والمشغلين الافتراضيين ${en('MVNOs')} — توضيحية في النموذج، مع المصدر وتاريخ التحقق ومقارنة جنبًا إلى جنب.</p></div>
    <div class="box"><h3>${ic('flask-conical', 16)} التخصيص الذكي للبيانات</h3><p>قدرة مقترحة تحتاج تحققًا تقنيًا وتجاريًا 🔬 — لا نحاكي نقل سعة تعاقدية بين العملاء.</p></div>
  </div>`));

// 10 Alerts & notifications
pages.push(page('التنبيهات والإشعارات الاستباقية', 'الإجراءات', `
  <div class="cols-alerts">
    <div>
      <div class="alerts">${[['battery-low', 'نفاد البيانات قبل التجديد', 'high'], ['trending-up', 'ارتفاع مفاجئ في الاستهلاك', 'med'], ['package-open', 'سعة غير مستخدمة كبيرة', 'med'], ['repeat', 'شراء إضافات متكرر', 'med'], ['swords', 'عرض منافس مناسب', 'low'], ['user-x', 'مؤشر خطر انتقال — وليس تأكيدًا', 'high'], ['gift', 'فرصة عرض مخصّص', 'low']].map(([i, t, s]) => `<div class="al ${s}">${ic(i, 16)}<span>${t}</span><em>${s === 'high' ? 'عالية' : s === 'med' ? 'متوسطة' : 'منخفضة'}</em></div>`).join('')}</div>
      <p class="note">كل تنبيه يحمل: العميل · الأولوية · الأدلة · الإجراء المقترح · التوقيت · الحالة.</p>
    </div>
    <div>
      <h3 class="sub">دورة حياة الإشعار ${chip('محاكاة', 'sim')}</h3>
      <div class="lifecycle">${['بانتظار المراجعة', 'معتمد', 'مجدول', 'أُرسل', 'وصل', 'قُبل / رُفض / انتهى'].map((t, i) => `<span class="lc${i === 5 ? ' end' : ''}">${t}</span>${i < 5 ? ic('arrow-left', 14) : ''}`).join('')}</div>
      <div class="triggers">${['منتصف الدورة', 'قبل التجديد', 'مجدول', 'بعد مراجعة الموظف', 'سياسة تلقائية معتمدة'].map((t) => chip(t)).join('')}</div>
    </div>
    <div class="phone"><div class="ph-notch"></div><div class="sms"><small>شركة الاتصالات · الآن</small><p>استهلاكك هذا الشهر أعلى من المعتاد. أضف 30 GB بسعر خاص 30 ريال حتى تاريخ التجديد.</p></div><span class="muted small">معاينة رسالة SMS عربية</span></div>
  </div>`));

// 11 Geo
pages.push(page('التحليل الجغرافي', 'خريطة المملكة', `
  <div class="cols-geo">
    <div class="modes">${[['arrow-up-circle', 'فرص الترقية'], ['circle-check', 'الباقات المناسبة'], ['arrow-down-circle', 'فرص التخفيض'], ['activity', 'كثافة الاستخدام'], ['zap', 'التغيّرات المفاجئة'], ['user-x', 'مؤشرات الانتقال'], ['gift', 'فرص العروض']].map(([i, t], k) => `<div class="mode${k === 0 ? ' on' : ''}">${ic(i, 16)}${t}</div>`).join('')}</div>
    <div class="geo-rules">
      <div class="gr">${ic('percent', 18)}<div><b>نسب مطبّعة</b><small>كل قيمة = نسبة من العملاء المحلَّلين في المنطقة، لا أعداد مطلقة.</small></div></div>
      <div class="gr">${ic('eye', 18)}<div><b>لا اعتماد على اللون وحده</b><small>تدرّج + أرقام على الخريطة + أنماط ومفتاح واضح.</small></div></div>
      <div class="gr">${ic('mouse-pointer-click', 18)}<div><b>لوحة المنطقة</b><small>اضغط المنطقة ← مؤشراتها، أبرز الاحتياجات، الفرص، وقائمة عملائها.</small></div></div>
      <div class="gr warn">${ic('triangle-alert', 18)}<div><b>ليست خريطة تغطية</b><small>بيانات الاستخدام لا تُعرض كقياسات تغطية شبكية موثّقة.</small></div></div>
    </div>
    <div class="ramp-demo"><b>مثال: فرص الترقية</b>${[['الرياض', 31], ['مكة المكرمة', 27], ['الشرقية', 24], ['المدينة', 19], ['عسير', 15]].map(([r, v]) => `<div class="rd"><span>${r}</span><i style="width:${v * 2.6}%"></i><em>${v}%</em></div>`).join('')}<small class="muted">أرقام توضيحية من بيانات المحاكاة</small></div>
  </div>`));

// 12 E2E flow
const lane = (t, icon, cells) => `<div class="lane"><div class="lane-h">${ic(icon, 16)}<b>${t}</b></div><div class="lane-b">${cells}</div></div>`;
const cell = (t, cls = '') => `<span class="lcell ${cls}">${t}</span>`;
const sp = '<span class="lcell empty"></span>';
pages.push(page('المسار الكامل: من البيانات إلى النتيجة', 'مسارات المستخدم', `
  <div class="lanes">
    ${lane('النظام', 'cpu', `${cell('استيعاب البيانات وتجهيزها')}${cell('تحليل الاحتياج والتنبؤ')}${cell('التقسيم A/B/C')}${cell('مقارنة الباقات والسوق')}${cell('توصية + توقيت + رسالة', 'hl')}${sp}${cell('إرسال محاكى')}${cell('تحديث التقارير والخريطة')}`)}
    ${lane('الموظف', 'headset', `${sp}${sp}${sp}${sp}${cell('يراجع ملف العميل')}${cell('اعتماد / تعديل / رفض', 'dec')}${cell('جدولة الإشعار')}${sp}`)}
    ${lane('المدير', 'shield-check', `${sp}${sp}${sp}${sp}${sp}${cell('يقرر ما يتجاوز الحد', 'dec')}${sp}${cell('يتابع الأثر والسياسات')}`)}
    ${lane('العميل', 'user-round', `${sp}${sp}${sp}${sp}${sp}${sp}${cell('يستلم العرض')}${cell('يقبل / يرفض')}`)}
  </div>
  <div class="cols3 tight">
    <div class="box"><h3>${ic('git-branch', 16)} قرارات</h3><p>الموظف يعتمد ضمن حدّه، وما يتجاوزه يُصعَّد للمدير. الرفض يتطلب سببًا.</p></div>
    <div class="box"><h3>${ic('shield', 16)} ضوابط</h3><p>لا تغيير للباقة دون تفويض العميل. احترام الموافقات وحدود التكرار.</p></div>
    <div class="box"><h3>${ic('refresh-cw', 16)} الترابط</h3><p>أي قرار يحدّث ملف العميل والتوصيات والتنبيهات والتقارير والخريطة فورًا.</p></div>
  </div>`));

// 13 Key flows
const mini = (t, steps) => `<div class="mini"><b>${t}</b><div class="mini-steps">${steps.map((s, i) => `<span>${s}</span>${i < steps.length - 1 ? ic('arrow-left', 13) : ''}`).join('')}</div></div>`;
pages.push(page('مسارات المستخدم الأساسية', 'مسارات المستخدم', `
  <div class="minis">
    ${mini('1 · استيعاب البيانات', ['الاستيراد', 'فحص الجودة', 'توحيد الوحدات', 'استخراج الاحتياج', 'إخفاء البيانات', 'ملف موحّد'])}
    ${mini('2 · تحليل العميل', ['تشغيل', 'المرحلة 01', 'المرحلة 02', 'بيانات كافية؟', 'المرحلة 03', 'توصية'])}
    ${mini('3 · مراجعة ملف العميل', ['البحث', 'الملف الشامل', 'التنبؤ والأدلة', 'المقارنة', 'القرار'])}
    ${mini('4 · ترقية', ['الشريحة A', 'إجراءات مرشحة', 'التكلفة والفائدة', 'أفضل إجراء + بديل', 'المراجعة'])}
    ${mini('5 · تخفيض', ['الشريحة C', 'تخفيض / خصم / إبقاء', 'المفاضلة', 'ضمن السياسة؟', 'مراجعة أو تصعيد'])}
    ${mini('6 · عرض منافس', ['مطابقة العروض', 'مقارنة السعر/GB', 'أفضل بوضوح؟', 'تنبيه خطر', 'مجاراة إن كانت مبرّرة'])}
    ${mini('7 · تنبيه استباقي', ['تحديث يومي', 'قواعد التنبيه', 'إزالة التكرار', 'تنبيه بالأدلة', 'إجراء الموظف'])}
    ${mini('8 · الإشعار', ['اعتماد', 'توقيت مقترح', 'موافقة وحد تكرار', 'إرسال', 'نتيجة'])}
    ${mini('9 · التحليل الجغرافي', ['الخريطة', 'اختيار الوضع', 'المنطقة', 'المؤشرات', 'العملاء'])}
    ${mini('10 · متابعة النتيجة', ['النتيجة', 'تحديث التوصية', 'الاستخدام الفعلي مقابل المتوقع', 'المؤشرات', 'ضبط السياسات'])}
  </div>`));

// 14 MVP
pages.push(page('نطاق النسخة الأولى والقيود', 'MVP', `
  <div class="cols3">
    <div class="box in"><h3>${ic('circle-check', 18)} في الواجهة الآن</h3><ul><li>الأقسام الاثنا عشر وقوائم حسب الدور</li><li>بيانات محاكاة مترابطة وموسومة</li><li>قرارات تُحدّث كل الشاشات</li><li>تشغيل مسارات ذكاء محاكى</li><li>إشعارات محاكاة بالعربي والإنجليزي</li><li>الوضع الفاتح والداكن والجولة التعريفية</li><li>تصميم متجاوب للجوال والتابلت</li></ul></div>
    <div class="box sup"><h3>${ic('flask-conical', 18)} يحتاج تحققًا أو Backend</h3><ul><li>استيعاب بيانات حقيقية وتكاملات</li><li>الاستهلاك على مستوى التطبيق</li><li>سجل المزوّد السابق</li><li>عروض المنافسين اللحظية</li><li>التنبؤ الموثوق بالانتقال</li><li>الإرسال الفعلي للإشعارات</li><li>الحدود والأوزان والنموذج وعقد الـ API</li></ul></div>
    <div class="box out"><h3>${ic('circle-slash', 18)} خارج النطاق</h3><ul><li>منصة تذاكر خدمة العملاء</li><li>مهام حل الشكاوى كمسار أساسي</li><li>بوابة عملاء مستقلة</li><li>برنامج ولاء مستقل</li><li>استبدال نظام الفوترة</li><li>الوصول لمحتوى التطبيقات الخاص</li></ul></div>
  </div>
  <p class="note">${ic('book-open', 14)} المرجع المعتمد: <bdi class="en mono">docs/TELSENSE_MASTER_CONTEXT.md</bdi> · النسخة العربية: <bdi class="en mono">docs/TELSENSE_MASTER_CONTEXT_AR.md</bdi> · وثيقة V1 السابقة محفوظة كمرجع تاريخي.</p>`));

const css = readFileSync(join(HERE, 'ia-v2.css'), 'utf8')
  .replaceAll('%AR400%', font('ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-400-normal.woff2'))
  .replaceAll('%AR500%', font('ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-500-normal.woff2'))
  .replaceAll('%AR600%', font('ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-600-normal.woff2'))
  .replaceAll('%AR700%', font('ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-700-normal.woff2'))
  .replaceAll('%EN400%', font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2'))
  .replaceAll('%EN600%', font('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff2'));

const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>TelSense — Information Architecture & User Flows V2.0</title><style>${css}</style></head><body>${pages.join('\n')}</body></html>`;
writeFileSync(OUT_HTML, html);
console.log('HTML', OUT_HTML, 'pages', pages.length);
if (process.argv.includes('--html-only')) process.exit(0);

function chrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), 'Library/Caches/ms-playwright');
  if (existsSync(base)) for (const d of readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell'))) {
    const p = join(base, d, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
    if (existsSync(p)) return p;
  }
  return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
}
execFileSync(chrome(), ['--headless', '--no-pdf-header-footer', '--allow-file-access-from-files', '--virtual-time-budget=4000', `--print-to-pdf=${OUT_PDF}`, pathToFileURL(OUT_HTML).href], { stdio: 'inherit' });
console.log('PDF', OUT_PDF);
