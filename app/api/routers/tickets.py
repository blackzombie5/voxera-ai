"""Ticket endpoints: create, list open, get one."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models import User
from app.db.session import get_db
from app.schemas import CreateTicket, CreateTicketResult
from app.services.auth import get_current_user, require_role
from app.services.business.customers import find_customer
from app.services.business.tickets import create_ticket, get_ticket, list_open_tickets

router = APIRouter(prefix="/api/tickets", tags=["tickets"])


@router.post("/create", response_model=CreateTicketResult, status_code=status.HTTP_201_CREATED)
def ticket_create(
    body: CreateTicket,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> CreateTicketResult:
    customer = find_customer(db, external_ref=body.customer_external_ref)
    result = create_ticket(
        db,
        subject=body.subject,
        description=body.description,
        category=body.category,
        priority=body.priority,
        customer=customer,
        actor=_user.email,
        escalated=body.escalated,
    )
    return result


@router.get("/open")
def tickets_open(
    limit: int = 20,
    _user: User = Depends(require_role("admin", "operator")),
    db: Session = Depends(get_db),
) -> list[dict]:
    return list_open_tickets(db, limit=limit)


@router.get("/{ticket_number}")
def ticket_get(
    ticket_number: str,
    _user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    result = get_ticket(db, ticket_number)
    if not result.get("found"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
    return result
