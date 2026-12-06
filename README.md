# TelSense

**من صوت العميل إلى القرار** — a platform that turns telecom customer feedback into approved, assigned and tracked actions.

Team **Knights** · Telecom Hackathon · Customer Needs Analysis track
Live demo: https://telsense-prototype.vercel.app

## Agreed scope

1. Collect feedback from five sources: customer portal, review platforms, customer-service calls, surveys, manual import.
2. Analyse it with a **cost-tiered, multi-stage AI pipeline**:
   - **S1** low-cost model: clean, extract, mask PII, drop duplicates/spam (all tickets).
   - **S2** mid-cost model: classify, prioritise, cluster similar tickets (≈85%).
   - **S3** advanced model: root causes + action plan, only for recurring/critical clusters (≈5%).
   Conditional gates between stages decide whether to continue or stop.
3. Human approval of AI-generated action plans (approve / edit / reject).
4. Task assignment to departments and employees, progress tracking, and status updates back to the customer.
5. Dashboards: overview KPIs, regional insights (Saudi map), tickets, pipelines and AI cost, reports.

Out of scope unless the team agrees otherwise: continuous customer-behaviour analysis, usage prediction, plan recommendations.

## Current state

The frontend is complete and runs entirely on **mock data in the browser** (no backend yet). Backend and AI pipeline are the next phase — see [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

## Repository layout

```
frontend/        React + TypeScript + Vite app (deployed to Vercel)
backend/         Backend API (to be built by the AI & Backend team)
ai/              AI pipeline stages, prompts, evaluation (to be built)
docs/            Architecture, API contract, IA & user flows, pitch deck
design-system/   tokens.json (source of truth), tokens.css, design-system PDF & sources
DESIGN_SYSTEM.md Approved design system and branding rules
CONTRIBUTING.md  Branching, PR and review workflow
CLAUDE.md        Guidance for AI coding assistants working in this repo
```

## Run locally

Requires Node.js 18+ (20 LTS recommended).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into frontend/dist
```

`npm run dev` and `npm run build` first sync `design-system/tokens.{css,json}` into `frontend/src/design/`.

## Tech stack

| Area | Stack |
|---|---|
| Frontend | React 18, TypeScript 5, Vite 5, lucide-react, IBM Plex Sans Arabic / Sans / Mono (bundled) |
| State (current) | React context + reducer, persisted to `localStorage` (mock data) |
| Hosting | Vercel (Hobby), root directory `frontend/` |
| Backend / AI | To be decided by the AI & Backend team (pending approval) |

## Team

| Member | Area |
|---|---|
| Mohammed Alqahtani — **Team Leader** | AI Engineering · Backend · AI Pipelines · Data Processing · API Development |
| Fares Albogami | AI Engineering · Backend · AI Pipelines · Data Processing · API Development |
| Abdullah Alomari | AI Engineering · Backend · AI Pipelines · Data Processing · API Development |
| Alwaleed Alshammari | AI Engineering · Backend · AI Pipelines · Data Processing · API Development |
| Mohammed Alruqi | UI/UX Design · Frontend (React + TypeScript) · Design System · Frontend API integration |

Individual responsibilities beyond these areas are assigned only with team approval.

## Workflow

`main` (stable, deployed) ← `develop` (integration) ← short-lived feature branches. Details in [CONTRIBUTING.md](CONTRIBUTING.md).
