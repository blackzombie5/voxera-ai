"""Knowledge base endpoints: search, list documents, upload."""
from __future__ import annotations

from fastapi import APIRouter, Body, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import KnowledgeDocument
from app.db.session import get_db
from app.schemas import (
    KnowledgeSearch,
    KnowledgeSearchResult,
    KnowledgeDocOut,
    RetrievedChunkOut,
)
from app.services.knowledge.pipeline import content_hash, index_document
from app.services.knowledge.retrieval import build_context_block, retrieve

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])


@router.post(
    "/search",
    response_model=KnowledgeSearchResult,
)
def knowledge_search(
    body: KnowledgeSearch,
    db: Session = Depends(get_db),
) -> KnowledgeSearchResult:
    from app.services.knowledge.retrieval import build_context_block, retrieve

    # Build a context block from the query
    try:
        context, sources = build_context_block(db, body.query)
    except Exception:
        context = ""
        sources = []
    hits = retrieve(db, body.query, top_k=body.top_k or 4)
    retrieved = [
        RetrievedChunkOut(
            document_title=h.document_title,
            score=h.score,
            method=h.method,
            text=h.chunk.text,
        )
        for h in hits
    ]
    return KnowledgeSearchResult(
        query=body.query,
        context=context,
        chunks=retrieved,
    )


@router.get(
    "/docs",
    response_model=list[KnowledgeDocOut],
)
def knowledge_list_docs(
    db: Session = Depends(get_db),
) -> list[KnowledgeDocOut]:
    rows = db.execute(
        select(KnowledgeDocument).order_by(KnowledgeDocument.title)
    ).scalars()
    return list(rows)


@router.post(
    "/upload",
    response_model=KnowledgeDocOut,
    status_code=status.HTTP_201_CREATED,
)
async def knowledge_upload(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> KnowledgeDocOut:
    # Read and hash the content
    content_bytes = await file.read()
    if not content_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty file",
        )
    content = content_bytes.decode("utf-8", errors="replace")
    ch = content_hash(content)
    # Determine source from filename
    source = file.filename or "upload"
    # Index document (creates doc + chunks)
    try:
        doc = index_document(
            db,
            provider=None,  # fastembed provider None -> keyword-only
            title=file.filename or "Untitled",
            text=content,
            filename=file.filename or "upload",
            source=source,
            content_hash=ch,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to index document: {e}",
        )
    return doc
