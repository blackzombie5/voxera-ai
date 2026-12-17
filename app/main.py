"""VOXERA AI — FastAPI application factory and entrypoint."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routers import auth, conversations, customers, orders, tickets, knowledge, health, settings
from app.config import get_settings

logger = logging.getLogger("voxera")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    logging.basicConfig(level=settings.log_level.upper(), force=True)
    logger.info("starting %s (%s)", settings.app_name, settings.environment)
    # Eagerly init DB (dev). Production uses Alembic migrations (run via alembic CLI).
    from app.db import init_db

    init_db()
    logger.info("database ready: %s", settings.resolved_database_url.split("@")[-1])
    yield
    logger.info("shutdown complete")


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        description="Enterprise AI Voice Customer Support Platform",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router, prefix="/api/health", tags=["health"])
    app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    app.include_router(conversations.router, prefix="/api/conversations", tags=["conversations"])
    app.include_router(customers.router, prefix="/api/customers", tags=["customers"])
    app.include_router(orders.router, prefix="/api/orders", tags=["orders"])
    app.include_router(tickets.router, prefix="/api/tickets", tags=["tickets"])
    app.include_router(knowledge.router, prefix="/api/knowledge", tags=["knowledge"])

    return app


app = create_app()
