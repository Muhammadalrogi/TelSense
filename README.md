<p align="center">
  <img src="frontend/public/brand/logo-primary-light.png" alt="TelSense" width="280">
</p>

<h1 align="center">TelSense</h1>

<p align="center">
  <b>AI-powered customer needs intelligence &amp; decision support for telecom providers</b><br>
  The right plan or offer, for the right customer, at the right time.
</p>

<p align="center">
  Team <b>Knights</b> · Telecom Hackathon · <b>Track 01 — Customer Needs Analysis</b>
</p>

> **Status:** TelSense **V2** is a *proposed* product direction under team review. The deployed app is a **V2 frontend prototype with simulated data only**. It is not connected to a backend, AI model or live operator integration. See [Implementation status](#implementation-status).

## For judges — try it in 3 minutes

1. Open **https://telsense-prototype.vercel.app** on a phone or a laptop. No sign-up is needed.
2. On the welcome page, choose **Start the Guided Tour**. It is a single 9-step interactive tour that follows one customer from the unified profile to an approved, previewed recommendation.
3. Or open the **Admin workspace** or **Employee workspace** from the welcome page and explore freely.

What you see is real UI running on **deterministic synthetic data** and a mock engine in the browser:

- No real customer data, no live integrations and no real messages are sent.
- Impact figures in the app are estimates.
- Segmentation thresholds, forecasting method, permissions and approval limits are *proposed defaults*, editable in the demo.

To run it locally, see [Local development](#local-development).

## Track alignment

| Challenge | Focus |
|---|---|
| **1.1 Choosing the Right Plan** | Primary — plan-suitability analysis, segmentation, offer optimization |
| **1.2 Predicting Sudden Changes in Usage** | Primary — usage forecasting, depletion dates, change detection, proactive alerts |
| 1.3 Making Coverage Maps Clear and Useful | Supporting — regional map of customer *needs* (not network coverage measurements) |

## Problem

Telecom customers are often on plans that don't match their real needs: some pay for capacity they never use, others run out before renewal and keep buying add-ons. Providers usually react late — after a complaint or a switch to a competitor — because usage, billing, profile, feedback and market data live in separate systems, offers are generic, and analytics rarely explain *why*.

## Solution

TelSense is an internal B2B platform that unifies customer data, predicts each customer's needs, evaluates whether their current plan fits, compares internal plans and public competitor offers, and recommends a **personalized, explainable action** — with the best timing and a ready-to-send Arabic/English message — that balances customer benefit and business profitability. Employees review and approve; plan changes never happen without customer authorization.

## Core innovation

- **Smart plan & offer optimization** — not "upsell the biggest plan": the engine may recommend an upgrade, a downgrade, a discount on the current plan, extra data, a benefit, or no action.
- **Proactive, prediction-driven** — act before data runs out or before renewal, not after a complaint.
- **Explainable** — every segment, alert and recommendation shows its evidence, estimated customer benefit and estimated business impact.
- **Cost-aware AI** — deterministic code for simple operations, AI where it adds value.

## Three AI stages + one operational stage (proposed)

| Stage | Purpose | Output |
|---|---|---|
| **01 · Data Collection & Preparation** | Ingest, validate, clean and unify profile, usage, billing, feedback; protect sensitive data | Unified customer profile |
| **02 · Customer Needs Analysis & Segmentation** | Forecast usage and depletion, detect sudden changes, assess plan suitability | Segment **A** Upgrade Required · **B** Optimal Plan · **C** Downgrade Opportunity · Insufficient Data |
| **03 · Market Intelligence & Offer Optimization** | Compare internal plans and competitor offers, apply policies and economics | Explainable recommendation + timing + personalized notification |
| **04 · Customer Engagement & Delivery** — *operational, not an AI model* | After employee approval: personalised message, preview, channel, send now / schedule, delivery tracking, retry, audit. Never changes a subscription automatically | Delivered message + customer response (🧪 simulated in the prototype — no real messages) |

Model, framework and implementation are still to be decided by the AI team. Messaging provider costs for Stage 04 are operational and reported separately from the AI cost estimates.

## Primary features (V2, proposed)

Overview dashboard · Customers & **Customer 360°** · Customer segmentation · AI pipelines monitor · Market intelligence · Recommendations & offers with approval workflow · Proactive alerts & actions · Personalized notifications (simulated in MVP) · Regional insights map · Reports & business impact · Data sources · Settings (roles, policies, Arabic/English, light/dark).

## Target users

Internal telecom staff only — **Admin** (organization-wide monitoring, policies, users, business impact) and **Employee** (customer review, recommendation approval, notifications). No standalone customer portal in the current scope.

## Repository structure

```
frontend/        React + TypeScript + Vite app (V2 frontend prototype, simulated data; deployed to Vercel)
backend/         Placeholder on main; backend work in progress on the `develop` branch (AI & Backend team)
ai/              Placeholder on main; AI pipeline work in progress on the `develop` branch (AI & Backend team)
docs/            Master context (V2), architecture, API contracts, IA & user flows, pitch
design-system/   tokens.json (source of truth), tokens.css, design-system PDF & sources
AGENTS.md        Instructions for AI coding assistants
CLAUDE.md        Claude Code instructions
DESIGN_SYSTEM.md Approved design system & brand rules
CONTRIBUTING.md  Team workflow, rollback & deployments
```

## Team

| Member | Role |
|---|---|
| Mohammed Sultan Alqahtani — **Team Leader** | AI & Backend Development |
| Fares Sultan Albogami | AI & Backend Development |
| Abdullah Salem Alomari | AI & Backend Development |
| Alwaleed Fawaz Alshammari | AI & Backend Development |
| Mohammed Musaed Alruqi | UI/UX Design & Frontend Development (IA, user flows, design system, React/TypeScript, API integration, usability testing) |

Individual AI/backend responsibilities will be assigned once the team agrees on the work distribution.

## Local development

Requires Node.js 18+ (20 LTS recommended).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # tokens sync + type-check + production build
```

## Documentation

| Document | Purpose |
|---|---|
| [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md) | **Canonical V2 product & technical reference (English, primary)** — scope, AI stages, segmentation, offers, IA, user flows, data contracts, MVP, open decisions |
| [docs/TELSENSE_MASTER_CONTEXT_AR.md](docs/TELSENSE_MASTER_CONTEXT_AR.md) | Arabic version of the master context — identical content; the English version prevails if they differ |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Design system, tokens, brand rules |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Team access, autonomous workflow, rollback, deployments |
| [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) | Rules for AI coding assistants |
| [docs/DOCS_AUDIT.md](docs/DOCS_AUDIT.md) | Which documents are V1 / superseded and need revision |
| [docs/API_CONTRACT_V2_MESSAGING.md](docs/API_CONTRACT_V2_MESSAGING.md) | Proposed Stage 04 messaging contract (not implemented; simulated in the prototype) |
| [docs/ux/TELSENSE_MENTOR_FEEDBACK_IMPLEMENTATION.md](docs/ux/TELSENSE_MENTOR_FEEDBACK_IMPLEMENTATION.md) | UX-mentor feedback: AI insights, Smart Recommendations workspace, Stage 04, tours |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | **V1 (historical)** architecture and API proposal |
| [docs/pitch/](docs/pitch/) | **V1 (historical)** pitch deck. The final V2 hackathon deck is submitted separately |

## Implementation status

| | Status |
|---|---|
| **V1** — customer-feedback → AI analysis → action plans → tasks | ⏹ Superseded. Last V1 build: `main@e22c172` (rollback reference) |
| **V2 frontend** — all 11 sections, Customer 360°, TelSense AI Insights, Smart Recommendations review workspace (modify → approve → Stage 04 simulated delivery), map, reports, public welcome page + a single interactive Guided Tour, AR/EN, light/dark, responsive | ✅ Prototype with deterministic **synthetic** data and a mock engine. Live: **https://telsense-prototype.vercel.app** |
| **V2 backend & AI** | 🟡 In progress on the `develop` branch (an experimental FastAPI service and a Python `telsense_ai` package with tests), owned by the AI & Backend team. **Not merged into `main`, not deployed, and not used by the live prototype.** Framework, database, model and endpoints remain team decisions; post-hackathon items are tracked in the *Post-hackathon backlog* milestone |

## Use of AI assistance

Parts of this repository were written with an AI coding assistant, **Claude Code (Anthropic)**, under the team's direction and review. This includes frontend code, documentation and repository housekeeping. Commits it helped author carry a `Co-Authored-By: Claude` trailer, and PRs it opened say so in their description. Project instructions for AI assistants are in [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md). The deployed prototype itself does **not** call any AI model or LLM.

## Brand

Approved TelSense logo · Focus Purple `#4C1571` · Midnight `#060C36` · Soft Lilac `#DAB9F1` · Signal Mint `#A4E5CF` · IBM Plex Sans Arabic / IBM Plex Sans · Arabic RTL & English LTR · light & dark themes. The product scope is changing; the visual identity is not.
