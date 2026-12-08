# TelSense V2 — Final UX polish and Guided Tour

Frontend prototype only (simulated data). Branch `feat/final-demo-refinement`, based on `main` at `951f55e` (the last stable production state and the rollback reference).

## 1. What changed

| Area | Before | After |
|---|---|---|
| Analysis workflow page | Five nodes (sources, 01, 02, 03, employee approval, 04). Each node showed token counts, "LLM: TBD" and a sample JSON payload in a drawer | Four stage cards: 01 data collection & preparation, 02 customer needs analysis, 03 market analysis & smart recommendations, 04 review, approval & customer communication. A primary **Explore the analysis workflow** button runs the stages and opens a step panel (data used in the analysis · what the analysis found · why it matters). Run history and cost notes are in a collapsed **Technical details** section |
| Usage chart (Customer 360 → Usage & forecast) | One cumulative chart with a code-style method line, and a separate 30-day bar chart | Four summary figures (used, remaining, predicted cycle total with shortage/surplus, depletion date). A **Daily / Weekly / Cumulative vs plan** switch. Daily and weekly bars show actual usage solid and predicted usage dashed, with peaks, a today marker, the depletion marker, a shaded area from any sudden change, and tooltips you can reach with the mouse or the arrow keys. Bars are per day or per week, so they are never compared with the plan allowance; the cumulative view against the allowance is a separate chart |
| Recommendation review | Comparison table only | New **Comparison and impact** section: current plan and the recommendation side by side; customer impact (saving or extra cost, need covered); business impact (revenue change, offer cost, contribution impact at the proposed 60% margin, annual revenue at stake). Values update instantly while the employee edits, with the change shown against the original AI recommendation |
| Provider marks | Small coloured shape and name | Neutral monogram tile (stc / M / Z / MV) and name, in token colours, readable in light and dark. Official logos are trademarks with no licence to embed them, so no logo files were added |
| Quick demo | 8 steps, mostly passive | 10 steps, four of them interactive: switch the usage view, explore the workflow, modify the offer, approve, then impact, message, delivery status |
| Technical clutter | Tokens on Overview, Reports and the workflow page; analysis ID and model on Customer 360; recommendation ID in the review title; forecast method identifier | Removed. The Reports chart now shows analysis run time (simulated) |

## 2. The four stages

| # | Stage | Type | Data used in the analysis | What the analysis found |
|---|---|---|---|---|
| 01 | Data collection & preparation | Smart analysis | Customer profile, current subscription, usage history, billing, feedback and complaints | Unified profile, data completeness, personal data masked |
| 02 | Customer needs analysis | Smart analysis | Prepared data, billing cycle and allowance, previous cycles | Used vs predicted, shortage or surplus, depletion date, sudden changes, classification |
| 03 | Market analysis & smart recommendations | Smart analysis | Needs results, sample plan data, public competitor offers (pending verification) | Recommendation, alternatives compared, customer benefit, estimated business impact |
| 04 | Review, approval & customer communication | Operational (employee) | Proposed recommendation, contact consent, channel and language | Review → modify → approve → preview message → send or schedule → delivery status |

Safeguard kept: nothing reaches a customer before an employee approves. Sending is simulated.

## 3. Terminology

| Before | After (AR) | After (EN) |
|---|---|---|
| الثقة | درجة الثقة بالتوقع | Forecast confidence |
| كتالوج داخلي (اصطناعي) | بيانات باقات تجريبية | Sample plan data |
| غير مُتحقق | بانتظار التحقق | Pending verification |
| بيانات اصطناعية | بيانات تجريبية | Sample data |
| الرموز (Tokens) | removed | removed |
| مخرجات النموذج | نتائج التحليل | What the analysis found |
| مدخلات | البيانات المستخدمة في التحليل | Data used in the analysis |
| مراحل الذكاء الاصطناعي (nav) | مراحل التحليل | Analysis workflow |
| نموذج لغوي: لم يُحدد | removed from the UI; noted in Technical details as an open AI-team decision | — |

## 4. Financial transparency

- Every money figure in the impact section is tagged **Estimated** and says it is based on sample plan data and proposed assumptions.
- Contribution impact = revenue change × proposed margin (60%, editable on the Operator ROI page) − monthly offer cost.
- Revenue at stake = what the customer pays per year, lost if they leave. It is labelled as not a guaranteed gain; real retention impact needs a control group in a pilot.
- No subscription prices, commercial agreements or proven retention results are claimed.

## 5. Quick demo (about 5 minutes with narration)

1. What makes TelSense different
2. Forecast before data runs out — *switch to Weekly or Cumulative*
3. Four clear stages — *click Explore the analysis workflow*
4. Competitor offers for this customer
5. Explained, customer-first recommendation
6. Modify the offer — *change discount or duration*
7. Approve the modified version
8. Impact on the customer and the business
9. The customer message — *send (simulated)*
10. Delivery status and customer reply

"Do it for me" covers every task step. Motion respects `prefers-reduced-motion`. The header reset button restores the demo data.

## 6. Verification

- `npm run build` (tokens sync, `tsc -b`, Vite build) passes.
- The whole quick demo was run in the browser on a fresh reset; every task step registered as done. Scripted run: 64 s; with narration it is about 5 minutes.
- Checked in Arabic (RTL) and English (LTR), light and dark, and with the keyboard (chart arrow keys, stage tabs).
- No console errors on a clean load.


## 7. Judge experience pass (single Guided Tour, welcome page, mobile)

**Supersedes the "quick demo" and the "full tour" above.** There is now one guided experience, named «الجولة التعريفية» / *Guided Tour*.

| Area | Change |
|---|---|
| Entry | The root URL (and `#/welcome`, also linked from the sidebar logo) opens a public welcome page: logo, the statement «نفهم احتياج العميل اليوم، لنحافظ عليه غدًا», a one-line description, the primary action «ابدأ الجولة التعريفية», the four stages, and quiet entries to the Admin and Employee workspaces, plus language and theme. A remembered role no longer redirects returning visitors. Deep links (`#/admin/…`, `#/employee/…`) still open directly. No role choice is needed to start the tour. |
| Tours | The full tour, the quick/full mode picker, the welcome dialog, the compass icon and the menu entry were removed. One 9-step tour remains: forecast → four-stage workflow → competitor comparison → explained recommendation → modify → approve → impact → message → delivery status. Each step text is one short idea. |
| Tour button | An accent (mint) pill with a play icon and the label «الجولة التعريفية» («الجولة» on narrow phones), first in the header of both workspaces. It glows a few times on the first visit of a session; no flashing, and reduced motion turns it off. |
| «نفّذها عني» | **Root causes** of the unreliable behaviour: (1) events were fired before the lazy-loaded page had mounted, so nothing listened; (2) a hidden "ready" gate in the review page dropped actions silently; (3) nothing happened if the user was on another page; (4) "send" bypassed the form and wrote to the store directly; (5) nothing checked that the action had taken effect, so the tour could look successful when it was not; (6) the "send now" step actually scheduled the message, because the form defaults to the recommended time. **Now** the button opens the step's page if needed, waits for the real control to be mounted and enabled, performs the same click a person would (choosing "send now" first on the message step), then waits for the expected state. Only then is the step marked done. Otherwise it says "the step did not complete" and offers a retry. Steps that are not tasks have no such button. The control the task asks for is outlined with a gentle pulse until it is done. |
| Mobile | Smaller page titles (17 px), KPI values (19 px), hero, card padding and demo banner on phones. The tour is a compact bottom sheet (at most 46% of the screen height, safe-area aware) that moves to the top when the target sits low; the target is scrolled to the top. Fixed a 21 px horizontal overflow at 320 px (header too wide). |
| Motion | Spotlight ring on each new target, staggered reveal of the step text, a small confirmation bounce when a task completes, a pulsing outline on the control to use, and a CTA glow on the welcome page. All are disabled under reduced motion. |

Verification: the full tour was run with «نفّذها عني» on every task step, repeated after a restart, run from a different page, and run with skipped steps. Every task step reached its verified state. On mobile the tour ran end to end with screenshots at 320, 360, 375, 390, 393, 414, 430 and 768 px. Nothing is sent to a real customer; delivery stays simulated.
