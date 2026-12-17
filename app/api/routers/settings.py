# app/api/routers/settings.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Any, Dict, Optional

from app.db.session import get_db
from app.api.dependencies import get_current_user, require_role
from app.db.models import User

router = APIRouter(prefix="/settings", tags=["settings"])


# Mock in-memory settings storage (replace with DB in production)
_settings_store: Dict[str, Any] = {
    "general": {
        "app_name": "Voxera AI",
        "default_language": "en",
        "timezone": "UTC",
        "session_timeout_minutes": 30,
        "max_conversation_turns": 20,
        "enable_voice": True,
        "enable_rag": True,
        "enable_escalation": True,
        "log_level": "INFO",
        "maintenance_mode": False,
    },
    "notifications": {
        "email_enabled": True,
        "email_on_ticket_created": True,
        "email_on_ticket_assigned": True,
        "email_on_escalation": True,
        "email_on_sla_breach": True,
        "webhook_enabled": False,
        "webhook_url": "",
        "webhook_events": [],
    },
    "security": {
        "mfa_enabled": False,
        "mfa_method": "totp",
        "password_min_length": 8,
        "password_require_uppercase": True,
        "password_require_lowercase": True,
        "password_require_numbers": True,
        "password_require_symbols": False,
        "session_timeout_minutes": 30,
        "max_failed_attempts": 5,
        "lockout_duration_minutes": 15,
        "api_rate_limit": 100,
    },
    "appearance": {
        "theme": "system",
        "primary_color": "blue",
        "compact_mode": False,
        "sidebar_collapsed": False,
        "animations_enabled": True,
    },
    "integrations": {
        "ollama_url": "http://localhost:11434",
        "ollama_model": "qwen3:8b",
        "redis_url": "",
        "sentry_dsn": "",
        "slack_webhook": "",
        "teams_webhook": "",
    },
}


@router.get("")
async def get_settings(
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Get general application settings."""
    return _settings_store["general"]


@router.patch("")
async def update_settings(
    settings: Dict[str, Any],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Update general application settings (admin only)."""
    _settings_store["general"].update(settings)
    return _settings_store["general"]


@router.get("/notifications")
async def get_notification_settings(
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Get notification settings."""
    return _settings_store["notifications"]


@router.patch("/notifications")
async def update_notification_settings(
    settings: Dict[str, Any],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Update notification settings (admin only)."""
    _settings_store["notifications"].update(settings)
    return _settings_store["notifications"]


@router.get("/security")
async def get_security_settings(
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Get security settings (admin only)."""
    return _settings_store["security"]


@router.patch("/security")
async def update_security_settings(
    settings: Dict[str, Any],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Update security settings (admin only)."""
    _settings_store["security"].update(settings)
    return _settings_store["security"]


@router.get("/appearance")
async def get_appearance_settings(
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Get appearance settings."""
    return _settings_store["appearance"]


@router.patch("/appearance")
async def update_appearance_settings(
    settings: Dict[str, Any],
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Update appearance settings."""
    _settings_store["appearance"].update(settings)
    return _settings_store["appearance"]


@router.get("/integrations")
async def get_integration_settings(
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Get integration settings (admin only)."""
    return _settings_store["integrations"]


@router.patch("/integrations")
async def update_integration_settings(
    settings: Dict[str, Any],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Update integration settings (admin only)."""
    _settings_store["integrations"].update(settings)
    return _settings_store["integrations"]


@router.post("/webhook/test")
async def test_webhook(
    payload: Dict[str, str],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Test webhook URL (admin only)."""
    webhook_url = payload.get("url")
    if not webhook_url:
        raise HTTPException(status_code=400, detail="Webhook URL is required")

    import httpx
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                webhook_url,
                json={"test": True, "source": "voxera-ai", "event": "webhook.test"},
            )
            response.raise_for_status()
        return {"success": True, "status_code": response.status_code}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Webhook test failed: {str(e)}")


@router.post("/ollama/test")
async def test_ollama_connection(
    payload: Dict[str, str],
    current_user: User = Depends(require_role(["admin"])),
) -> Dict[str, Any]:
    """Test Ollama connection (admin only)."""
    ollama_url = payload.get("ollama_url")
    model = payload.get("model")

    if not ollama_url or not model:
        raise HTTPException(status_code=400, detail="Ollama URL and model are required")

    import httpx
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Test basic connectivity
            response = await client.get(f"{ollama_url.rstrip('/')}/api/tags")
            response.raise_for_status()
            tags = response.json()

            # Check if model exists
            models = [m.get("name", "") for m in tags.get("models", [])]
            model_exists = any(model in m for m in models)

            return {
                "success": True,
                "connected": True,
                "model_available": model_exists,
                "available_models": models[:10],  # Limit to first 10
            }
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=400, detail=f"Ollama connection failed: {e.response.status_code}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Ollama connection failed: {str(e)}")