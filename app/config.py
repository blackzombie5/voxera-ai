"""Central configuration. All values come from the environment (.env supported)."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """VOXERA AI settings.

    Dev defaults keep everything local and zero-install: SQLite database,
    Ollama on localhost. Production overrides come from the environment.
    """

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # --- App ---
    app_name: str = "VOXERA AI"
    environment: str = "development"  # development | staging | production
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    log_level: str = "INFO"

    # --- Database ---
    # Empty -> SQLite dev file at project root. Set to
    # postgresql+psycopg://user:pass@host:5432/voxera in production.
    database_url: str = ""

    # --- Auth ---
    jwt_secret: str = "dev-insecure-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_ttl_minutes: int = 60
    refresh_token_ttl_days: int = 14
    bootstrap_admin_email: str = "admin@voxera.local"
    bootstrap_admin_password: str = "voxera-admin"  # dev only; prod must override

    # --- Rate limiting ---
    rate_limit_per_minute: int = 120  # per-user, in-memory limiter (dev)

    # --- LLM (Ollama default) ---
    llm_provider: str = "ollama"  # ollama | openai_compatible | anthropic
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen3:8b"
    openai_base_url: str = "https://api.openai.com/v1"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-5"
    llm_temperature: float = 0.2
    llm_max_tokens: int = 1024
    llm_timeout_seconds: float = 120.0
    context_window_messages: int = 12  # recent messages kept in the prompt

    # --- Speech ---
    stt_provider: str = "faster_whisper"
    stt_model_size: str = "base"  # tiny|base|small|medium|large-v3
    stt_device: str = "auto"  # auto | cpu | cuda
    stt_compute_type: str = "auto"  # auto | int8 | float16 | int16 | float32
    vad_enabled: bool = True
    vad_threshold: float = 0.4
    tts_provider: str = "piper"  # piper | pyttsx3
    piper_voice_path: str = ""  # .onnx file; empty -> downloads to data/voices
    piper_voice_name: str = "en_US-lessac-medium"
    audio_upload_max_bytes: int = 10 * 1024 * 1024
    audio_allowed_extensions: str = "wav,mp3,m4a,webm,ogg,flac"
    document_upload_max_bytes: int = 20 * 1024 * 1024
    document_allowed_extensions: str = "pdf,txt,md"

    # --- Knowledge / RAG ---
    rag_chunk_chars: int = 900
    rag_chunk_overlap: int = 150
    rag_top_k: int = 4
    # fastembed (local ONNX, CPU) is the offline default. Use ollama only if the
    # Ollama server was started with embedding support and an embedding model.
    embedding_provider: str = "fastembed"  # fastembed | ollama | openai_compatible
    embedding_model: str = "BAAI/bge-small-en-v1.5"
    embedding_dim: int = 384  # bge-small-en-v1.5 dim; vector length is otherwise dynamic

    # --- Retention ---
    retention_days: int = 90

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        return f"sqlite:///{BASE_DIR / 'voxera_dev.db'}"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def audio_ext_list(self) -> set[str]:
        return {e.strip() for e in self.audio_allowed_extensions.split(",") if e.strip()}

    @property
    def document_ext_list(self) -> set[str]:
        return {e.strip() for e in self.document_allowed_extensions.split(",") if e.strip()}


@lru_cache
def get_settings() -> Settings:
    return Settings()
