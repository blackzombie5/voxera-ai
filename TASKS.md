# VOXERA AI — Task Board

Current phase: **Phase 1 — Foundation** (completed)

## Done
- [x] Phase 0: Environment audit → docs/ENVIRONMENT_AUDIT.md
- [x] Architecture proposal → docs/ARCHITECTURE.md
- [x] Project management files (README, CLAUDE.md, CHANGELOG, TASKS)
- [x] Phase 1: repo structure, FastAPI app, config, health endpoints, DB layer, business services, 7 API routers, Ollama + fastembed integration, smoke tests verified
- [x] Phase 1: .gitignore, .env.example, environment settings configured

## Pending
- [ ] Phase 1: PostgreSQL/SQLite DB layer + Alembic + auth (JWT) skeleton
- [ ] Phase 1: frontend scaffold (Vite+React+TS+Tailwind, layout shell, design tokens)
- [ ] Phase 2: LLM provider interface + Ollama adapter + conversation service + text chat
- [ ] Phase 3: STT (faster-whisper), TTS (Piper + fallback), voice workflow end-to-end
- [ ] Phase 4: customers, orders (simulated env), knowledge base (RAG), tickets, escalation
- [ ] Phase 5: RBAC, audit log, analytics, monitoring, model config page
- [ ] Phase 6: test suite, Docker/Compose, CI, security docs, final acceptance pass

## Blocked / waiting on user
- [ ] Docker Desktop install (only if container E2E testing is wanted) — approval needed
- [ ] Git identity for first commit — needs user's name/email
- [ ] Piper voice download (~60 MB) — will happen automatically on first TTS use; note disk is tight (33 GB free)

## Next actions
1. Write pyproject + install backend deps into `.venv`
2. Scaffold `app/` (main, config, db, api health)
3. Verify: app boots, health endpoint answers, one round-trip to Ollama
4. Scaffold frontend
5. Phase gate: run tests, update this file
