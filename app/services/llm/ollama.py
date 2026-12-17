"""Ollama LLM provider (default local runtime).

Uses the /api/chat endpoint with native tool support. No API key required;
talks to the local Ollama server over HTTP.
"""
from __future__ import annotations

import time

import httpx

from app.services.llm.base import (
    LLMProvider,
    LLMResponse,
    LLMUnavailable,
    ToolCall,
    ToolSpec,
    _decode_arguments,
)


class OllamaProvider(LLMProvider):
    name = "ollama"

    def __init__(self, base_url: str, model: str, timeout: float = 120.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = timeout

    def available(self) -> bool:
        try:
            r = httpx.get(f"{self.base_url}/api/tags", timeout=2.0)
            return r.status_code == 200
        except httpx.HTTPError:
            return False

    def complete(
        self,
        messages: list[dict],
        tools: list[ToolSpec] | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> LLMResponse:
        s = _defaults()
        temp = s.llm_temperature if temperature is None else temperature
        max_tok = s.llm_max_tokens if max_tokens is None else max_tokens

        payload: dict = {
            "model": self.model,
            "messages": _to_ollama_messages(messages),
            "stream": False,
            "options": {"temperature": temp, "num_predict": max_tok},
        }
        if tools:
            payload["tools"] = [t.to_ollama() for t in tools]

        started = time.perf_counter()
        try:
            r = httpx.post(
                f"{self.base_url}/api/chat", json=payload, timeout=self.timeout
            )
            r.raise_for_status()
        except httpx.HTTPError as exc:
            raise LLMUnavailable(f"Ollama request failed: {exc}") from exc
        latency_ms = int((time.perf_counter() - started) * 1000)

        data = r.json()
        msg = data.get("message") or {}
        content = _clean_content(msg.get("content") or "")
        tool_calls: list[ToolCall] = []
        for tc in msg.get("tool_calls") or []:
            fn = tc.get("function") or {}
            tool_calls.append(
                ToolCall(name=fn.get("name", ""), arguments=_decode_arguments(fn.get("arguments")))
            )
        return LLMResponse(
            content=content,
            tool_calls=tool_calls,
            tokens_in=int(data.get("prompt_eval_count") or 0),
            tokens_out=int(data.get("eval_count") or 0),
            latency_ms=latency_ms,
            provider=self.name,
            model=self.model,
        )


def _clean_content(content: str) -> str:
    """Strip qwen3 thinking markers that Ollama leaks into the content.

    The qwen3 model family occasionally emits a leading '/think' or a
    trailing ' /think' token in its output. These are internal markers, not
    user-facing text, so remove them.
    """
    c = content.strip()
    for marker in ("/think", "/no_think"):
        if c == marker:
            c = ""
        elif c.endswith(f" {marker}"):
            c = c[: -len(marker) - 1].rstrip()
        elif c.startswith(f"{marker} "):
            c = c[len(marker) + 1 :].lstrip()
        elif c.startswith(marker):
            c = c[len(marker) :].lstrip()
    return c


def _to_ollama_messages(messages: list[dict]) -> list[dict]:
    """Map generic messages onto the Ollama chat format (mostly pass-through)."""
    out: list[dict] = []
    for m in messages:
        role = m.get("role", "user")
        if role == "tool":
            # Ollama expects tool results back as role "tool" with content.
            out.append({"role": "tool", "content": str(m.get("content", ""))})
        else:
            out.append({"role": role, "content": m.get("content", "")})
    return out


def _defaults():
    from app.config import get_settings

    return get_settings()
