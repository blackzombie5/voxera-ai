"""LLM provider abstraction.

Business code talks to `LLMProvider`, never to a concrete vendor. Tool calls
are parsed into `ToolCall` objects with arguments decoded from JSON so the
tool loop in `app.services.conversation` stays provider-agnostic.
"""
from __future__ import annotations

import json
from abc import ABC, abstractmethod
from dataclasses import dataclass, field

import httpx

from app.config import get_settings


class LLMUnavailable(RuntimeError):
    """The LLM backend is unreachable or failed to complete the request."""


@dataclass
class ToolSpec:
    """A tool the model may call. `parameters` is a JSON Schema dict."""

    name: str
    description: str
    parameters: dict = field(default_factory=dict)

    def to_ollama(self) -> dict:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters or {"type": "object", "properties": {}},
            },
        }

    def to_openai(self) -> dict:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters or {"type": "object", "properties": {}},
            },
        }


@dataclass
class ToolCall:
    name: str
    arguments: dict

    def arguments_json(self) -> str:
        return json.dumps(self.arguments, ensure_ascii=False)


@dataclass
class LLMResponse:
    content: str
    tool_calls: list[ToolCall] = field(default_factory=list)
    tokens_in: int = 0
    tokens_out: int = 0
    latency_ms: int = 0
    provider: str = ""
    model: str = ""

    @property
    def wants_tool(self) -> bool:
        return bool(self.tool_calls)


@dataclass
class LLMProvider(ABC):
    """Interface every LLM backend implements.

    `messages` is a list of {"role": ..., "content": ...} dicts; assistant
    messages may carry "tool_calls" and tool results use role "tool".
    """

    name: str = "abstract"

    @abstractmethod
    def complete(
        self,
        messages: list[dict],
        tools: list[ToolSpec] | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> LLMResponse:
        """One completion. Raises LLMUnavailable on transport/HTTP failure."""

    @abstractmethod
    def available(self) -> bool:
        """Cheap reachability probe (must not hang long)."""

    def health(self) -> dict:
        ok = self.available()
        return {"provider": self.name, "available": ok}


def _decode_arguments(raw) -> dict:
    """Ollama/OpenAI may deliver arguments as a dict or a JSON string."""
    if raw is None:
        return {}
    if isinstance(raw, dict):
        return raw
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else {"raw": parsed}
        except json.JSONDecodeError:
            return {"raw": raw}
    return {"raw": str(raw)}


def get_llm_provider() -> LLMProvider:
    """Factory: build the configured provider (ollama by default)."""
    from app.services.llm.ollama import OllamaProvider
    from app.services.llm.openai_compatible import OpenAICompatibleProvider

    s = get_settings()
    if s.llm_provider == "openai_compatible":
        if not s.openai_api_key:
            raise LLMUnavailable("openai_compatible provider selected but OPENAI_API_KEY is not set")
        return OpenAICompatibleProvider(s.openai_base_url, s.openai_api_key, s.openai_model)
    return OllamaProvider(s.ollama_base_url, s.ollama_model, s.llm_timeout_seconds)
