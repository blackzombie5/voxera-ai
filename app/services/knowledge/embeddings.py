"""Embedding providers for knowledge-base retrieval.

Providers (all optional except the keyword fallback in retrieval):
- Ollama /api/embed — uses a running Ollama server. NOTE: requires the server
  to be started with embedding support and an embedding-capable model; some
  builds (e.g. 0.40.x chat-only) return 501, in which case this provider
  reports itself unavailable and retrieval falls back to keyword scoring.
- OpenAI-compatible /embeddings — opt-in, requires a key.
- fastembed (local ONNX, CPU) — lightweight, offline-friendly; auto-downloads
  a small model (BAAI/bge-small-en-v1.5, ~13 MB) into data/models on first use.
  This is the default for local development.

`get_embedding_provider()` returns the best usable provider for the
configuration, degrading gracefully: configured provider -> local fastembed ->
None (keyword-only retrieval).
"""
from __future__ import annotations

import httpx
from abc import ABC, abstractmethod
from pathlib import Path

from app.config import BASE_DIR, get_settings


class EmbeddingUnavailable(RuntimeError):
    """The embedding backend is down, unsupported, or produced no vector."""


class EmbeddingProvider(ABC):
    name: str = "abstract"

    @abstractmethod
    def embed_text(self, text: str) -> list[float]:
        """Embed a single text. Raises EmbeddingUnavailable when unavailable."""

    def available(self) -> bool:
        """Cheap reachability/feature probe. Default: true if constructible."""
        return True

    @property
    def dim(self) -> int | None:
        """Vector dimensionality if static; None when dynamic."""
        return None


class OllamaEmbeddingProvider(EmbeddingProvider):
    name = "ollama"

    def __init__(self, base_url: str, model: str, timeout: float = 30.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = timeout

    def available(self) -> bool:
        """True only if the server both responds and supports the embed API."""
        try:
            # New Ollama: /api/embed (input: list). Fall back to legacy
            # /api/embeddings (prompt: str). A 501/404/feature error means the
            # server was started without embedding support.
            r = httpx.post(
                f"{self.base_url}/api/embed",
                json={"model": self.model, "input": ["ping"]},
                timeout=self.timeout,
            )
            if r.status_code == 200 and r.json().get("embeddings"):
                return True
            rl = httpx.post(
                f"{self.base_url}/api/embeddings",
                json={"model": self.model, "prompt": "ping"},
                timeout=self.timeout,
            )
            return rl.status_code == 200 and bool(rl.json().get("embedding"))
        except httpx.HTTPError:
            return False

    def embed_text(self, text: str) -> list[float]:
        try:
            r = httpx.post(
                f"{self.base_url}/api/embed",
                json={"model": self.model, "input": [text]},
                timeout=self.timeout,
            )
            if r.status_code == 501 or r.status_code >= 400:
                r2 = httpx.post(
                    f"{self.base_url}/api/embeddings",
                    json={"model": self.model, "prompt": text},
                    timeout=self.timeout,
                )
                if r2.status_code >= 400:
                    raise EmbeddingUnavailable(
                        f"Ollama embeddings unsupported (HTTP {r2.status_code})"
                    )
                r = r2
                vec = r.json()["embedding"]
            else:
                r.raise_for_status()
                vec = r.json()["embeddings"][0]
        except httpx.HTTPError as exc:
            raise EmbeddingUnavailable(f"Ollama embed request failed: {exc}") from exc
        if not isinstance(vec, list) or not vec:
            raise EmbeddingUnavailable("empty embedding returned")
        return [float(x) for x in vec]


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI-compatible /embeddings endpoint (opt-in, requires a key)."""

    name = "openai_compatible"

    def __init__(self, base_url: str, api_key: str, model: str = "text-embedding-3-small") -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model

    @property
    def dim(self) -> int | None:
        return 1536

    def available(self) -> bool:
        return bool(self.api_key)

    def embed_text(self, text: str) -> list[float]:
        if not self.api_key:
            raise EmbeddingUnavailable("OpenAI embeddings require OPENAI_API_KEY")
        try:
            r = httpx.post(
                f"{self.base_url}/embeddings",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={"model": self.model, "input": text},
                timeout=30.0,
            )
            r.raise_for_status()
            vec = r.json()["data"][0]["embedding"]
        except httpx.HTTPError as exc:
            raise EmbeddingUnavailable(f"OpenAI embed request failed: {exc}") from exc
        return [float(x) for x in vec]


class LocalFastEmbedProvider(EmbeddingProvider):
    """Lightweight local ONNX embeddings via `fastembed` (CPU-friendly).

    Downloads a small multilingual model on first use (cached under
    data/models). Fully offline thereafter. Raises EmbeddingUnavailable if the
    dependency is missing or the model can't be fetched.
    """

    name = "fastembed"
    _model = "BAAI/bge-small-en-v1.5"
    _dim = 384

    def __init__(self, model: str | None = None) -> None:
        self.model = model or self._model
        self._te = None

    @property
    def dim(self) -> int | None:
        return self._dim

    def _ensure(self):
        if self._te is not None:
            return self._te
        try:
            from fastembed import TextEmbedding
        except ImportError as exc:
            raise EmbeddingUnavailable(
                "fastembed is not installed (pip install fastembed)"
            ) from exc
        cache_dir = str(BASE_DIR / "data" / "models")
        try:
            self._te = TextEmbedding(self.model, cache_dir=cache_dir)
        except Exception as exc:
            raise EmbeddingUnavailable(f"could not load fastembed model {self.model}: {exc}") from exc
        return self._te

    def available(self) -> bool:
        try:
            import fastembed  # noqa: F401

            return True
        except ImportError:
            return False

    def embed_text(self, text: str) -> list[float]:
        te = self._ensure()
        try:
            vec = list(te.embed([text]))[0]
        except EmbeddingUnavailable:
            raise
        except Exception as exc:
            raise EmbeddingUnavailable(f"fastembed inference failed: {exc}") from exc
        if not vec:
            raise EmbeddingUnavailable("empty embedding returned")
        return [float(x) for x in vec]


def get_embedding_provider() -> EmbeddingProvider | None:
    """Return the best usable embedding provider for the current config.

    Order: configured provider (if usable) -> local fastembed -> None.
    Returns None when nothing is usable; callers then rely on keyword search.
    """
    s = get_settings()
    primary: EmbeddingProvider
    if s.embedding_provider == "openai_compatible":
        primary = OpenAIEmbeddingProvider(s.openai_base_url, s.openai_api_key, s.openai_model)
        if s.openai_api_key and primary.available():
            return primary
    elif s.embedding_provider == "ollama":
        primary = OllamaEmbeddingProvider(s.ollama_base_url, s.embedding_model)
        if primary.available():
            return primary
    elif s.embedding_provider == "fastembed":
        primary = LocalFastEmbedProvider()
        if primary.available():
            return primary

    # Fallback: local lightweight embeddings when available.
    local = LocalFastEmbedProvider()
    if local.available():
        return local
    return None


__all__ = [
    "EmbeddingProvider",
    "EmbeddingUnavailable",
    "OllamaEmbeddingProvider",
    "OpenAIEmbeddingProvider",
    "LocalFastEmbedProvider",
    "get_embedding_provider",
]
