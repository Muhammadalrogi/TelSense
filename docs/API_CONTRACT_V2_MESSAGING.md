# API contract — Stage 04 Customer Engagement & Delivery (🟡 proposed, not implemented)

> Status: **proposal for the AI & Backend team**. Nothing here is approved or built. The frontend prototype uses a simulated
> implementation of the same interface (`frontend/src/services/messaging.ts`, `MESSAGING_MODE = 'simulated'`); no real
> message is ever sent. The backend on `develop` exposes only simulated notification events (`isSimulated: true`).
> No messaging provider, framework, pricing or endpoint is chosen or assumed.

## 1. Scope

Stage 04 is an **operational execution stage, not an AI model**. It starts only after an employee approves a
recommendation (original or modified) and it:

1. composes a personalised message from authorised fields,
2. checks consent and channel eligibility,
3. sends now or schedules,
4. tracks delivery status, failures and retries,
5. records the customer response and an audit trail.

It never changes a subscription. A plan change requires the customer's own authorisation through the operator's
existing channels.

## 2. Frontend interface (already in the prototype)

```ts
interface DeliveryRequest {
  notificationId: string;            // created when the recommendation is approved (status "approved")
  channel: 'sms' | 'email' | 'app_push' | 'crm';
  language: 'ar' | 'en';
  message: string;                   // final text after employee edits, max 400 chars
  sendAt: number | null;             // null = send now; epoch ms = schedule
}
interface MessagingService {
  readonly mode: 'simulated' | 'provider';
  dispatch(req: DeliveryRequest): Promise<{ status: 'sent' | 'scheduled' }>;
  retry(notificationId: string): Promise<{ status: 'sent' }>;
}
```

## 3. Proposed REST endpoints (names are placeholders ❓)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v2/recommendations/{id}/decision` | `{ action: approve_original \| approve_modified \| reject \| no_action, option?, reason?, note? }` → creates a notification in `approved` |
| `POST` | `/v2/notifications/{id}/dispatch` | body = `DeliveryRequest` (minus id) → `202 { status: "sent" \| "scheduled", providerMessageId? }` |
| `POST` | `/v2/notifications/{id}/retry` | retry a `failed` notification → `202 { status: "sent", attempts }` |
| `DELETE` | `/v2/notifications/{id}/schedule` | cancel a scheduled message → `approved` |
| `GET` | `/v2/notifications?status=&customerId=` | delivery log |
| `POST` | `/v2/webhooks/messaging/status` | provider callback: `{ providerMessageId, status: delivered \| failed, reason?, at }` (signed) |
| `POST` | `/v2/webhooks/messaging/reply` | customer response: `{ providerMessageId, response: accepted \| declined, at }` |

## 4. Status model

`approved` (ready to send) → `scheduled` → `sent` → `delivered` | `failed` → (`retry` → `sent`) → `accepted` | `rejected` | `expired`.
Only a provider receipt may set `delivered`; the system must never infer it.

## 5. Rules the backend must enforce

- Consent and opt-out per channel; frequency caps; quiet hours (values ❓ to be agreed).
- Only authorised fields in templates (first name, plan name, remaining data, predicted usage, depletion date, offer, price, duration). No MSISDN, location or sensitive attributes in message bodies.
- Credentials for any provider live in the backend secret store only, never in the frontend or the repository.
- Every action (approve, edit, dispatch, retry, cancel, webhook) is written to the audit log with actor and timestamp.
- Idempotency key per dispatch to prevent duplicate messages on retry.

## 6. Costs

Messaging provider fees are **operational costs**, reported separately. They are **not** part of the AI-processing cost
estimates in the research documents, which this contract does not change.
