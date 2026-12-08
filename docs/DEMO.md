# TelSense: سيناريو العرض وقائمة الفحص قبل التحكيم

> للمقدّم فقط: وش نفتح، وش نضغط، وش نقول. النسخة الإنجليزية تحت.
> كل البيانات اصطناعية، والأرقام المالية تقديرية.

## الروابط

| | |
|---|---|
| الواجهة (اللي نعرضها) | https://telsense-prototype.vercel.app |
| رمز QR للجنة | `docs/demo/qr.png` (يفتح الرابط أعلاه) |
| حزمة الاستيراد المباشر | `docs/demo/live-pack.zip` (‏25 عميل، فيها صفّين غلط مقصودين) |
| لقطات الخطة البديلة | `docs/demo/screenshots/` |

**وش اللي يشتغل يوم التحكيم:** الواجهة المنشورة على Vercel، بمحرك محاكاة وبيانات اصطناعية (240 عميل)، وفوق فيه شارة "عرض تجريبي".
الباك إند والمراحل الثلاث الحقيقية موجودة ومختبرة في `develop`، لكنها **غير منشورة** للتحكيم: النشر (#11، #25) وربط الشاشات (#26) مؤجلة لما بعد التحكيم. ونقول هذا بوضوح إذا سُئلنا (شوف "أسئلة متوقعة").

## القصة في 3 دقائق (التحديان 1.1 و1.2)

ابدأ بدور **المدير** من شريط الأعلى، والتطبيق مفتوح على **نظرة عامة**.

| # | وش نفتح | وش نقول (الفكرة) |
|---|---|---|
| 1 | — | **المشكلة:** عملاء يدفعون على سعة ما يستخدمونها، وعملاء يخلص رصيدهم قبل التجديد ويشترون إضافات. الشركات تكتشف هذا بعد الشكوى أو بعد ما ينتقل العميل. |
| 2 | **نظرة عامة** | ‏240 عميل محلَّل، و"111 توصية بانتظار الاعتماد و36 عميل قد تنفد بياناتهم خلال أسبوع". كل توصية معها أدلتها، ولا يوصل أي إشعار للعميل قبل اعتماد الموظف. |
| 3 | **الرؤى الجغرافية** | الخريطة تعرض **احتياجات العملاء** حسب المنطقة، بنسب مطبّعة على عدد عملاء كل منطقة. **مو قياس لتغطية الشبكة** (مكتوب على الشاشة). |
| 4 | نظرة عامة ← **افتح ملف عميل نموذجي** (CUS-000123) | الشريحة A، الملاءمة 1.20. يُتوقع نفاد بياناته في **16 ديسمبر، قبل التجديد في 21 ديسمبر**، والتوقع يعتمد على استهلاكه الفعلي. التوصية معها **فائدة العميل** و**أثر الإيراد**، والاثنين معلَّمين "تقدير". افتح **البدائل (2)**: المحرك يقارن الترقية بإضافة بيانات بسعر خاص، ما يدفع للأغلى تلقائياً. |
| 5 | **معاينة الإشعار** ثم بدّل إلى دور **الموظف** ← **اعتماد** | رسالة نصية بالعربي أو الإنجليزي، وهي **محاكاة، ما تنرسل فعلياً**. الموظف يعتمد أو يعدّل أو يرفض، وما فيه تغيير باقة بدون موافقة العميل. |
| 6 | العملاء ← **CUS-155433** (عمر البلوي) | الشريحة C، يستخدم 28% من باقته. التوصية **خصم أو باقة أوفر**، يعني نخسر إيراد مقابل رضا العميل واحتمال بقائه. **ما نبيع الأغلى.** وفي **التوصيات والعروض** فيه توصيات "محالة للمدير" لأنها تتجاوز صلاحية الموظف. |
| 7 | العملاء ← **CUS-416760** (عبدالله الشهري) | عرض منافس مماثل، والتوصية مجاراة بخصم 5%. هذا **مؤشر خطر وليس دليل** إن العميل بيغادر. |
| 8 | **مراحل الذكاء الاصطناعي** | ثلاث مراحل: (01) تجهيز البيانات بقواعد وبدون نموذج لغوي، (02) التنبؤ والتصنيف، (03) مقارنة العروض والتوصية والتوقيت، ثم اعتماد بشري إلزامي. أرقام التوكنز على الشاشة **محاكاة**، والمحرك الحقيقي يشتغل بقواعد وقوالب بصفر توكنز. |
| 9 | — | **الخلاصة:** الباقة أو العرض المناسب، للعميل المناسب، في الوقت المناسب، مع شرح وقرار بشري. |

**إذا سألوا عن الاستيراد:** صيغة الملفات في `docs/DATA_IMPORT_FORMAT.md`. الحزمة `live-pack.zip` تنرفع على نقطة الاستيراد في الباك إند (`backend/app/api/imports.py`، يشتغل محلياً). المستورِد يقبل الـ 25 عميل، ويرفض صفّين من الاستهلاك مع سبب كل واحد: قيمة بيانات سالبة، ورقم عميل غير موجود.

## أسئلة متوقعة من اللجنة

- **البيانات حقيقية؟** لا، كلها اصطناعية وموسومة `isSynthetic`. أي مشغّل يقدر يربط بياناته بتصدير 8 ملفات CSV بالصيغة الموجودة في `docs/DATA_IMPORT_FORMAT.md`، وتمر بنفس مسار الاستيراد.
- **وين الباك إند والذكاء الاصطناعي؟** موجودين في `develop`: الباك إند (FastAPI) فيه نقاط الـ API للعملاء والتوصيات والإشعارات والتنبيهات والسوق والمراحل والاستيراد، والمراحل الثلاث مختبرة كاملة. شغّلنا 500 عميل اصطناعي عليها، وكل عميل طلع في شريحته المتوقعة. اللي باقي النشر وربط الشاشات.
- **ليش ما فيه نموذج لغوي في العرض؟** الحسابات (التنبؤ والتصنيف والتقييم) حتمية وقابلة للتدقيق، والشرح والرسائل من قوالب ثنائية اللغة. ربط نموذج لغوي جاهز بشكل اختياري (#55) ومعه بديل احتياطي، وما يغيّر الأرقام.
- **الخصوصية؟** إخفاء أرقام الجوال والأسماء قبل التخزين وقبل أي نموذج، وما نوصل لمحتوى التطبيقات (أحجام حسب الفئة فقط)، ومراجعة نظام حماية البيانات الشخصية مطلوبة قبل أي بيانات حقيقية.
- **الأرقام المالية دقيقة؟** كلها **تقديرية** وموسومة. النتائج المقيسة تجي بعد التطبيق الفعلي، وحدود السياسات وأوزانها **مقترحة**.
- **وش الخطوة الجاية؟** نشر الباك إند وربط الشاشات به، ثم نموذج لغوي اختياري للشرح، ثم قياس دقة التوقع (MAE/MAPE) على بيانات فعلية.

## قائمة الفحص قبل التحكيم بساعة

- [ ] افتح الرابط على **جوالين** (واحد بدور المدير والثاني بدور الموظف)، وعلى لابتوب المقدّم.
- [ ] اضغط **إعادة ضبط العرض** (الأيقونة الدائرية فوق) عشان تمسح أي اعتمادات من التجارب.
- [ ] جرّب القصة كاملة مرة وحدة، ووقّتها (الهدف 3 دقائق).
- [ ] تأكد من تبديل اللغة (EN) والوضع الداكن، ورجّعها للعربي.
- [ ] اطبع رمز QR (`docs/demo/qr.png`) أو جهّزه على شاشة.
- [ ] تأكد إن البطارية مشحونة وإن عندك نقطة اتصال احتياطية.
- [ ] افتح مجلد اللقطات على اللابتوب كخطة بديلة.

## الخطة البديلة

| المشكلة | البديل |
|---|---|
| الموقع ما يفتح أو الإنترنت ضعيف | اعرض اللقطات بالترتيب من `docs/demo/screenshots/` (‏01 إلى 07، نفس ترتيب القصة)، أو تسجيل الشاشة إذا سجّله الفريق (يُرفع خارج git ويُضاف رابطه هنا). |
| جوال اللجنة ما يفتح الرابط | استخدم لابتوب المقدّم. |
| سؤال عن الاستيراد المباشر | الواجهة المنشورة ما فيها رفع حقيقي، فاشرح الصيغة واعرض `live-pack.zip`، أو شغّل الباك إند محلياً (`uvicorn app.main:app --app-dir backend` ثم `/docs`). |

| اللقطة | الخطوة |
|---|---|
| `01-overview.jpg` | نظرة عامة |
| `02-regions.jpg` | الرؤى الجغرافية |
| `03-customer-360-CUS-000123.jpg` | ملف العميل 360° |
| `04-notification-preview.jpg` | معاينة الإشعار |
| `05-downgrade-CUS-155433.jpg` | فرصة باقة أوفر |
| `06-competitor-CUS-416760.jpg` | مجاراة عرض منافس |
| `07-ai-pipelines.jpg` | مراحل الذكاء الاصطناعي |

## ملاحظة للفريق قبل التحكيم

العميل النموذجي **CUS-000123** في الواجهة توصيته **ترقية لباقة 200 GB بـ 349 ريال**، والإضافة (‏50 GB بـ 45 ريال) تظهر كبديل بس. أما المحرك الحقيقي في `develop`، ومثال المرجع (§16.6)، فيوصيان بـ **إضافة 30 GB بدل الترقية الغالية**، وهذي أقوى رسالة عندنا ("ما نبيع الأغلى"). إذا تبي الواجهة تطابق المحرك، يتعدّل هذا العميل في بيانات المحاكاة في الواجهة. أو في العرض نوضّح إن المحرك يقارن الخيارين، ونعتمد على **CUS-155433** لرسالة "ما نبيع الأغلى".

## مين يعرض أي جزء

يعبّيها الفريق:

| الجزء | المقدّم |
|---|---|
| المشكلة والحل (1، 9) | |
| النظرة العامة والخريطة (2، 3) | |
| ملف العميل والاعتماد (4، 5) | |
| التخفيض والمنافس (6، 7) | |
| المراحل والأسئلة التقنية (8) | |

---

# TelSense: demo script and pre-judging checklist (English)

> For the presenter: what to open, click and say. All data is synthetic; money figures are estimates.

## Links

| | |
|---|---|
| Frontend (what we demo) | https://telsense-prototype.vercel.app |
| QR code for judges | `docs/demo/qr.png` (opens the link above) |
| Live import pack | `docs/demo/live-pack.zip` (25 customers, 2 intentionally bad rows) |
| Fallback screenshots | `docs/demo/screenshots/` |

**What runs on judging day:** the Vercel frontend with its simulated engine and synthetic data (240 customers, "demo" badge at the top). The real backend and three-stage engine are built and tested in `develop` but **not deployed** for judging (deploy #11/#25 and screen integration #26 are post-judging). Say so plainly if asked.

## The 3-minute story (Challenges 1.1 + 1.2)

Start as **Admin** (top bar) on **Overview**.

1. **Problem:** customers pay for capacity they don't use, others run out before renewal and keep buying add-ons; operators find out after a complaint or a switch.
2. **Overview:** 240 analysed; "111 recommendations awaiting approval and 36 customers may run out within a week". Every recommendation is explained; nothing reaches a customer without an employee's approval.
3. **Regional insights:** a map of customer **needs** per region, normalised by customers per region, **not network coverage** (stated on screen).
4. **Open sample customer** (CUS-000123): segment A, fit 1.20, data expected to run out **16 Dec, before the 21 Dec renewal**. Customer benefit and revenue impact are both marked "estimate". Open **Alternatives (2)**: the engine weighs the upgrade against a discounted add-on; it doesn't push the priciest option.
5. **Notification preview**, then switch to **Employee** → **Approve**: bilingual SMS, **simulated, never sent**. No plan change without customer consent.
6. **CUS-155433** (Omar Al-Balawi): segment C, uses 28 % of his plan → **discount / cheaper plan**: we give up revenue for satisfaction and retention, **not upselling**. On **Recommendations & Offers**, some items show "escalated to admin" (above the employee limit).
7. **CUS-416760**: similar competitor offer → 5 % match. A **risk indicator, not proof** the customer will leave.
8. **AI pipelines:** (01) rule-based preparation, no LLM; (02) forecast + segmentation; (03) offer comparison, recommendation, timing; then mandatory human approval. Token counts on screen are **simulated**; the real engine runs on rules/templates with 0 tokens.
9. **Close:** the right plan or offer, for the right customer, at the right time — explained, with a human decision.

**If asked about import:** format in `docs/DATA_IMPORT_FORMAT.md`; `live-pack.zip` goes to the backend import endpoint (`backend/app/api/imports.py`, runs locally): all 25 customers accepted, 2 usage rows rejected with reasons (negative data value, unknown customer id).

## Likely questions

- **Real data?** No: all synthetic and flagged `isSynthetic`. An operator plugs in by exporting 8 CSVs in `docs/DATA_IMPORT_FORMAT.md`; they go through the same import.
- **Where are the backend and the AI?** In `develop`: FastAPI endpoints for customers, recommendations, notifications, alerts, market, pipelines and import; the three stages are fully tested — 500 synthetic customers each land in their expected segment. Remaining: deploy and wire the screens.
- **Why no LLM in the demo?** Forecasting, segmentation and scoring are deterministic and auditable; explanations and messages come from bilingual templates. An optional LLM client with fallback exists (#55) and never changes the numbers.
- **Privacy?** Phone numbers and names masked before storage or any model; no app content (category volumes only); PDPL review required before real data.
- **Are the money figures real?** All **estimates**, labelled as such. Policy thresholds and weights are **proposed**.
- **What's next?** Deploy and integrate, optional LLM for explanations, measure forecast accuracy (MAE/MAPE) on real data.

## T-60 checklist

- [ ] Open the link on **two phones** (Admin + Employee) and the presenter's laptop.
- [ ] Press **Reset demo** (circular icon, top bar) to clear trial approvals.
- [ ] Run the story once and time it (target 3 min).
- [ ] Check EN switch and dark mode, then back to Arabic.
- [ ] Print or display the QR code.
- [ ] Battery charged, hotspot ready.
- [ ] Screenshots folder open on the laptop as a fallback.

## Fallback

| Problem | Fallback |
|---|---|
| Site down / weak internet | Show `docs/demo/screenshots/` 01→07 (same order as the story), or the team's screen recording (stored outside git; add its link here). |
| A judge's phone can't open it | Use the presenter's laptop. |
| Live import question | The deployed UI has no real upload: explain the format and show `live-pack.zip`, or run the backend locally (`uvicorn app.main:app --app-dir backend`, then `/docs`). |

## Note for the team before judging

In the UI, the sample customer **CUS-000123** is recommended a **200 GB upgrade for 349 SAR**, with the add-on (50 GB / 45 SAR) only as an alternative. The real engine in `develop` and the spec example (§16.6) recommend a **30 GB add-on instead of the expensive upgrade**, which is our strongest "we don't upsell" moment. Either update that customer in the frontend's mock data, or present it as "the engine compares both" and lean on **CUS-155433** for the no-upsell message.

## Who presents which part

To be filled in by the team (table above).
