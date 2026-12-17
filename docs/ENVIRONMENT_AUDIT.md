# VOXERA AI — Environment Audit

Date: 2026-12-17 · Machine: Windows 11 Pro (10.0.26100) · Auditor: Principal Engineer (Claude Code)

## Hardware

| Resource | Value | Implication |
|---|---|---|
| CPU | Intel Core i5-12500H, 12 cores / 16 threads | Fine for FastAPI, pytest, frontend build |
| RAM | 23.7 GB | Meets the 24 GB target. Do not run 8B LLM + large-whisper simultaneously on CPU |
| GPU | NVIDIA RTX 4060 Laptop, **8 GB VRAM**, driver 621.47, ~7.5 GB free | Ollama (qwen3:8b Q4_K_M ≈ 5.2 GB) fits with headroom. Use GPU for LLM; use CPU or GPU for STT but **not both large models at once** |
| Disk | C: 475.9 GB total, **33 GB free** | Tight. Whisper models (all cached, ~4 GB total) are safe. Avoid pulling redundant model copies. Keep build artifacts out of C: where possible |
| Integrated GPU | Intel Iris Xe | Not used; Ollama targets the NVIDIA GPU |

## Installed tooling (verified)

- **Python 3.12.10** (`python`/`py`) with pip 26.3 — matches spec (3.12+).
- **Node v26.13.1 / npm 11.20.0** — frontend build tooling.
- **Git 2.56.0** — no global user.name/user.email configured (must set repo-local identity before first commit).
- **Ollama 0.40.19** running on port 11434. Model: **qwen3:8b** (Q4_K_M, 8.2B params, 40k context, capabilities: completion + **tools** + thinking). This is the default LLM provider; it supports function calling, which the conversation engine relies on.
- **faster-whisper 1.2.1** globally installed; cached CTranslate2 models in `~/.cache/huggingface`: `Systran/faster-whisper-{tiny,small,medium,base,large-v3}`. STT works with no download; default dev model: **base** (fast, CPU), optional **medium** for quality.
- **ffmpeg 9.1** on PATH (WinGet) — audio format conversion works.
- **winget** available — can install Docker Desktop / PostgreSQL if the user approves.
- **Network**: pypi.org reachable. Model downloads possible (not needed — cache already populated).
- Python packages already present globally that the backend will reuse via project venv (installs are local to the venv anyway): SQLAlchemy 2.1.9, Alembic 1.20.1, pydantic 2.14.4, httpx (via httpcore2), websockets 17.4, ctranslate2 4.9.

## Gaps and decisions

| Gap | Decision |
|---|---|
| **No Docker** | Docker/Compose files will be written and validated by review, but cannot be tested end-to-end on this machine. Local dev uses native PostgreSQL or SQLite (below). If the user wants container testing, install Docker Desktop (winget) — requires user approval (system install). |
| **No PostgreSQL installed** | **Database: PostgreSQL for production, SQLite for zero-install local dev and CI/tests**, selected by `DATABASE_URL` env var. SQLAlchemy 2.0 models are written dialect-neutral; Alembic migrations target both. This keeps the automated test suite dependency-free while satisfying the production spec. |
| **No pgvector** | Embedding generation uses Ollama's `ollama/embeddings` endpoint (qwen3:8b) — no extra model needed. Vectors stored in a plain `VECTOR`-compatible column: `float8[]` on Postgres+pgvector when available, JSON array on SQLite. Retrieval is cosine similarity computed in Python over the (bounded) index — correct and transparent at dev scale; Postgres+pgvector path documented for scale-up. |
| **Piper TTS not installed** | Default TTS: **Piper** (pip-installable ONNX engine, matches spec). Fallback provider: **pyttsx3** (already installed) when Piper voices are unavailable. Both behind the `TextToSpeechProvider` interface. |
| **uv not installed** | Use `venv` + pip (standard library). No blocker. |
| **Git identity missing** | Set repo-local `user.name`/`user.email` at first commit (values from user, or a VOXERA dev identity — user to confirm; default is to ask). |
| **Subagents** | Claude Code subagents/Agent tool are available in this environment; large independent workstreams (frontend, tests, docs) are delegated to them, coordinated sequentially by this session. |

## Available Claude Code capabilities used

- Tools: Read/Write/Edit, Bash (Git Bash + PowerShell), Glob/Grep, Agent (subagents incl. fastapi-developer, frontend-developer, sql-pro, etc.), WebSearch/WebFetch (deferred), Artifacts, Skills.
- Relevant skill: `dataviz` (will guide the Analytics dashboard charts), `web-design-guidelines` (dashboard review), `security-review` (final pass), `claude-api` (LLM adapter reference).
- No MCP servers are configured globally for this project; none required for the core build.

## Required user approvals (outstanding)

1. Install Docker Desktop (winget) — only if container testing is required.
2. Push to a remote repository — not yet requested.
3. Git identity for commits.

Everything else is safe and reversible; development proceeds.
