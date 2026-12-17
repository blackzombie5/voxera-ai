"""Support-ticket service.

Ticket numbers are generated server-side (TKT-YYYY-NNNN from the per-year
count) so the LLM never has to mint identifiers itself.
"""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, Customer, Conversation, Ticket, utcnow

VALID_CATEGORIES = {"general", "billing", "shipping", "return", "warranty", "technical", "complaint"}
VALID_PRIORITIES = {"low", "normal", "high", "urgent"}


def _next_ticket_number(db: Session) -> str:
    year = utcnow().year
    count = db.scalar(
        select(func.count(Ticket.id)).where(Ticket.ticket_number.like(f"TKT-{year}-%"))
    ) or 0
    return f"TKT-{year}-{count + 1:04d}"


def create_ticket(
    db: Session,
    *,
    subject: str,
    description: str = "",
    category: str = "general",
    priority: str = "normal",
    customer: Customer | None = None,
    conversation: Conversation | None = None,
    escalated: bool = False,
    actor: str = "system",
) -> dict:
    category = category if category in VALID_CATEGORIES else "general"
    priority = priority if priority in VALID_PRIORITIES else "normal"
    ticket = Ticket(
        ticket_number=_next_ticket_number(db),
        conversation_id=conversation.id if conversation else None,
        customer_id=customer.id if customer else None,
        category=category,
        priority=priority,
        status="open",
        subject=subject[:255],
        description=description,
        escalated=escalated,
        escalated_at=utcnow() if escalated else None,
    )
    db.add(ticket)
    db.flush()
    if escalated:
        db.add(
            AuditEvent(
                actor=actor,
                action="ticket_escalated",
                resource_type="ticket",
                resource_id=ticket.id,
                detail=f"priority={priority} category={category}",
            )
        )
    db.commit()
    return {
        "created": True,
        "ticket_number": ticket.ticket_number,
        "status": ticket.status,
        "priority": priority,
        "category": category,
        "escalated": escalated,
        "note": "A human agent has been assigned; the customer will be contacted within 24 hours."
        if escalated
        else "Ticket created in the open queue.",
    }


def list_open_tickets(db: Session, limit: int = 20) -> list[dict]:
    rows = db.execute(
        select(Ticket)
        .where(Ticket.status == "open")
        .order_by(Ticket.created_at.desc())
        .limit(limit)
    ).scalars()
    return [
        {
            "ticket_number": t.ticket_number,
            "subject": t.subject,
            "category": t.category,
            "priority": t.priority,
            "escalated": t.escalated,
            "created_at": t.created_at.isoformat(),
        }
        for t in rows
    ]


def get_ticket(db: Session, ticket_number: str) -> dict:
    t = db.scalar(select(Ticket).where(Ticket.ticket_number == ticket_number.strip().upper()))
    if t is None:
        return {"found": False, "searched": {"ticket_number": ticket_number}}
    return {
        "found": True,
        "ticket_number": t.ticket_number,
        "status": t.status,
        "priority": t.priority,
        "category": t.category,
        "subject": t.subject,
        "description": t.description,
        "escalated": t.escalated,
        "created_at": t.created_at.isoformat(),
    }
