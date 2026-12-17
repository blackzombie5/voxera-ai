"""OpenAI-compatible /chat/completions provider (opt-in, paid or self-hosted).

Works with any endpoint speaking the OpenAI chat-completions API (OpenAI,
OpenRouter, vLLM, LM Studio, ...). Requires an API key — it is never the
default and is disabled unless configured.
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


class OpenAICompatibleProvider(LLMProvider):
    name = "openai_compatible"

    def __init__(self, base_url: str, api_key: str, model: str, timeout: float = 120.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout

    def available(self) -> bool:
        return bool(self.api_key)

    def complete(
        self,
        messages: list[dict],
        tools: list[ToolSpec] | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> LLMResponse:
        from app.config import get_settings

        s = get_settings()
        temp = s.llm_temperature if temperature is None else temperature
        max_tok = s.llm_max_tokens if max_tokens is None else max_tokens

        payload: dict = {
            "model": self.model,
            "messages": messages,
            "temperature": temp,
            "max_tokens": max_tok,
        }
        if tools:
            payload["tools"] = [t.to_openai() for t in tools]

        started = time.perf_counter()
        try:
            r = httpx.post(
                f"{self.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json=payload,
                timeout=self.timeout,
            )
            r.raise_for_status()
        except httpx.HTTPError as exc:
            raise LLMUnavailable(f"OpenAI-compatible request failed: {exc}") from exc
        latency_ms = int((time.perf_counter() - started) * 1000)

        data = r.json()
        choice = (data.get("choices") or [{}])[0]
        msg = choice.get("message") or {}
        tool_calls: list[ToolCall] = []
        for tc in msg.get("tool_calls") or []:
            fn = tc.get("function") or {}
            tool_calls.append(
                ToolCall(name=fn.get("name", ""), arguments=_decode_arguments(fn.get("arguments")))
            )
        usage = data.get("usage") or {}
        return LLMResponse(
            content=msg.get("content") or "",
            tool_calls=tool_calls,
            tokens_in=int(usage.get("prompt_tokens") or 0),
            tokens_out=int(usage.get("completion_tokens") or 0),
            latency_ms=latency_ms,
            provider=self.name,
            model=self.model,
        )
