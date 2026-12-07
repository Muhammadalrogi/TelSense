# Architecture

> ⚠️ **V1 — HISTORICAL / SUPERSEDED.** This describes the architecture of the previous implementation (customer feedback → action plans → tasks), which is what `frontend/` currently runs. The proposed V2 architecture is in [TELSENSE_MASTER_CONTEXT.md §15](TELSENSE_MASTER_CONTEXT.md#15-المعمارية-التقنية-المفاهيمية--). Kept for reference until the frontend is migrated; see [DOCS_AUDIT.md](DOCS_AUDIT.md).


## Today (mock)

```
Browser ── React app (frontend/)
             ├─ src/store/demo.tsx   reducer + actions, simulated pipeline timing (TICK)
             ├─ src/store/seed.ts    deterministic demo data (≈254 tickets, runs, plans, tasks)
             ├─ src/store/reference.ts  regions, categories, departments, models & prices
             └─ localStorage         'telsense.demo.state' (reset from Settings / tour)
```

Roles are switched in the UI (admin · employee · customer). All integrations, numbers and AI outputs are simulated.

## Target (pending team approval)

```
Sources (portal · reviews · calls · surveys · import)
      │
      ▼
backend/ API ──► ai/ pipeline:  S1 (low-cost) ─gate─► S2 (mid-cost) ─gate─► S3 (advanced, on demand)
      │                                              │
      ▼                                              ▼
 Database (tickets, runs, clusters, plans, tasks, activity)
      │
      ▼
frontend/  (replace store reads/actions with API calls per docs/API_CONTRACT.md)
```

## Frontend integration points

| UI area | Current source | Future endpoint |
|---|---|---|
| Customer submit / my tickets | `submit()` → `SUBMIT` | `POST /tickets`, `GET /customers/me/tickets` |
| Overview KPIs & trend | derived in selectors | `GET /stats/overview` |
| Regional insights | derived from tickets | `GET /stats/regions/{id}` |
| Tickets table & detail | `state.tickets` | `GET /tickets`, `/tickets/{id}` |
| AI pipelines | `state.runs` + TICK simulation | `GET /runs`, `/runs/{id}`, `/pipelines/stats` |
| Action plans | `APPROVE_PLAN` / `REJECT_PLAN` / `ASSIGN_TASKS` | `/plans/{id}/approve|reject|assignments` |
| Tasks | `UPDATE_TASK` / `COMPLETE_TASK` | `PATCH /tasks/{id}`, `/tasks/{id}/complete` |
| Data sources | `SOURCE` | `/sources` |

Recommended approach: add a small API client in `frontend/src/lib/api.ts` and switch per feature behind `VITE_API_BASE_URL` (empty ⇒ mock data), so the demo keeps working throughout integration.

Other references: `docs/TelSense_Information_Architecture_User_Flows_V0.1.pdf`, `DESIGN_SYSTEM.md`, `docs/pitch/`.
