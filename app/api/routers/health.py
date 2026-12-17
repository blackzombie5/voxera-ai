"""Health and readiness endpoints."""
from __future__ import annotations

import httpx
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.models import User
from app.db.session import get_db

router = APIRouter(tags=["health"])


@router.get("")
def health() -> dict:
    return {"status": "ok", "service": "voxera-ai", "version": "0.1.0"}


@router.get("/ready")
def ready(db: Session = Depends(get_db)) -> dict:
    """Readiness: DB reachable and migrations applied (tables exist)."""
    try:
        db.execute(User.__table__.select())
        db_ok = True
    except Exception:
        db_ok = False
    ollama_ok = _probe_ollama()
    return {
        "ready": db_ok,
        "database": "ok" if db_ok else "error",
        "ollama": "ok" if ollama_ok else "unreachable",
    }


def _probe_ollama() -> bool:
    try:
        from app.config import get_settings

        s = get_settings()
        r = httpx.get(f"{s.ollama_base_url}/api/tags", timeout=2.0)
        return r.status_code == 200
    except Exception:
        return False
