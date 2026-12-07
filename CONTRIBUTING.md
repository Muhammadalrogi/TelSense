# Contributing to TelSense

## Branches

| Branch | Purpose | Who merges |
|---|---|---|
| `main` | Stable, integrated version. Every push deploys to production on Vercel. | Team leader, via PR from `develop` |
| `develop` | Development and integration. | Any member, via reviewed PR |
| `feat/frontend` | Frontend track | Mohammed Alruqi |
| `feat/backend` | Backend track | AI & Backend team |
| `feat/ai-pipeline` | AI pipeline track | AI & Backend team |
| `feat/data-processing` | Data collection and processing | AI & Backend team |

**Prefer short-lived branches.** For each piece of work, branch from `develop` (or from your track branch), keep it small, and open a PR back into `develop`:

```
feat/<area>-<short-name>    e.g. feat/backend-tickets-api
fix/<area>-<short-name>     e.g. fix/frontend-map-tooltip
docs/<short-name>
```

Never push directly to `main`, never force-push shared branches, and never delete `main`/`develop`. (GitHub's branch protection for private repos needs a paid plan, so this is a team rule rather than an enforced setting.)

## Deployments (Vercel)

- Push/merge to `main` → production deploy at https://telsense-prototype.vercel.app.
- Push to any other branch or open a PR → Vercel **preview** deployment; the link appears on the PR.
- Vercel builds from `frontend/` (project Root Directory), using `frontend/vercel.json`.

## Day-to-day

```bash
git switch develop && git pull
git switch -c feat/backend-tickets-api
# ...work, commit often...
git push -u origin feat/backend-tickets-api
# open a PR into develop on GitHub
```

Keep your branch current with `git pull --rebase origin develop` (or merge `develop` in) before asking for review.

## Pull requests

- Target `develop` (only release PRs target `main`).
- One topic per PR; describe **what** and **why**, and link the issue if there is one.
- At least **one teammate review** before merging. Squash-merge is preferred.
- The frontend must build: `cd frontend && npm run build`.
- UI changes: attach a screenshot (Arabic RTL + one other mode, e.g. dark or English).
- API or data-contract changes: keep them consistent with [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md) (§16), update the relevant contract document in the same PR, and tag both sides (frontend + backend). `docs/API_CONTRACT.md` is the historical V1 proposal.
- Product-scope changes: update the Master Context first; other documents must not silently contradict it.

## Commits

Short imperative subject, optionally prefixed by area: `backend: add ticket ingestion endpoint`, `frontend: wire overview KPIs to API`.

## Secrets

Never commit API keys, tokens, passwords, `.env` files or customer data. Add new variables to `.env.example` with placeholder values. If a secret is committed by mistake, tell the team and rotate it immediately — deleting the commit is not enough.

## Design and branding

Follow [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Do not modify the logo, brand colours or tokens without team approval; token changes go through `design-system/tokens.json`.
