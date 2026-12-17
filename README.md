# VOXERA AI — Enterprise Voice Customer Support Platform

A complete enterprise-grade AI Voice Customer Support Platform with:
- **FastAPI Backend** — RESTful API with JWT authentication, RBAC, PostgreSQL/SQLite persistence
- **React Dashboard** — Modern TypeScript frontend with 12 management pages
- **Electron Desktop App** — Cross-platform desktop wrapper (Windows, macOS, Linux)
- **Ollama Integration** — Local LLM (qwen3:8b) with tool-calling support
- **RAG Pipeline** — Knowledge base with fastembed embeddings + keyword fallback
- **STT/TTS** — faster-whisper + piper-tts for voice conversations
- **Render Deployment** — One-click cloud deployment via `render.yaml`

---

## Quick Start

### Prerequisites
- **Python 3.12+** (for backend)
- **Node.js 20+** (for frontend & Electron)
- **Ollama** (for local LLM): `curl -fsSL https://ollama.com/install.sh | sh`
- **PostgreSQL** (optional, for production; SQLite used by default)

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/blackzombie5/voxera-ai.git
cd voxera-ai

# 2. Start Ollama and pull the model
ollama serve &
ollama pull qwen3:8b

# 3. Backend setup
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -e .
cp .env.example .env
# Edit .env if needed (defaults work for local dev)

# 4. Initialize database & seed data
python -m app.db.seed

# 5. Start backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 6. Frontend (new terminal)
cd frontend
npm install
npm run dev
# Frontend runs at http://localhost:5173

# 7. Electron Desktop App (new terminal)
cd electron
npm install
npm run dev
```

### Demo Accounts
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@voxera.ai | admin123 |
| Operator | operator@voxera.ai | operator123 |
| Viewer | viewer@voxera.ai | viewer123 |

---

## Render Cloud Deployment (Website + API)

### One-Click Deploy
1. Fork this repo to your GitHub account
2. Go to [Render Dashboard](https://dashboard.render.com/)
3. Click **New +** → **Blueprint**
4. Connect your forked repo
5. Render will auto-detect `render.yaml` and provision:
   - **voxera-backend** (FastAPI on Docker)
   - **voxera-frontend** (React on Docker + nginx)
   - **ollama** (LLM service with persistent disk)
   - **voxera-db** (PostgreSQL)
   - **voxera-redis** (Redis cache)

### Manual Deploy Steps
```bash
# Push your fork
git push origin main

# Render auto-deploys on push to main
# Check status at https://dashboard.render.com
```

### Service URLs After Deploy
- **Frontend**: `https://voxera-frontend.onrender.com`
- **Backend API**: `https://voxera-backend.onrender.com`
- **API Docs**: `https://voxera-backend.onrender.com/docs`
- **Health Check**: `https://voxera-backend.onrender.com/api/health`

---

## Electron Desktop App Build

### Development
```bash
cd electron
npm install
npm run dev          # Hot reload with Vite + Electron
```

### Production Builds
```bash
# Windows (NSIS installer)
npm run build:win

# macOS (DMG)
npm run build:mac

# Linux (AppImage)
npm run build:linux
```

Output: `electron/dist-electron/`

### App Features
- Bundles backend as child process (auto-starts FastAPI + Ollama)
- Secure IPC with context isolation
- Auto-updater ready (electron-updater)
- Native menus, system tray, notifications
- Cross-platform: Windows x64, macOS x64/ARM64, Linux x64

---

## Architecture

```
voxera-ai/
├── app/                          # FastAPI Backend
│   ├── api/routers/              # 8 API routers
│   │   ├── auth.py               # JWT auth + RBAC
│   │   ├── conversations.py      # Chat + tool loop
│   │   ├── customers.py          # Customer lookup
│   │   ├── orders.py             # Order management
│   │   ├── tickets.py            # Support tickets
│   │   ├── knowledge.py          # RAG knowledge base
│   │   ├── escalations.py        # Human escalation queue
│   │   └── settings.py           # System configuration
│   ├── services/
│   │   ├── business/             # Validated service functions
│   │   ├── llm/                  # Ollama client + tool registry
│   │   ├── conversation/         # Agent loop with tool calling
│   │   ├── pipeline/             # RAG indexing/retrieval
│   │   ├── stt/                  # faster-whisper
│   │   └── tts/                  # piper-tts
│   ├── db/                       # SQLAlchemy models + migrations
│   └── main.py                   # App entry point
├── frontend/                     # React 19 + TypeScript + Vite
│   ├── src/
│   │   ├── pages/                # 13 pages (12 dashboard + Login)
│   │   ├── components/           # Layout + UI component library
│   │   ├── context/              # AuthContext
│   │   ├── services/             # Axios API client
│   │   └── types/                # TypeScript definitions
│   ├── Dockerfile                # Multi-stage nginx build
│   └── nginx.conf                # SPA routing + security headers
├── electron/                     # Electron Desktop App
│   ├── main.ts                   # Main process + backend management
│   ├── preload.ts                # Secure IPC bridge
│   └── package.json              # electron-builder config
├── Dockerfile                    # Backend production image
├── Dockerfile.ollama             # Ollama with qwen3:8b pre-pulled
├── render.yaml                   # Render blueprint
├── pyproject.toml                # Python dependencies
└── .env.example                  # Environment template
```

---

## API Endpoints

### Authentication
- `POST /api/auth/login` — Login, returns access + refresh tokens
- `POST /api/auth/refresh` — Refresh access token
- `POST /api/auth/logout` — Revoke refresh token
- `GET /api/auth/me` — Current user profile

### Conversations
- `POST /api/conversations/start` — Start conversation (optional customer)
- `GET /api/conversations/{id}` — Get conversation with messages
- `POST /api/conversations/{id}/turn` — Send message, get AI response
- `POST /api/conversations/{id}/summarize` — Generate summary

### Customers
- `POST /api/customers/lookup` — Lookup by email/phone/reference
- `GET /api/customers` — List customers (admin/operator)

### Orders
- `GET /api/orders/{order_number}` — Get order details
- `GET /api/orders/customer/{external_ref}` — List customer orders

### Tickets
- `POST /api/tickets` — Create ticket
- `GET /api/tickets/open` — List open tickets
- `GET /api/tickets/{ticket_number}` — Get ticket details

### Knowledge Base
- `POST /api/knowledge/search` — Semantic/keyword search
- `GET /api/knowledge/docs` — List documents
- `POST /api/knowledge/upload` — Upload + index document

### Settings
- `GET /api/settings` — Get all settings
- `PATCH /api/settings` — Update settings
- `POST /api/settings/test/webhook` — Test webhook
- `POST /api/settings/test/ollama` — Test Ollama connection

---

## Configuration

### Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./voxera_dev.db` | PostgreSQL or SQLite |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `JWT_SECRET` | auto-generated | JWT signing key |
| `LLM_PROVIDER` | `ollama` | LLM provider |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama endpoint |
| `EMBEDDING_PROVIDER` | `fastembed` | Embedding provider |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed origins |
| `LOG_LEVEL` | `INFO` | Log level |

### Model Configuration (via Dashboard → Model Config)
- **LLM**: Provider, model, temperature, max tokens, timeout
- **Embeddings**: Provider (fastembed/none), model, chunk size/overlap
- **STT**: Model size (tiny/base/small/medium/large), device, language
- **TTS**: Provider (piper/pyttsx3), voice, speed, speaker

---

## Security

- **JWT** with short-lived access tokens (15min) + rotating refresh tokens
- **RBAC**: Admin > Operator > Viewer (route + API enforcement)
- **Rate Limiting**: Per-IP + per-user on auth endpoints
- **CORS**: Configurable allow-list
- **LLM Safety**: No SQL execution, prompt injection guards, tool schema validation
- **Audit Log**: All sensitive actions logged
- **Passwords**: bcrypt with cost factor 12

---

## Testing

```bash
# Backend tests
pytest tests/ -v

# Frontend tests
cd frontend && npm test

# E2E tests
cd electron && npm run test:e2e
```

---

## Project Structure Details

### Backend Routers (8 total)
1. **health** — `/api/health` — System health + dependency checks
2. **auth** — `/api/auth` — Login, refresh, logout, profile, RBAC
3. **conversations** — `/api/conversations` — Chat sessions with tool loop
4. **customers** — `/api/customers` — Lookup & listing
5. **orders** — `/api/orders` — Order retrieval
6. **tickets** — `/api/tickets` — Ticket CRUD + escalation
7. **knowledge** — `/api/knowledge` — RAG search + document management
8. **settings** — `/api/settings` — System configuration API

### Frontend Pages (13 total)
1. **Login** — Authentication with demo accounts
2. **Overview** — Dashboard stats, charts, health, recent activity
3. **Conversations** — Live chat management, message history
4. **Customers** — Search, view, create customers
5. **Orders** — Order tracking, status updates, timeline
6. **Tickets** — Full ticket lifecycle, replies, assignment
7. **Knowledge Base** — Upload, index, search, test RAG
8. **Escalations** — Queue management, assignment, messaging
9. **Model Config** — LLM/Embedding/STT/TTS settings
10. **RBAC & Users** — User management, roles, password reset
11. **Audit Log** — Filter, export, inspect audit trail
12. **Analytics** — 5-tab analytics with Recharts visualizations
13. **Settings** — 5-tab system settings (General, Notifications, Security, Appearance, Integrations)

---

## Hardware Requirements

### Minimum (Development)
- **RAM**: 8 GB
- **GPU**: Optional (CPU inference works)
- **Disk**: 5 GB

### Recommended (Production)
- **RAM**: 16–24 GB
- **GPU**: RTX 4060 8 GB VRAM or better (for faster LLM/STT)
- **Disk**: 20 GB (models + database)

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Support

- **Issues**: [GitHub Issues](https://github.com/blackzombie5/voxera-ai/issues)
- **Documentation**: `/docs` folder (when available)
- **API Docs**: `/docs` endpoint on running backend

---

*Built with FastAPI, React, Electron, Ollama, and ❤️ by the VOXERA AI Team*