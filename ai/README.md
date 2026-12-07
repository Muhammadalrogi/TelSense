# ai/

> ⚠️ **V1 pipeline description (superseded).** The table below describes the V1 feedback-analysis stages. The V2 stages are: **01 Data Collection & Preparation · 02 Customer Needs Analysis & Segmentation · 03 Market Intelligence & Offer Optimization** — see [docs/TELSENSE_MASTER_CONTEXT.md §8](../docs/TELSENSE_MASTER_CONTEXT.md). Model and framework are pending the AI team's decision.


Reserved for the TelSense AI pipeline and data processing — owned by the AI & Backend team.

Agreed pipeline design (implementation details are the team's call):

| Stage | Role | Model tier | Share of tickets (demo) |
|---|---|---|---|
| S1 | Clean, extract entities/region/category, mask PII, filter duplicates & spam | low-cost | 100% |
| S2 | Classify, prioritise, cluster similar tickets | mid-cost | ≈85% |
| S3 | Root causes + action plan for recurring/critical clusters | advanced | ≈5% |

Gates between stages decide whether to continue (e.g. valid & non-duplicate after S1; cluster size ≥ threshold or critical after S2). Each stage should report model, tokens in/out, cost, duration and skip reason — the frontend already displays these fields (see `Run`/`StageRun` in `frontend/src/store/types.ts` and [../docs/API_CONTRACT.md](../docs/API_CONTRACT.md)).

Suggested branches: `feat/ai-pipeline`, `feat/data-processing`. Keep raw datasets and model weights out of git.
