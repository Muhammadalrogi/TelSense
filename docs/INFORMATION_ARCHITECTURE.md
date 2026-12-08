# TelSense V2 — Information Architecture & User Flows

> Version 2.0 · 2026-12-07 · Status: **Proposed (frontend implemented with simulated data; pending team review)**
> Visual edition (Arabic, RTL): [TelSense_Information_Architecture_User_Flows_V2.0.pdf](TelSense_Information_Architecture_User_Flows_V2.0.pdf)
> Product reference: [TELSENSE_MASTER_CONTEXT.md](TELSENSE_MASTER_CONTEXT.md) (canonical). The V1 document `TelSense_Information_Architecture_User_Flows_V0.1.pdf` is kept as a historical reference.

Legend: 🟡 proposed · 🔬 requires validation · 🧪 simulated in the frontend

---

## 1. Scope

TelSense V2 is an internal (B2B) customer-needs intelligence workspace for telecom employees. It unifies customer data, forecasts usage, classifies plan fit (A/B/C/Insufficient), compares internal plans and public competitor offers, and proposes an explainable personalized action that an employee approves before a simulated notification is sent.

Out of the active V2 experience: ticket management, complaint-resolution tasks, and the standalone customer portal (complaints and suggestions remain as **supporting data** inside Customer 360°).

## 2. Roles & permissions

| Capability | Admin | Employee |
|---|:-:|:-:|
| Organization dashboard, regional insights, reports | ✅ | — (own workspace summary) |
| Customers directory & Customer 360° | ✅ | ✅ |
| Segmentation analytics | ✅ | View |
| Analysis workflow (4 stages) | ✅ | View (customer runs) |
| Market intelligence | ✅ edit | ✅ view |
| Approve recommendations | ✅ any | ✅ within approval limit (🟡 SAR limit) |
| Escalated recommendations | ✅ decide | ➜ escalate |
| Schedule / send notifications (simulated) | ✅ | ✅ |
| Automatic notification policy | ✅ | — |
| Data sources | ✅ | — |
| Users, roles, recommendation & notification policies | ✅ | — |
| Language, theme | ✅ | ✅ |

The role switcher in the header is a **demo control** only.

## 3. Sitemap

```mermaid
flowchart TB
  A[TelSense workspace] --> M1[Monitor]
  A --> M2[Customers]
  A --> M3[Intelligence]
  A --> M4[System]
  M1 --> OV[Overview]
  M1 --> RG[Regional Insights]
  M1 --> RP[Reports & Business Impact]
  M2 --> CU[Customers] --> C360[Customer 360°]
  M2 --> SG[Segmentation]
  M2 --> AL[Alerts & Actions]
  M3 --> RC[Smart Recommendations] --> RV[Review workspace]
  M3 --> MI[Market Intelligence]
  M3 --> PL[Analysis workflow]
  M4 --> DS[Data Sources]
  M4 --> ST[Settings]
```

Employee navigation: **Home · Customers · Smart Recommendations · Alerts & Actions · Market Intelligence · Settings**. Both home screens open with a role introduction and the **TelSense AI Insights** section (daily briefing, findings tagged as finding / prediction / calculated / simulated).

Routes (hash): `#/<role>/<page>/<id?>` — e.g. `#/admin/customers/CUS-000123`, `#/admin/regions/riyadh`, `#/employee/recommendations/REC-000123` (review workspace), `#/admin/recommendations/log` (delivery log).

## 4. Page hierarchy

| Page | Key content | Drill-downs |
|---|---|---|
| **Overview** | KPI strip (total, analyzed, A/B/C/insufficient, churn indicators, active recommendations, pending notifications, est. savings, est. revenue impact) with sparklines; usage trend (actual vs forecast); segment distribution; regional snapshot; recent AI findings; pipeline activity | Every KPI → filtered page |
| **Customers** | Search, filters (segment, region, plan, risk, recommendation status), sortable table → cards on mobile | Row → Customer 360° |
| **Customer 360°** | Header (ID, region, tenure, provider journey, segment, fit) + tabs: Overview · Usage & forecast · App usage 🧪 · Feedback · AI analysis · Offers · Timeline | Approve / modify / reject, schedule & preview notification, alternatives |
| **Segmentation** | Four segments with definitions, distribution, 6-month trend, regional comparison, estimated opportunity, filtered lists, proposed rules (configurable, not final) | Segment → customers |
| **Analysis workflow** | Four stages: 01 Data collection & preparation · 02 Customer needs analysis · 03 Market analysis & smart recommendations (AI, 01–03) · 04 Review, approval & customer communication (operational, employee-decided). Primary "Explore the analysis workflow" button runs the stages and opens a step-by-step panel (data used in the analysis · what the analysis found · why it matters). Run history and cost notes sit in a collapsed "Technical details" section; no tokens, raw JSON or model internals are shown | Stage → inline detail panel |
| **Market Intelligence** | Competitor offers (STC, Mobily, Zain, MVNOs — 🧪 illustrative), freshness & source, side-by-side compare, matching alternatives for a selected customer | Offer → compare |
| **Recommendations & Offers** | Queue by status (pending, escalated, approved, scheduled, rejected), action-type mix, benefit vs business impact, scenarios A/B | Recommendation → decision drawer |
| **Alerts & Actions** | Alert center (severity, evidence, suggested action, timing, status) + Notifications (history, preview, simulated delivery) | Alert → customer / recommendation |
| **Regional Insights** | Saudi map (13 regions), 7 modes, normalized % per analyzed customers, legend + patterns, region panel | Region → customers |
| **Reports** | Segmentation, plan-fit trend, forecast accuracy, acceptance, savings, revenue delta, offer cost, retention value, AI cost, data quality — each labelled measured / simulated / estimated | — |
| **Data Sources** | 8 sources with status, completeness, last sync, import history; simulated sync | — |
| **Settings** | Users & roles, approval limits, recommendation policy (proposed thresholds & weights), notification policy, preferences | — |

## 5. Customer 360° structure

```mermaid
flowchart LR
  H[Header: name · ID · synthetic label] --> G[At a glance: segment + fit · depletion · churn signal · suggested action · decision workflow]
  G --> T{Tabs}
  T --> O[Overview: plan gauge, depletion, analysis summary, recommendation card]
  T --> U[Usage & forecast: daily/weekly/monthly, actual vs forecast, change markers]
  T --> AP[App usage: ranked bars + donut, trend per app — simulated]
  T --> F[Feedback: complaints, suggestions, surveys, preferences → extracted needs]
  T --> AN[AI analysis: segment, fit, changes, risks, evidence, uncertainty]
  T --> OF[Offers: current vs recommended, benefit vs impact, alternatives, market]
  T --> TL[Timeline: alerts, notifications, plan history]
```

> UX refinement (proposed, see [ux/TELSENSE_UX_AUDIT_V2.md](ux/TELSENSE_UX_AUDIT_V2.md)): the page reads verdict → action → evidence. The *At a glance* strip and the five-step workflow tracker (Analysis → Recommendation → Employee review → Notification → Outcome) sit above the AI summary, recommendation and plan cards; identity and provider journey follow. Decisions offer approve · modify · schedule · preview · **no action needed** (recorded as `modified` → `no_action`, no notification) · reject, and each can be undone from its confirmation toast.

## 6. Three AI stages + one operational stage (🟡 single main model, to be decided)

| Stage | Inputs | Outputs |
|---|---|---|
| 01 Data Collection & Preparation | profile, usage, billing, feedback, surveys | unified `CustomerProfile` + data-quality flags |
| 02 Customer Needs Analysis | unified profile | `UsageForecast`, changes, plan suitability, segment, evidence |
| 03 Market Intelligence & Offer Optimization | analysis, internal plans, competitor offers, policies | `Recommendation` (+ alternatives, timing, message draft) |
| Human review | recommendation | approve original / approve modified / reject / no action / escalate (original AI output is preserved) |
| 04 Customer Engagement & Delivery — **operational, not AI** | approved recommendation | personalised message, preview, channel, send now / schedule, delivery status, retry, audit (🧪 simulated provider) |

The UI never claims that splitting into stages reduces cost by itself; costs show only where measured or simulated.

## 7. Segmentation (🟡 proposed rules, configurable)

| Segment | Meaning | Proposed signal (not final) |
|---|---|---|
| A — Upgrade Required | need exceeds plan | fitRatio ≥ 1.0, depletion before renewal, repeated add-ons |
| B — Optimal Plan | plan matches need | otherwise |
| C — Downgrade Opportunity | plan well above need | fitRatio ≤ 0.5 for 2+ cycles |
| Insufficient Data | cannot classify | < 1 full cycle or low data quality |

`fitRatio = predictedCycleUsageGb / planAllowanceGb`. Thresholds live in Settings → Recommendation policy.

## 8. Smart plan & offer optimization

Action types: upgrade · downgrade · keep · discount on current plan · extra data · personalized add-on · temporary promotion · roaming / service benefit · competitive counteroffer · no action. Each recommendation shows **estimated customer benefit** and **estimated business impact** side by side, plus at least one alternative. Intelligent data allocation is 🔬 and is never simulated as a transfer of contractual allowance between customers.

Illustrative scenarios (hypothetical prices): **A** — 100 GB / 200 SAR, predicted 20 GB → 50 GB / 100 SAR or a discount. **B** — 150 GB / 300 SAR, predicted 180 GB → +30 GB add-on, personalized offer or upgrade.

## 9. Alerts & notifications

Alert types: depletion risk · usage spike · overprovisioned · repeated add-ons · competitor offer · negative price/fit feedback · needs change · offer available · churn indicator (risk, not fact). Each alert: customer, severity, evidence, suggested action, timing, status.

Notifications now live under **Smart Recommendations → Delivery log**; the Alerts page shows alerts only. Notification lifecycle (Stage 04): approved (ready to send) → scheduled → sent → delivered / failed (retry) → accepted / rejected / expired (🧪 simulated — no real messages are sent). Triggers: employee reviewed, mid-cycle, pre-renewal, scheduled, automatic policy. Arabic/English message drafts with SMS / app push preview.

## 10. Geographic intelligence

Modes: upgrade opportunities · optimal plans · downgrade opportunities · usage intensity · sudden changes · churn indicators · offer opportunities. Values are percentages of **analyzed customers per region**; legends use ramps plus numbers and patterns (never colour alone). Customer usage is **not** network-coverage data.

## 11. End-to-end flow

```mermaid
flowchart LR
  I[Ingest & prepare] --> AN[Needs analysis & forecast] --> SG[Segment A/B/C/?]
  SG --> MI[Market & plan comparison] --> RC[Personalized recommendation]
  RC --> EA{Employee decision}
  EA -- approve original --> NT[Stage 04: compose & preview message]
  EA -- modify then approve --> NT
  NT --> SD[Send now or schedule — simulated] --> OC[Outcome: delivered / failed→retry / accepted / rejected / expired]
  EA -- no action --> LG
  EA -- above limit --> ES[Escalate to Admin] --> EA
  EA -- reject --> LG[Logged with reason]
  OC --> RPT[Reports & regional map update]
```

Detailed flows (ingestion, analysis, segmentation, Customer 360° review, upgrade, downgrade, discount/benefit, competitor evaluation, alert generation, approval, notification, regional analysis, outcome tracking) follow Master Context §14 and are implemented as interactive screens.

## 12. MVP & limitations

**In the frontend MVP:** all 12 sections, role-based navigation, synthetic interconnected data (`isSynthetic`), consistent state updates after decisions, simulated pipeline runs, simulated Stage 04 delivery (no real messages), Arabic/English, light/dark, a public welcome page at the root URL (brand statement, one primary action «ابدأ الجولة التعريفية», quiet entries to the Admin and Employee workspaces, language and theme; no remembered-role redirect; deep links still open directly), and a single 9-step interactive **Guided Tour** («الجولة التعريفية») that needs no role choice and shows only TelSense's differences (forecast before depletion → explore the four-stage workflow → per-customer competitor comparison → explained recommendation → employee edit → approve → before/after impact → message from the customer's own need → simulated delivery status). Task steps have «نفّذها عني» (Do it for me), which waits for the real control, performs the same click a person would and verifies the resulting state before marking the step done; otherwise it says so and offers a retry. The tour button sits in the header of both workspaces; responsive layouts.

**Requires validation / backend:** real data ingestion, app-level usage, previous-provider history, live competitor offers, churn prediction, actual delivery, telecom integrations, final thresholds and weights, model/provider choice, API contract.

**Out of scope:** ticketing platform, complaint task management, customer portal, loyalty program, billing replacement, access to private app content.
