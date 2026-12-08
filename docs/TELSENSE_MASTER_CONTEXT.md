# TelSense — Master Project Context (V2)

> **This document is the canonical source of truth for the TelSense product** — for developers and AI coding assistants alike.
> No other document in the repository may silently contradict it. If a conflict exists, this document wins and a discussion is opened to update the other document.
>
> An Arabic translation with identical content is maintained at [TELSENSE_MASTER_CONTEXT_AR.md](TELSENSE_MASTER_CONTEXT_AR.md). **Both files must be updated together in the same PR.** If they ever diverge, this English version prevails until the Arabic version is corrected.
>
> | Item | Value |
> |---|---|
> | Version | **2.0.0-draft** |
> | Status | **Draft for team review** (Proposed — pending team review) |
> | Date | 2026-12-07 |
> | Team | Knights |
> | Track | Track 01 — Customer Needs Analysis |
> | Language | English (canonical). Arabic translation: `TELSENSE_MASTER_CONTEXT_AR.md` |

---

## 0. How to read this document

This document is written to be **fully self-contained**: any new team member or AI coding assistant (Claude Code, ChatGPT, Cursor, Codex…) must be able to understand the whole project from this document alone, without access to any previous conversations.

### 0.1 Status markers

| Marker | Meaning |
|---|---|
| ✅ **V1 Implemented** | Actually exists in the current application (first version) |
| 🟡 **Proposed** | Part of the proposed V2 scope; not implemented yet; awaiting team review |
| 🔬 **Requires Validation** | Accepted in principle, but needs technical, legal or business validation before any commitment |
| ⛔ **Out of Scope** | Explicitly outside the current scope |
| ❓ **Pending Decision** | A technical or business decision that has not been made — **must not be assumed** |

### 0.2 Rules for AI assistants

1. Do not assume any V2 feature is implemented; implementation status is stated in [Section 22](#22-implementation-status).
2. Do not choose a backend framework, database, model provider or final endpoints; all are ❓ until the team approves them.
3. Do not assign new individual responsibilities to team members.
4. Do not change the visual identity (logo, colours, fonts, tokens).
5. Always distinguish between a **measured value**, an **estimated value** and a **hypothetical example**.

---

## 1. Executive summary

**TelSense** is an internal (B2B) platform for telecom service providers that works as a **Customer Needs Intelligence & Decision Support** system.

The platform helps a telecom company to:

- Understand each customer's **actual** need from usage, billing, profile and feedback data.
- **Forecast** consumption changes before they happen (e.g. the plan running out before renewal, or a sudden spike in usage).
- **Assess the fit of the current plan** and classify the customer: needs an upgrade / plan is optimal / downgrade opportunity.
- **Analyse publicly available market (competitor) offers** and compare them.
- **Recommend a personalized, explainable action** that balances customer satisfaction and company profitability, with appropriate timing and a personalized notification.

> **Core principle:** The right plan or offer, for the right customer, at the right time.

---

## 2. Hackathon track alignment

**Registered track:** Track 01 — Customer Needs Analysis

| Challenge | Title | TelSense position |
|---|---|---|
| **1.1** | Choosing the Right Plan | **Primary focus**: plan-fit assessment, A/B/C segmentation, plan and offer optimization |
| **1.2** | Predicting Sudden Changes in Usage | **Primary focus**: usage forecasting, data depletion date, sudden-change detection, proactive alerts |
| **1.3** | Making Coverage Maps Clear and Useful | **Secondary support**: the regional map shows the distribution of **customer needs** by region — it is **not** a measurement of network coverage |

**Customer service improvement and loyalty** are secondary outcomes of understanding customer needs; they are **not** standalone product modules and not separate hackathon tracks.

---

## 3. Problem

1. **Plans that do not match the need:** customers pay for capacity they do not use (waste and dissatisfaction), while others run out before renewal (frustration and repeated add-on purchases).
2. **Late reaction:** companies discover a change in customer need after it has happened (complaint, cancellation, switch to a competitor) instead of anticipating it.
3. **Fragmented data:** usage, billing, profile, feedback and market offers live in different systems with no unified view of the customer.
4. **Generic, non-personalized offers:** campaigns target broad segments and often push towards more expensive plans rather than the most suitable one.
5. **Lack of explanation:** even where analytical models exist, the employee does not understand **why** a recommendation was made, which makes it hard to trust or to explain to the customer.

## 4. Vision and solution

**Vision:** a telecom company that understands each customer's need accurately and acts proactively and explainably before an unmet need turns into dissatisfaction or churn.

**Solution:** a platform that unifies customer data, analyses it through **three stages** (data preparation → needs analysis and segmentation → market intelligence and offer optimization), and then produces a **personalized recommendation** that an employee reviews and approves, with a **personalized notification** at the right time and follow-up of the outcome.

## 5. Core innovation

1. **Smart offer optimization, not upselling:** the engine looks for the most suitable combination of plan, price, discount, extra data and benefits, and may recommend a **downgrade** or **no action at all**.
2. **Forecast-driven proactivity:** alert before data runs out or before renewal, not after a complaint.
3. **Explainability:** every classification, recommendation and alert comes with evidence, a reason and a confidence level (where reliable).
4. **Dual balance:** every recommendation shows the **estimated customer benefit** and the **estimated business impact** together.
5. **Cost-efficient three-stage architecture:** deterministic code for simple operations, AI only where it adds real value.
6. **Human in the loop:** the employee approves, modifies or rejects; no plan change without customer authorization.

---

## 6. Target users and roles

The platform is **internal to the enterprise (B2B)**. There is no separate customer portal in the current scope ⛔; the customer interacts indirectly through offers and notifications or through the company's existing channels.

### 6.1 Admin

- Monitor customer needs at enterprise level.
- View segmentation and aggregated analytics.
- Monitor geographic trends.
- Review plan recommendations and customer alerts.
- Monitor AI processing performance.
- Review business impact and financial indicators.
- Manage employees, permissions, and recommendation and notification policies.

### 6.2 Employee

- Search and review customer profiles.
- Understand customer usage and needs.
- Review personalized AI recommendations.
- Review competitor offers and churn-risk indicators.
- Approve or modify proposed offers **within their permissions**.
- Send or schedule personalized notifications.
- Track recommendation outcomes.

### 6.3 Permissions matrix (🟡 proposed)

| Action | Admin | Employee |
|---|:-:|:-:|
| View enterprise dashboard and financial reports | ✅ | Partial (per permission) |
| Search customers and view Customer 360° | ✅ | ✅ |
| Approve a recommendation within policy limits | ✅ | ✅ (up to a defined discount/value limit) |
| Approve a recommendation exceeding policy limits | ✅ | ❌ (escalated to Admin) |
| Schedule/send a notification | ✅ | ✅ |
| Enable automatic notifications | ✅ | ❌ |
| Manage users, permissions and policies | ✅ | ❌ |
| Edit market offer data | ✅ | ❌ |

---

## 7. Data sources (🟡 proposed)

> **General principle:** we use only data that is **legally permitted and technically available** to the telecom company. In the hackathon we use **clearly labelled synthetic data** for anything not available.

### 7.1 Customer profile data

| Field | Notes |
|---|---|
| Customer ID | Internal identifier; the full phone number is never shown in the UI |
| Region and city | `regionId`, `city` |
| Subscription history | Start date, previous plans |
| Tenure | In months |
| Current provider | Usually the company itself |
| Previous provider | 🔬 Only if available (e.g. from number porting) |
| Number portability history | 🔬 Where legally available |
| Onboarding survey | Declared needs |
| Preferred services and declared needs | |
| Plan change history | |

### 7.2 Usage data

- Daily, weekly and monthly data consumption (GB/MB).
- Voice (minutes) and SMS usage.
- Trends and anomalies.
- Peak periods.
- Roaming activity.
- Usage by application or application category — 🔬 **where technically available and legally permitted**. Examples: TikTok, YouTube, Snapchat, Instagram, gaming, streaming, other apps.
- Historical usage patterns.

> ⚠️ **Important limits:**
> - Application-level usage visibility depends on what is legally permitted and technically available (e.g. traffic-volume classification by category), and **never means access to private application content**.
> - We **do not assume** access to a customer's usage history with a previous provider.

### 7.3 Plan and billing data

- Current plan, monthly subscription price, included data allowance, remaining balance.
- Billing cycle and renewal date.
- Historical invoices.
- Add-on purchases.
- Internally available plans and offers.

### 7.4 Customer feedback

- Complaints, suggestions, surveys, customer-service call transcripts, general feedback.

> Feedback is now an **additional input for understanding need** (e.g. a complaint about price or about running out of data), and is **no longer the primary workflow** of the product as it was in V1.

### 7.5 Market intelligence

- Competitor plans, publicly published prices and offers, promotional campaigns, data allowances, plan benefits, eligibility conditions, offer validity dates, relevant market changes.
- Potential providers: **STC, Mobily, Zain**, and mobile virtual network operators (**MVNOs**).

> ⚠️ We use only **verified public or authorized** sources. We **do not assume** any access to competitors' customer data. Every competitor offer must carry a **source and last-updated date**.

---

## 8. AI architecture — three stages (🟡 proposed)

The team currently proposes using **one main AI model** within a three-stage processing architecture. **The final choice of model, framework and implementation strategy ❓ is left to the AI team.**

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

### 8.1 Stage 01 — Data Collection & Preparation

**Goal:** collect, validate, prepare and unify customer-related data.

**Responsibilities:**
- Ingest customer profiles.
- Collect usage and billing data.
- Process complaints, suggestions and surveys.
- Extract relevant information from unstructured text (e.g. "my plan runs out before the end of the month" → `need: more_data`, `sentiment: negative`).
- Clean and normalize data — units, dates, regions.
- Identify missing or inconsistent data.
- Protect sensitive data (masking/pseudonymization).
- Generate structured customer records.

**Output:** a unified, structured customer profile ready for analysis (`CustomerProfile` + data-quality indicators).

**Implementation principle:** use conventional software, ETL and rules first, and AI only where needed (e.g. understanding free text). **No LLM is used for simple operations** that deterministic code performs more efficiently (aggregation, unit conversion, averages, format validation).

### 8.2 Stage 02 — Customer Needs Analysis & Segmentation

**Goal:** understand the customer's actual and expected need.

**Responsibilities:**
- Analyse historical consumption and compute current consumption.
- Forecast end-of-current-cycle consumption.
- Estimate the data depletion date.
- Forecast next billing cycle consumption.
- Detect sudden usage changes.
- Identify recurring needs.
- Analyse usage patterns by application/service (where available).
- Assess the suitability of the current plan.
- Identify switching or churn indicators **only when there is sufficient evidence**.

**Outputs:** customer segment, usage forecast, detected changes, plan-suitability assessment, supporting evidence, analysis explanation, and confidence/uncertainty where reliable.

> Note: most computations in this stage (averages, linear projection, statistical deviation detection) are **deterministic**; the model's role is to combine evidence and generate the explanation, and possibly advanced forecasting if the AI team decides so ❓.

### 8.3 Stage 03 — Market Intelligence & Personalized Offer Optimization

**Goal:** determine the most suitable action for each customer by combining the needs analysis with available plans, market offers and company policies.

**Responsibilities:**
- Compare the current plan with available internal plans.
- Compare relevant competitor offers.
- Evaluate price, allowance, benefits and eligibility.
- Identify suitable personalized offers.
- Balance customer satisfaction with company profitability.
- Recommend the appropriate action and timing.
- Generate an explainable recommendation.
- Generate a personalized notification (Arabic/English) when needed.

**Possible recommendation types** (`RecommendationType`):

| Value | Meaning |
|---|---|
| `upgrade_plan` | Upgrade the plan |
| `downgrade_plan` | Downgrade the plan |
| `keep_plan` | Keep the current plan |
| `discount_current_plan` | Discount on the current plan |
| `temporary_promotion` | Temporary promotional offer |
| `extra_data` | Extra data |
| `personalized_addon` | Personalized data add-on |
| `roaming_benefit` | Roaming benefits |
| `service_benefit` | Relevant service benefits |
| `competitive_match` | Match/counter an attractive competitor offer when commercially justified |
| `no_action` | No action — the customer is satisfied and the plan fits |

> **Important:** "the plan fits" does not necessarily mean "no action". A segment B customer may receive a targeted discount or a relevant benefit while staying on the same plan.

**Output:** a structured, explainable recommendation including: the proposed action, supporting reasons, estimated customer benefit, estimated business impact, and the recommended timing.

---

### 8.4 Stage 04 — Customer Engagement & Delivery (🟡 operational stage, not an AI model)

Added after UX-mentor review (December 2026). TelSense presents **four product stages**: three AI stages (01–03) plus **Stage 04 — Customer Engagement & Delivery**, which is an **operational execution stage**, not an AI model.

| Item | Content |
|---|---|
| Input | A recommendation **approved by an employee** (original or modified version) |
| Steps | Compose a personalized message (name, plan, remaining data, predicted usage, depletion date, offer, price, duration) → preview → choose channel and language → send now or schedule → track status → log the outcome |
| Statuses | `approved` (ready to send) → `scheduled` → `sent` → `delivered` / `failed` (retry) → `accepted` / `rejected` / `expired` |
| Guarantees | Never changes a subscription automatically; respects consent, channel eligibility and frequency caps; every action is audited |
| Prototype | Delivery is a **simulated service** (`frontend/src/services/messaging.ts`) behind a provider-neutral interface; no real messages are sent. API contract: [API_CONTRACT_V2_MESSAGING.md](API_CONTRACT_V2_MESSAGING.md) |

> ⚠️ **Cost separation:** messaging provider costs (SMS, push, e-mail) are **operational costs** and are **not** part of the AI-processing cost estimates in the research documents. The AI cost calculations are unchanged.

---

## 9. Customer segmentation

### 9.1 Segments

| Code | Segment | Definition |
|---|---|---|
| `upgrade_required` | **A — Upgrade Required** | The current plan is insufficient for the actual or expected need |
| `optimal_plan` | **B — Optimal Plan** | The current plan reasonably matches the need |
| `downgrade_opportunity` | **C — Downgrade Opportunity** | The current plan significantly exceeds the expected need |
| `insufficient_data` | **Insufficient / Uncertain** | Cannot be classified reliably (little or conflicting data) |

### 9.2 Proposed classification rules (🟡 initial values for discussion — not approved)

Define the fit ratio: `fitRatio = predictedCycleUsageGb / planAllowanceGb`

| Condition (proposed) | Segment |
|---|---|
| Usage history shorter than one full billing cycle (e.g. < 30 days) or low data quality | `insufficient_data` |
| `fitRatio ≥ 1.0` **or** forecast depletion date more than X days before renewal **or** add-on purchases in two of the last three cycles | `upgrade_required` |
| `fitRatio ≤ 0.5` for at least two consecutive cycles | `downgrade_opportunity` |
| Otherwise | `optimal_plan` |

Threshold values (1.0, 0.5, X days, number of cycles) ❓ are to be set by the AI team and must be calibrated on data.

### 9.3 Forecasting (🟡 proposed)

- **Current usage:** total consumption since the start of the cycle.
- **Daily rate:** average of the last N days (accounting for day-of-week patterns if possible).
- **End-of-cycle usage:** `currentUsage + dailyRate × daysRemaining`.
- **Depletion date:** `today + remainingAllowance / dailyRate` (if before renewal → alert).
- **Next cycle:** a simple time-series model or weighted average ❓ (final method is the AI team's decision).
- **Sudden-change detection:** e.g. the weekly rate deviating from the baseline by more than k standard deviations or a defined percentage ❓.

---

## 10. Smart plan & offer optimization

This is the **central feature** of TelSense V2. The system does **not** simply recommend larger or more expensive plans; it looks for the most suitable combination of:

plan fit · data allowance · price · discounts · personalized benefits · extra data · customer satisfaction · retention likelihood · company profitability.

### 10.1 Illustrative scenario A — customer on a plan larger than needed (hypothetical)

| Item | Value |
|---|---|
| Current plan | 100 GB |
| Monthly price | 200 SAR |
| Expected monthly usage | 20 GB (`fitRatio = 0.2` → segment C) |
| Alternative plan | 50 GB for 100 SAR |

| Option | Customer benefit (estimated) | Company impact (estimated) |
|---|---|---|
| Downgrade to 50 GB | Saves 100 SAR/month (1,200 SAR/year) | Revenue from this customer drops by 100 SAR/month, in exchange for a higher retention likelihood and avoiding losing the customer entirely (200 SAR/month) to a competitor |
| Discount on current plan (e.g. 20%) | Saves 40 SAR/month while keeping the allowance | Revenue drops by 40 SAR/month; suitable if the customer values the spare capacity |
| Policy-based personalized offer | Depends on the offer | Depends on the offer |

**The decision depends on:** churn risk, long-term customer value, company policy, and whether more suitable competitor offers exist. The system must **explain the trade-off** to the employee.

### 10.2 Illustrative scenario B — customer on a plan smaller than needed (hypothetical)

| Item | Value |
|---|---|
| Current plan | 150 GB |
| Monthly price | 300 SAR |
| Expected monthly usage | 180 GB (`fitRatio = 1.2` → segment A) |
| Expected shortfall | 30 GB |

Possible options: upgrade to a suitable plan · grant 30 GB extra · personalized data add-on · promotional benefit while keeping the current subscription.
The engine must compare each option's cost to the company (marginal cost of data, revenue impact) against its benefit to the customer and the retention likelihood.

> **Caution:** these figures are **hypothetical examples for illustration only** and are not real prices of any provider.

### 10.3 Intelligent data allocation — 🔬 requires validation

Exploratory idea: use surplus capacity in one segment to offer benefits to another segment. **Mandatory constraints:**

- Unused data is **not a physical asset** that is automatically transferred between customers.
- No customer's contracted allowance may be removed or redistributed without authorization.
- Any extra data or shared-capacity mechanism must be supported by the operator's billing systems, company policies, and customer consent where required.
- Personalized discounts and extra benefits are legitimate retention **alternatives**.
- Network capacity, marginal cost, revenue changes and expected retention value must be evaluated.

The exact optimization mechanism ❓ is **open for team discussion and validation**.

### 10.4 Proposed optimization logic (🟡 conceptual)

For each customer: generate a set of valid candidate actions (per eligibility and policy), and score each one:

```
score(action) = w1·customerBenefit + w2·retentionValueDelta − w3·offerCost + w4·revenueDelta − w5·policyRisk
```

Weights and constraints ❓ are to be defined with the team and must be configurable from the recommendation policies (Settings). The output is the best action + at least one alternative + the explanation.

---

## 11. Customer alerts & proactive actions

An alert system that identifies cases needing employee attention. **Every alert must explain why it was generated** (evidence and values).

| `AlertType` | Example |
|---|---|
| `data_depletion_risk` | Data expected to run out before renewal |
| `usage_spike` | Unexpected increase in consumption |
| `overprovisioned` | The plan significantly exceeds the need |
| `competitor_offer` | A competitor offers a plan that may be more suitable |
| `repeated_addons` | The customer repeatedly buys extra data |
| `negative_feedback_price_fit` | Feedback indicates dissatisfaction with price or plan fit |
| `needs_change` | Usage patterns indicate a change in need |
| `offer_available` | A suitable personalized offer is available |
| `churn_risk` | Churn-risk indicator (**an indicator, not a confirmation**) |

> ⚠️ **Rules:**
> - An attractive competitor offer alone is **not** presented as evidence that the customer will leave.
> - Churn alerts are **risk indicators**, not confirmed customer intentions, and are shown with probabilistic wording.

**Alert priority** (`AlertSeverity`): `high` · `medium` · `low`.
**Alert status** (`AlertStatus`): `open` · `in_review` · `actioned` · `dismissed` · `expired`.

---

## 12. Personalized notifications

The system supports:
- Recommendations reviewed by an employee before sending.
- Scheduled notifications, mid-cycle notifications, pre-renewal notifications.
- Automatic notifications **only within company-approved policies**.
- Personalized messages in Arabic and English.
- Delivery via the company's existing channels.

**Channels** (`NotificationChannel`): `sms` · `email` · `app_push` · `crm`.

The system **suggests the best timing** based on need and billing cycle (e.g. 3–5 days before forecast depletion, or one week before renewal) ❓ exact values to be discussed.

> ⚠️ **Controls:**
> - Automatic notifications respect customer preferences, consent requirements, company policies and frequency caps.
> - **No plan is ever changed automatically** without the required customer authorization.

**Notification statuses** (`NotificationStatus`):

| Value | Meaning |
|---|---|
| `pending` | Awaiting review |
| `approved` | Approved by an employee — ready to send (Stage 04) |
| `scheduled` | Scheduled |
| `sent` | Sent |
| `delivered` | Delivered (where the channel provides this information) |
| `accepted` | Customer accepted the offer |
| `rejected` | Rejected by the customer or the employee |
| `expired` | Expired |
| `failed` | Delivery failed (simulated) — can be retried; every attempt is logged |

In the hackathon MVP, sending is a **simulation** only.

---

## 13. Proposed information architecture — 🟡

> Proposed until reviewed by the team. The current application (V1) has a different structure — see Section 22.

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

### 13.1 Overview
Total customers analysed · segment distribution · counts of upgrade required / optimal plan / downgrade opportunity · churn-risk indicators · pending recommendations · proactive alerts · estimated customer savings · estimated business impact · geographic overview · AI processing activity.

### 13.2 Customers
Searchable list · filters (region, current plan, segment, risk indicators) · analysis status · navigation to the customer profile.

### 13.3 Customer 360°
Profile and subscription history · previous provider (if known) · current plan and price · billing cycle and renewal date · usage and remaining balance · forecast depletion date · forecast end-of-cycle usage · forecast next-cycle usage · historical charts · usage by application/category · sudden changes · related complaints and suggestions · plan-fit classification · market comparisons · personalized recommendations and their explanation · alert and notification history.

### 13.4 Customer Segmentation
The four segments (A, B, C, insufficient data) · segment distribution · trends over time · filters and customer lists per segment.

### 13.5 AI Pipelines
Three-stage workflow · input data · per-stage outputs · analysis status · processing log · errors and missing data · model information · processing time · token usage and cost where available · customer analysis progress.

### 13.6 Market Intelligence
Competitor plans · public offers and campaigns · price and allowance comparisons · eligibility · last-updated date · source references · market changes.

### 13.7 Smart Recommendations (Recommendations & Offers)
One workspace with tabs: pending review · ready to send · scheduled · sent · rejected · no action · all · delivery log. Each recommendation opens a review workspace: original AI recommendation (preserved) · evidence and usage · alternatives · modification of plan, data, price, discount, duration, benefits and message with validation and a live financial comparison · approve original or modified · reject · no action · Stage 04 message preview, scheduling and simulated delivery. Roles are labelled explicitly: generated by TelSense AI · reviewer · approver · customer recipient.

### 13.8 Alerts & Actions
Need alerts · abnormal usage · depletion alerts · churn-risk indicators · recommended intervention · notification approval and scheduling · action history.

### 13.9 Regional Insights
We keep the **interactive Saudi Arabia map** concept, with its purpose updated to show: geographic distribution of needs · who needs an upgrade by region · optimal plans · downgrade opportunities · usage trends · regional anomalies · churn-risk indicators · regional offer opportunities.

- Use **normalized percentages** relative to the number of analysed customers in each region.
- Multiple map display modes and accessible colour legends.
- ⚠️ Usage or complaint data is **never presented** as verified network-coverage measurements.

### 13.10 Reports & Business Impact
Segmentation reports · plan-fit trends · recommendation acceptance rates · customer savings · forecast performance · retention indicators · estimated revenue impact · offer cost · AI processing cost · recommendation effectiveness.
**Measured results must be clearly distinguished from estimated results.**

### 13.11 Data Sources
Customer records · usage · billing · feedback · surveys · market offers · import and integration status · data-quality indicators.

### 13.12 Settings
User management · Admin and Employee roles · permissions · notification policies · recommendation policies · Arabic and English · light and dark mode.

---

## 14. Core user flows — 🟡

The flows are connected: data (1) feeds analysis (2), which produces segmentation (3), alerts (9) and recommendations (5–8); the employee reviews them in Customer 360° (4) and approves them (10); they become notifications (11); outcomes are tracked (13) and reflected in the map and reports (12).

### 14.1 Customer data ingestion and preparation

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
Data-quality indicators (completeness, inconsistencies) are recorded and shown on the Data Sources page.

### 14.2 Three-stage customer analysis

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

### 14.3 Customer segmentation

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
Thresholds are proposed (Section 9.2).

### 14.4 Customer 360° review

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

### 14.5 Plan upgrade recommendation

```mermaid
flowchart LR
  A[Segment A] --> C[Candidate actions:<br/>upgrade · extra_data · addon · promotion]
  C --> E[Evaluate cost, revenue, benefit, eligibility]
  E --> B[Best action + alternative]
  B --> X[Explanation:<br/>predicted 180 GB vs 150 GB plan,<br/>depletion on day 24]
  X --> REV[Employee review]
```

### 14.6 Plan downgrade recommendation

```mermaid
flowchart LR
  C[Segment C] --> O[Options:<br/>downgrade · discount_current_plan · keep]
  O --> T[Trade-off: customer saving vs revenue change<br/>vs retention value]
  T --> P{Within policy?}
  P -- yes --> REV[Employee review]
  P -- no --> ESC[Escalate to Admin]
```

### 14.7 Discount or personalized benefit on the current plan

```mermaid
flowchart LR
  B[Segment B or retention signal] --> W{Signal present?<br/>tenure, feedback, competitor, renewal soon}
  W -- no --> NA[no_action]
  W -- yes --> BEN[discount · roaming_benefit · service_benefit · temporary_promotion]
  BEN --> COST[Offer cost vs retention value]
  COST --> REV[Employee review]
```

### 14.8 Competitor offer evaluation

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

### 14.9 Proactive alert generation

```mermaid
flowchart LR
  AN[Daily analysis refresh] --> RULES[Alert rules:<br/>depletion, spike, overprovisioned,<br/>add-ons, feedback, competitor]
  RULES --> DEDUP[De-duplicate & prioritise]
  DEDUP --> AL[Alert with reason + evidence]
  AL --> Q[Alerts & Actions queue]
  Q --> EMP[Employee acts → recommendation / notification / dismiss]
```

### 14.10 Employee recommendation approval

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

### 14.11 Notification scheduling and delivery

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

### 14.12 Admin geographic analysis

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

### 14.13 Recommendation outcome tracking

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

## 15. Conceptual technical architecture — 🟡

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

| Component | Status |
|---|---|
| React Frontend | ✅ Exists (V1) — screens need rebuilding for V2 |
| Backend APIs | ❓ Framework not decided |
| Customer Data Storage | ❓ Database not decided |
| AI Analysis Engine | ❓ Model and provider not decided (proposal: one main model) |
| Notification Service | 🟡 Simulated in MVP |
| Market Intelligence | 🟡 Structured dataset in MVP |

---

## 16. Conceptual data models & proposed contracts — 🟡

> **Everything in this section is proposed** and awaits approval by the AI & Backend team. No endpoints are approved. The V1 contract in `docs/API_CONTRACT.md` is historical and belongs to the current application.

### 16.1 General conventions

| Item | Proposed rule |
|---|---|
| Identifiers | Prefixed strings: `CUS-000123`, `PLN-…`, `SUB-…`, `REC-…`, `ALR-…`, `NTF-…`, `RUN-…`, `OFR-…` |
| Timestamps | ISO 8601 in UTC, e.g. `"2026-12-07T09:30:00Z"`; date-only `"2026-12-20"` |
| Money | `amountSar` decimal number in Saudi riyals (SAR) |
| Data | `…Gb` in gigabytes (decimal); calls `…Minutes`; messages `…Count` |
| Ratios | `0..1` for probabilities and confidence; `…Pct` for display percentages 0–100 |
| Bilingual text | `{ "ar": "…", "en": "…" }` (`L10n`) |
| Empty values | Explicit `null` for optional fields; nullable fields are marked `?` |
| Synthetic data | `"isSynthetic": true` on every synthetic record |

### 16.2 Enumerations

| Name | Values |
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

### 16.3 Entities

| Entity | Main fields (type) |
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

### 16.4 Example — Stage 01 input and output

**Input (raw aggregate):**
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
(The feedback text is kept in its original Arabic, as received from the customer. Translation: "My plan runs out before the end of the month and I have to buy add-ons.")

**Output (unified profile):**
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

### 16.5 Example — Stage 02 output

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

### 16.6 Example — Stage 03 output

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

### 16.7 Additional entity examples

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
(Note: `sourceUrl` and `planName` in the example are fictitious, for illustration only.)

---

## 17. Business logic & evaluation

### 17.1 Principles
- The engine balances **customer benefit and business impact together**.
- We **do not assume** that discounts, upgrades or extra data always increase profitability; every action has a cost and a revenue impact.
- Explicit distinction between: **hypothetical calculation** (illustrative example) · **estimated impact** (from a model/assumptions) · **empirically measured result** (from actual data after deployment).

### 17.2 Proposed evaluation metrics

| Metric | Proposed method |
|---|---|
| Usage forecast accuracy | MAE / MAPE between forecast and actual end-of-cycle usage |
| Segmentation accuracy | Comparison against reference labels (synthetic or expert-reviewed) |
| Recommendation suitability | Employee/expert rating + modification and rejection rate |
| Offer acceptance rate | accepted / sent |
| Customer savings | Total monthly savings of accepted recommendations |
| Customer satisfaction | Survey or proxy indicator |
| Revenue impact | Before/after revenue difference against a control group where possible |
| Expected retention value | Estimated — clearly labelled |
| Cost per customer analysis | (compute + tokens) / number of customers |
| Processing time | p50 / p95 per stage |
| Token usage | Per stage and per customer |
| Data completeness | Average completenessPct |

---

## 18. MVP scope & limitations

### 18.1 Essential MVP
- Admin and Employee workspaces.
- Customer data ingestion using structured or **labelled synthetic** data.
- Customer 360° profiles.
- Usage analysis and forecasting.
- Three-stage processing.
- Customer segmentation.
- Personalized plan and offer recommendations.
- Proactive alerts.
- Market offer comparison from a structured dataset.
- Notification simulation.
- Dashboard and geographic analytics.
- Basic reports.

### 18.2 Requires technical validation 🔬
Usage by application · previous-provider history · real-time competitor offer ingestion · reliable churn prediction · actual automatic notification delivery · live integrations with telecom systems · intelligent data allocation · commercial offer optimization · access to real customer records.

### 18.3 Out of scope ⛔
A standalone customer-service ticketing platform · complaint-resolution task management as the primary workflow · a standalone customer portal · standalone loyalty-program management · full replacement of the billing system · any undocumented customer monitoring or access to private application content.

---

## 19. Privacy & security

1. **Data minimization:** collect and process only what is needed for needs analysis.
2. **Compliance:** adhere to relevant Saudi regulations (e.g. the Personal Data Protection Law, PDPL) and Communications, Space & Technology Commission regulations — ❓ legal review required before any use of real data.
3. **Masking:** mask or tokenize personal identifiers (phone numbers, names) before sending any data to AI models; feedback text is scrubbed of personal data.
4. **No private content:** no access to application or message content; usage by application (if any) is aggregated volumes by category only.
5. **Consent and preferences:** respect customer consent for contact channels and frequency caps.
6. **No automatic plan changes** without customer authorization.
7. **Access control:** role-based permissions, employee approval limits, and an audit log of every approval/rejection/send.
8. **Secrets:** no keys or passwords in the repository; use a local `.env` and `.env.example` with placeholder values.
9. **Synthetic data:** all hackathon demo data is synthetic and labelled `isSynthetic`.
10. **Competitor offers:** only from verified public sources, with source and verification date.
11. **Fairness:** review that recommendations do not lead to unfair treatment of particular groups or regions.

---

## 20. Team & responsibilities

**Team:** Knights

| Member | Role |
|---|---|
| **Mohammed Sultan Alqahtani** — **Team Leader** | AI & Backend Development |
| **Fares Sultan Albogami** | AI & Backend Development |
| **Abdullah Salem Alomari** | AI & Backend Development |
| **Alwaleed Fawaz Alshammari** | AI & Backend Development |
| **Mohammed Musaed Alruqi** | UI/UX Design & Frontend Development |

**Mohammed Alruqi's responsibilities:** information architecture · user flows · design system · UI/UX design · React and TypeScript development · connecting the frontend to backend APIs · usability and UI testing.

> Do not assign specific AI models, backend modules or additional individual technical responsibilities to the other four members **until they agree on the work distribution**.

---

## 21. Visual identity & design system

**The product scope changes; the visual identity does not.**

| Element | Value |
|---|---|
| Logo | Approved logo in `frontend/public/brand/` — used as-is without modification |
| Focus Purple | `#4C1571` |
| Midnight | `#060C36` |
| Soft Lilac | `#DAB9F1` |
| Signal Mint | `#A4E5CF` |
| Fonts | IBM Plex Sans Arabic · IBM Plex Sans (and IBM Plex Mono for numbers/code) |
| Direction | Arabic RTL and English LTR |
| Modes | Light and dark |
| Source | `design-system/tokens.json` (single source of truth) · `design-system/tokens.css` (generated) · [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) |

V1 components specific to tickets, plans and tasks (e.g. ticket statuses) remain a historical reference; V2 components (segment badges, recommendation card, forecast chart…) will be added to the design system later using the same tokens.

---

## 22. Implementation status

### 22.1 V1 — exists and deployed (historical)

- **URL:** https://telsense-prototype.vercel.app — **represents the previous implementation (V1)** until V2 is developed.
- **Folder:** `frontend/` (React 18 + TypeScript + Vite), simulated demo data in the browser (localStorage), no backend.
- **V1 concept:** "From customer voice to decision" — turning **customer feedback** (complaints/suggestions) through a cost-tiered three-stage AI pipeline into action plans approved by a manager, then tasks for employees and updates for the customer.
- **Reusable in V2:** identity and design system, application shell and navigation, i18n (Arabic/English), light/dark modes, interactive Saudi map, chart components, AI pipelines screen (stages, tokens, cost), onboarding tour, the human-approval concept.
- **Will change:** the customer portal (out of V2 scope), tickets, action plans and tasks as the primary workflow, the meaning of the three stages, demo data.

### 22.2 V2 — this document

| Area | Status |
|---|---|
| Product scope and documentation | 🟡 Draft for review (this document) |
| V2 UI | Not started — later phase after team review |
| Backend | Not started — ❓ technical decisions pending |
| AI pipeline | Not started — ❓ model and framework pending |
| Synthetic data for V2 | Not created yet |

---

## 23. Pending decisions & open questions

### 23.1 Technical ❓
1. Backend framework and programming language.
2. Database and its hosting (free options only).
3. Main model, provider and hosting method (API or open source) — and whether a single model is actually used for all stages.
4. Forecasting approach (deterministic, statistical, machine learning) and segmentation and alert thresholds.
5. Final API shape (REST/GraphQL, endpoints, authentication).
6. Pipeline execution: daily batch, on demand, or both; live UI updates (polling/SSE).
7. Synthetic data generation: volume, distributions, regions, scenarios.
8. Source of competitor offer data and how it is updated and verified.

### 23.2 Business & product ❓
1. Optimization function weights and constraints (customer satisfaction vs profitability).
2. Employee permission limits (discount percentage/value) and escalation rules.
3. Notification policies: timing, frequency caps, when automatic sending is allowed.
4. How to present and measure "retention value" without unproven claims.
5. Whether "intelligent data allocation" is supported in the MVP or remains a future concept.
6. Final regional map modes and indicators.
7. Work distribution among the AI & Backend team members.
8. Whether V1 stays deployed at the same URL during V2 development or moves to another URL.


### 23.3 Proposed business model (proposed — not signed agreements)

Kept consistent across the pitch deck, the Q&A and this document. Nothing below is an agreement with any operator.

- **Model:** B2B SaaS.
- **Buyer:** telecom operators (stc, Mobily, Zain).
- **Decision-maker:** Customer Value Management (CVM).
- **Daily users:** customer-retention teams.
- **Positioning:** TelSense is an intelligence layer that complements existing CVM systems. It does not replace them.
- **Commercial steps:**
  1. A paid 3-month pilot, with impact measured against a comparison group.
  2. An annual licence priced by the number of analysed subscribers.
  3. One-time integration fees. Deployment hosted in Saudi Arabia is a proposed approach and is not implemented.
- **Expansion path:**
  - stc first, then Mobily and Zain.
  - Then GCC markets through regional operator groups; for example, the stc Group owns 51.84% of stc Kuwait and 100% of stc Bahrain (stc 2025 annual report, subsidiaries page).
- **Out of scope here:** no prices, revenue projections, costs or profit figures are part of this model.
- **Verified market context:** in Q4 2025 stc had 30.0M mobile subscribers in KSA:
  - 22.2M prepaid (74%).
  - 6.5M postpaid.
  - 1.3M M2M.

  Source: [stc Year-End 2025 press release](https://www.stc.com/content/dam/groupsites/ar/pdf/Press-Release-YearEnd-2025-EN.pdf), p.6 (unaudited). No claim is made that prepaid customers churn more.

---

## 24. Version history

| Version | Date | Change |
|---|---|---|
| 1.0 (V1) | 2026-12-06 | First application: customer feedback analysis → action plans → tasks; deployed on Vercel |
| 2.0.0-draft | 2026-12-07 | Product scope update after mentor discussions: focus on Challenges 1.1 and 1.2, customer needs intelligence, A/B/C segmentation, offer optimization, proactive alerts and notifications |
| 2.0.0-draft (rev. 1) | 2026-12-07 | English version becomes canonical; Arabic version kept as `TELSENSE_MASTER_CONTEXT_AR.md` with identical content |
| 2.0.0-draft (rev. 2) | 2026-12-08 | Added §23.3 proposed business model (proposed — not signed agreements) |

---

## 25. Glossary

| Term | Meaning |
|---|---|
| Customer 360° | A comprehensive view of all customer data, analysis and recommendations in one place |
| fitRatio | Forecast cycle usage ÷ plan allowance |
| Depletion date | Forecast date on which the data balance runs out |
| Billing cycle | Billing period (usually monthly) between two dates |
| Churn indicator | A probabilistic indicator of the customer's switching risk — not a confirmation |
| Overprovisioned / Underprovisioned | Plan larger / smaller than the customer's need |
| Add-on | Data or a service purchased on top of the plan |
| MVNO | Mobile virtual network operator using another operator's network |
| Synthetic data | Data generated for testing and demonstration; not real customer data |
| Human-in-the-loop | A human reviews and approves AI decisions |
