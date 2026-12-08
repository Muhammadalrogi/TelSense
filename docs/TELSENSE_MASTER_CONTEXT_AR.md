# TelSense — Master Project Context (V2)

> **هذه هي النسخة العربية من المرجع المعتمد لمنتج TelSense.**
> **المرجع التقني الأساسي (canonical) هو النسخة الإنجليزية:** [TELSENSE_MASTER_CONTEXT.md](TELSENSE_MASTER_CONTEXT.md). المحتوى في النسختين متطابق (المتطلبات، المعمارية، منطق الأعمال، عقود البيانات، المخططات، القيود، والقرارات المعلّقة)، **ويجب تحديثهما معاً في نفس الـ PR**. عند أي اختلاف بينهما، تُعتمد النسخة الإنجليزية حتى تُصحَّح العربية.
> أي وثيقة أخرى في المستودع يجب ألّا تتعارض مع هذا المرجع بصمت. عند وجود تعارض، يُعدّ هذا المرجع هو الأساس، ويُفتح نقاش لتحديث الوثيقة الأخرى.
>
> | البند | القيمة |
> |---|---|
> | الإصدار | **2.0.0-draft** |
> | الحالة | **مسودة للمراجعة من الفريق** (Proposed — pending team review) |
> | التاريخ | 2026-12-07 |
> | الفريق | Knights |
> | المسار | Track 01 — Customer Needs Analysis |
> | اللغة | العربية مع المصطلحات والمعرّفات التقنية بالإنجليزية (ترجمة للنسخة الإنجليزية المعتمدة `TELSENSE_MASTER_CONTEXT.md`) |

---

## 0. كيف تقرأ هذه الوثيقة

هذه الوثيقة مكتوبة لتكون **مستقلة بالكامل**: أي عضو جديد في الفريق أو أي مساعد برمجي بالذكاء الاصطناعي (Claude Code, ChatGPT, Cursor, Codex…) يجب أن يفهم المشروع كاملاً من قراءتها فقط، دون الحاجة لأي محادثات سابقة.

### 0.1 رموز الحالة المستخدمة

| الرمز | المعنى |
|---|---|
| ✅ **V1 Implemented** | موجود فعلاً في التطبيق الحالي (الإصدار الأول) |
| 🟡 **Proposed** | جزء من نطاق V2 المقترح، لم يُنفّذ بعد، ينتظر مراجعة الفريق |
| 🔬 **Requires Validation** | فكرة مقبولة مبدئياً لكنها تحتاج تحققاً تقنياً أو قانونياً أو تجارياً قبل الالتزام بها |
| ⛔ **Out of Scope** | خارج النطاق الحالي صراحةً |
| ❓ **Pending Decision** | قرار تقني أو تجاري لم يُتخذ بعد — **لا يجوز افتراضه** |

### 0.2 قواعد لمساعدي الذكاء الاصطناعي

1. لا تفترض أن أي ميزة V2 منفّذة؛ حالة التنفيذ موضّحة في [القسم 22](#22-حالة-التنفيذ-implementation-status).
2. لا تختر إطار عمل backend أو قاعدة بيانات أو مزوّد نماذج أو endpoints نهائية؛ كلها ❓ حتى يعتمدها الفريق.
3. لا تُسند مسؤوليات فردية جديدة لأعضاء الفريق.
4. لا تغيّر الهوية البصرية (الشعار، الألوان، الخطوط، الـ tokens).
5. فرّق دائماً بين **قيمة مقيسة** و**قيمة تقديرية** و**مثال افتراضي**.

---

## 1. الملخص التنفيذي

**TelSense** منصة داخلية (B2B) لمزوّدي خدمات الاتصالات، تعمل كنظام **ذكاء احتياجات العملاء ودعم القرار** (Customer Needs Intelligence & Decision Support).

تساعد المنصة شركة الاتصالات على:

- فهم الاحتياج **الفعلي** لكل عميل من بيانات الاستخدام والفوترة والملف الشخصي والملاحظات.
- **التنبؤ** بالتغيرات في الاستهلاك قبل حدوثها (مثل نفاد الباقة قبل التجديد أو قفزة مفاجئة في الاستهلاك).
- **تقييم ملاءمة الباقة الحالية** وتصنيف العميل: يحتاج ترقية / باقته مناسبة / فرصة لتخفيض الباقة.
- **تحليل عروض السوق** (المنافسين) المتاحة علناً ومقارنتها.
- **التوصية بإجراء مخصّص وقابل للتفسير** يوازن بين رضا العميل وربحية الشركة، مع توقيت مناسب وإشعار مخصّص.

> **المبدأ الأساسي:** الباقة أو العرض المناسب، للعميل المناسب، في الوقت المناسب.
> *The right plan or offer, for the right customer, at the right time.*

---

## 2. مواءمة المسار (Hackathon Track Alignment)

**المسار المسجّل:** Track 01 — Customer Needs Analysis

| التحدي | العنوان | موقع TelSense |
|---|---|---|
| **1.1** | Choosing the Right Plan — اختيار الباقة المناسبة | **تركيز أساسي**: تقييم ملاءمة الباقة، التقسيم A/B/C، تحسين الباقات والعروض |
| **1.2** | Predicting Sudden Changes in Usage — التنبؤ بالتغيرات المفاجئة في الاستخدام | **تركيز أساسي**: التنبؤ بالاستهلاك، تاريخ نفاد البيانات، كشف التغيرات المفاجئة، التنبيهات الاستباقية |
| **1.3** | Making Coverage Maps Clear and Useful — خرائط تغطية واضحة ومفيدة | **دعم ثانوي**: الخريطة الإقليمية تعرض توزيع **احتياجات العملاء** حسب المنطقة — **وليست** قياساً للتغطية الشبكية |

**تحسين خدمة العملاء والولاء** نتائج ثانوية لفهم احتياجات العملاء، **وليست** وحدات مستقلة في المنتج ولا مسارات هاكاثون منفصلة.

---

## 3. المشكلة

1. **باقات لا تطابق الاحتياج:** عملاء يدفعون مقابل سعة لا يستخدمونها (هدر وعدم رضا)، وعملاء ينفد رصيدهم قبل التجديد (إحباط وشراء متكرر لإضافات).
2. **ردّ فعل متأخر:** الشركات تكتشف تغير احتياج العميل بعد حدوثه (شكوى، إلغاء، انتقال لمنافس) بدلاً من توقعه.
3. **بيانات متفرقة:** الاستخدام، الفوترة، الملف الشخصي، الملاحظات، وعروض السوق في أنظمة مختلفة دون صورة موحّدة للعميل.
4. **عروض عامة غير مخصّصة:** الحملات تستهدف شرائح واسعة، وغالباً تدفع نحو الباقات الأغلى بدلاً من الأنسب.
5. **غياب التفسير:** حتى عند وجود نماذج تحليلية، لا يفهم الموظف **لماذا** صدرت التوصية، فيصعب الوثوق بها أو شرحها للعميل.

## 4. الرؤية والحل

**الرؤية:** أن تفهم شركة الاتصالات احتياج كل عميل بدقة، وأن تتصرف بشكل استباقي وقابل للتفسير قبل أن يتحول الاحتياج غير الملبّى إلى عدم رضا أو انتقال.

**الحل:** منصة تجمع بيانات العميل، وتحللها عبر **ثلاث مراحل** (تجهيز البيانات ← تحليل الاحتياج والتقسيم ← ذكاء السوق وتحسين العرض)، ثم تُنتج **توصية مخصّصة** يراجعها الموظف ويعتمدها، مع **إشعار مخصّص** في التوقيت المناسب، ومتابعة النتيجة.

## 5. الابتكار الأساسي

1. **تحسين ذكي للعرض وليس بيع الأغلى:** المحرّك يبحث عن أنسب مزيج من الباقة والسعر والخصم والبيانات الإضافية والمزايا، وقد يوصي **بتخفيض** الباقة أو **عدم اتخاذ أي إجراء**.
2. **استباقية مبنية على التنبؤ:** تنبيه قبل نفاد البيانات أو قبل التجديد، وليس بعد الشكوى.
3. **قابلية التفسير:** كل تصنيف وتوصية وتنبيه يأتي مع الأدلة والسبب ومستوى الثقة (حيثما كان موثوقاً).
4. **موازنة مزدوجة:** كل توصية تعرض **فائدة العميل التقديرية** و**الأثر التجاري التقديري** معاً.
5. **معمارية ثلاثية المراحل فعّالة التكلفة:** الكود الحتمي (deterministic) للعمليات البسيطة، والذكاء الاصطناعي حيث يضيف قيمة فعلية.
6. **الإنسان في الحلقة:** الموظف يعتمد أو يعدّل أو يرفض؛ لا تغيير للباقة دون تفويض العميل.

---

## 6. المستخدمون والأدوار (Target Users)

المنصة **داخلية للمؤسسة (B2B)**. لا توجد بوابة عملاء منفصلة في النطاق الحالي ⛔؛ العميل يتفاعل بشكل غير مباشر عبر العروض والإشعارات أو قنوات الشركة الحالية.

### 6.1 Admin — المدير

- مراقبة احتياجات العملاء على مستوى المؤسسة.
- عرض التقسيم والتحليلات المجمّعة.
- مراقبة الاتجاهات الجغرافية.
- مراجعة توصيات الباقات وتنبيهات العملاء.
- مراقبة أداء معالجة الذكاء الاصطناعي.
- مراجعة الأثر التجاري والمؤشرات المالية.
- إدارة الموظفين والصلاحيات وسياسات التوصية والإشعار.

### 6.2 Employee — الموظف

- البحث عن ملفات العملاء ومراجعتها.
- فهم استخدام العميل واحتياجاته.
- مراجعة توصيات الذكاء الاصطناعي المخصّصة.
- مراجعة عروض المنافسين ومؤشرات خطر الانتقال.
- اعتماد أو تعديل العروض المقترحة **حسب صلاحياته**.
- إرسال الإشعارات المخصّصة أو جدولتها.
- متابعة نتائج التوصيات.

### 6.3 مصفوفة الصلاحيات (🟡 مقترحة)

| الإجراء | Admin | Employee |
|---|:-:|:-:|
| عرض لوحة المؤسسة والتقارير المالية | ✅ | جزئي (حسب الصلاحية) |
| البحث في العملاء وعرض Customer 360° | ✅ | ✅ |
| اعتماد توصية ضمن حدود السياسة | ✅ | ✅ (حتى حدّ خصم/قيمة محدد) |
| اعتماد توصية تتجاوز حدود السياسة | ✅ | ❌ (تُصعَّد للمدير) |
| جدولة/إرسال إشعار | ✅ | ✅ |
| تفعيل الإشعارات التلقائية | ✅ | ❌ |
| إدارة المستخدمين والصلاحيات والسياسات | ✅ | ❌ |
| تعديل بيانات عروض السوق | ✅ | ❌ |

---

## 7. مصادر البيانات (🟡 مقترحة)

> **مبدأ عام:** نستخدم فقط البيانات **المسموح بها نظاماً والمتاحة تقنياً** لدى شركة الاتصالات. في الهاكاثون نستخدم **بيانات اصطناعية (synthetic) موسومة بوضوح** لأي بيانات غير متاحة.

### 7.1 بيانات الملف الشخصي (Customer Profile Data)

| الحقل | ملاحظات |
|---|---|
| Customer ID | معرّف داخلي، لا يُعرض رقم الهاتف كاملاً في الواجهات |
| المنطقة والمدينة | `regionId`, `city` |
| سجل الاشتراك | تاريخ البدء، الباقات السابقة |
| مدة الاشتراك (tenure) | بالأشهر |
| المزوّد الحالي | عادةً الشركة نفسها |
| المزوّد السابق | 🔬 فقط إن كان متاحاً (مثلاً من نقل الرقم) |
| سجل نقل الرقم (number portability) | 🔬 حيثما كان متاحاً نظاماً |
| استبيان الانضمام (onboarding survey) | الاحتياجات المعلنة |
| الخدمات المفضلة والاحتياجات المعلنة | |
| سجل تغيير الباقات | |

### 7.2 بيانات الاستخدام (Usage Data)

- استهلاك البيانات يومياً وأسبوعياً وشهرياً (بالـ GB/MB).
- استهلاك المكالمات (دقائق) والرسائل.
- الاتجاهات والحالات الشاذة (anomalies).
- فترات الذروة.
- نشاط التجوال (roaming).
- الاستهلاك حسب التطبيق أو فئة التطبيق — 🔬 **حيثما كان متاحاً تقنياً ومسموحاً نظاماً**. أمثلة: TikTok, YouTube, Snapchat, Instagram, الألعاب، البث (streaming)، تطبيقات أخرى.
- أنماط الاستخدام التاريخية.

> ⚠️ **حدود مهمة:**
> - رؤية الاستهلاك على مستوى التطبيق تعتمد على ما يسمح به النظام وما هو متاح تقنياً (مثلاً تصنيف حجم الحركة حسب الفئة)، **ولا تعني أبداً الوصول إلى محتوى التطبيقات الخاص**.
> - **لا نفترض** الوصول إلى سجل استخدام العميل لدى مزوّد سابق.

### 7.3 بيانات الباقة والفوترة (Plan & Billing Data)

- الباقة الحالية، سعر الاشتراك الشهري، سعة البيانات المضمّنة، الرصيد المتبقي.
- دورة الفوترة وتاريخ التجديد.
- الفواتير التاريخية.
- مشتريات الإضافات (add-ons).
- الباقات والعروض المتاحة داخلياً.

### 7.4 ملاحظات العملاء (Customer Feedback)

- الشكاوى، الاقتراحات، الاستبيانات، نصوص مكالمات خدمة العملاء، الملاحظات العامة.

> الملاحظات أصبحت **مدخلاً إضافياً لفهم الاحتياج** (مثلاً: شكوى من السعر أو من نفاد البيانات)، **ولم تعد مسار العمل الأساسي** للمنتج كما كانت في V1.

### 7.5 ذكاء السوق (Market Intelligence)

- باقات المنافسين، الأسعار والعروض المنشورة علناً، الحملات الترويجية، سعات البيانات، مزايا الباقات، شروط الأهلية، تواريخ صلاحية العروض، تغيرات السوق ذات الصلة.
- مزوّدون محتملون: **STC, Mobily, Zain**، ومشغلو الشبكات الافتراضية (**MVNOs**).

> ⚠️ نستخدم فقط مصادر **عامة موثّقة أو مصرّح بها**. **لا نفترض** أي وصول إلى بيانات عملاء المنافسين. كل عرض منافس يجب أن يحمل **مصدراً وتاريخ آخر تحديث**.

---

## 8. معمارية الذكاء الاصطناعي — ثلاث مراحل (🟡 مقترحة)

يقترح الفريق حالياً استخدام **نموذج ذكاء اصطناعي رئيسي واحد** ضمن معمارية معالجة من ثلاث مراحل. **اختيار النموذج وإطار العمل واستراتيجية التنفيذ النهائية ❓ متروك لفريق الذكاء الاصطناعي.**

```mermaid
flowchart LR
  subgraph S1[Stage 01 — Data Collection & Preparation]
    A1[Ingest profiles, usage, billing, feedback] --> A2[Validate, clean, normalize]
    A2 --> A3[Extract from unstructured text]
    A3 --> A4[Mask sensitive data]
  end
  subgraph S2[Stage 02 — Needs Analysis & Segmentation]
    B1[Usage metrics & forecasts] --> B2[Change detection]
    B2 --> B3[Plan suitability]
    B3 --> B4[Segment A / B / C / Insufficient]
  end
  subgraph S3[Stage 03 — Market Intelligence & Offer Optimization]
    C1[Compare internal plans] --> C2[Compare competitor offers]
    C2 --> C3[Apply policies & economics]
    C3 --> C4[Explainable recommendation + timing + message]
  end
  S1 -->|Unified CustomerProfile| S2 -->|CustomerAnalysis| S3 -->|Recommendation| H[Employee review]
```

### 8.1 Stage 01 — جمع البيانات وتجهيزها (Data Collection & Preparation)

**الهدف:** جمع البيانات المتعلقة بالعميل والتحقق منها وتجهيزها وتوحيدها.

**المسؤوليات:**
- استيعاب ملفات العملاء (ingest).
- جمع بيانات الاستخدام والفوترة.
- معالجة الشكاوى والاقتراحات والاستبيانات.
- استخراج المعلومات ذات الصلة من النصوص غير المهيكلة (مثلاً: «الباقة تخلص قبل نهاية الشهر» ← `need: more_data`, `sentiment: negative`).
- تنظيف البيانات وتوحيد صيغها (normalization) — الوحدات، التواريخ، المناطق.
- تحديد البيانات الناقصة أو غير المتسقة.
- حماية البيانات الحساسة (masking/pseudonymization).
- توليد سجلات عملاء مهيكلة.

**المخرج:** ملف عميل موحّد ومهيكل جاهز للتحليل (`CustomerProfile` + مؤشرات جودة البيانات).

**مبدأ التنفيذ:** استخدام البرمجيات التقليدية وETL والقواعد (rules) أولاً، والذكاء الاصطناعي فقط عند الحاجة (مثل فهم النص الحر). **لا يُستخدم LLM لعمليات بسيطة** يمكن تنفيذها بكود حتمي بكفاءة أعلى (التجميع، تحويل الوحدات، حساب المتوسطات، التحقق من الصيغ).

### 8.2 Stage 02 — تحليل احتياجات العميل وتقسيمه (Customer Needs Analysis & Segmentation)

**الهدف:** فهم احتياج العميل الفعلي والمتوقع.

**المسؤوليات:**
- تحليل الاستهلاك التاريخي وحساب الاستهلاك الحالي.
- التنبؤ باستهلاك نهاية الدورة الحالية.
- تقدير تاريخ نفاد البيانات.
- التنبؤ باستهلاك دورة الفوترة القادمة.
- كشف التغيرات المفاجئة في الاستخدام.
- تحديد الاحتياجات المتكررة.
- تحليل أنماط الاستخدام حسب التطبيق/الخدمة (حيثما كان متاحاً).
- تقييم ملاءمة الباقة الحالية.
- تحديد مؤشرات الانتقال أو المغادرة **فقط عند وجود أدلة كافية**.

**المخرجات:** شريحة العميل، توقع الاستخدام، التغيرات المكتشفة، تقييم ملاءمة الباقة، الأدلة الداعمة، شرح التحليل، والثقة/عدم اليقين حيثما كان موثوقاً.

> ملاحظة: معظم حسابات هذه المرحلة (المتوسطات، الإسقاط الخطي، كشف الانحراف الإحصائي) **حتمية**؛ دور النموذج هو دمج الأدلة وتوليد الشرح، وربما التنبؤ المتقدم إن قرر فريق الذكاء الاصطناعي ذلك ❓.

### 8.3 Stage 03 — ذكاء السوق وتحسين العرض المخصّص (Market Intelligence & Personalized Offer Optimization)

**الهدف:** تحديد الإجراء الأنسب لكل عميل بدمج تحليل الاحتياج مع الباقات المتاحة وعروض السوق وسياسات الشركة.

**المسؤوليات:**
- مقارنة الباقة الحالية بالباقات الداخلية المتاحة.
- مقارنة عروض المنافسين ذات الصلة.
- تقييم السعر والسعة والمزايا والأهلية.
- تحديد العروض المخصّصة المناسبة.
- الموازنة بين رضا العميل وربحية الشركة.
- التوصية بالإجراء والتوقيت المناسبين.
- توليد توصية قابلة للتفسير.
- توليد إشعار مخصّص (عربي/إنجليزي) عند الحاجة.

**أنواع التوصيات الممكنة** (`RecommendationType`):

| القيمة | المعنى |
|---|---|
| `upgrade_plan` | ترقية الباقة |
| `downgrade_plan` | تخفيض الباقة |
| `keep_plan` | الإبقاء على الباقة الحالية |
| `discount_current_plan` | خصم على الباقة الحالية |
| `temporary_promotion` | عرض ترويجي مؤقت |
| `extra_data` | بيانات إضافية |
| `personalized_addon` | إضافة بيانات مخصّصة |
| `roaming_benefit` | مزايا تجوال |
| `service_benefit` | مزايا خدمية ذات صلة |
| `competitive_match` | مجاراة/مواجهة عرض منافس جذاب عندما يكون ذلك مبرراً تجارياً |
| `no_action` | لا إجراء — العميل راضٍ والباقة مناسبة |

> **مهم:** «الباقة مناسبة» لا تعني بالضرورة «لا إجراء». قد يحصل عميل في الشريحة B على خصم موجّه أو ميزة ذات صلة مع بقائه على الباقة نفسها.

**المخرج:** توصية مهيكلة وقابلة للتفسير تتضمن: الإجراء المقترح، الأسباب الداعمة، الفائدة التقديرية للعميل، الأثر التجاري التقديري، والتوقيت الموصى به.

---

### 8.4 المرحلة 04 — التواصل مع العملاء وتنفيذ التوصيات (🟡 مرحلة تشغيلية وليست نموذج ذكاء اصطناعي)

أُضيفت بعد مراجعة مرشد تجربة المستخدم (ديسمبر 2026). يعرض TelSense **أربع مراحل للمنتج**: ثلاث مراحل ذكاء اصطناعي (01–03) إضافة إلى **المرحلة 04 — التواصل مع العملاء وتنفيذ التوصيات**، وهي **مرحلة تنفيذ تشغيلية** وليست نموذج ذكاء اصطناعي.

| البند | المحتوى |
|---|---|
| المدخل | توصية **اعتمدها موظف** (النسخة الأصلية أو المعدّلة) |
| الخطوات | صياغة رسالة مخصّصة (الاسم، الباقة، البيانات المتبقية، الاستهلاك المتوقع، تاريخ النفاد، العرض، السعر، المدة) ← معاينة ← اختيار القناة واللغة ← إرسال الآن أو جدولة ← تتبّع الحالة ← تسجيل النتيجة |
| الحالات | `approved` (جاهزة للإرسال) ← `scheduled` ← `sent` ← `delivered` / `failed` (إعادة محاولة) ← `accepted` / `rejected` / `expired` |
| الضمانات | لا يُغيَّر أي اشتراك تلقائياً؛ احترام الموافقة وأهلية القناة وحدود التكرار؛ تسجيل كل إجراء |
| النموذج الأولي | الإرسال **خدمة محاكاة** (`frontend/src/services/messaging.ts`) خلف واجهة محايدة تجاه المزوّد؛ لا تُرسل أي رسائل حقيقية. عقد الواجهة: [API_CONTRACT_V2_MESSAGING.md](API_CONTRACT_V2_MESSAGING.md) |

> ⚠️ **فصل التكاليف:** تكاليف مزوّد الرسائل (SMS، الإشعارات، البريد) **تكاليف تشغيلية** و**ليست** جزءاً من تقديرات تكلفة معالجة الذكاء الاصطناعي في وثائق البحث. حسابات تكلفة الذكاء الاصطناعي لم تتغيّر.

---

## 9. تقسيم العملاء (Customer Segmentation)

### 9.1 الشرائح

| الرمز | الشريحة | التعريف |
|---|---|---|
| `upgrade_required` | **A — يحتاج ترقية** | الباقة الحالية غير كافية لاحتياجه الفعلي أو المتوقع |
| `optimal_plan` | **B — باقة مناسبة** | الباقة الحالية متوافقة بشكل معقول مع احتياجه |
| `downgrade_opportunity` | **C — فرصة تخفيض** | الباقة الحالية تتجاوز احتياجه المتوقع بشكل كبير |
| `insufficient_data` | **غير كافٍ / غير مؤكد** | لا يمكن التصنيف بشكل موثوق (بيانات قليلة أو متضاربة) |

### 9.2 قواعد مقترحة للتصنيف (🟡 قيم أولية للنقاش — ليست معتمدة)

نعرّف نسبة الملاءمة: `fitRatio = predictedCycleUsageGb / planAllowanceGb`

| الشرط (مقترح) | الشريحة |
|---|---|
| سجل استخدام أقل من دورة فوترة كاملة (مثلاً < 30 يوماً) أو جودة بيانات منخفضة | `insufficient_data` |
| `fitRatio ≥ 1.0` **أو** تاريخ النفاد المتوقع قبل التجديد بأكثر من X أيام **أو** شراء إضافات في دورتين من آخر ثلاث | `upgrade_required` |
| `fitRatio ≤ 0.5` لدورتين متتاليتين على الأقل | `downgrade_opportunity` |
| غير ذلك | `optimal_plan` |

قيم الحدود (1.0، 0.5، X أيام، عدد الدورات) ❓ يحددها فريق الذكاء الاصطناعي ويجب معايرتها على البيانات.

### 9.3 التنبؤ (🟡 مقترح)

- **الاستهلاك الحالي:** مجموع الاستهلاك منذ بداية الدورة.
- **معدل يومي:** متوسط آخر N يوم (مع مراعاة أنماط أيام الأسبوع إن أمكن).
- **استهلاك نهاية الدورة:** `currentUsage + dailyRate × daysRemaining`.
- **تاريخ النفاد:** `today + remainingAllowance / dailyRate` (إن كان قبل التجديد ← تنبيه).
- **الدورة القادمة:** نموذج سلاسل زمنية بسيط أو متوسط مرجّح ❓ (الأسلوب النهائي لفريق الذكاء الاصطناعي).
- **كشف التغير المفاجئ:** مثلاً انحراف المعدل الأسبوعي عن خط الأساس بأكثر من k انحرافات معيارية أو نسبة مئوية محددة ❓.

---

## 10. تحسين الباقات والعروض الذكي (Smart Plan & Offer Optimization)

هذه **الميزة المحورية** في TelSense V2. النظام **لا** يوصي ببساطة بباقات أكبر أو أغلى، بل يبحث عن أنسب مزيج من:

ملاءمة الباقة · سعة البيانات · السعر · الخصومات · المزايا المخصّصة · البيانات الإضافية · رضا العميل · احتمال الاحتفاظ · ربحية الشركة.

### 10.1 سيناريو توضيحي A — عميل باقته أكبر من احتياجه (افتراضي)

| البند | القيمة |
|---|---|
| الباقة الحالية | 100 GB |
| السعر الشهري | 200 ريال |
| الاستهلاك الشهري المتوقع | 20 GB (`fitRatio = 0.2` ← الشريحة C) |
| باقة بديلة | 50 GB بسعر 100 ريال |

| الخيار | فائدة العميل (تقديرية) | الأثر على الشركة (تقديري) |
|---|---|---|
| تخفيض إلى 50 GB | توفير 100 ريال/شهر (1,200 ريال/سنة) | انخفاض الإيراد 100 ريال/شهر من هذا العميل، مقابل احتمال احتفاظ أعلى وتجنب خسارته كاملاً (200 ريال/شهر) لصالح منافس |
| خصم على الباقة الحالية (مثلاً 20%) | توفير 40 ريال/شهر مع بقاء السعة | انخفاض الإيراد 40 ريال/شهر؛ مناسب إن كان العميل يقدّر السعة الاحتياطية |
| عرض مخصّص حسب السياسة | حسب العرض | حسب العرض |

**القرار يعتمد على:** خطر المغادرة، قيمة العميل على المدى الطويل، سياسة الشركة، ووجود عروض منافسة أنسب. يجب على النظام **شرح المفاضلة** للموظف.

### 10.2 سيناريو توضيحي B — عميل باقته أقل من احتياجه (افتراضي)

| البند | القيمة |
|---|---|
| الباقة الحالية | 150 GB |
| السعر الشهري | 300 ريال |
| الاستهلاك الشهري المتوقع | 180 GB (`fitRatio = 1.2` ← الشريحة A) |
| العجز المتوقع | 30 GB |

الخيارات الممكنة: الترقية لباقة مناسبة · منح 30 GB إضافية · إضافة بيانات مخصّصة · ميزة ترويجية مع الإبقاء على الاشتراك الحالي.
يجب أن يقارن المحرّك تكلفة كل خيار على الشركة (التكلفة الحدّية للبيانات، أثر الإيراد) مقابل فائدته للعميل واحتمال الاحتفاظ.

> **تنبيه:** هذه الأرقام **أمثلة افتراضية للتوضيح فقط** وليست أسعاراً حقيقية لأي مزوّد.

### 10.3 التخصيص الذكي للبيانات (Intelligent Data Allocation) — 🔬 يحتاج تحققاً

فكرة استكشافية: الاستفادة من فائض السعة لدى شريحة لتقديم مزايا لشريحة أخرى. **ضوابط إلزامية:**

- البيانات غير المستخدمة **ليست أصولاً مادية** تُنقل تلقائياً بين العملاء.
- **لا يجوز** إزالة أو إعادة توزيع السعة التعاقدية لأي عميل دون تفويض.
- أي بيانات إضافية أو آلية سعة مشتركة يجب أن تدعمها أنظمة الفوترة لدى المشغّل وسياسات الشركة وموافقة العميل حيث يلزم.
- الخصومات المخصّصة والمزايا الإضافية **بدائل** مشروعة للاحتفاظ.
- يجب تقييم سعة الشبكة، التكلفة الحدّية، تغيرات الإيراد، وقيمة الاحتفاظ المتوقعة.

آلية التحسين الدقيقة ❓ **مفتوحة للنقاش والتحقق من الفريق**.

### 10.4 منطق التحسين المقترح (🟡 مفاهيمي)

لكل عميل: نولّد مجموعة إجراءات مرشّحة صالحة (حسب الأهلية والسياسة)، ونقيّم كلاً منها على:

```
score(action) = w1·customerBenefit + w2·retentionValueDelta − w3·offerCost + w4·revenueDelta − w5·policyRisk
```

الأوزان والقيود ❓ تُحدَّد مع الفريق، ويجب أن تكون قابلة للضبط من سياسات التوصية (Settings). المخرج هو أفضل إجراء + بديل واحد على الأقل + الشرح.

---

## 11. التنبيهات والإجراءات الاستباقية (Customer Alerts & Proactive Actions)

نظام تنبيهات يحدد الحالات التي تحتاج انتباه الموظف. **كل تنبيه يجب أن يشرح سبب توليده** (الأدلة والقيم).

| `AlertType` | المثال |
|---|---|
| `data_depletion_risk` | يُتوقع نفاد البيانات قبل التجديد |
| `usage_spike` | ارتفاع غير متوقع في الاستهلاك |
| `overprovisioned` | الباقة تتجاوز الاحتياج بشكل كبير |
| `competitor_offer` | منافس يقدم باقة قد تكون أنسب |
| `repeated_addons` | العميل يشتري بيانات إضافية بشكل متكرر |
| `negative_feedback_price_fit` | الملاحظات تشير لعدم رضا عن السعر أو ملاءمة الباقة |
| `needs_change` | أنماط الاستخدام تشير لتغير الاحتياج |
| `offer_available` | يتوفر عرض مخصّص مناسب |
| `churn_risk` | مؤشر خطر انتقال (**مؤشر وليس تأكيداً**) |

> ⚠️ **قواعد:**
> - **لا يُقدَّم** وجود عرض منافس جذاب وحده كدليل على أن العميل سيغادر.
> - تنبيهات الانتقال (churn) **مؤشرات خطر** وليست نوايا مؤكدة للعميل، وتُعرض بصياغة احتمالية.

**أولوية التنبيه** (`AlertSeverity`): `high` · `medium` · `low`.
**حالة التنبيه** (`AlertStatus`): `open` · `in_review` · `actioned` · `dismissed` · `expired`.

---

## 12. الإشعارات المخصّصة (Personalized Notifications)

يدعم النظام:
- توصيات يراجعها الموظف قبل الإرسال.
- إشعارات مجدولة، إشعارات منتصف الدورة، إشعارات ما قبل التجديد.
- إشعارات تلقائية **فقط ضمن سياسات معتمدة من الشركة**.
- رسائل مخصّصة بالعربية والإنجليزية.
- عبر قنوات الشركة الحالية.

**القنوات** (`NotificationChannel`): `sms` · `email` · `app_push` · `crm`.

النظام **يقترح التوقيت الأنسب** بناءً على الاحتياج ودورة الفوترة (مثلاً: قبل النفاد المتوقع بـ 3–5 أيام، أو قبل التجديد بأسبوع) ❓ القيم الدقيقة للنقاش.

> ⚠️ **ضوابط:**
> - الإشعارات التلقائية تحترم تفضيلات العميل ومتطلبات الموافقة وسياسات الشركة وحدود التكرار (frequency caps).
> - **لا يتم تغيير أي باقة تلقائياً** دون تفويض العميل المطلوب.

**حالات الإشعار** (`NotificationStatus`):

| القيمة | المعنى |
|---|---|
| `pending` | بانتظار المراجعة |
| `approved` | اعتمدها موظف — جاهزة للإرسال (المرحلة 04) |
| `scheduled` | مجدول |
| `sent` | أُرسل |
| `delivered` | وصل (حيثما تتوفر المعلومة من القناة) |
| `accepted` | قبل العميل العرض |
| `rejected` | رفض العميل أو الموظف |
| `expired` | انتهت صلاحيته |
| `failed` | فشل التسليم (محاكاة) — قابلة لإعادة المحاولة مع تسجيل كل محاولة |

في MVP الهاكاثون: الإرسال **محاكاة** (simulation) فقط.

---

## 13. معمارية المعلومات المقترحة (Information Architecture) — 🟡

> مقترحة حتى يراجعها الفريق. التطبيق الحالي (V1) له بنية مختلفة — انظر القسم 22.

```mermaid
flowchart TB
  APP[TelSense — Admin / Employee workspace]
  APP --> OV[Overview]
  APP --> CU[Customers]
  CU --> C360[Customer 360°]
  APP --> SEG[Customer Segmentation]
  APP --> PIPE[AI Pipelines]
  APP --> MI[Market Intelligence]
  APP --> REC[Recommendations & Offers]
  APP --> AL[Alerts & Actions]
  APP --> REG[Regional Insights]
  APP --> REP[Reports & Business Impact]
  APP --> DS[Data Sources]
  APP --> SET[Settings]
```

### 13.1 Overview — اللوحة الرئيسية
إجمالي العملاء المحلَّلين · توزيع الشرائح · عدد من يحتاج ترقية / باقته مناسبة / فرصة تخفيض · مؤشرات خطر الانتقال · التوصيات المعلّقة · التنبيهات الاستباقية · توفير العملاء التقديري · الأثر التجاري التقديري · نظرة جغرافية · نشاط معالجة الذكاء الاصطناعي.

### 13.2 Customers — العملاء
قائمة قابلة للبحث · فلاتر (المنطقة، الباقة الحالية، الشريحة، مؤشرات الخطر) · حالة التحليل · الانتقال لملف العميل.

### 13.3 Customer 360° — ملف العميل الشامل
الملف الشخصي وسجل الاشتراك · المزوّد السابق (إن عُرف) · الباقة الحالية والسعر · دورة الفوترة وتاريخ التجديد · الاستهلاك والرصيد المتبقي · تاريخ النفاد المتوقع · استهلاك نهاية الدورة المتوقع · استهلاك الدورة القادمة المتوقع · رسوم بيانية تاريخية · الاستهلاك حسب التطبيق/الفئة · التغيرات المفاجئة · الشكاوى والاقتراحات ذات الصلة · تصنيف ملاءمة الباقة · مقارنات السوق · التوصيات المخصّصة وشرحها · سجل التنبيهات والإشعارات.

### 13.4 Customer Segmentation — التقسيم
الشرائح الأربع (A، B، C، بيانات غير كافية) · توزيع الشرائح · اتجاهاتها عبر الزمن · فلاتر وقوائم العملاء لكل شريحة.

### 13.5 AI Pipelines — مسارات الذكاء الاصطناعي
سير العمل ثلاثي المراحل · بيانات الإدخال · مخرجات كل مرحلة · حالة التحليل · سجل المعالجة · الأخطاء والبيانات الناقصة · معلومات النموذج · زمن المعالجة · استهلاك التوكنز والتكلفة حيثما توفرت · تقدّم تحليل العملاء.

### 13.6 Market Intelligence — ذكاء السوق
باقات المنافسين · العروض والحملات العامة · مقارنات السعر والسعة · الأهلية · تاريخ آخر تحديث · مراجع المصادر · تغيرات السوق.

### 13.7 Smart Recommendations — التوصيات الذكية
مساحة عمل واحدة بتبويبات: بانتظار المراجعة · جاهزة للإرسال · مجدولة · مُرسلة · مرفوضة · بلا إجراء · الكل · سجل التسليم. تفتح كل توصية مساحة مراجعة: توصية الذكاء الاصطناعي الأصلية (محفوظة) · الأدلة والاستهلاك · البدائل · تعديل الباقة والبيانات والسعر والخصم والمدة والمزايا والرسالة مع تحقق ومقارنة مالية فورية · اعتماد الأصل أو النسخة المعدّلة · رفض · بلا إجراء · معاينة رسالة المرحلة 04 وجدولتها وإرسالها بالمحاكاة. تُسمّى الأدوار صراحةً: أنشأها TelSense AI · المراجِع · المعتمِد · العميل المستلم.

### 13.8 Alerts & Actions — التنبيهات والإجراءات
تنبيهات الاحتياج · الاستخدام الشاذ · تنبيهات النفاد · مؤشرات خطر الانتقال · التدخل الموصى به · اعتماد الإشعارات وجدولتها · سجل الإجراءات.

### 13.9 Regional Insights — الرؤى الإقليمية
نحافظ على مفهوم **خريطة السعودية التفاعلية** مع تحديث غرضها لعرض: التوزيع الجغرافي للاحتياجات · من يحتاج ترقية حسب المنطقة · الباقات المناسبة · فرص التخفيض · اتجاهات الاستخدام · الحالات الشاذة الإقليمية · مؤشرات خطر الانتقال · فرص العروض الإقليمية.

- استخدام **نسب مئوية مُطبَّعة** (normalized) نسبةً لعدد العملاء المحلَّلين في كل منطقة.
- أوضاع عرض متعددة للخريطة ومفاتيح ألوان (legends) سهلة الوصول.
- ⚠️ **لا تُعرض** بيانات الاستخدام أو الشكاوى على أنها قياسات تغطية شبكية موثّقة.

### 13.10 Reports & Business Impact — التقارير والأثر التجاري
تقارير التقسيم · اتجاهات ملاءمة الباقات · معدلات قبول التوصيات · توفير العملاء · أداء التنبؤ · مؤشرات الاحتفاظ · الأثر التقديري على الإيراد · تكلفة العروض · تكلفة معالجة الذكاء الاصطناعي · فعالية التوصيات.
**يجب التمييز بوضوح بين النتائج المقيسة والنتائج التقديرية.**

### 13.11 Data Sources — مصادر البيانات
سجلات العملاء · الاستخدام · الفوترة · الملاحظات · الاستبيانات · عروض السوق · حالة الاستيراد والتكامل · مؤشرات جودة البيانات.

### 13.12 Settings — الإعدادات
إدارة المستخدمين · دورا Admin وEmployee · الصلاحيات · سياسات الإشعار · سياسات التوصية · العربية والإنجليزية · الوضع الفاتح والداكن.

---

## 14. مسارات المستخدم الأساسية (Core User Flows) — 🟡

المسارات مترابطة: البيانات (1) تغذي التحليل (2) الذي ينتج التقسيم (3) والتنبيهات (9) والتوصيات (5–8)، يراجعها الموظف في Customer 360° (4) ويعتمدها (10)، فتتحول لإشعارات (11)، وتُتابع نتائجها (13) وتنعكس على الخريطة والتقارير (12).

### 14.1 استيعاب بيانات العميل وتجهيزها

```mermaid
flowchart LR
  SRC[(Profiles / Usage / Billing / Feedback / Market)] --> IMP[Import or integration job]
  IMP --> VAL{Schema & quality checks}
  VAL -- invalid --> ERR[Data quality issue logged<br/>Data Sources page]
  VAL -- valid --> NORM[Normalize units, dates, regions]
  NORM --> TXT[Extract needs from free text]
  TXT --> MASK[Mask PII]
  MASK --> PROF[(Unified CustomerProfile)]
  PROF --> Q[Queue for analysis]
```
تُسجَّل مؤشرات جودة البيانات (الاكتمال، التناقضات) وتظهر في صفحة Data Sources.

### 14.2 تحليل العميل بالمراحل الثلاث

```mermaid
sequenceDiagram
  participant Q as Analysis queue
  participant S1 as Stage 01
  participant S2 as Stage 02
  participant S3 as Stage 03
  participant DB as Storage
  Q->>S1: PipelineRun(customerId)
  S1->>DB: CustomerProfile + dataQuality
  S1->>S2: unified profile
  alt insufficient data
    S2->>DB: segment = insufficient_data (stop, no offer)
  else enough data
    S2->>DB: UsageForecast + CustomerAnalysis + segment
    S2->>S3: analysis
    S3->>DB: Recommendation(s) + Alert(s)
  end
  DB-->>Q: run status, tokens, cost, duration
```

### 14.3 تقسيم العملاء

```mermaid
flowchart TD
  A[CustomerAnalysis] --> D{History ≥ 1 cycle<br/>and quality OK?}
  D -- no --> I[insufficient_data]
  D -- yes --> R{fitRatio ≥ 1.0 or<br/>depletion before renewal<br/>or repeated add-ons?}
  R -- yes --> UA[A · upgrade_required]
  R -- no --> L{fitRatio ≤ 0.5<br/>for 2+ cycles?}
  L -- yes --> DC[C · downgrade_opportunity]
  L -- no --> OB[B · optimal_plan]
```
الحدود مقترحة (القسم 9.2).

### 14.4 مراجعة ملف العميل Customer 360°

```mermaid
flowchart LR
  E[Employee] --> S[Search / filter Customers]
  S --> P[Open Customer 360°]
  P --> U[Usage, forecast, depletion date]
  P --> SEG[Segment + evidence]
  P --> M[Market comparison]
  P --> R[Recommendation + explanation]
  R --> ACT{Decision}
  ACT --> AP[Approve → flow 14.10]
  ACT --> MOD[Modify → flow 14.10]
  ACT --> REJ[Reject with reason]
```

### 14.5 توصية ترقية الباقة

```mermaid
flowchart LR
  A[Segment A] --> C[Candidate actions:<br/>upgrade · extra_data · addon · promotion]
  C --> E[Evaluate cost, revenue, benefit, eligibility]
  E --> B[Best action + alternative]
  B --> X[Explanation:<br/>predicted 180 GB vs 150 GB plan,<br/>depletion on day 24]
  X --> REV[Employee review]
```

### 14.6 توصية تخفيض الباقة

```mermaid
flowchart LR
  C[Segment C] --> O[Options:<br/>downgrade · discount_current_plan · keep]
  O --> T[Trade-off: customer saving vs revenue change<br/>vs retention value]
  T --> P{Within policy?}
  P -- yes --> REV[Employee review]
  P -- no --> ESC[Escalate to Admin]
```

### 14.7 خصم أو ميزة مخصّصة على الباقة الحالية

```mermaid
flowchart LR
  B[Segment B or retention signal] --> W{Signal present?<br/>tenure, feedback, competitor, renewal soon}
  W -- no --> NA[no_action]
  W -- yes --> BEN[discount · roaming_benefit · service_benefit · temporary_promotion]
  BEN --> COST[Offer cost vs retention value]
  COST --> REV[Employee review]
```

### 14.8 تقييم عرض منافس

```mermaid
flowchart LR
  MKT[(CompetitorOffer dataset<br/>source + lastUpdated)] --> MATCH[Match offers to customer need & region]
  MATCH --> CMP[Compare price/GB, allowance, benefits, eligibility]
  CMP --> BETTER{Competitor clearly better for this customer?}
  BETTER -- no --> NONE[Record comparison only]
  BETTER -- yes --> SIG[Raise competitor_offer alert<br/>risk indicator, not proof]
  SIG --> CM{Commercially justified to respond?}
  CM -- yes --> REC[competitive_match / discount recommendation]
  CM -- no --> LOG[Document reason]
```

### 14.9 توليد التنبيه الاستباقي

```mermaid
flowchart LR
  AN[Daily analysis refresh] --> RULES[Alert rules:<br/>depletion, spike, overprovisioned,<br/>add-ons, feedback, competitor]
  RULES --> DEDUP[De-duplicate & prioritise]
  DEDUP --> AL[Alert with reason + evidence]
  AL --> Q[Alerts & Actions queue]
  Q --> EMP[Employee acts → recommendation / notification / dismiss]
```

### 14.10 اعتماد الموظف للتوصية

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> approved: Employee approves (within policy)
  pending --> modified: Employee edits offer
  pending --> escalated: Exceeds employee limit
  escalated --> approved: Admin approves
  escalated --> rejected: Admin rejects
  pending --> rejected: Employee rejects (reason required)
  modified --> approved
  approved --> [*]: creates Notification
  pending --> expired: validity passed
```

### 14.11 جدولة الإشعار وإرساله

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> approved
  approved --> scheduled: suggested timing (mid-cycle / pre-renewal)
  scheduled --> sent: consent & frequency cap OK
  scheduled --> expired
  sent --> delivered: channel receipt (if available)
  delivered --> accepted
  delivered --> rejected
  sent --> expired
  approved --> sent: employee chooses "send now"
  sent --> failed: provider error (simulated)
  failed --> sent: retry (logged)
  accepted --> [*]: plan change only with customer authorization
```

### 14.12 التحليل الجغرافي للمدير

```mermaid
flowchart LR
  AD[Admin] --> MAP[Regional Insights map]
  MAP --> MODE{Mode}
  MODE --> M1[% upgrade required]
  MODE --> M2[% downgrade opportunity]
  MODE --> M3[Usage trend / anomalies]
  MODE --> M4[Churn risk indicators]
  MAP --> RG[Select region → normalized KPIs,<br/>top needs, offer opportunities]
  RG --> CL[Drill into customer list]
```

### 14.13 متابعة نتيجة التوصية

```mermaid
flowchart LR
  N[Notification outcome] --> O{accepted / rejected / expired}
  O --> UPD[Update Recommendation outcome]
  UPD --> NEXT[Next-cycle usage vs forecast]
  NEXT --> MET[Metrics: acceptance rate, savings,<br/>retention indicators, revenue delta]
  MET --> REP[Reports & Business Impact]
  MET --> TUNE[Policy & threshold tuning]
```

---

## 15. المعمارية التقنية المفاهيمية — 🟡

```mermaid
flowchart TB
  subgraph Sources
    CRM[(Customer records)]
    USG[(Usage / CDR aggregates)]
    BILL[(Billing)]
    FB[(Feedback & surveys)]
    MKT[(Public market offers)]
  end
  Sources --> ETL[Data Ingestion & ETL]
  ETL --> STORE[(Customer Data Storage)]
  STORE --> ENGINE[AI Analysis Engine]
  ENGINE --> FC[Usage Forecasting]
  ENGINE --> SEGM[Customer Segmentation]
  MKT --> MI[Market Intelligence]
  FC & SEGM & MI --> OPT[Recommendation & Offer Optimization Engine]
  OPT --> NOTIF[Notification Service]
  STORE & OPT & NOTIF --> API[Backend APIs]
  API --> FE[React Frontend]
  STORE --> RPT[Reporting & Analytics]
  RPT --> API
```

| المكوّن | الحالة |
|---|---|
| React Frontend | ✅ موجود (V1) — يحتاج إعادة بناء الشاشات لـ V2 |
| Backend APIs | ❓ إطار العمل غير محدد |
| Customer Data Storage | ❓ قاعدة البيانات غير محددة |
| AI Analysis Engine | ❓ النموذج والمزوّد غير محددين (المقترح: نموذج رئيسي واحد) |
| Notification Service | 🟡 محاكاة في MVP |
| Market Intelligence | 🟡 مجموعة بيانات مهيكلة (structured dataset) في MVP |

---

## 16. النماذج المفاهيمية وعقود البيانات (Conceptual Data Models & Proposed Contracts) — 🟡

> **كل ما في هذا القسم مقترح** وينتظر اعتماد فريق AI & Backend. لا توجد endpoints معتمدة. عقد V1 الموجود في `docs/API_CONTRACT.md` تاريخي ويخص التطبيق الحالي.

### 16.1 اصطلاحات عامة

| البند | القاعدة المقترحة |
|---|---|
| المعرّفات | نصوص ببادئة: `CUS-000123`, `PLN-…`, `SUB-…`, `REC-…`, `ALR-…`, `NTF-…`, `RUN-…`, `OFR-…` |
| الطوابع الزمنية | ISO 8601 بتوقيت UTC، مثل `"2026-12-07T09:30:00Z"`؛ التواريخ فقط `"2026-12-20"` |
| المال | `amountSar` رقم عشري بالريال السعودي (SAR) |
| البيانات | `…Gb` بالجيجابايت (عشري)؛ المكالمات `…Minutes`؛ الرسائل `…Count` |
| النسب | `0..1` للاحتمالات والثقة؛ `…Pct` لنسب العرض 0–100 |
| النصوص ثنائية اللغة | `{ "ar": "…", "en": "…" }` (`L10n`) |
| القيم الفارغة | `null` صراحةً للحقول الاختيارية؛ الحقول المسموح فراغها موسومة `?` |
| بيانات اصطناعية | `"isSynthetic": true` على كل سجل اصطناعي |

### 16.2 التعدادات (Enumerations)

| الاسم | القيم |
|---|---|
| `RegionId` | riyadh · makkah · madinah · eastern · qassim · asir · tabuk · hail · northern · jazan · najran · bahah · jawf |
| `SegmentCode` | upgrade_required · optimal_plan · downgrade_opportunity · insufficient_data |
| `RecommendationType` | upgrade_plan · downgrade_plan · keep_plan · discount_current_plan · temporary_promotion · extra_data · personalized_addon · roaming_benefit · service_benefit · competitive_match · no_action |
| `RecommendationStatus` | pending · approved · modified · escalated · rejected · expired |
| `RecommendationOutcome` | none · accepted · rejected · expired |
| `AlertType` | data_depletion_risk · usage_spike · overprovisioned · competitor_offer · repeated_addons · negative_feedback_price_fit · needs_change · offer_available · churn_risk |
| `AlertSeverity` | high · medium · low |
| `AlertStatus` | open · in_review · actioned · dismissed · expired |
| `NotificationChannel` | sms · email · app_push · crm |
| `NotificationStatus` | pending · approved · scheduled · sent · delivered · accepted · rejected · expired |
| `NotificationTrigger` | employee_reviewed · scheduled · mid_cycle · pre_renewal · automatic_policy |
| `FeedbackType` | complaint · suggestion · survey · call_transcript · general |
| `Provider` | stc · mobily · zain · mvno_other · self |
| `StageId` | s1_preparation · s2_needs_analysis · s3_offer_optimization |
| `RunStatus` | queued · running · success · failed · skipped |
| `UserRole` | admin · employee |
| `AppCategory` | social · video_streaming · gaming · music · messaging · browsing · other |

### 16.3 الكيانات (Entities)

| الكيان | الحقول الرئيسية (النوع) |
|---|---|
| **Customer** | `id` string · `regionId` RegionId · `city` string · `tenureMonths` int · `currentProvider` Provider · `previousProvider?` Provider · `portedIn?` boolean · `preferredLanguage` "ar"\|"en" · `consent` { sms, email, app_push: boolean } · `isSynthetic` boolean · `createdAt` timestamp |
| **CustomerProfile** | `customerId` · `declaredNeeds` string[] · `preferredServices` string[] · `onboardingSurvey?` object · `planHistory` {planId, from, to}[] · `dataQuality` { completenessPct, issues: string[] } · `updatedAt` |
| **CustomerUsage** | `customerId` · `date` date · `dataGb` number · `voiceMinutes` int · `smsCount` int · `roamingDataGb` number · `peakHour?` int(0–23) |
| **ApplicationUsage** 🔬 | `customerId` · `periodStart` date · `periodEnd` date · `category` AppCategory · `appName?` string · `dataGb` number · `source` "network_classification"\|"synthetic" |
| **Subscription** | `id` · `customerId` · `planId` · `startDate` date · `cycleStartDay` int(1–28) · `renewalDate` date · `status` "active"\|"suspended"\|"ended" |
| **TelecomPlan** | `id` · `provider` Provider · `name` L10n · `monthlyPriceSar` number · `dataAllowanceGb` number\|null(unlimited) · `voiceMinutes?` · `benefits` L10n[] · `isInternal` boolean · `validFrom` · `validTo?` |
| **BillingRecord** | `id` · `customerId` · `cycleStart` date · `cycleEnd` date · `planChargeSar` · `addonChargeSar` · `addons` {name, dataGb, priceSar, purchasedAt}[] · `totalSar` |
| **CustomerFeedback** | `id` · `customerId` · `type` FeedbackType · `text` string (masked) · `receivedAt` · `extracted` { needs: string[], sentiment: "negative"\|"neutral"\|"positive", topics: string[] } |
| **CompetitorOffer** | `id` · `provider` Provider · `planName` string · `monthlyPriceSar` · `dataAllowanceGb` · `benefits` string[] · `eligibility` string · `validUntil?` date · `sourceUrl` string · `lastVerifiedAt` timestamp |
| **UsageForecast** | `customerId` · `cycleStart` · `cycleEnd` · `usedToDateGb` · `dailyRateGb` · `predictedCycleUsageGb` · `predictedNextCycleUsageGb` · `depletionDate?` date · `method` string · `confidence?` 0..1 |
| **CustomerSegment** | `customerId` · `segment` SegmentCode · `fitRatio?` number · `assignedAt` · `reasons` L10n[] |
| **CustomerAnalysis** | `id` · `customerId` · `runId` · `segment` · `forecast` UsageForecast · `detectedChanges` {type, magnitudePct, since}[] · `planSuitability` {fitRatio, assessment: L10n} · `churnIndicators` {signal, evidence}[] · `evidence` L10n[] · `explanation` L10n · `confidence?` · `createdAt` |
| **Recommendation** | `id` · `customerId` · `analysisId` · `type` RecommendationType · `offerId?` · `alternatives` {type, offerId?, summary: L10n}[] · `reasons` L10n[] · `estimatedCustomerBenefit` {monthlySavingSar?, extraDataGb?, description: L10n} · `estimatedBusinessImpact` {monthlyRevenueDeltaSar, offerCostSar, retentionValueNote: L10n, isEstimate: true} · `recommendedTiming` {action: NotificationTrigger, sendAt?: timestamp} · `status` RecommendationStatus · `outcome` RecommendationOutcome · `decidedBy?` · `decidedAt?` · `createdAt` |
| **PersonalizedOffer** | `id` · `customerId` · `basePlanId?` · `targetPlanId?` · `discountPct?` · `extraDataGb?` · `benefit?` L10n · `priceSar?` · `validUntil` date · `requiresCustomerConsent` boolean |
| **Alert** | `id` · `customerId` · `type` AlertType · `severity` · `reason` L10n · `evidence` {metric, value, unit}[] · `status` AlertStatus · `createdAt` · `recommendationId?` |
| **Notification** | `id` · `customerId` · `recommendationId?` · `channel` · `trigger` · `language` · `message` string · `status` NotificationStatus · `scheduledFor?` · `sentAt?` · `deliveredAt?` · `respondedAt?` · `isSimulated` boolean |
| **PipelineRun** | `id` · `customerId` · `status` RunStatus · `stages` PipelineStage[] · `startedAt` · `finishedAt?` · `totalTokens?` · `totalCostUsd?` |
| **PipelineStage** | `stage` StageId · `status` RunStatus · `model?` string · `tokensIn?` · `tokensOut?` · `costUsd?` · `durationMs` · `error?` string · `skipReason?` string |
| **Region** | `id` RegionId · `name` L10n · `analyzedCustomers` int · `segmentPct` {upgrade_required, optimal_plan, downgrade_opportunity, insufficient_data} |
| **User** | `id` · `name` · `email` · `role` UserRole · `departmentId` · `approvalLimitSar?` number · `active` boolean |
| **Department** | `id` · `name` L10n |

### 16.4 مثال — مدخل ومخرج Stage 01

**المدخل (مجمّع خام):**
```json
{
  "customerId": "CUS-000123",
  "profile": { "region": "Riyadh", "city": "Riyadh", "tenureMonths": 26, "previousProvider": null },
  "usage": [
    { "date": "2026-11-21", "dataMb": 5120, "voiceMin": 34, "sms": 2 },
    { "date": "2026-11-22", "dataMb": 6400, "voiceMin": 12, "sms": 0 }
  ],
  "billing": { "planCode": "PLN-150", "cycleStartDay": 21, "addons": [{ "name": "10GB", "date": "2026-11-15", "priceSar": 30 }] },
  "feedback": [{ "type": "complaint", "text": "الباقة تخلص قبل نهاية الشهر وأضطر أشتري إضافات", "at": "2026-11-28T18:05:00Z" }]
}
```

**المخرج (ملف موحّد):**
```json
{
  "customerId": "CUS-000123",
  "regionId": "riyadh",
  "city": "Riyadh",
  "tenureMonths": 26,
  "subscription": { "planId": "PLN-150", "dataAllowanceGb": 150, "monthlyPriceSar": 300, "cycleStart": "2026-11-21", "renewalDate": "2026-12-21" },
  "usageDaily": [
    { "date": "2026-11-21", "dataGb": 5.0, "voiceMinutes": 34, "smsCount": 2 },
    { "date": "2026-11-22", "dataGb": 6.25, "voiceMinutes": 12, "smsCount": 0 }
  ],
  "addonsLast90d": 2,
  "feedbackSignals": [{ "type": "complaint", "needs": ["more_data"], "sentiment": "negative", "topics": ["allowance", "addons"] }],
  "dataQuality": { "completenessPct": 96, "issues": ["application_usage_unavailable"] },
  "isSynthetic": true
}
```

### 16.5 مثال — مخرج Stage 02

```json
{
  "id": "ANL-55021",
  "customerId": "CUS-000123",
  "runId": "RUN-90012",
  "segment": "upgrade_required",
  "forecast": {
    "usedToDateGb": 97.5,
    "dailyRateGb": 6.0,
    "predictedCycleUsageGb": 180.0,
    "predictedNextCycleUsageGb": 176.0,
    "depletionDate": "2026-12-14",
    "method": "weighted_daily_rate_v0",
    "confidence": 0.78
  },
  "detectedChanges": [{ "type": "usage_increase", "magnitudePct": 22, "since": "2026-11-01" }],
  "planSuitability": { "fitRatio": 1.2, "assessment": { "ar": "الاستهلاك المتوقع يتجاوز سعة الباقة بنحو 30 GB", "en": "Predicted usage exceeds the allowance by about 30 GB" } },
  "churnIndicators": [],
  "evidence": [
    { "ar": "شراء إضافات بيانات مرتين خلال 90 يوماً", "en": "Bought data add-ons twice in 90 days" },
    { "ar": "شكوى عن نفاد الباقة", "en": "Complaint about running out of data" }
  ],
  "explanation": { "ar": "يُتوقع نفاد البيانات قبل التجديد بسبعة أيام", "en": "Data is expected to run out 7 days before renewal" },
  "createdAt": "2026-12-07T09:30:00Z"
}
```

### 16.6 مثال — مخرج Stage 03

```json
{
  "id": "REC-30077",
  "customerId": "CUS-000123",
  "analysisId": "ANL-55021",
  "type": "personalized_addon",
  "offerId": "OFR-8812",
  "alternatives": [
    { "type": "upgrade_plan", "offerId": "OFR-8813", "summary": { "ar": "ترقية إلى باقة 200 GB", "en": "Upgrade to 200 GB plan" } }
  ],
  "reasons": [
    { "ar": "العجز المتوقع 30 GB فقط، والإضافة أوفر للعميل من الترقية", "en": "Expected shortfall is only 30 GB; an add-on is cheaper than upgrading" }
  ],
  "estimatedCustomerBenefit": { "monthlySavingSar": 30, "extraDataGb": 30, "description": { "ar": "يتجنب شراء إضافتين بسعر أعلى", "en": "Avoids buying two higher-priced add-ons" } },
  "estimatedBusinessImpact": { "monthlyRevenueDeltaSar": 30, "offerCostSar": 6, "retentionValueNote": { "ar": "يقلل خطر عدم الرضا المرتبط بالنفاد", "en": "Reduces dissatisfaction risk from depletion" }, "isEstimate": true },
  "recommendedTiming": { "action": "mid_cycle", "sendAt": "2026-12-10T08:00:00Z" },
  "notificationDraft": {
    "ar": "استهلاكك هذا الشهر أعلى من المعتاد. أضف 30 GB بسعر خاص 30 ريال حتى تاريخ التجديد.",
    "en": "Your usage is higher than usual this month. Add 30 GB for a special price of 30 SAR until renewal."
  },
  "status": "pending",
  "outcome": "none",
  "createdAt": "2026-12-07T09:30:04Z"
}
```

### 16.7 أمثلة كيانات إضافية

```json
{
  "competitorOffer": {
    "id": "OFR-C-0042", "provider": "mvno_other", "planName": "Example 120GB", "monthlyPriceSar": 199,
    "dataAllowanceGb": 120, "benefits": ["free social apps"], "eligibility": "new customers only",
    "validUntil": "2026-12-31", "sourceUrl": "https://example.com/offer", "lastVerifiedAt": "2026-12-05T12:00:00Z",
    "isSynthetic": true
  },
  "alert": {
    "id": "ALR-7710", "customerId": "CUS-000123", "type": "data_depletion_risk", "severity": "high",
    "reason": { "ar": "يُتوقع نفاد البيانات في 14 ديسمبر قبل التجديد في 21 ديسمبر", "en": "Data expected to run out on 14 Dec, before renewal on 21 Dec" },
    "evidence": [{ "metric": "dailyRate", "value": 6.0, "unit": "GB/day" }, { "metric": "remaining", "value": 52.5, "unit": "GB" }],
    "status": "open", "createdAt": "2026-12-07T09:30:04Z", "recommendationId": "REC-30077"
  },
  "notification": {
    "id": "NTF-4402", "customerId": "CUS-000123", "recommendationId": "REC-30077", "channel": "sms",
    "trigger": "mid_cycle", "language": "ar", "message": "…", "status": "scheduled",
    "scheduledFor": "2026-12-10T08:00:00Z", "sentAt": null, "deliveredAt": null, "respondedAt": null, "isSimulated": true
  },
  "pipelineRun": {
    "id": "RUN-90012", "customerId": "CUS-000123", "status": "success",
    "stages": [
      { "stage": "s1_preparation", "status": "success", "model": null, "durationMs": 140 },
      { "stage": "s2_needs_analysis", "status": "success", "model": "<to be decided>", "tokensIn": 1800, "tokensOut": 350, "costUsd": null, "durationMs": 2100 },
      { "stage": "s3_offer_optimization", "status": "success", "model": "<to be decided>", "tokensIn": 2600, "tokensOut": 520, "costUsd": null, "durationMs": 2900 }
    ],
    "startedAt": "2026-12-07T09:29:58Z", "finishedAt": "2026-12-07T09:30:04Z"
  }
}
```
(ملاحظة: `sourceUrl` و`planName` في المثال وهمية للتوضيح.)

---

## 17. منطق الأعمال والتقييم (Business Logic & Evaluation)

### 17.1 مبادئ
- المحرّك يوازن **فائدة العميل والأثر التجاري معاً**.
- **لا نفترض** أن الخصومات أو الترقيات أو البيانات الإضافية تزيد الربحية دائماً؛ كل إجراء له تكلفة وأثر على الإيراد.
- التمييز الصريح بين: **حساب افتراضي** (مثال توضيحي) · **أثر تقديري** (من نموذج/افتراضات) · **نتيجة مقيسة تجريبياً** (من بيانات فعلية بعد التطبيق).

### 17.2 مؤشرات التقييم المقترحة

| المؤشر | الطريقة المقترحة |
|---|---|
| دقة التنبؤ بالاستخدام | MAE / MAPE بين المتوقع والفعلي لنهاية الدورة |
| دقة التقسيم | مقارنة مع تسميات مرجعية (اصطناعية أو يراجعها خبير) |
| ملاءمة التوصية | تقييم الموظفين/الخبراء + معدل التعديل والرفض |
| معدل قبول العروض | accepted / sent |
| توفير العملاء | مجموع التوفير الشهري للتوصيات المقبولة |
| رضا العملاء | استبيان أو مؤشر بديل (proxy) |
| الأثر على الإيراد | فرق الإيراد قبل/بعد مقابل مجموعة مقارنة إن أمكن |
| قيمة الاحتفاظ المتوقعة | تقديري — موسوم بوضوح |
| تكلفة تحليل العميل الواحد | (حوسبة + توكنز) / عدد العملاء |
| زمن المعالجة | p50 / p95 لكل مرحلة |
| استهلاك التوكنز | لكل مرحلة ولكل عميل |
| اكتمال البيانات | completenessPct متوسط |

---

## 18. نطاق MVP والقيود

### 18.1 MVP الأساسي (Essential)
- مساحتا عمل Admin وEmployee.
- استيعاب بيانات العملاء باستخدام بيانات مهيكلة أو **اصطناعية موسومة**.
- ملفات Customer 360°.
- تحليل الاستخدام والتنبؤ.
- المعالجة ثلاثية المراحل.
- تقسيم العملاء.
- توصيات الباقات والعروض المخصّصة.
- التنبيهات الاستباقية.
- مقارنة عروض السوق من مجموعة بيانات مهيكلة.
- محاكاة الإشعارات.
- اللوحة والتحليلات الجغرافية.
- تقارير أساسية.

### 18.2 يحتاج تحققاً تقنياً 🔬
الاستهلاك حسب التطبيق · سجل المزوّد السابق · الاستيعاب اللحظي لعروض المنافسين · التنبؤ الموثوق بالمغادرة · الإرسال التلقائي الفعلي للإشعارات · التكاملات الحية مع أنظمة الاتصالات · التخصيص الذكي للبيانات · التحسين التجاري للعروض · الوصول إلى سجلات عملاء حقيقية.

### 18.3 خارج النطاق ⛔
منصة مستقلة لإدارة تذاكر خدمة العملاء · إدارة مهام حل الشكاوى كمسار أساسي · بوابة عملاء مستقلة · إدارة برنامج ولاء مستقل · استبدال نظام الفوترة بالكامل · أي مراقبة غير موثّقة للعملاء أو وصول لمحتوى التطبيقات الخاص.

---

## 19. الخصوصية والأمان (Privacy & Security)

1. **تقليل البيانات:** نجمع ونعالج فقط ما يلزم لتحليل الاحتياج.
2. **الامتثال:** الالتزام بالأنظمة السعودية ذات الصلة (مثل نظام حماية البيانات الشخصية PDPL) وتنظيمات هيئة الاتصالات والفضاء والتقنية — ❓ مراجعة قانونية مطلوبة قبل أي استخدام لبيانات حقيقية.
3. **الإخفاء:** إخفاء أو ترميز المعرّفات الشخصية (أرقام الهاتف، الأسماء) قبل إرسال أي بيانات إلى نماذج الذكاء الاصطناعي؛ نصوص الملاحظات تُنقّى من البيانات الشخصية.
4. **لا محتوى خاص:** لا وصول لمحتوى التطبيقات أو الرسائل؛ الاستهلاك حسب التطبيق (إن وُجد) يكون أحجاماً مجمّعة حسب الفئة فقط.
5. **الموافقة والتفضيلات:** احترام موافقة العميل على قنوات التواصل وحدود التكرار.
6. **لا تغيير تلقائي للباقات** دون تفويض العميل.
7. **التحكم بالوصول:** صلاحيات حسب الدور، وحدود اعتماد للموظفين، وسجل تدقيق (audit log) لكل اعتماد/رفض/إرسال.
8. **الأسرار:** لا مفاتيح أو كلمات مرور في المستودع؛ استخدام `.env` محلي و`.env.example` بقيم وهمية.
9. **البيانات الاصطناعية:** كل بيانات العرض في الهاكاثون اصطناعية وموسومة `isSynthetic`.
10. **عروض المنافسين:** من مصادر عامة موثّقة فقط، مع المصدر وتاريخ التحقق.
11. **الإنصاف:** مراجعة ألّا تؤدي التوصيات إلى معاملة غير عادلة لفئات أو مناطق معينة.

---

## 20. الفريق والمسؤوليات

**الفريق:** Knights

| العضو | الدور |
|---|---|
| **محمد بن سلطان القحطاني** (Mohammed Sultan Alqahtani) — **قائد الفريق** | AI & Backend Development |
| **فارس بن سلطان البقمي** (Fares Sultan Albogami) | AI & Backend Development |
| **عبدالله بن سالم العُمري** (Abdullah Salem Alomari) | AI & Backend Development |
| **الوليد بن فواز الشمري** (Alwaleed Fawaz Alshammari) | AI & Backend Development |
| **محمد بن مساعد الروقي** (Mohammed Musaed Alruqi) | UI/UX Design & Frontend Development |

**مسؤوليات محمد الروقي:** معمارية المعلومات · مسارات المستخدم · نظام التصميم · تصميم UI/UX · التطوير بـ React وTypeScript · ربط الواجهة بواجهات الـ backend · اختبار قابلية الاستخدام والواجهة.

> لا تُسند نماذج ذكاء اصطناعي محددة أو وحدات backend أو مسؤوليات تقنية فردية إضافية لبقية الأعضاء الأربعة **حتى يتفقوا على توزيع العمل**.

---

## 21. الهوية البصرية ونظام التصميم

**نطاق المنتج يتغير، والهوية البصرية لا تتغير.**

| العنصر | القيمة |
|---|---|
| الشعار | الشعار المعتمد في `frontend/public/brand/` — يُستخدم كما هو دون تعديل |
| Focus Purple | `#4C1571` |
| Midnight | `#060C36` |
| Soft Lilac | `#DAB9F1` |
| Signal Mint | `#A4E5CF` |
| الخطوط | IBM Plex Sans Arabic · IBM Plex Sans (و IBM Plex Mono للأرقام/الكود) |
| الاتجاه | العربية RTL والإنجليزية LTR |
| الأوضاع | فاتح وداكن |
| المصدر | `design-system/tokens.json` (المصدر الوحيد للحقيقة) · `design-system/tokens.css` (مولَّد) · [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) |

مكوّنات V1 الخاصة بالتذاكر والخطط والمهام (حالات التذاكر مثلاً) تبقى مرجعاً تاريخياً؛ ستُضاف مكوّنات V2 (شارات الشرائح، بطاقة التوصية، مخطط التنبؤ…) إلى نظام التصميم في مرحلة لاحقة بنفس الـ tokens.

---

## 22. حالة التنفيذ (Implementation Status)

### 22.1 الإصدار الأول V1 — موجود ومنشور (تاريخي)

- **الرابط:** https://telsense-prototype.vercel.app — **يمثّل التنفيذ السابق (V1)** حتى يُطوَّر V2.
- **المجلد:** `frontend/` (React 18 + TypeScript + Vite)، بيانات تجريبية محاكاة في المتصفح (localStorage)، بلا backend.
- **مفهوم V1:** «من صوت العميل إلى القرار» — تحويل **ملاحظات العملاء** (شكاوى/اقتراحات) عبر مسار ذكاء اصطناعي ثلاثي المراحل متدرّج التكلفة إلى خطط معالجة يعتمدها المدير ثم مهام للموظفين وتحديثات للعميل.
- **ما يمكن إعادة استخدامه في V2:** الهوية ونظام التصميم، هيكل التطبيق والتنقل، i18n (عربي/إنجليزي)، الأوضاع الفاتح/الداكن، خريطة السعودية التفاعلية، مكوّنات الرسوم البيانية، شاشة مسارات الذكاء الاصطناعي (مراحل، توكنز، تكلفة)، الجولة التعريفية، مفهوم الاعتماد البشري.
- **ما سيتغير:** بوابة العميل (خارج نطاق V2)، التذاكر وخطط المعالجة والمهام كمسار أساسي، معنى المراحل الثلاث، بيانات العرض.

### 22.2 الإصدار الثاني V2 — هذه الوثيقة

| المجال | الحالة |
|---|---|
| نطاق المنتج والتوثيق | 🟡 مسودة للمراجعة (هذه الوثيقة) |
| واجهات V2 | لم تبدأ — مرحلة لاحقة بعد مراجعة الفريق |
| Backend | لم يبدأ — ❓ القرارات التقنية معلّقة |
| AI pipeline | لم يبدأ — ❓ النموذج والإطار معلّقان |
| بيانات اصطناعية لـ V2 | لم تُنشأ بعد |

---

## 23. القرارات المعلّقة والأسئلة المفتوحة (Pending Decisions)

### 23.1 تقنية ❓
1. إطار عمل الـ backend ولغة البرمجة.
2. قاعدة البيانات واستضافتها (مجانية فقط).
3. النموذج الرئيسي ومزوّده وطريقة الاستضافة (API أم مفتوح المصدر) — وهل يُستخدم نموذج واحد فعلاً لكل المراحل.
4. أسلوب التنبؤ (حتمي، إحصائي، تعلم آلي) وحدود التقسيم والتنبيه.
5. شكل الـ API النهائي (REST/GraphQL، الـ endpoints، المصادقة).
6. تشغيل المسار: دفعات يومية (batch) أم عند الطلب أم كلاهما؛ تحديث حي للواجهة (polling/SSE).
7. توليد البيانات الاصطناعية: الحجم، التوزيعات، المناطق، السيناريوهات.
8. مصدر بيانات عروض المنافسين وطريقة تحديثها والتحقق منها.

### 23.2 تجارية ومنتج ❓
1. أوزان دالة التحسين وقيودها (رضا العميل مقابل الربحية).
2. حدود صلاحيات الموظف (نسبة الخصم/القيمة) وقواعد التصعيد.
3. سياسات الإشعار: الأوقات، حدود التكرار، متى يُسمح بالإرسال التلقائي.
4. كيف نعرض ونقيس «قيمة الاحتفاظ» دون ادعاءات غير مثبتة.
5. هل يُدعم «التخصيص الذكي للبيانات» في MVP أم يبقى مفهوماً مستقبلياً.
6. أوضاع الخريطة الإقليمية النهائية ومؤشراتها.
7. توزيع العمل بين أعضاء فريق AI & Backend.
8. هل يُبقى V1 منشوراً على نفس الرابط أثناء تطوير V2 أم يُنقل لرابط آخر.


### 23.3 نموذج العمل المقترح (مقترح — ليست اتفاقيات موقّعة)

يبقى متسقاً بين العرض التقديمي وإجابات الأسئلة وهذه الوثيقة. لا شيء مما يلي اتفاق مع أي مشغّل.

- **النموذج:** برمجيات كخدمة للشركات (B2B SaaS).
- **المشتري:** مشغّلو الاتصالات (stc، موبايلي، زين).
- **صاحب القرار:** إدارة قيمة العميل (CVM).
- **المستخدمون اليوميون:** فرق الاحتفاظ بالعملاء.
- **التموضع:** TelSense طبقة ذكاء تكمّل أنظمة CVM القائمة ولا تستبدلها.
- **الخطوات التجارية:**
  1. تجربة مدفوعة لمدة 3 أشهر، يُقاس أثرها مقارنةً بمجموعة مقارنة.
  2. ترخيص سنوي يُسعَّر حسب عدد المشتركين المحلَّلين.
  3. رسوم ربط لمرة واحدة. الاستضافة داخل المملكة نهج مقترح وغير منفّذ.
- **مسار التوسع:**
  - stc أولاً، ثم موبايلي وزين.
  - ثم أسواق الخليج عبر مجموعات المشغّلين الإقليمية؛ مثلاً تملك مجموعة stc نسبة 51.84% من stc الكويت و100% من stc البحرين (التقرير السنوي لـ stc 2025، صفحة الشركات التابعة).
- **خارج النطاق:** لا أسعار ولا توقعات إيرادات ولا تكاليف ولا أرقام أرباح ضمن هذا النموذج.
- **سياق سوقي موثّق:** في الربع الرابع 2025 كان لدى stc نحو 30.0 مليون مشترك جوال في المملكة:
  - 22.2 مليون مسبق الدفع (74%).
  - 6.5 مليون آجل الدفع.
  - 1.3 مليون اتصال آلي (M2M).

  المصدر: [البيان الصحفي لنتائج stc لنهاية 2025](https://www.stc.com/content/dam/groupsites/ar/pdf/Press-Release-YearEnd-2025-EN.pdf)، ص6 (غير مدققة). لا ندّعي أن عملاء الدفع المسبق أكثر مغادرة.

---

## 24. سجل الإصدارات (Version History)

| الإصدار | التاريخ | التغيير |
|---|---|---|
| 1.0 (V1) | 2026-12-06 | التطبيق الأول: تحليل ملاحظات العملاء ← خطط معالجة ← مهام؛ منشور على Vercel |
| 2.0.0-draft | 2026-12-07 | تحديث نطاق المنتج بعد نقاشات الموجّهين: التركيز على تحديات 1.1 و1.2، ذكاء احتياجات العملاء، التقسيم A/B/C، تحسين العروض، التنبيهات والإشعارات الاستباقية |
| 2.0.0-draft (rev. 1) | 2026-12-07 | أصبحت النسخة الإنجليزية هي المرجع المعتمد؛ حُفظت النسخة العربية باسم `TELSENSE_MASTER_CONTEXT_AR.md` بمحتوى متطابق |
| 2.0.0-draft (rev. 2) | 2026-12-08 | إضافة §23.3 نموذج العمل المقترح (مقترح — ليست اتفاقيات موقّعة) |

---

## 25. مسرد المصطلحات (Glossary)

| المصطلح | المعنى |
|---|---|
| Customer 360° | عرض شامل لكل بيانات العميل وتحليله وتوصياته في مكان واحد |
| fitRatio | الاستهلاك المتوقع للدورة ÷ سعة الباقة |
| Depletion date | التاريخ المتوقع لنفاد رصيد البيانات |
| Billing cycle | دورة الفوترة (عادة شهرية) بين تاريخين |
| Churn indicator | مؤشر احتمالي لخطر انتقال العميل — ليس تأكيداً |
| Overprovisioned / Underprovisioned | باقة أكبر / أصغر من احتياج العميل |
| Add-on | إضافة بيانات أو خدمة تُشترى فوق الباقة |
| MVNO | مشغّل شبكة افتراضية يستخدم شبكة مشغّل آخر |
| Synthetic data | بيانات مولَّدة للاختبار والعرض، ليست بيانات عملاء حقيقية |
| Human-in-the-loop | الإنسان يراجع ويعتمد قرارات الذكاء الاصطناعي |
