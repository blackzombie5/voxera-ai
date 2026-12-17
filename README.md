# VOXERA AI

Enterprise AI voice customer-support platform. Customers talk to an AI assistant by text or voice; the assistant keeps context, retrieves from a company knowledge base and from simulated order/customer systems, answers FAQs, creates support tickets, and escalates to humans when needed — all driven by local (or pluggable) models.

- **Backend:** Python 3.12 · FastAPI · SQLAlchemy 2.0 · Alembic · WebSockets
- **AI:** Ollama (default, `qwen3:8b`) with a provider interface (OpenAI-compatible, Anthropic optional). faster-whisper STT. Piper TTS (pyttsx3 fallback).
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn-style components + Recharts
- **Data:** PostgreSQL (production) / SQLite (zero-install dev & CI). Redis optional for queues.
- **Security:** JWT auth, RBAC, rate limiting, validated business tools (no SQL from the LLM), prompt-injection guards, audit log.

## Quick start (development)

```bash
# 1. Backend
cd voxera-ai
python -m venv .venv
.venv\Scripts\activate          # Windows; `source .venv/bin/activate` on Unix
pip install -r requirements.txt  # or: pip install -e .

# 2. Seed synthetic demo data (customers, orders, knowledge docs)
python -m app.seed

# 3. Run the API (SQLite dev DB by default)
python -m uvicorn app.main:app --port 8000
# OpenAPI docs: http://localhost:8000/docs

# 4. Frontend
cd frontend
npm install
npm run dev                    # http://localhost:5173 (proxies /api → :8000)
```

Ollama must be running for LLM features (`ollama serve`, model `qwen3:8b`). Everything else works without external services.

See `docs/` for architecture, API, security, deployment and testing guides.

## Configuration
All config is via environment (`.env`, gitignored). See `app/config.py`. Key vars: `DATABASE_URL`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `STT_MODEL`, `TTS_VOICE`, `JWT_SECRET`. External LLM keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) are optional and disabled unless set.
