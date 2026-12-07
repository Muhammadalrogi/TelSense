# TelSense V2 — UX Audit, Usability Walkthroughs & Interface Refinement

> Version 1.0 · 2026-12-07 · Branch `feat/ux-refinement` (local, not pushed) · Scope: `frontend/` prototype (simulated data)
> Status: **proposed — pending team review.** Nothing here is a production decision; thresholds, policies and data remain simulated.

**Method note.** Every evaluation in this document is an **automated or simulated (expert) evaluation** run by an AI assistant: heuristic review against Nielsen's 10 heuristics, scripted task walkthroughs in a real browser (Chrome via the Claude in-app browser pane and headless Chrome/Puppeteer), axe-core 4 for WCAG checks and Lighthouse 12 for performance. **No human participants were recruited, no SUS or satisfaction scores were collected, and none are implied.** Where a result is a judgement rather than a measurement it is labelled as such.

---

## 1. Executive summary

TelSense V2 already had a strong base: consistent tokens, bilingual RTL/LTR, light/dark, an explained recommendation and a 14-step guided tour. The audit found **22 issues** (0 × sev 4, 8 × sev 3, 12 × sev 2, 2 × sev 1). **21 were addressed** on `feat/ux-refinement`; one (H-22, performance) is partly fixed — render-blocking CSS / slow-mobile first paint remains and is documented with a proposal in §9–10.

The biggest wins:

| Area | Before | After |
|---|---|---|
| Customer 360° | Verdict, depletion and recommended action spread over three equal cards; on a phone the recommendation started ~1,100 px down | "At a glance" strip (segment + fit, depletion countdown, churn signal, suggested action + *Review recommendation*) and a 5-step **decision workflow tracker** above the fold on desktop and phone |
| Recommendation workflow | Approve / modify / schedule / reject; no "no action", no undo, no summary of what will be sent | Adds **No action needed** (contract-compliant), **Undo** from the confirmation toast, a delivery summary ("Sends via SMS on 13 Dec, 10:00 (simulated)"), numbered dialog sections, a **decision record** on the card, workflow tracker in the queue drawer |
| Guided tour | Arrow keys hijacked while typing; popover covered the approval dialog; no focus/announcement | Keys ignored in fields, focus + live announcement per step, compact popover beside open dialogs, reset prompt for a dirty demo, optional **7-step Quick judge demo** |
| Favicon | 1140×300 lockup squeezed into a square tab icon (stretched) | Standalone vector symbol on a square canvas: SVG (light/dark aware) + PNG 16/32 + ICO 16/32/48 + apple-touch + manifest |
| Responsive | Every page scrolled sideways at 320 px (+56–60 px) and 375 px (+1–7 px); chart labels ~5 px on phones | 0 page-level horizontal overflow at all 8 widths; charts measure their container (labels stay 11 px) |
| Accessibility (axe, WCAG 2.x A/AA rules) | 5 rule types failing on 76/76 page-views (incl. 172 name-mismatch nodes) | **0 violations** on all 76 page-views and all 12 interactive-state views (final run) |
| Performance (Lighthouse, mobile, median of 3) | Perf 79 · LCP 4.2 s · 534 KiB · SEO 83 | Perf 83 · LCP 3.6 s · 396 KiB · SEO 100 |

Brand, tokens, fonts and components were preserved. No backend, AI or data-contract changes were made (the canonical `RecommendationStatus` values are unchanged; "no action" is recorded as `modified → no_action`, which the Master Context already allows).

---

## 2. Scope, environment and method

- **Code:** `frontend/` at `origin/main` f93ec18 (includes the operator-ROI page) → branch `feat/ux-refinement`.
- **Read first:** `AGENTS.md`, `CLAUDE.md`, `docs/TELSENSE_MASTER_CONTEXT.md`, `docs/INFORMATION_ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `design-system/tokens.json`.
- **Guidance:** `ui-ux-pro-max` skill (UX guideline database: focus-not-obscured, onboarding skip/back, confirmation messages, responsive tables), Nielsen's 10 heuristics, WCAG 2.2 AA.
- **Tools:** Chrome (in-app browser pane, 1440×900 / 390×844 / 320×700 viewports), Puppeteer-core 23 + axe-core 4 (scripted), Lighthouse 12 (mobile preset = simulated slow 4G + 4× CPU, and desktop preset), Python/Pillow for icon generation.
- **Builds compared:** "before" = production build of f93ec18; "after" = production build of this branch, both served with `vite preview`.
- **Severity scale (Nielsen):** 0 not a problem · 1 cosmetic · 2 minor · 3 major · 4 catastrophe.

---

## 3. Heuristic findings

| # | Heuristic | Finding (before) | Sev | Status |
|---|---|---|:-:|---|
| H-01 | #8 Aesthetic & minimalist · #6 Recognition | Customer 360° hierarchy: the decision (segment, depletion, action) was split across three equal cards; identity/journey took the first screen; on phones the recommendation began ~1,100 px down. | 3 | **Fixed** — "At a glance" strip + recommendation card before the evidence; identity/journey moved below. |
| H-02 | #1 Visibility of system status | No indication of where a recommendation stands between analysis and outcome; after a decision the card only showed a status chip. | 3 | **Fixed** — workflow tracker (Analysis → Recommendation → Employee review → Notification → Outcome) with text states, plus a decision record (who/when, notification status, link to the log). |
| H-03 | #2 Match with the real world | "No action" is a valid outcome in the Master Context (§2, §6) but the only negative path was *Reject*, which logs the AI as wrong and dismisses alerts. | 3 | **Fixed** — *No action needed* dialog with reason; recorded as `modified` → `no_action`, no notification created; card hides stale benefit/revenue figures. |
| H-04 | #3 User control & freedom | Approve / modify / reject / escalate could not be undone. | 3 | **Fixed** — *Undo* on the confirmation toast restores the recommendation, alerts, notifications and inbox; logged as "decision undone". |
| H-05 | #5 Error prevention · #1 | The approve dialog did not summarise channel and send time next to the confirm button. | 2 | **Fixed** — live footer summary ("Sends via SMS on 13 Dec, 10:00 (simulated)" / "Goes to an admin before any contact") and numbered sections (1 Offer · 2 Channel & timing · 3 Message). |
| H-06 | #8 · #7 Flexibility | Queue rows carried five buttons, squeezing content into a narrow column (rows ~260 px tall at 1440 px). | 2 | **Fixed** — progressive disclosure: *Approve · Modify · Details →*; the drawer keeps every action plus the tracker. Rows now ~140 px. |
| H-07 | #5 Error prevention | Guided tour captured ←/→/Esc globally, so typing in search or a message field moved or closed the tour. | 3 | **Fixed** — keys ignored in inputs, textareas, selects, contenteditable and with modifiers. |
| H-08 | #1 · #6 | During the tour's approval task the popover covered the dialog's channel/timing fields and summary. | 3 | **Fixed** — while a dialog is open the popover becomes compact and docks beside the dialog (or bottom corner / top on phones). |
| H-09 | #10 Help · a11y | Tour did not move focus or announce the step; progress bar unnamed. | 2 | **Fixed** — focus moves to the popover, polite live region "Step n of N: title", named progress bar, keyboard hint (hidden on touch). |
| H-10 | #5 · #1 | Starting the tour on a demo with earlier decisions silently pre-completed its task steps. | 2 | **Fixed** — welcome step shows "The demo has earlier decisions — Reset demo". |
| H-11 | #7 Flexibility & efficiency | 14 steps is long for a time-boxed judge. | 1 | **Added** — optional *Quick judge demo* (7 steps: welcome → at a glance → forecast → recommendation → approval → notification → reports); the full tour is unchanged and remains the default. |
| H-12 | #4 Consistency (brand) | Favicon used the wide lockup PNG in a square slot → stretched, unreadable at 16 px. | 2 | **Fixed** — see §7. |
| H-13 | #8 · WCAG 1.4.10 | Horizontal page scroll at 320 px (+56/60 px AR/EN) and 375 px (+1/+5–7 px) on all 19 routes: header controls did not fit. | 3 | **Fixed** — below 420 px, language and theme move into the header's "More" menu. |
| H-14 | #8 · readability | Line/forecast charts used a fixed 720-unit viewBox, so on phones axis labels rendered at ~5 px; the depletion label was clipped at the edge. | 3 | **Fixed** — charts measure their container (labels stay 11 px), fewer x-ticks on narrow widths, depletion label flips side near the end. |
| H-15 | #4 · WCAG 2.5.3 | Language and notifications buttons' accessible names did not contain their visible text (76/76 page-views). | 2 | **Fixed** |
| H-16 | WCAG 4.1.2 | Stacked usage columns used `aria-label` on role-less `div`s (120 nodes per view). | 2 | **Fixed** — `role="img"`. |
| H-17 | WCAG 2.1.1 | Horizontally scrollable comparison tables (Customer 360° offers, Market) and the drawer body were not keyboard-reachable. | 2 | **Fixed** — focusable named regions. |
| H-18 | WCAG 1.4.3 | Segmentation regional heat-map cells at high values: 2.95–3.1:1 text contrast. | 2 | **Fixed** — tint capped at 45 % of the segment colour; text tokens unchanged. |
| H-19 | WCAG 4.1.2 | Market scatter: `role="img"` containing focusable points (nested interactive); Space did not toggle. | 2 | **Fixed** — `role="group"`, `aria-pressed`, Enter/Space. |
| H-20 | WCAG 2.4.11 · 2.2.1 | Sticky header could hide focused content scrolled into view; toasts with an action vanished after 5 s even while hovered/focused. | 1 | **Fixed** — `scroll-padding-block-start`; toasts pause on hover/focus and keep Undo for 10 s; close button label localised. |
| H-21 | #1 · #3 | After *Reset demo* the page showed Overview while the URL still pointed at the previous page (back/forward and deep links out of sync). A "no action" decision disappeared from the Recommendations queue. | 2 | **Fixed** — reset updates the hash; decided no-action items stay visible (status *Modified*, type *No action*). |
| H-22 | Performance | Single 484 KB JS bundle; both theme logos (1140 px wide) downloaded although shown at 26 px; render-blocking CSS (145 KB incl. all @font-face); no meta description / robots.txt. | 2 | **Partly fixed** — route-level code splitting (main JS 499 → 373 KB), right-sized logo copies (only the current theme's is requested), vector symbol for the collapsed sidebar, meta description, robots.txt, manifest. Render-blocking CSS remains (see §9). |

**Counts by severity — 22 findings:** sev 4: **0** · sev 3: **8** (H-01, H-02, H-03, H-04, H-07, H-08, H-13, H-14) · sev 2: **12** (H-05, H-06, H-09, H-10, H-12, H-15, H-16, H-17, H-18, H-19, H-21, H-22) · sev 1: **2** (H-11, H-20). 21 fully addressed, 1 partly (H-22).

---

## 4. Task walkthroughs (simulated — no human participants)

Each walkthrough was executed step by step in Chrome by the assistant acting in the named role; "result" is what the interface did, "observation" is an expert judgement.

### 4.1 Judge / first-time visitor (1440×900, English and Arabic)

| Task | Before | After |
|---|---|---|
| Understand what TelSense is within 30 s | Overview hero + *Start tour*; tour welcome explains the pipeline. ✓ | Same, plus welcome offers *Full tour (14)* or *Quick judge demo (7)*. ✓ |
| Follow one customer from insight to notification | Possible via 14-step tour; task steps can be pre-completed by earlier clicks without warning. | Quick demo completed end-to-end (welcome → glance → forecast → recommendation → approve dialog → send notification → reports) with ←/→ keys and *Next*; dirty-state prompt shown and reset worked. ✓ |
| Tell real vs simulated data apart | Labels present (Synthetic data, Simulated, Estimate, Proposed). ✓ | Unchanged; the dialog summary also says "(simulated)". ✓ |
| Arabic RTL, dark mode | Tour works; ← is "next". ✓ | Verified: ← advances, popover anchors from the right, tracker mirrors correctly. ✓ |

### 4.2 Admin (Munira) — review and decide

| Task | Before | After |
|---|---|---|
| From Customer 360°, find why the customer needs action | Read three cards + scroll. | Read the strip: *A — Upgrade required · Fit 1.20 · Runs out in 9 days (16 Dec) · Medium churn · Upgrade plan · Pending*. |
| Approve and schedule | Approve → dialog → *Approve & schedule* → toast. ✓ | Same path; footer summary confirms SMS on 13 Dec 10:00 before confirming; tracker moves to *Notification · Scheduled*; card shows decision record + link to log. ✓ |
| Change one's mind | Not possible. ✗ | *Undo* in the toast → recommendation pending again, tracker back to *Employee review*. ✓ |
| Close without contacting the customer | Only *Reject*. ✗ | *No action needed* → reason → *Close without contact*; tracker: Notification *No contact*, Outcome *No action*; item visible in Recommendations → Approved as *Modified / No action*. ✓ |
| Triage the queue | Five buttons per row. | *Approve · Modify · Details →*; drawer shows tracker and all actions. ✓ |

### 4.3 Employee (Faisal) — work within limits

| Task | Result |
|---|---|
| Approve a downgrade above the approval limit (Recommendations → filter *Downgrade plan* → Approve) | Dialog shows *Exceeds your approval limit*, primary button becomes *Escalate to admin*, footer "Goes to an admin before any contact". ✓ (unchanged behaviour, clearer summary) |
| Tour approval task as employee | Compact popover sits beside the dialog; task marked done after *Approve & schedule*. ✓ |
| Send the scheduled notification (tour notify step) | *Send now* → task done → next step. ✓ |
| Type in search while the tour is open | Step unchanged (verified: still "Step 2 of 14" after typing and ←/→ in the field). ✓ |

---

## 5. Responsive results

Automated check: for each width × language × 19 routes (304 page-views), measure document horizontal overflow and elements escaping the viewport outside a scroll container (the closed off-canvas sidebar, which is `visibility:hidden`, is excluded).

| Width | Before (page-level overflow) | After |
|---|---|---|
| 320 | **All 38 views +56 px (AR) / +60 px (EN)** | 0 |
| 375 | **All 38 views +1 px (AR) / +5–7 px (EN)** | 0 |
| 390 | 0 | 0 |
| 768 | 0 | 0 |
| 1024 | 0 | 0 |
| 1280 | 0 | 0 |
| 1440 | 0 | 0 |
| 1920 | 0 | 0 |

Manual spot checks (screenshots in §8): Customer 360° at 390 (EN light, AR dark), usage tab chart at 390, header + "More" menu at 320, recommendations queue at 1440, tour on a phone (AR dark). The "After" column is the final automated run on the final build (304/304 page-views with 0 px document overflow). An intermediate run caught three late regressions that are now fixed: the ROI sliders, the bar chart and the unit-economics list at 320/375 px (EN), and the *Review recommendation* button in the Customer 360° at-a-glance strip at 1024 px (EN).

---

## 6. Accessibility (WCAG 2.2 AA pass — automated + manual, not a compliance claim)

### 6.1 Automated (axe-core 4, rules tagged wcag2a/2aa/21a/21aa/22aa)

Coverage: 19 routes × {AR, EN} × {light, dark} = 76 page-views, plus interactive states (approve, no-action, reject and preview dialogs; recommendation drawer; tour popover) in AR-light and EN-dark.

| Rule | Before | After |
|---|---|---|
| label-content-name-mismatch (2.5.3) | 76 views · 172 nodes | 0 |
| aria-prohibited-attr (4.1.2) | 4 views · 120 nodes | 0 |
| scrollable-region-focusable (2.1.1) | 4 views (+ drawer) | 0 |
| color-contrast (1.4.3) | 4 views (Segmentation heat map) | 0 |
| nested-interactive (4.1.2) | 4 views (Market scatter) | 0 |
| aria-progressbar-name (tour) | found in state run | 0 |

### 6.2 Manual checks

- Keyboard: skip link, visible focus ring (`--ts-focus-ring`), dialogs trap and restore focus, tour reachable and operable by keyboard (Tab, ←/→, Esc); typing never drives the tour.
- Focus not obscured (2.4.11): `scroll-padding` for the sticky header; tour popover placed beside dialogs.
- Status messages (4.1.3): toasts and tour step changes announced politely; dialog summary is `aria-live`.
- Target size (2.5.8, AA = 24×24): controls are 32/40 px; scatter points are small but have an equivalent list control (exception applies).
- Colour is never the only cue: tracker states are written ("Done", "Current step", "Not needed"), segments carry letters.
- Reduced motion: existing global `prefers-reduced-motion` rule kept.

**Not done:** testing with real screen readers (VoiceOver, NVDA, TalkBack) and with users with disabilities; SVG chart colour contrast in dark mode was only reviewed visually. This pass does **not** establish WCAG 2.2 AA conformance.

### 6.3 Final automated run (after)

Run on the final production build of this branch (`vite preview`), same scripts as the baseline.

| Sweep | Page-views | With violations |
|---|---|---|
| 19 routes × {AR, EN} × {light, dark} | 76 | **0** |
| Interactive states (approve, no-action, reject, preview dialogs; recommendation drawer; tour popover) × {AR-light, EN-dark} | 12 | **0** |

Zero automated violations means only that axe-core's rules found nothing; it is not a WCAG 2.2 AA conformance claim (see 6.2 "Not done").

---

## 7. Favicon

- **Problem:** `index.html` pointed at `/brand/logo-primary-light.png` (1140×300 lockup), which browsers squeeze into a square → stretched and illegible.
- **Fix:** the **approved standalone symbol** (vector path from `design-system/source/ds.js`, unmodified geometry, aspect 301:275 preserved) centred on a square canvas:
  - `favicon.svg` — brand purple `#4C1571`; lilac `#DAB9F1` under `prefers-color-scheme: dark`.
  - `favicon.ico` (16/32/48), `favicon-16.png`, `favicon-32.png` — purple symbol on a white tile (small radius) so it is legible on light and dark tabs.
  - `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `site.webmanifest` (`theme_color #4C1571`), `theme-color` meta for light/dark.
- **Verified** at 16, 32 and 48 px on light (#fff / #dee1e6) and dark (#202124 / #35363a) tab backgrounds, with OS light and dark schemes — see `screenshots/favicon-check-*.png`.
- **Limitation:** a dark *browser* theme on a light *OS* scheme shows the purple SVG on a dark tab (low contrast); the PNG/ICO tiles do not have this issue.

The logo artwork itself was not changed: `logo-primary-light.png` and `logo-reversed-dark.png` remain; right-sized copies (`*-h78.png`, 3× the 26 px display height, same artwork, no crop/recolour) are what the header loads.

---

## 8. Screenshots (before → after)

| | Before | After |
|---|---|---|
| Customer 360°, EN, 1440 | ![](screenshots/before-c360-en-1440.png) | ![](screenshots/after-c360-en-1440.png) |
| Customer 360°, EN, 390 | ![](screenshots/before-c360-en-390.png) | ![](screenshots/after-c360-en-390.png) |
| Customer 360°, AR dark, 1440 | ![](screenshots/before-c360-ar-dark-1440.png) | ![](screenshots/after-c360-ar-dark-1440.png) |
| Recommendations queue, EN | ![](screenshots/before-recs-queue-en-1440.png) | ![](screenshots/after-recs-queue-en-1440.png) |

New states (after only):

| | |
|---|---|
| Tour welcome with Full / Quick modes | ![](screenshots/after-tour-welcome-modes-en.png) |
| Tour popover beside the approval dialog | ![](screenshots/after-tour-beside-dialog-en.png) |
| Decision record, tracker and Undo toast | ![](screenshots/after-decision-undo-toast-en.png) |
| No-action dialog (Arabic) | ![](screenshots/after-no-action-dialog-ar.png) |
| Tour on a phone, Arabic dark | ![](screenshots/after-tour-phone-ar-dark-390.png) |
| Customer 360° at a glance, Arabic dark, 390 | ![](screenshots/after-c360-ar-dark-390.png) |
| Header at 320 px | ![](screenshots/after-header-320-en.png) |
| Favicon check (OS light / dark scheme) | ![](screenshots/favicon-check-light-scheme.png) ![](screenshots/favicon-check-dark-scheme.png) |

---

## 9. Implemented vs proposed

### Implemented (this branch)

- Customer 360°: at-a-glance strip, workflow tracker, decision record, reordered cards (summary → recommendation → plan; identity/journey below).
- Decisions: *No action needed*, *Undo*, delivery summary, numbered dialog sections, grouped primary/secondary/destructive actions, queue progressive disclosure, tracker in the drawer, no-action items kept in the queue.
- Tour: Quick judge demo (optional), typing guard, focus + live announcement, compact popover beside dialogs, phone docking, dirty-state reset prompt, named progress bar, keyboard hint.
- Favicon set + manifest + theme-color; meta description; robots.txt.
- Responsive: header overflow fix (<420 px), responsive charts, depletion label placement.
- Accessibility fixes H-15…H-20.
- Performance: route-level code splitting, right-sized theme logo (one request), vector symbol for the collapsed sidebar.
- Reset demo keeps the URL in sync.

### Proposed (needs team decision — not implemented)

| # | Proposal | Why | Sev |
|---|---|---|:-:|
| P-1 | Reduce render-blocking CSS: subset IBM Plex fonts (Latin + Arabic only, 2 weights for body), `font-display: swap` audit, preload the main woff2, split page CSS. | Mobile FCP still 3.3 s on simulated slow 4G (Lighthouse). | 2 |
| P-2 | Coarse-pointer sizing tokens (≥44 px for `btn-sm`/`iconbtn-sm` on touch) — design-system change. | Passes WCAG 2.5.8 (24 px) but below common touch guidance. | 1 |
| P-3 | Persistent "revoke while scheduled" on the decision record (beyond the 10 s Undo). | Longer-lived reversibility for scheduled notifications. | 1 |
| P-4 | Moderated usability sessions (5–8 retention specialists, AR and EN) with task success, time-on-task and SUS. | All results here are simulated. | — |
| P-5 | Screen-reader testing (VoiceOver/NVDA/TalkBack) and an external WCAG 2.2 AA audit. | Automated checks cover only part of WCAG. | — |

---

## 10. Remaining issues and limitations

- **R-1 (sev 2):** mobile first contentful paint ≈ 3.3 s under Lighthouse's slow-4G profile (render-blocking CSS + client-rendered SPA) → P-1.
- **R-2 (sev 1):** SVG favicon contrast with a dark browser theme on a light OS scheme (§7).
- **R-3 (sev 1):** on phones the tour popover can cover the top of a very tall highlighted block (e.g. the at-a-glance strip); the highlighted area remains visible below.
- **R-4 (sev 1):** Undo is time-limited (toast, 10 s, pauses on hover/focus); later changes need a new decision → P-3.
- Data, integrations, savings and revenue figures remain **simulated or estimated**; nothing here is verified.
- No human participants; no SUS; no assistive-technology testing.

---

## 11. Test results

| Check | Result |
|---|---|
| `npm run build` (tokens sync + `tsc -b` + Vite) | **Pass** (final code) |
| `npm run typecheck` | **Pass** (final code) |
| Lint / unit tests | none configured in `frontend/package.json` |
| Lighthouse mobile (median of 3) | Perf 79 → 83 · A11y 100 → 100 · BP 100 → 100 · SEO 83 → 100 · FCP 3.3 → 3.3 s · LCP 4.2 → 3.6 s · TBT 70 → 33 ms · CLS 0.017–0.023 → 0.023 · bytes 534 → 396 KiB |
| Lighthouse desktop (median of 3) | Perf 99 → 100 · SEO 83 → 100 · LCP 0.8 → 0.7 s · CLS 0.014 → 0.014 |
| axe-core sweep (final build) | 76/76 page-views and 12/12 state views with 0 violations (§6.3) |
| Responsive sweep (final build) | 304/304 page-views, 0 px document overflow at 320–1920 (§5) |
| Bundle (gzip) | main JS 155.1 → 129.7 KB; Customer 360° now a 9 KB lazy chunk |

Lighthouse's own accessibility score was already 100 before; it runs a subset of axe on one route, which is why the broader axe sweep in §6 found issues it did not.
