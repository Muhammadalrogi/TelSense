# TelSense API Contract V2

Contract for the backend in `backend/` (FastAPI) as implemented through B5-B10. It supersedes the V1 [API_CONTRACT.md](API_CONTRACT.md). Example responses are real output of the running API against the C1 sample import (customers `CUS-000123`, `CUS-000245`, `CUS-000404`); lists are trimmed to 3 items in the files (`total` is the real value). IDs such as `REC-…`, `NTF-…`, `IMP-…` are generated per run, so they differ between environments. Examples live in [`docs/api-examples/`](api-examples/).

Entity field names follow [TELSENSE_MASTER_CONTEXT.md §16](TELSENSE_MASTER_CONTEXT.md). Thresholds, weights, approval limits and the forecasting method are **proposed defaults**, not approved production rules.

## Global rules

- **Base URL:** `${VITE_API_BASE_URL}/api` (every path below is relative to it, e.g. `GET /api/health`).
- **JSON:** camelCase everywhere. Explicit `null` for missing values. Money is `…Sar`, data is `…Gb`. Timestamps are ISO-8601 UTC with `Z` (`2026-12-07T09:30:00Z`); dates are `YYYY-MM-DD`. Bilingual text is `{"ar": "...", "en": "..."}` (L10n). Prefixed IDs (`CUS-000123`, `REC-…`, `ALR-…`, `NTF-…`, `IMP-…`, `RUN-…`, `ANL-…`, `PLN-…`, `OFR-…`, `USR-…`).
- **Fixed as-of date:** the backend computes "today" from `AS_OF_DATE = 2026-12-07` (also returned by `GET /health` and `GET /overview` as `asOfDate`), not the wall clock. Event timestamps (`decidedAt`, `sentAt`, `startedAt`...) are real server time.
- **Auth:** `Authorization: Bearer <token>`, token from `POST /auth/demo-login` (12 hour lifetime). **Demo login has no password**: one tap per role. Every endpoint except `GET /health` and `POST /auth/demo-login` requires a valid token.
- **Roles:** `admin` and `employee` (see [Permissions](#permissions)).
- **Lists:** `{"items": [...], "total": 123, "page": 1, "pageSize": 20}`. Query `page` (1-based, default 1) and `pageSize` (default 20, max 100; larger or non-positive values give 422 `validation_error`).
- **Errors:** every non-2xx response has the body `{"error": {"code": "...", "message": {"ar": "...", "en": "..."}}}`; `validation_error` from request validation (422) also carries `error.details: [{loc, msg}]`.

  | HTTP | `code` | When |
  |---|---|---|
  | 401 | `unauthorized` | missing, invalid or expired token, or inactive user |
  | 403 | `forbidden` | role not allowed (e.g. employee on `/admin/*`, admin on `escalate`) |
  | 403 | `exceeds_approval_limit` | employee approves above their limit (the recommendation becomes `escalated`) |
  | 404 | `not_found` | unknown id (customer, recommendation, alert, notification, run, import) |
  | 400 / 422 | `validation_error` | bad query/body. 422 from request validation and from `modify` policy checks; 400 for upload problems (bad ZIP, too many/large files) |
  | 400 | `import_format_error` | the uploaded import fails format checks (e.g. a required CSV is missing) |
  | 409 | `invalid_transition` | the entity is not in a status that allows the change |
  | 409 | `no_consent` | simulated `send` but the customer has not consented to the notification channel |
  | 409 | `frequency_cap` | simulated `send` but the 30-day notification cap (policy, default 2) is reached |
  | 500 | `internal_error` | unexpected server error |

- **`policyStatus: "proposed"`** appears on responses that depend on thresholds/weights: `/overview`, `/segments`, `/regions`, `/customers/{id}`.
- **`isSynthetic: true`** on synthetic customers, offers and plans. **`isEstimate: true`** on estimated values (savings, revenue delta, business impact). These are hypothetical/estimated figures, never measured results.
- **`isSimulated: true`** on every notification: nothing is ever sent to a real customer and no plan is ever changed automatically.
- Churn fields (`churnRiskScore`, `churnRiskIndicators`) are risk indicators, not a confirmed customer intention.

## Permissions

| Action | admin | employee |
|---|---|---|
| All `GET` endpoints, alert status, notification simulate, modify, reject | yes | yes |
| Approve a recommendation | always | only when `approvalValueSar <= user.approvalLimitSar` (from policy `approval.employee_limit_sar`, default **50 SAR**) |
| Employee approves above the limit | n/a | `403 exceeds_approval_limit`, the recommendation becomes `escalated` (audited as an automatic escalation) |
| Approve / reject an `escalated` recommendation | yes | no (only from `pending`/`modified`) |
| `POST /recommendations/{id}/escalate` | no (`403 forbidden`) | yes |
| `/admin/*` (`POST /admin/demo/reset`) | yes | `403 forbidden` |

`approvalLimitSar` is `null` for the admin (unlimited). Settings/policy editing (`PUT /settings/policies`) will be admin only when implemented.

## State machines

### Recommendation (`status`)

```
pending --approve--> approved          (creates a simulated Notification)
pending --modify---> modified          (re-estimates values; only from pending)
pending|modified --reject--> rejected  (reason required)
pending|modified --escalate--> escalated   (employee only)
pending|modified --approve over limit--> escalated + 403 exceeds_approval_limit  (employee)
modified --approve--> approved
escalated --approve|reject--> approved|rejected   (admin only)
```

Any other combination returns `409 invalid_transition`. `approved`, `rejected` are final. A new pipeline run for the same customer marks old open recommendations `expired`. `outcome` (`none` | `accepted` | `rejected`) is set later by simulated customer responses (below); it never changes the customer's plan. Every decision is written to the audit log and is visible as `history` on `GET /recommendations/{id}`.

### Notification (`status`)

```
scheduled --send--> sent --deliver--> delivered --accept--> accepted
                                               \--reject--> rejected
```

`POST /notifications/{id}/simulate` with `event` `send` | `deliver` | `accept` | `reject`. Any event not valid for the current status returns `409 invalid_transition`. `accept`/`reject` also set the recommendation's `outcome` to `accepted`/`rejected`.

### Alert (`status`)

`open` → `in_review` → `actioned` | `dismissed`; `open` → `actioned` | `dismissed` directly. `expired` is set by the system when a customer is re-analysed. Moving to `open` or `expired` through the API, or any move from a final status, returns `409 invalid_transition`.

---

## Endpoints

28 endpoints are implemented. Each section lists query/body, response, errors and the example file in [`docs/api-examples/`](api-examples/).

### Health and auth

#### `GET /health` (no auth)
Response `{status: "ok", version, asOfDate, llmMode: "off"|…, db: "ok"|"error"}`. Example: [health.json](api-examples/health.json).

#### `POST /auth/demo-login` (no auth)
Body `{"role": "admin" | "employee"}`. Response `{token, user: {id, name, role, approvalLimitSar}}`. Errors: 422 `validation_error` (unknown role), 404 `not_found` (no seeded demo user). Example: [auth.demo-login.json](api-examples/auth.demo-login.json) (token shortened).

#### `GET /auth/me`
Response `{id, name, role, approvalLimitSar}`. 401 without a valid token. Example: [auth.me.json](api-examples/auth.me.json).

### Dashboard

#### `GET /overview`
Response keys: `totalCustomers`, `analyzedCustomers`, `segments` (`upgrade_required`, `optimal_plan`, `downgrade_opportunity`, `insufficient_data`, each `{count, pct}` normalised by analysed customers), `churnRiskIndicators {count, pct}`, `pendingRecommendations` (customers with a `pending`/`modified`/`escalated` recommendation), `openAlerts {high, medium, low}` (statuses `open` + `in_review`), `estimatedMonthlyCustomerSavingsSar`, `estimatedMonthlyRevenueDeltaSar`, `isEstimate: true`, `pipeline {runs, successRate, avgDurationMs, totalTokens, totalCostUsd, engine: "rules-v0/template-v0"}`, `lastImport {id, createdAt, customersImported} | null`, `asOfDate`, `policyStatus`. Tokens and cost are real usage (0 while `LLM_MODE=off`). Example: [overview.json](api-examples/overview.json).

#### `GET /segments`
Response `{items: [{segment, count, pct, avgFitRatio | null, topRegions: [{regionId, count}] (max 3)}], policyStatus}`; always the 4 segments. Example: [segments.json](api-examples/segments.json).

#### `GET /regions?mode=`
`mode`: `upgrade_required` (default) | `downgrade_opportunity` | `churn_risk` | `usage_trend` (other value gives 422). Response `{mode, items: [{id, name: L10n, analyzedCustomers, segmentPct: {4 codes}, churnRiskPct, avgDailyUsageGb, usageTrendPct, value}], policyStatus}`. `value` is the metric for `mode`; percentages are normalised by analysed customers in that region. Region ids are lower-case slugs (`riyadh`, `makkah`, ...). Describes customer needs, **not** network coverage. Not paginated. Example: [regions.json](api-examples/regions.json).

### Customers

#### `GET /customers`
Query: `q` (matches id or city, case-insensitive substring), `regionId`, `planId`, `segment`, `risk=high` (churn score at or above policy threshold, default 0.6), `page`, `pageSize`. Sorted by segment priority (`upgrade_required`, `downgrade_opportunity`, `optimal_plan`, `insufficient_data`) then id. Item: `{id, regionId, city, planId, planName: L10n, monthlyPriceSar, segment, fitRatio, depletionDate, churnRiskScore, openAlerts, pendingRecommendation, isSynthetic}`. Example: [customers.list.json](api-examples/customers.list.json).

#### `GET /customers/{id}`
Customer 360. Response keys: `customer {id, regionId, regionName: L10n, city, tenureMonths, currentProvider, previousProvider, portedIn, preferredLanguage, consent {sms, email, appPush}, isSynthetic}`, `subscription {planId, dataAllowanceGb, monthlyPriceSar, cycleStartDay, cycleStart, renewalDate, planName: L10n} | null`, `remainingGb`, `forecast` (UsageForecast: `cycleStart, cycleEnd, usedToDateGb, dailyRateGb, predictedCycleUsageGb, predictedNextCycleUsageGb, depletionDate, method, confidence`), `analysis` (CustomerAnalysis incl. `segment`, `planSuitability.fitRatio`, `detectedChanges`, `churnIndicators`, `churnRiskScore`, `evidence`, `explanation`, `confidence`), `feedback[]`, `billing[]`, `recommendations[]` (latest first), `alerts[]`, `notifications[]`, `marketComparison: [{offerId, provider, planName, monthlyPriceSar, dataAllowanceGb, pricePerGbSar, betterForCustomer, sourceUrl, lastVerifiedAt}]`, `policyStatus`. `subscription`, `forecast`, `analysis` are `null` and lists are empty when the customer could not be analysed. Errors: 404 `not_found`. Example: [customers.detail.json](api-examples/customers.detail.json) (nested lists trimmed to 3).

#### `GET /customers/{id}/usage?days=90`
`days` 1-120 (default 90, otherwise 422). Not paginated. Response `{items: [{date, dataGb, voiceMinutes, smsCount}] (last N days, oldest first), allowanceGb, cycleStart, renewalDate, forecastLine: [{date, predictedCumulativeGb}]}`; `forecastLine` runs from `cycleStart` to `renewalDate` (actual cumulative up to the as-of date, then projection at `dailyRateGb`). For a customer without a usable profile everything is empty/`null`. Errors: 404. Example: [customers.usage.json](api-examples/customers.usage.json).

### Recommendations

Recommendation shape: `{id, customerId, analysisId, type, offer | null, offerId, alternatives[], reasons: L10n[], estimatedCustomerBenefit {monthlySavingSar, extraDataGb, description}, estimatedBusinessImpact {monthlyRevenueDeltaSar, offerCostSar, retentionValueNote, isEstimate: true}, recommendedTiming {action, sendAt}, notificationDraft: L10n | null, score, approvalValueSar, status, outcome, decidedBy, decidedAt, createdAt}`. List and detail responses add `customerRegionId` and `segment`. `type` is one of `upgrade_plan`, `downgrade_plan`, `discount_current_plan`, `extra_data`, `personalized_addon`, `competitive_match`, `temporary_promotion`, `roaming_benefit`, `service_benefit`, `keep_plan`, `no_action`.

#### `GET /recommendations`
Query: `status`, `type`, `segment` (customer segment), `customerId`, `page`, `pageSize`. Sorted newest first. Example: [recommendations.list.json](api-examples/recommendations.list.json).

#### `GET /recommendations/{id}`
Recommendation plus `history: [{at, by, action, note}]` (audit trail, oldest first). 404 `not_found`. Examples: [recommendations.detail.json](api-examples/recommendations.detail.json), after an automatic escalation [recommendations.detail-escalated.json](api-examples/recommendations.detail-escalated.json).

#### `POST /recommendations/{id}/approve`
Body `{note?: string}`. Success `200 {recommendation, notification}`: the updated recommendation (`status: "approved"`, `decidedBy`, `decidedAt`) and the created simulated Notification (`status: "scheduled"`, channel = first consented of `sms`, `app_push`, `email`; `notification` is `null` when the customer consented to none). Errors: 403 `exceeds_approval_limit` (employee; the recommendation is set to `escalated` and the 403 is returned), 404, 409 `invalid_transition`. Example: [recommendations.approve.json](api-examples/recommendations.approve.json); the over-limit error: [recommendations.approve-over-limit.error.json](api-examples/recommendations.approve-over-limit.error.json); 409: [error.invalid-transition.json](api-examples/error.invalid-transition.json).

#### `POST /recommendations/{id}/modify`
Body `{discountPct?: number 0-100, extraDataGb?: number >= 0, targetPlanId?: string, note: string (required, non-empty)}`. Only from `pending`. Re-computes `estimatedCustomerBenefit`, `estimatedBusinessImpact`, `approvalValueSar`, `score` and the `offer`; response is the updated Recommendation with `status: "modified"`. Errors: 422 `validation_error` (missing note, `discountPct` above the policy maximum (default 20), unknown `targetPlanId`), 404, 409 `invalid_transition`. Example: [recommendations.modify.json](api-examples/recommendations.modify.json).

#### `POST /recommendations/{id}/reject`
Body `{reason: string (required, non-empty)}`. From `pending`/`modified` (also `escalated` for admin). Response: Recommendation with `status: "rejected"`. Errors: 422, 404, 409. Example: [recommendations.reject.json](api-examples/recommendations.reject.json).

#### `POST /recommendations/{id}/escalate`
Body `{note?: string}`. Employee only (admin gets 403 `forbidden`), from `pending`/`modified`. Response: Recommendation with `status: "escalated"`. Errors: 403, 404, 409. Example: [recommendations.escalate.json](api-examples/recommendations.escalate.json).

### Alerts

Alert shape: `{id, customerId, type, severity: "high"|"medium"|"low", reason: L10n, evidence: [{metric, value, unit}], status, createdAt, recommendationId, ...}`.

#### `GET /alerts`
Query: `status`, `severity`, `type`, `customerId`, `page`, `pageSize`. Sorted high to low severity, then newest. Example: [alerts.list.json](api-examples/alerts.list.json).

#### `POST /alerts/{id}/status`
Body `{status: "in_review" | "actioned" | "dismissed"}` (`open`/`expired` are accepted by validation but always give 409). Response: the updated Alert. Errors: 404, 409 `invalid_transition`, 422. Example: [alerts.status.json](api-examples/alerts.status.json).

### Notifications (all simulated)

Notification shape: `{id, customerId, recommendationId, channel: "sms"|"app_push"|"email", trigger, language: "ar"|"en", message, status: "scheduled"|"sent"|"delivered"|"accepted"|"rejected", scheduledFor, sentAt, deliveredAt, respondedAt, isSimulated: true}`.

#### `GET /notifications`
Query: `status`, `customerId`, `page`, `pageSize`. Newest first. Example: [notifications.list.json](api-examples/notifications.list.json).

#### `POST /notifications/{id}/simulate`
Body `{event: "send" | "deliver" | "accept" | "reject"}`. Response: the updated Notification. Errors: 404, 409 `invalid_transition`, 409 `no_consent`, 409 `frequency_cap` (the last two only on `send`), 422. Example (`send`): [notifications.simulate.json](api-examples/notifications.simulate.json).

### Market

#### `GET /market/offers`
Items: CompetitorOffer `{id, provider, planName, monthlyPriceSar, dataAllowanceGb, benefits[], eligibility, validUntil, sourceUrl, lastVerifiedAt, isSynthetic}` plus `pricePerGbSar` (`null` for unlimited) and `isExpired` (`validUntil` before the as-of date). Example: [market.offers.json](api-examples/market.offers.json).

#### `GET /market/plans`
Items: internal TelecomPlan `{id, provider, name: L10n, monthlyPriceSar, dataAllowanceGb, voiceMinutes, benefits[], isInternal, validFrom, validTo, isSynthetic}` plus `pricePerGbSar`, sorted by price. Example: [market.plans.json](api-examples/market.plans.json).

### Pipeline

#### `GET /pipeline/runs`
Query: `status`, `page`, `pageSize`. Newest first. Item: `{id, customerId, importId, status, stages: StageRecord[], startedAt, finishedAt, totalDurationMs, totalTokens, totalCostUsd}`; `StageRecord = {stage: "s1_preparation"|"s2_needs_analysis"|"s3_offer_optimization", status: "success"|"skipped"|"failed", model, tokensIn, tokensOut, costUsd, durationMs, error, skipReason}`. Example: [pipeline.runs.list.json](api-examples/pipeline.runs.list.json).

#### `GET /pipeline/runs/{id}`
Same plus `customerSegment`. 404 `not_found`. Example: [pipeline.runs.detail.json](api-examples/pipeline.runs.detail.json).

### Imports and data sources

`ImportJob = {id, status: "running"|"completed"|"failed", filesReceived: string[], rowsTotal, rowsRejected, errors: [{file, row, column, reason}] (max 200), customersImported, customersAnalyzed, startedAt, finishedAt, createdBy}`. Import file format: [DATA_IMPORT_FORMAT.md](DATA_IMPORT_FORMAT.md).

#### `POST /imports`
Multipart form, field `files` (one or more): a single `.zip` or several `.csv` files (max 50 files, 20 MB upload, 100 MB extracted, 200 zip entries). Returns `202` with the ImportJob while it is `running`; the pipeline then runs in the background, so poll `GET /imports/{id}` until `status` is `completed` or `failed` (`customersImported`/`customersAnalyzed`/`finishedAt` fill in). Errors: 400 `import_format_error` (a failed job is also recorded), 400 `validation_error` (invalid ZIP, no files, too many/large), 422 (missing `files` field). Examples: [imports.create.json](api-examples/imports.create.json), [imports.create-format-error.error.json](api-examples/imports.create-format-error.error.json).

#### `GET /imports` and `GET /imports/{id}`
List (newest first, `page`, `pageSize`) and detail of ImportJob. 404 `not_found`. Examples: [imports.list.json](api-examples/imports.list.json), [imports.detail.json](api-examples/imports.detail.json) (completed).

#### `GET /data-sources`
Not paginated. Response `{sources: [{name, records, lastImportedAt, completenessPct, issues: string[]}], avgCompletenessPct}` with `name` one of `customers`, `subscriptions`, `usage_daily`, `billing`, `addons`, `feedback`, `plans`, `competitor_offers`. Example: [data-sources.json](api-examples/data-sources.json) (sources trimmed to 3).

### Admin (admin only)

#### `POST /admin/demo/reset`
No body. Deletes all customers, analyses, recommendations, alerts, notifications, runs, imports and the audit log (users are kept) and re-seeds the demo data through the real import path. Response `{status: "ok", customers, recommendations}`. 403 `forbidden` for employees. Example: [admin.demo-reset.json](api-examples/admin.demo-reset.json) (counts shown are from the 3-customer sample seed; a normal environment seeds 500 synthetic customers).

### P1 — not implemented yet

| Endpoint | Status |
|---|---|
| `GET /reports/impact` | P1 — not implemented yet (outline in the backlog, #R1). Will return only estimated impact (`isEstimate: true`). |
| `GET /settings/policies` | P1 — not implemented yet (#R2). |
| `PUT /settings/policies` | P1 — not implemented yet (#R2). Admin only when it ships. |

## Error examples

- 401: [error.unauthorized.json](api-examples/error.unauthorized.json)
- 403 `forbidden`: [error.forbidden.json](api-examples/error.forbidden.json)
- 404: [error.not-found.json](api-examples/error.not-found.json)
- 409 `invalid_transition`: [error.invalid-transition.json](api-examples/error.invalid-transition.json)
- 422 `validation_error`: [error.validation.json](api-examples/error.validation.json)

## Changes from the planned table

Real behaviour that differs from the plan in issue B3:

- All paths, including `GET /health`, are under `/api`.
- `POST /recommendations/{id}/approve` returns `{recommendation, notification}` (notification may be `null`), not a bare Recommendation.
- `POST /recommendations/{id}/modify` is only allowed from `pending` (a second modify gives 409); invalid values give 422 `validation_error`.
- Employee approval over the limit returns `403 exceeds_approval_limit` and the recommendation does become `escalated` (as planned); the escalate endpoint is employee-only (admin gets 403 `forbidden`).
- `POST /alerts/{id}/status` returns the updated Alert; `open`/`expired` are valid enum values but always yield 409.
- Import job `status` never takes the value `validating`; jobs are `running`, `completed` or `failed`. The 202 response is a snapshot taken while `running`.
- `filesReceived` lists the CSV names, also when a ZIP was uploaded.
- Upload problems (bad ZIP, too many files) return 400 `validation_error`; only a missing `files` field returns 422.
- `GET /market/offers` items add `isExpired`; `GET /market/plans` lists internal plans only, sorted by price.
- `GET /overview` `pendingRecommendations` counts customers with an open recommendation (statuses `pending`, `modified`, `escalated`), and the savings/revenue figures sum each customer's best pending recommendation.
- `GET /regions` and `GET /segments` also return `policyStatus` (`/regions` is not paginated, like `/segments`).
- `GET /customers/{id}/usage` and `GET /data-sources` are not paginated lists (no `total`/`page`).
- `GET /customers` does not accept a numeric `risk` value: only `risk=high`.
- Customer `consent` uses `appPush` (camelCase of `app_push`); notification `channel` uses `app_push`.
- Recommendation `notificationDraft` can be `null`; the message is rendered when the notification is created (in the customer's preferred language).
