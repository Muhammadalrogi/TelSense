# Documentation audit — V1 → V2 scope update (2026-12-07)

The product scope moved from **V1** (customer-feedback analysis → AI action plans → employee tasks, with a customer portal) to **V2** (customer needs intelligence: usage forecasting, plan suitability A/B/C, market intelligence, personalized offer optimization, proactive alerts and notifications; Admin + Employee only). Canonical reference: [TELSENSE_MASTER_CONTEXT.md](TELSENSE_MASTER_CONTEXT.md).

Historical documents were **labelled, not overwritten**.

| File | Status after this audit | Conflict with V2 | Future revision needed |
|---|---|---|---|
| `README.md` | ✅ Rewritten for V2 | — | Update implementation status as V2 is built |
| `docs/TELSENSE_MASTER_CONTEXT.md` | ✅ New — canonical (English, primary technical reference) | — | Update after team review; bump version |
| `docs/TELSENSE_MASTER_CONTEXT_AR.md` | ✅ New — Arabic version, identical content | — | Must be updated in the same PR as the English version |
| `AGENTS.md` | ✅ New | — | — |
| `CLAUDE.md` | ✅ Rewritten; "Current code" updated for the V2 frontend | — | — |
| `CONTRIBUTING.md` | ✅ Minor update (contract & scope rules) | API-change rule pointed only to V1 contract | — |
| `DESIGN_SYSTEM.md` | ⚠️ Scope note added; body unchanged | V1-specific components (ticket/plan/task statuses, sources, customer portal) | Add V2 components: segment badges, recommendation/offer cards, forecast & depletion charts, alert items, notification states, Customer 360° layout |
| `docs/ARCHITECTURE.md` | ⚠️ Labelled **V1 historical** | Feedback/plans/tasks architecture and integration table | Replace with V2 architecture once backend/AI decisions are approved |
| `docs/API_CONTRACT.md` | ⚠️ Labelled **V1 historical** | Tickets/plans/tasks endpoints | Write an approved `docs/API_CONTRACT_V2.md` from Master Context §16 after team decisions |
| `docs/TelSense_Information_Architecture_User_Flows_V0.1.pdf` | ⚠️ V1 — historical (superseded) | V1 IA: customer portal, tickets, plans, tasks | Kept for reference |
| `docs/TelSense_Information_Architecture_User_Flows_V2.0.pdf` · `docs/INFORMATION_ARCHITECTURE.md` | ✅ New — V2 IA & user flows (source: `docs/ia-v2/`) | — | Update with team feedback |
| `docs/pitch/*` | ⚠️ Labelled **V1** (`docs/pitch/README.md`) | V1 story and cost scenario | New V2 pitch deck |
| `ai/README.md` | ⚠️ Labelled V1 stages | V1 stage definitions | Rewrite when the AI team defines the V2 pipeline |
| `backend/README.md` | ✅ Pointer to V2 contracts added | Referenced V1 contract | Rewrite when backend stack is chosen |
| `design-system/TelSense_Design_System_V0.1.pdf` & `source/` | Valid for identity/tokens; V1 component examples | Some component examples are V1 | Regenerate when V2 components are added |
| `frontend/` (code) | ✅ Replaced by the V2 frontend prototype (2026-12-07) | — | Swap `src/services/api.ts` mock for approved V2 APIs when the backend exists |

## Not changed in this phase

Application source code, dependencies, Vercel settings and the live deployment (https://telsense-prototype.vercel.app, still V1).
