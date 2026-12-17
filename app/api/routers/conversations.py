"""Conversation endpoints: start, turn, get, summarize."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Conversation, Customer, Message, User
from app.db.session import get_db
from app.schemas import (
    ConversationOut,
    MessageOut,
    StartConversation,
    SummarizeResponse,
    TurnRequest,
    TurnResponse,
)
from app.services.auth import get_current_user
from app.services.conversation import ConversationService
from app.services.business.customers import find_customer

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None


def _conversation_out(db: Session, conv: Conversation) -> dict:
    msg_count = db.scalar(
        select(func.count(Message.id)).where(Message.conversation_id == conv.id)
    )
    customer = db.get(Customer, conv.customer_id) if conv.customer_id else None
    return {
        "id": conv.id,
        "customer_id": conv.customer_id,
        "customer_external_ref": customer.external_ref if customer else None,
        "channel": conv.channel,
        "status": conv.status,
        "summary": conv.summary,
        "intent_detected": conv.intent_detected,
        "ai_used": conv.ai_used,
        "started_at": _iso(conv.started_at),
        "last_message_at": _iso(conv.last_message_at),
        "message_count": msg_count or 0,
    }


@router.post("/start", status_code=status.HTTP_201_CREATED)
def start_conversation(
    body: StartConversation,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> dict:
    """Open a conversation, attaching it to a customer when one can be found.

    If no customer matches the provided identifiers, the conversation is
    started unlinked (customer_id stays null) — the agent asks for identifiers
    on the first turn instead of inventing a customer.
    """
    customer = find_customer(
        db,
        email=body.customer_email,
        external_ref=body.customer_external_ref,
    )
    conv = Conversation(
        id=str(uuid.uuid4()),
        customer_id=customer.id if customer else None,
        channel=body.channel,
        status="active",
        intent_detected=body.intent or "",
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return _conversation_out(db, conv)


@router.get("/{conversation_id}", response_model=dict)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> dict:
    conv = db.get(Conversation, conversation_id)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    data = _conversation_out(db, conv)
    data["messages"] = [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "tool_trace": m.tool_trace,
            "tokens_in": m.tokens_in,
            "tokens_out": m.tokens_out,
            "latency_ms": m.latency_ms,
            "created_at": _iso(m.created_at),
        }
        for m in db.execute(
            select(Message).where(Message.conversation_id == conv.id).order_by(Message.created_at.asc())
        ).scalars()
    ]
    return data


@router.post("/turn", response_model=TurnResponse)
def conversation_turn(
    body: TurnRequest,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> TurnResponse:
    """Run one agent turn: persist the user message, run the tool loop, persist the reply."""
    conv = db.get(Conversation, body.conversation_id)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    customer = db.get(Customer, conv.customer_id) if conv.customer_id else None
    if customer is None:
        # Late binding: identifiers provided on this turn may resolve the customer.
        customer = find_customer(
            db,
            email=body.customer_email,
            external_ref=body.customer_external_ref,
        )
        if customer is not None:
            conv.customer_id = customer.id
            db.flush()

    result = ConversationService().respond(db, conv, body.text, customer=customer)
    return TurnResponse(
        conversation_id=conv.id,
        reply=result.get("reply", ""),
        tool_trace=result.get("trace", []),
        tokens_in=result.get("tokens_in", 0),
        tokens_out=result.get("tokens_out", 0),
        latency_ms=result.get("latency_ms", 0),
        fallback=bool(result.get("fallback", False)),
    )


@router.post("/summarize", response_model=SummarizeResponse)
def conversation_summarize(
    body: dict,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> SummarizeResponse:
    conversation_id = body.get("conversation_id")
    if not conversation_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="conversation_id is required")
    conv = db.get(Conversation, conversation_id)
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    result = ConversationService().summarize(db, conv)
    return SummarizeResponse(
        conversation_id=conversation_id,
        summary=result.get("summary", ""),
        status=conv.status,
    )
