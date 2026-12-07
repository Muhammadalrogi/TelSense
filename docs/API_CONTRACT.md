# TelSense API Contract

> ⚠️ **V1 — HISTORICAL.** This proposal mirrors the V1 mock data model (tickets, runs, plans, tasks). It was never approved or implemented and does **not** reflect the V2 scope. Proposed V2 entities and data contracts are in [TELSENSE_MASTER_CONTEXT.md §16](TELSENSE_MASTER_CONTEXT.md#16-النماذج-المفاهيمية-وعقود-البيانات-conceptual-data-models--proposed-contracts--) and remain **pending team approval**. An approved V2 contract should be written as a new file (e.g. `docs/API_CONTRACT_V2.md`) rather than overwriting this one.


> **Status: PROPOSAL — pending team approval.** Nothing here is implemented yet. The shapes mirror the frontend's current mock types in [`frontend/src/store/types.ts`](../frontend/src/store/types.ts) so the UI can switch from mock data to the API with minimal changes. The AI & Backend team owns the final design; change anything that does not fit, update this file in the same PR, and tag the frontend owner.

## Conventions (proposed)

- Base URL: `${VITE_API_BASE_URL}/api/v1` · JSON · UTF-8.
- Auth: bearer token (`Authorization: Bearer <token>`); roles `admin`, `employee`, `customer`.
- IDs are strings (`TS-24871`, `PL-1043`, `RUN-88100`, `TK-…`). Timestamps are epoch milliseconds (UTC).
- Bilingual system text is `{ "ar": "…", "en": "…" }` (`L10n`); free text typed by users is a plain string.
- Lists: `?page=1&pageSize=25` → `{ "items": [...], "total": 254 }`.
- Errors: `{ "error": { "code": "not_found", "message": "…" } }` with the matching HTTP status.

## Enumerations (from the frontend)

| Name | Values |
|---|---|
| `TicketType` | complaint · suggestion · general |
| `Priority` | critical · high · medium · low |
| `Source` | customer_portal · external_platforms · calls · surveys · manual_import |
| `TicketStatus` | new · processing · pending_approval · in_progress · resolved |
| `CustomerStatus` | received · in_progress · resolved (customer-facing view of `TicketStatus`) |
| `Sentiment` | negative · neutral · positive |
| `RegionId` | riyadh · makkah · madinah · eastern · qassim · asir · tabuk · hail · northern · jazan · najran · bahah · jawf |
| `CategoryId` | mobile_data · coverage · fiber · billing · customer_care · roaming · digital · sim |
| `DeptId` | network · field · billing · care · digital · product |
| `StageId` | s1 · s2 · s3 |
| `RunStatus` | queued · running · success · failed · skipped |
| `SkipReason` | duplicate · spam · no_reasoning · below_threshold · existing_plan |
| `PlanStatus` | pending · approved · modified · rejected |
| `TaskStatus` | todo · in_progress · on_hold · done |

## Endpoints (proposed)

### Tickets
| Method | Path | Notes |
|---|---|---|
| `POST` | `/tickets` | Customer submits feedback `{ type, category, region, district, title, body }` → `201 Ticket` and starts a pipeline run |
| `GET` | `/tickets` | Filters: `status, type, priority, source, region, category, q, from, to` |
| `GET` | `/tickets/{id}` | Full `Ticket` incl. `history`, `entities`, `aiSummary` |
| `GET` | `/customers/me/tickets` | Customer's own tickets (customer status only) |
| `POST` | `/imports` | Manual import (CSV/XLSX) → `{ importId, accepted, rejected }` |

### AI pipeline
| Method | Path | Notes |
|---|---|---|
| `GET` | `/runs` | Pipeline runs with per-stage model, tokens, cost, duration, status, skip reason |
| `GET` | `/runs/{id}` | `Run` incl. `stages[]` and `gate` (cluster size, threshold, confidence) |
| `POST` | `/runs/{id}/retry` | Retry a failed run |
| `GET` | `/pipelines/stats?range=7d\|30d` | Totals, tokens, actual vs baseline cost, savings %, stage distribution |

### Clusters & action plans
| Method | Path | Notes |
|---|---|---|
| `GET` | `/clusters` · `/clusters/{id}` | Groups of similar tickets |
| `GET` | `/plans` · `/plans/{id}` | `Plan`: summary, root causes (+confidence), evidence, actions, status |
| `POST` | `/plans/{id}/approve` | Body `{ actions?: PlanAction[] }`; edited actions ⇒ status `modified` |
| `POST` | `/plans/{id}/reject` | Body `{ reason }` |
| `POST` | `/plans/{id}/assignments` | Body `[{ actionId, dept, assigneeId, dueInD }]` → creates `Task`s |

### Tasks
| Method | Path | Notes |
|---|---|---|
| `GET` | `/tasks` | Admin: all; employee: assigned to me. Filters `status, dept, assigneeId` |
| `PATCH` | `/tasks/{id}` | `{ status?, progress?, note? }` |
| `POST` | `/tasks/{id}/complete` | `{ resolution }`; may resolve linked tickets and notify customers |

### Dashboards, sources, notifications
| Method | Path | Notes |
|---|---|---|
| `GET` | `/stats/overview?range=` | KPI cards + daily trend by ticket type |
| `GET` | `/stats/regions` · `/stats/regions/{regionId}` | Map data: volume, complaint share, top categories, alerts |
| `GET` | `/reports?range=` | Report aggregates |
| `GET` | `/sources` · `PATCH /sources/{id}` | Connection status, last sync, volume |
| `GET` | `/notifications` · `POST /notifications/read` | Per role/user |
| `GET` | `/activity` | Activity feed (`ActivityKind` + params) |
| `GET` | `/employees` | For assignment pickers |

## Core payloads (abridged)

```jsonc
// Ticket
{ "id": "TS-24871", "type": "complaint", "priority": "high", "source": "customer_portal",
  "region": "riyadh", "district": { "ar": "…", "en": "…" }, "status": "processing",
  "createdAt": 1765000000000, "updatedAt": 1765000000000, "customerId": "c-…",
  "title": "…", "body": "…", "sentiment": "negative", "category": "mobile_data",
  "clusterId": "CL-…", "planId": "PL-…", "runId": "RUN-…",
  "aiSummary": { "ar": "…", "en": "…" }, "entities": [{ "label": {…}, "value": "…" }],
  "history": [{ "at": 1765000000000, "status": "new" }] }

// Run
{ "id": "RUN-88100", "ticketId": "TS-24871", "status": "success", "createdAt": 1765000000000,
  "stages": [{ "stage": "s1", "model": "…", "status": "success", "tokensIn": 1200,
               "tokensOut": 250, "cost": 0.0002, "durationMs": 900, "skipReason": null }],
  "gate": { "clusterSize": 9, "threshold": 7, "confidence": 0.86, "priority": "high" } }
```

`Plan`, `Task`, `Cluster`, `Employee`, `Notification`, `Activity` and `DataSource` follow the interfaces in `types.ts` field-for-field.

## Open questions for the team

1. Backend framework, database and hosting (free tiers only).
2. Model providers per stage and how prices are configured (currently constants in `frontend/src/store/reference.ts`).
3. Sync vs async pipeline: polling `/runs/{id}` vs server-sent events/websocket for live stage progress.
4. Real authentication vs demo role switcher for the hackathon.
5. Which data sources are connected for real vs simulated in the demo.
