# CLAUDE.md — guidance for Claude Code

Follow [AGENTS.md](AGENTS.md); it applies to Claude Code too. Read, in order: [README.md](README.md) → [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md) (**canonical V2 product and technical reference, English**; Arabic version with identical content: [docs/TELSENSE_MASTER_CONTEXT_AR.md](docs/TELSENSE_MASTER_CONTEXT_AR.md)) → [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) → approved architecture/API docs for your area.

## Product in one paragraph

TelSense V2 (proposed, under team review) is an internal B2B customer-needs intelligence platform for telecom providers: unify customer data → forecast usage and detect sudden changes → classify plan fit (A Upgrade Required · B Optimal Plan · C Downgrade Opportunity · Insufficient Data) → compare internal plans and public competitor offers → recommend an explainable, personalized action and notification for employee approval. Track 01 — Customer Needs Analysis, Challenges 1.1 and 1.2.

## Current code = V2 frontend prototype (simulated data)

- `frontend/` — React 18 + TypeScript + Vite; V2 UX per [docs/INFORMATION_ARCHITECTURE.md](docs/INFORMATION_ARCHITECTURE.md) (overview, customers + Customer 360°, segmentation, AI pipelines, market intelligence, recommendations & offers, alerts & notifications, regional insights, reports, data sources, settings; admin/employee demo roles; public welcome page at the root and a single 9-step interactive Guided Tour). **Frontend only:** deterministic synthetic data, mock engine and mock services; no backend, no LLM, no live integrations. Deployed at https://telsense-prototype.vercel.app (Vercel root directory `frontend/`).
- Synthetic data `src/store/seed.ts` (regenerated in memory), reference data `src/store/reference.ts`, types `src/store/types.ts` (Master Context §16 shapes), state/reducer `src/store/demo.tsx` (only mutable overrides persist in `localStorage`), mock engine `src/services/engine.ts`, swappable API seam `src/services/api.ts`, strings `src/i18n/strings.ts`.
- Segmentation thresholds, forecasting method, permissions and approval limits in the UI are **proposed defaults**, editable in the demo — not approved production rules.
- `docs/ARCHITECTURE.md` and `docs/API_CONTRACT.md` describe V1 and are historical.
- `backend/`, `ai/` — empty placeholders owned by the AI & Backend team.

## Commands

```bash
cd frontend && npm install
npm run dev        # :5173
npm run build      # tokens sync + tsc -b + vite build (must pass)
npm run typecheck
```

## Conventions

- All UI text through `t()` with `[ar, en]` strings; data text as `{ ar, en }`.
- CSS custom properties from tokens only (`--ts-*`); logical properties for RTL/LTR; Western digits.
- Hash routes `#/<role>/<page>/<id>`.

## Hard rules

- Do not invent or assume approval of backend framework, database, AI provider/model, endpoints, thresholds or optimization weights.
- Do not implement backend/AI features unless the requesting member owns that area.
- Do not redesign the UI or change the logo, brand colours, fonts or tokens without team approval.
- Never commit secrets. Autonomous team workflow (CONTRIBUTING.md): direct pushes to `main` and self-merged PRs are allowed for team members — pull/rebase and pass `npm run build` first; use a branch + PR for significant changes.
- Never force-push, delete `main`/`develop`, move/delete tags (`v2.0.0-stable`, `v1.0.0-final`) or rewrite pushed history; undo with `git revert`.
- Never present simulated integrations or estimated savings as verified.

## Research context for V2 work

Read the [Master Context](docs/TELSENSE_MASTER_CONTEXT.md) for product requirements and scope. Before working on customer analytics, usage forecasting, segmentation, plan recommendations, personalized offers, business impact dashboards, AI processing costs, economic feasibility or hackathon presentations, consult the [V2 research context](docs/research/TELSENSE_RESEARCH_CONTEXT.md). Use the [pitch statistics](docs/research/TELSENSE_PITCH_KEY_STATISTICS.md) when preparing slides and the [Arabic report](docs/research/TelSense_Market_Research_V2.pdf) when briefing reviewers.

Cite the original publisher, reporting period, geography and limitations. Distinguish official published statistics and scientific findings from financial assumptions, simulated data, estimated operating costs, proposed capabilities and experimentally validated TelSense outcomes. Treat V1 complaint-management research as historical. Product and commercial decisions retain the status assigned by the Master Context.
