# CLAUDE.md — guidance for AI coding assistants

TelSense: telecom customer feedback → multi-stage AI analysis → human-approved action plans → tasks → customer updates. Arabic-first (RTL) with English. See README.md for scope.

## Layout
- `frontend/` — React 18 + TypeScript + Vite. Deployed on Vercel with root directory `frontend/` (`frontend/vercel.json`). Mock data only, persisted in `localStorage`.
- `backend/`, `ai/` — owned by the AI & Backend team. Do not implement backend or AI features unless the requesting member owns that area.
- `design-system/tokens.json` is the single source of truth for tokens; `tokens.css` is generated. `frontend/scripts/sync-tokens.mjs` copies both into `frontend/src/design/` before dev/build.
- `docs/API_CONTRACT.md` — proposed API (pending approval). Keep it in sync with any API change.

## Commands
```bash
cd frontend && npm install
npm run dev        # :5173
npm run build      # tokens sync + tsc -b + vite build (must pass before any PR)
npm run typecheck
```

## Frontend conventions
- State: `src/store/demo.tsx` (context + reducer actions such as SUBMIT, APPROVE_PLAN, ASSIGN_TASKS); types in `src/store/types.ts`; seed data in `src/store/seed.ts`; models/prices/regions in `src/store/reference.ts`.
- Text: all UI strings go through `src/i18n/strings.ts` (`[ar, en]`) and `t()`; data text uses `L10n` `{ar, en}`.
- Styling: CSS custom properties from tokens only (`--ts-*`); no hard-coded colours. Use logical properties (`margin-inline-start`, etc.) so RTL/LTR both work.
- Numbers: Western digits in both languages (see `makeFormatters`).
- Routing: hash routes `#/<role>/<page>/<id>`.

## Rules
- Do not redesign UI, alter the logo (`frontend/public/brand/`), brand colours or fonts without team approval.
- Never commit secrets; add new variables to `.env.example` with placeholders.
- Branch from `develop`, open PRs into `develop`; never push to `main` directly.
- Do not present simulated integrations or estimated savings as verified.
