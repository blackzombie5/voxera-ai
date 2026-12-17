"""Customer endpoints: lookup (identifier -> card) and staff list."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Customer, User
from app.db.session import get_db
from app.schemas import CustomerLookup
from app.services.auth import get_current_user, require_role
from app.services.business.customers import customer_card, find_customer, not_found_card

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.post("/lookup")
def customer_lookup(
    body: CustomerLookup,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> dict:
    c = find_customer(
        db,
        email=body.email,
        phone=body.phone,
        external_ref=body.external_ref,
        full_name=body.full_name,
    )
    if c is None:
        return not_found_card(
            {
                "email": body.email,
                "phone": body.phone,
                "external_ref": body.external_ref,
                "full_name": body.full_name,
            }
        )
    return customer_card(c)


@router.get("/list")
def customer_list(
    limit: int = 50,
    db: Session = Depends(get_db),
    _user: User = Depends(require_role("admin", "operator")),
) -> list[dict]:
    rows = db.execute(select(Customer).order_by(Customer.external_ref).limit(limit)).scalars()
    return [customer_card(c) for c in rows]
