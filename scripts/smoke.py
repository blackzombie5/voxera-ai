"""Phase 1 smoke test: app boots, /api/health answers, one Ollama round-trip.

Run: .venv\\Scripts\\python scripts\\smoke.py
"""
from __future__ import annotations

import sys


def main() -> int:
    print("== 1. import app ==")
    from app.main import app  # noqa: F401
    from fastapi.testclient import TestClient

    print(f"   app title: {app.title}")

    print("== 2. health endpoints ==")
    client = TestClient(app)
    r = client.get("/api/health")
    print(f"   GET /api/health -> {r.status_code} {r.text.strip()}")
    assert r.status_code == 200, "health did not return 200"

    r2 = client.get("/api/health/ready")
    print(f"   GET /api/health/ready -> {r2.status_code} {r2.text.strip()}")

    print("== 3. Ollama round-trip ==")
    from app.services.llm.base import get_llm_provider, LLMUnavailable

    provider = get_llm_provider()
    print(f"   provider: {provider.name} available={provider.available()}")
    if provider.available():
        resp = provider.complete(
            [
                {"role": "system", "content": "You are a terse assistant."},
                {"role": "user", "content": "Reply with exactly: OK"},
            ],
            temperature=0.0,
            max_tokens=512,
        )
        print(f"   completion: {resp.content!r} (in={resp.tokens_in} out={resp.tokens_out} {resp.latency_ms}ms)")
        assert resp.content.strip().upper() in {"OK", "OK."} or "OK" in resp.content.upper(), (
            "unexpected completion content"
        )
        print("   LLM round-trip: PASS")
    else:
        print("   LLM round-trip: SKIPPED (Ollama not reachable)")
        return 2

    print("== 4. embeddings round-trip ==")
    from app.services.knowledge.embeddings import get_embedding_provider

    ep = get_embedding_provider()
    print(f"   embedding provider: {ep.name} available={ep.available()}")
    if ep.available():
        vec = ep.embed_text("hello world")
        print(f"   embed('hello world') -> dim={len(vec)}")
        assert len(vec) > 0, "empty vector"
        print("   embedding round-trip: PASS")
    else:
        print("   embedding round-trip: SKIPPED")

    print("\nSMOKE OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
