"""Document ingestion: chunking, embedding, indexing — and re-indexing.

Security: ingested text is sanitized (control chars stripped) and stored only
as data. The prompt builder later fences it, so document content can never be
read as instructions (prompt-injection guard).
"""
from __future__ import annotations

import hashlib
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Chunk, KnowledgeDocument
from app.services.knowledge.embeddings import EmbeddingProvider

_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
# Patterns that suggest an attempted instruction override — flagged, not fatal.
_INJECTION_PATTERNS = re.compile(
    r"ignore (all )?(previous|prior|above) instructions|disregard (your|all) (system|previous)|"
    r"new system prompt|you are now|act as .*without (any|further) restriction|system:",
    re.IGNORECASE,
)


def sanitize_text(text: str) -> tuple[str, list[str]]:
    """Returns (cleaned_text, flagged_injection_markers)."""
    cleaned = _CONTROL_CHARS.sub("", text)
    flags = _INJECTION_PATTERNS.findall(cleaned)
    return cleaned, [m for m in flags if m]


def chunk_text(
    text: str, max_chars: int = 900, overlap: int = 150
) -> list[str]:
    """Paragraph-aware chunking with overlap. Keeps sentences intact when possible."""
    text = text.strip()
    if not text:
        return []
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    chunks: list[str] = []
    buffer = ""

    def flush() -> None:
        nonlocal buffer
        if buffer.strip():
            chunks.append(buffer.strip())
        buffer = ""

    for para in paragraphs:
        if len(para) <= max_chars:
            if len(buffer) + len(para) + 2 > max_chars:
                flush()
            buffer = buffer + "\n\n" + para if buffer else para
        else:
            flush()
            # hard-split long paragraphs with overlap
            step = max_chars - overlap
            for i in range(0, len(para), step):
                piece = para[i : i + max_chars]
                if piece.strip():
                    chunks.append(piece.strip())
                if i + step >= len(para):
                    break
    flush()
    return [c for c in chunks if c]


def content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def index_document(
    db: Session,
    provider: EmbeddingProvider | None,
    title: str,
    text: str,
    filename: str = "",
    source: str = "upload",
    content_hash: str = "",
    embed: bool = True,
) -> KnowledgeDocument:
    """Create a document, chunk it, embed chunks (best-effort), persist.

    A `None` provider (no usable embedding backend) is fine: chunks are
    stored without vectors and retrieval falls back to keyword scoring.
    """
    clean, flags = sanitize_text(text)
    h = content_hash or content_hash(clean)
    doc = KnowledgeDocument(
        title=title,
        filename=filename,
        source=source,
        content_hash=h,
        status="indexed",
    )
    db.add(doc)
    db.flush()
    pieces = chunk_text(clean)
    emb: list[list[float]] = []
    for piece in pieces:
        vec: list[float] = []
        if embed and provider is not None:
            try:
                vec = provider.embed_text(piece)
            except Exception:
                vec = []
        emb.append(vec)
    for i, piece in enumerate(pieces):
        c = Chunk(document_id=doc.id, position=i, text=piece, token_estimate=len(piece) // 4)
        c.set_embedding(emb[i])
        db.add(c)
    doc.chunk_count = len(pieces)
    db.flush()
    # Re-flag injection markers on the doc for admin visibility (audit in detail)
    if flags:
        from app.db.models import AuditEvent

        db.add(
            AuditEvent(
                actor="system",
                action="kb_injection_flag",
                resource_type="knowledge_document",
                resource_id=doc.id,
                detail=str(flags),
            )
        )
    return doc


def reindex_document(
    db: Session, provider: EmbeddingProvider | None, doc: KnowledgeDocument, text: str
) -> int:
    """Re-chunk and re-embed an existing document (delete + recreate chunks)."""
    for c in list(doc.chunks):
        db.delete(c)
    db.flush()
    clean, _ = sanitize_text(text)
    pieces = chunk_text(clean)
    for i, piece in enumerate(pieces):
        c = Chunk(document_id=doc.id, position=i, text=piece, token_estimate=len(piece) // 4)
        if provider is not None:
            try:
                c.set_embedding(provider.embed_text(piece))
            except Exception:
                c.set_embedding([])
        db.add(c)
    doc.chunk_count = len(pieces)
    db.flush()
    return len(pieces)
