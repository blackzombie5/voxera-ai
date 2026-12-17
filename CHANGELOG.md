# Changelog

## [0.1.0] — 2026-12-17

### Phase 1 — Foundation & API Layer Completed
- Full backend package skeleton (`app/`): config, SQLite/PostgreSQL DB layer, Pydantic settings, SQLAlchemy models (`Customer`, `Order`, `Ticket`, `KnowledgeDocument`, `KnowledgeChunk`, `Conversation`, `Message`, `AuditLog`, `User`, `RefreshRecord`)
- Business service layer (`app/services/business/`): customer lookup, order retrieval, ticket creation, escalation
- LLM and RAG service layer (`app/services/llm/`, `app/services/knowledge/`): Ollama chat provider with tool execution loop (max 4 iterations, tool tracing), fastembed ONNX vector embeddings (384-dim), semantic/keyword hybrid retrieval with injection guards
- Complete FastAPI router suite (`app/api/routers/`): health, auth (JWT + refresh tokens + RBAC), conversations, customers, orders, tickets, knowledge
- Verified end-to-end smoke tests: FastAPI boot, `/api/health` 200 OK, Ollama round-trip (`qwen3:8b`), fastembed embedding generation (`bge-small-en-v1.5`)
- Project configuration (`.env.example`, `.gitignore`)
