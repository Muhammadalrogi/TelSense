# Contributing to TelSense

## Team and access

All five team members have **write** access to this private repository and work autonomously — no owner approval is needed to push, merge or close issues.

| Member | GitHub | Access |
|---|---|---|
| Mohammed Alruqi (owner) | `Muhammadalrogi` | Admin |
| Mohammed Alqahtani | `4mohammedalqahtani-svg` | Write |
| Fares Albogami | `faresfaresfares911-max` | Write |
| Abdullah Alomari | `nghost783` | Write |
| Alwaleed Alshammari | `T5xb` | Write |

Write access lets each member push to any branch (including `main`), create and delete feature branches, create/edit/assign/close issues, open, review, approve and merge pull requests, and resolve merge conflicts. Nobody outside this list should be added without the team agreeing.

## Branches

| Branch | Purpose |
|---|---|
| `main` | Stable, integrated version. Every push deploys to production on Vercel. Direct pushes allowed. |
| `develop` | Optional integration branch for larger, multi-part work. Keep it in sync with `main`. |
| `feat/frontend`, `feat/backend`, `feat/ai-pipeline`, `feat/data-processing` | Long-running track branches (optional). |

Short-lived branches are encouraged for anything non-trivial:

```
feat/<area>-<short-name>    e.g. feat/backend-tickets-api
fix/<area>-<short-name>     e.g. fix/frontend-map-tooltip
docs/<short-name>
```

## Autonomous workflow

Each member can take a piece of work from start to finish on their own:

1. **Issue** — create an issue (or pick one) and assign it to yourself.
2. **Implement** — on a short-lived branch, or directly on `main` for small, safe changes.
3. **Test** — `cd frontend && npm run build` must pass; check the UI in Arabic RTL and one other mode for UI changes.
4. **Commit and push** — reference the issue (`Closes #12`) in the commit or PR.
5. **Merge into `main`** — push directly, or open a PR and merge it yourself. PRs are **encouraged for significant changes** (new features, data-contract changes, anything touching another member's area) so teammates can see them, but no specific person's approval is required.
6. **Close the issue** — automatically via `Closes #N`, or manually once verified on the production URL.

Before pushing to `main`: `git pull --rebase origin main`, rebuild, then push. If the push is rejected because `main` moved, pull/rebase again — never force-push.

## Safety rules (team rules — not enforced by GitHub, see below)

- **Never force-push** (`git push --force` / `--force-with-lease`) to `main`, `develop` or any branch someone else uses.
- **Never delete** `main` or `develop`, and never delete another member's branch without asking.
- **Never rewrite shared history** (`git reset --hard` + push, rebasing pushed commits on shared branches, amending pushed commits).
- Keep the Vercel check green: if a push to `main` breaks the production build, fix or revert it straight away.

> **Plan limitation:** branch protection rules and rulesets are not available for private repositories on GitHub Free, so force-push and branch-deletion protection cannot be switched on. These are therefore team rules. Upgrading to GitHub Pro/Team (paid) or making the repository public would allow enforcing them; neither is planned.

## Rollback and recovery

Any member can recover from a faulty change without the owner.

**Revert a bad commit (preferred — keeps history):**

```bash
git switch main && git pull
git log --oneline -10                 # find the bad commit
git revert <sha>                      # creates a new commit undoing it
git revert -m 1 <merge-sha>           # for a merge commit (PR merge)
npm --prefix frontend run build       # confirm it builds
git push origin main
```

GitHub also offers a **Revert** button on every merged PR, which opens a revert PR you can merge yourself.

**Stable tags** (restore points; do not move or delete them):

| Tag | Commit | Meaning |
|---|---|---|
| `v2.0.0-stable` | `9468697` | V2 frontend prototype — baseline before direct pushes to `main` were allowed |
| `v1.0.0-final` | `e22c172` | Last V1 production build |

To see what changed since a tag: `git diff v2.0.0-stable..main --stat`. To bring back a single file from a tag: `git checkout v2.0.0-stable -- path/to/file`, then commit. Add a new `vX.Y.Z` tag after each verified milestone (`git tag -a v2.1.0 -m "..." && git push origin v2.1.0`).

**Instant production rollback (Vercel):** open the project's Deployments page on Vercel, choose a previous successful production deployment and select **Promote to Production** (or **Instant Rollback**). Previous deployments are kept, so this restores the site in seconds while the fix is reverted in Git. Then revert in Git as above so the next push does not redeploy the faulty code.

## Deployments (Vercel)

- Push/merge to `main` → production deploy at https://telsense-prototype.vercel.app.
- Push to any other branch or open a PR → Vercel **preview** deployment; the link appears on the PR.
- Vercel builds from `frontend/` (project Root Directory), using `frontend/vercel.json`. Do not create a new Vercel project or change the production domain.

## Pull requests

- Target `main` (or `develop` for staged multi-part work).
- One topic per PR; describe **what** and **why**, and link the issue.
- Teammate reviews are welcome but not required; the author may merge once the Vercel check passes. Squash-merge is preferred.
- The frontend must build: `cd frontend && npm run build`.
- UI changes: attach a screenshot (Arabic RTL + one other mode, e.g. dark or English).
- API or data-contract changes: keep them consistent with [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md) (§16), update the relevant contract document in the same change, and mention the other side (frontend / backend). `docs/API_CONTRACT.md` is the historical V1 proposal.
- Product-scope changes: update the Master Context first; other documents must not silently contradict it.

## Shared rules that still apply

Autonomy changes **who approves**, not **what is allowed**. Everyone, and every AI assistant, still follows [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md), the approved product scope, [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), the shared API/data contracts and the existing coding conventions.

## Commits

Short imperative subject, optionally prefixed by area: `backend: add ticket ingestion endpoint`, `frontend: wire overview KPIs to API`.

## Secrets

Never commit API keys, tokens, passwords, `.env` files or customer data. Add new variables to `.env.example` with placeholder values. If a secret is committed by mistake, tell the team and rotate it immediately — deleting the commit is not enough.

## Design and branding

Follow [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Do not modify the logo, brand colours or tokens without team approval; token changes go through `design-system/tokens.json`.
