"""Database session management.

PostgreSQL (production) or SQLite (dev/tests) selected by `DATABASE_URL`.
The engine is created lazily and cached so tests can use in-memory SQLite
per test via `reset_engine_for_tests`.
"""
from __future__ import annotations

from collections.abc import Generator
from threading import Lock

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None
_lock = Lock()


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""


def _make_engine() -> tuple[Engine, sessionmaker[Session]]:
    settings = get_settings()
    url = settings.resolved_database_url
    is_sqlite = url.startswith("sqlite")
    connect_args = {"check_same_thread": False} if is_sqlite else {}
    engine_kwargs: dict = {"connect_args": connect_args}
    if not is_sqlite:
        engine_kwargs["pool_pre_ping"] = True
        engine_kwargs["pool_size"] = 10
    engine = create_engine(url, **engine_kwargs)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    return engine, factory


def get_engine() -> Engine:
    global _engine, _session_factory
    with _lock:
        if _engine is None:
            _engine, _session_factory = _make_engine()
        return _engine


def get_session_factory() -> sessionmaker[Session]:
    global _engine, _session_factory
    with _lock:
        if _session_factory is None:
            get_engine()
        assert _session_factory is not None
        return _session_factory


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency: one session per request."""
    factory = get_session_factory()
    session = factory()
    try:
        yield session
    finally:
        session.close()


def init_db() -> None:
    """Create all tables. In production, prefer Alembic migrations."""
    from app.db import models  # noqa: F401  (register models with Base)

    Base.metadata.create_all(get_engine())


def reset_engine_for_tests() -> None:
    """Tear down engine for a fresh test database."""
    global _engine, _session_factory
    with _lock:
        if _engine is not None:
            _engine.dispose()
        _engine = None
        _session_factory = None
