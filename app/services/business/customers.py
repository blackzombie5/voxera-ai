"""Customer lookup service.

The LLM and API only ever see plain-dict cards from here — never ORM
objects, never raw queries. A not-found result is an explicit
{"found": False} shape so the assistant can say it cannot verify the
information instead of inventing it.
"""
from __future__ import annotations

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Customer

_DIGITS = re.compile(r"\D+")


def _digits(value: str) -> str:
    return _DIGITS.sub("", value or "")


def find_customer(
    db: Session,
    email: str | None = None,
    phone: str | None = None,
    external_ref: str | None = None,
    full_name: str | None = None,
) -> Customer | None:
    """Locate a customer by any one of the provided identifiers.

    Matching rules (deterministic, no fuzzy inventing):
    - email: case-insensitive exact
    - phone: last 10 digits must equal the stored last 10 digits
    - external_ref: exact
    - full_name: case-insensitive exact (support-only fallback)
    """
    if email:
        row = db.scalar(select(Customer).where(Customer.email.ilike(email.strip())))
        if row:
            return row
    if phone:
        want = _digits(phone)[-10:]
        if want:
            for c in db.execute(select(Customer).where(Customer.phone != "")).scalars():
                if _digits(c.phone)[-10:] == want:
                    return c
    if external_ref:
        row = db.scalar(select(Customer).where(Customer.external_ref == external_ref.strip()))
        if row:
            return row
    if full_name:
        row = db.scalar(select(Customer).where(Customer.full_name.ilike(full_name.strip())))
        if row:
            return row
    return None


def customer_card(c: Customer) -> dict:
    return {
        "found": True,
        "external_ref": c.external_ref,
        "full_name": c.full_name,
        "email": c.email,
        "phone": c.phone,
        "tier": c.tier,
        "support_status": c.support_status,
    }


def not_found_card(identifiers: dict) -> dict:
    """Explicit miss — the assistant must report it cannot verify, not guess."""
    return {"found": False, "searched": identifiers, "note": "customer not found"}
