# VOXERA AI — System Architecture

Single-process, modular monolith. One FastAPI app (`backend`) with strict internal module boundaries and provider interfaces. No microservices in v1 — every service listed in the spec is a module inside the backend; the provider interfaces keep each replaceable so extraction to a separate process later is mechanical, not a rewrite.

```
                          ┌────────────────────────────────────────────┐
 Browser (React/Vite/     │                FastAPI backend             │
 TS/Tailwind/shadcn)      │                                            │
 ── REST + WS ──────────► │  api/            auth, rate-limit, RBAC   │
 (static build served     │  ├── routers/     thin HTTP layer only     │
  by backend in prod;     │  ├── schemas/     Pydantic in/out models   │
  vite dev server in      │  └── deps.py      FastAPI dependencies     │
  dev)                    │                                            │
                          │  services/         business logic          │
                          │  ├── conversation  context, prompts, loop  │
                          │  ├── llm           provider registry       │
                          │  ├── stt / tts     provider registries     │
                          │  ├── knowledge     chunk, embed, retrieve  │
                          │  ├── business      validated tools only    │
                          │  ├── tickets       escalation workflow     │
                          │  └── audit         append-only log         │
                          │                                            │
                          │  db/             SQLAlchemy 2.0 + Alembic  │
                          │  models/ (ASGI lifespan)                   │
                          │  workers/        async background tasks    │
                          └──────┬─────────────┬─────────────┬────────┘
                                 │             │             │
                          PostgreSQL/SQLite  Ollama API   external API
                          (+pgvector opt.)   (HTTP :11434) (opt, keys)
```

## Component responsibilities

| Module | Owns | Must not |
|---|---|---|
| `api/routers` | HTTP/WS shape, validation, auth wiring | Business logic, ORM calls |
| `services/*` | All rules, orchestration, provider selection | Knowing about FastAPI request objects |
| `providers/llm` | Ollama/OpenAI-compatible/Anthropic adapters, streaming, tool-call parsing | Prompt content |
| `services/stt, services/tts` | faster-whisper, Piper (+pyttsx3 fallback) adapters, VAD | Provider internals |
| `services/knowledge` | PDF/TXT ingest, chunking, embeddings, cosine retrieval, source refs | Letting document text become instructions (injection guard) |
| `services/business` | The ONLY path to order/customer data. Typed, validated tool functions | Exposing raw SQL or the ORM session to the LLM |
| `db/models` | Tables, relationships, retention hooks | Query construction (repositories live in `services`) |

## LLM tool loop (single source of truth)

The conversation engine is one loop: user turn → retrieve context (knowledge chunks, customer if identified, recent orders if identified) → build grounded system prompt → LLM with tools → if tool call, execute via `services.business`/`services.knowledge` (validated, logged) and continue → final text must be grounded: the prompt forbids inventing customer/order facts; unknown data → "I can't verify that." Escalation: the `escalate_to_human` tool or low-evidence heuristics create a ticket + status change, never claim a human was contacted unless the integration fired.

## Data model (core)

`User` (rbac roles: admin/operator/viewer), `Customer`, `Conversation` (status: active/resolved/escalated), `Message` (role, text, audio path, tool trace), `Order` + `OrderItem` + `Shipment` (simulated business env), `Ticket` (category/priority/status, linked conversation/customer), `KnowledgeDocument` + `Chunk` (text, embedding, source ref), `ModelConfig` (provider/model/params, health), `AuditEvent`.

Retention: conversations/tickets retained 90 days by default (configurable); deletion jobs run in `workers/`.

## Voice pipeline (v1 workflow)

record/upload → format-validate (ffmpeg) → faster-whisper (base) → text → LLM loop → Piper WAV → streamed to client with audio + transcript. State machine exposed on WS: idle → listening → processing → generating → speaking → idle|error. Real-time barge-in is explicitly **not** in v1 (documented as advanced path: WS audio stream + VAD + interruption token).

## Security boundaries

- JWT (short-lived) + refresh; roles enforced in `api/deps`; audit log on auth + data writes.
- CORS allow-list, per-IP rate limits, upload type/size validation (audio: wav/mp3/m4a/webm ≤ 10 MB; docs: pdf/txt ≤ 20 MB, stored outside web root).
- LLM input sanitization: retrieved document content is fenced as DATA, system prompt precedence pinned; tool args re-validated server-side (the LLM never sees or runs SQL).
- Secrets: `.env` (gitignored), no keys in logs; provider keys never returned by config endpoints.

## Frontend

React 18 + TS + Vite + Tailwind + shadcn-style components, Recharts for analytics. Pages: Overview, Live Conversations, Voice Assistant, Customers, Orders, Tickets, Knowledge Base, AI Models, Analytics, System Monitoring, Users, Settings. Design: dark navy/charcoal, blue+violet accents (spec §7).

## Deployment

Native dev (uvicorn + vite) documented; Docker Compose (postgres, redis, backend, frontend) provided but untestable on this machine — CI builds images, runs test matrix on SQLite; Docker E2E runs in CI where available.
