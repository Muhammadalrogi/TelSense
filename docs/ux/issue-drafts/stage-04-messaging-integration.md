# [Draft issue — not filed] Stage 04: backend messaging integration for approved recommendations

**Labels (suggested):** backend · stage-04 · needs-decision
**Owner:** AI & Backend team

## Context
The frontend prototype now has a complete Stage 04 — Customer Engagement & Delivery workflow (compose, preview, channel,
send now / schedule, delivery log, failure + retry, customer response). Delivery is **simulated**: no messaging provider
is configured and the backend on `develop` exposes only simulated notification events.

## Proposed work
- [ ] Decide the messaging provider(s) and channels (SMS / app push / e-mail / CRM) — ❓ team decision, no paid service without authorisation.
- [ ] Implement the endpoints proposed in [docs/API_CONTRACT_V2_MESSAGING.md](../../API_CONTRACT_V2_MESSAGING.md).
- [ ] Consent, opt-out, frequency caps and quiet hours.
- [ ] Provider status + reply webhooks (signed), idempotent dispatch, audit log.
- [ ] Store provider credentials in the backend secret store only.
- [ ] Swap `createSimulatedMessaging` for an HTTP implementation of `MessagingService` in `frontend/src/services/messaging.ts`.

## Out of scope
- Automatic subscription changes (never).
- Changes to the AI cost estimates (messaging costs are reported separately).

## Acceptance
- No message reaches a real customer in any non-production environment.
- `delivered` is set only from a provider receipt.
- Failed deliveries can be retried and every attempt is visible in the delivery log.
