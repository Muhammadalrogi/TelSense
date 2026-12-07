# backend/

TelSense V2 API: one FastAPI service that runs the `telsense_ai` pipeline (`../ai`) in-process.
Spec: [docs/TELSENSE_MASTER_CONTEXT.md](../docs/TELSENSE_MASTER_CONTEXT.md) §16 (`docs/API_CONTRACT.md` is V1 and historical).
Owned by the AI & Backend team.

## Run locally

From the repository root:

```bash
python -m venv .venv && .venv\Scripts\activate         # Windows (source .venv/bin/activate on mac/linux)
pip install -e "ai[dev]"                                 # ai package + pytest
cd backend && pip install -r requirements.txt && cd ..   # backend deps (-e ../ai resolves from backend/)
pytest ai/tests backend/tests
uvicorn app.main:app --reload --app-dir backend          # http://localhost:8000/docs
```

Configuration comes from env vars or `backend/.env`; copy the backend block of [../.env.example](../.env.example).
Defaults work locally with no `.env` (SQLite file `telsense.db`, `AS_OF_DATE=2026-12-07`, `LLM_MODE=off`).
Never commit real secrets.

**Optional hosted model (#29):** set `LLM_MODE=live`, `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY` in
`backend/.env` (defaults for Groq's free tier are in `.env.example`). It then extracts needs from customer
comments and rewrites the explanation and the top customer message, for user imports only. Any failure
falls back to the rules and templates; `GET /api/health` shows `llmMode`.

## Layout

- `app/main.py`: `create_app()`, CORS, routers under `/api`
- `app/settings.py`: `Settings` / `get_settings()`
- `app/db.py`: engine, `SessionLocal`, `Base`, `get_db()`, `init_db()`
- `app/errors.py`: `ApiError` → `{"error": {"code", "message": {"ar", "en"}}}`
- `app/api/health.py`: `GET /api/health`
