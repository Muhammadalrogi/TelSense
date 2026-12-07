# AGENTS.md — Instructions for AI coding assistants

Applies to every AI assistant working in this repository (Claude Code, ChatGPT, Cursor, Codex, Copilot, and others).

## Read first, in this order

1. [README.md](README.md) — overview and current status.
2. [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md) — **the canonical product and technical reference (V2, English)**. An Arabic version with identical content is at [docs/TELSENSE_MASTER_CONTEXT_AR.md](docs/TELSENSE_MASTER_CONTEXT_AR.md); if the two ever differ, the English version prevails.
3. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — design system, tokens, brand rules.
4. Only the architecture/API documents that are marked **approved** for the area you are working on. Documents marked **V1 / historical** describe the previous implementation — see [docs/DOCS_AUDIT.md](docs/DOCS_AUDIT.md).

## Rules

- The Master Context wins. If another document contradicts it, do not silently follow the other document — point out the conflict.
- Any change to the Master Context must be made in **both** `TELSENSE_MASTER_CONTEXT.md` (English) and `TELSENSE_MASTER_CONTEXT_AR.md` (Arabic) in the same PR, keeping requirements, diagrams, data contracts and pending decisions identical.
- **Never treat a pending decision as approved.** Backend framework, database, AI model/provider, API endpoints, thresholds and optimization weights are pending (❓) until the team approves them. Ask, or implement behind a clearly labelled assumption that is easy to change.
- **Do not claim V2 features are production-ready.** The current `frontend/` app is a V2 **frontend prototype** with synthetic data, a mock engine and simulated integrations; no backend or AI exists yet.
- Keep scope to Track 01 — Customer Needs Analysis (Challenges 1.1 and 1.2 first). Out of scope: ticket-management platform, complaint task management as the main workflow, standalone customer portal, loyalty programme, billing replacement, access to private app content.
- Do not assign individual responsibilities to team members; the four AI & Backend members distribute work themselves.
- Preserve the visual identity: logo in `frontend/public/brand/` as-is; tokens only via `design-system/tokens.json`; Arabic RTL + English LTR; light + dark.
- Data: synthetic data must be labelled (`isSynthetic`); never present estimates as measured results; churn signals are risk indicators, not facts; no automatic plan changes without customer authorization.
- Never commit secrets. Use `.env` locally and keep `.env.example` with placeholders.
- Workflow (see [CONTRIBUTING.md](CONTRIBUTING.md)): team members work autonomously — they may push directly to `main`, merge their own PRs and close issues without the owner's approval. Prefer a short-lived branch + PR for significant changes. Before pushing to `main`: pull/rebase, run `npm run build`, then push; reference the issue (`Closes #N`).
- Recovery: undo mistakes with `git revert` (never `git reset --hard` + push). **Never force-push, delete `main`/`develop`, move or delete release tags, or rewrite pushed history** — GitHub Free cannot enforce these for a private repo, so they are hard rules for assistants.
- Autonomy does not relax scope: the Master Context, design system, shared API/data contracts and coding conventions still apply to every change.

## Frontend quick reference

```bash
cd frontend && npm install && npm run dev   # :5173
npm run build                               # must pass before a PR
```

## Research context for V2 work

Read the [Master Context](docs/TELSENSE_MASTER_CONTEXT.md) for product requirements and scope. Before working on customer analytics, usage forecasting, segmentation, plan recommendations, personalized offers, business impact dashboards, AI processing costs, economic feasibility or hackathon presentations, consult the [V2 research context](docs/research/TELSENSE_RESEARCH_CONTEXT.md). Use the [pitch statistics](docs/research/TELSENSE_PITCH_KEY_STATISTICS.md) when preparing slides and the [Arabic report](docs/research/TelSense_Market_Research_V2.pdf) when briefing reviewers.

Cite the original publisher, reporting period, geography and limitations. Distinguish official published statistics and scientific findings from financial assumptions, simulated data, estimated operating costs, proposed capabilities and experimentally validated TelSense outcomes. Treat V1 complaint-management research as historical. Product and commercial decisions retain the status assigned by the Master Context.

## Research context for V2 work

Read the [Master Context](docs/TELSENSE_MASTER_CONTEXT.md) for product requirements and scope. Before working on customer analytics, usage forecasting, segmentation, plan recommendations, personalized offers, business impact dashboards, AI processing costs, economic feasibility or hackathon presentations, consult the [V2 research context](docs/research/TELSENSE_RESEARCH_CONTEXT.md). Use the [pitch statistics](docs/research/TELSENSE_PITCH_KEY_STATISTICS.md) when preparing slides and the [Arabic report](docs/research/TelSense_Market_Research_V2.pdf) when briefing reviewers.

Cite the original publisher, reporting period, geography and limitations. Distinguish official published statistics and scientific findings from financial assumptions, simulated data, estimated operating costs, proposed capabilities and experimentally validated TelSense outcomes. Treat V1 complaint-management research as historical. Product and commercial decisions retain the status assigned by the Master Context.

## Supporting market research

Use the [V2 research context](research/TELSENSE_RESEARCH_CONTEXT.md) for verified market statistics, financial assumptions, processing costs and economic feasibility. For presentations, use the [Arabic pitch statistics](research/TELSENSE_PITCH_KEY_STATISTICS.md) and the [human-readable report](research/TelSense_Market_Research_V2.pdf). This Master Context governs product requirements and scope. Preserve the sources, measurement periods and limitations when reusing findings. Estimates and simulated scenarios require separate validation before claiming a TelSense outcome.

## أبحاث السوق الداعمة

يُرجع إلى [مرجع أبحاث الإصدار الثاني](research/TELSENSE_RESEARCH_CONTEXT.md) لإحصاءات السوق الموثقة والافتراضات المالية وتكاليف المعالجة والجدوى الاقتصادية. وللعرض، تُستخدم [إحصاءات العرض بالعربية](research/TELSENSE_PITCH_KEY_STATISTICS.md) و[التقرير البحثي المقروء](research/TelSense_Market_Research_V2.pdf). تبقى [الوثيقة الرئيسية الإنجليزية](TELSENSE_MASTER_CONTEXT.md) المرجع الحاكم لمتطلبات المنتج ونطاقه. تُحفظ المصادر وفترات القياس وحدود الاستدلال عند نقل النتائج، ويتطلب إثبات أثر TelSense قياسًا تجريبيًا مستقلًا عن التقديرات والسيناريوهات المحاكاة.
