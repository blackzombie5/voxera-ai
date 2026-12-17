"""Order endpoints: lookup by number, list for a customer, and by external ref."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Customer, Order, User
from app.db.session import get_db
from app.services.auth import get_current_user
from app.services.business.customers import find_customer
from app.services.business.orders import find_order, list_orders_for_customer

router = APIRouter(prefix="/api/orders", tags=["orders"])


def _card_or_404(card: dict, detail: str = "Order not found") -> dict:
    if not card.get("found"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=detail)
    return card


@router.get("/{order_number}")
def order_lookup(
    order_number: str,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> dict:
    return _card_or_404(find_order(db, order_number))


@router.get("/customer/{external_ref}")
def orders_for_customer(
    external_ref: str,
    limit: int = 5,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> list[dict]:
    customer = find_customer(db, external_ref=external_ref)
    if customer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return list_orders_for_customer(db, customer, limit=limit)
