"""Order lookup service — deterministic cards only, no invented fields."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Customer, Order


def order_card(o: Order) -> dict:
    return {
        "found": True,
        "order_number": o.order_number,
        "status": o.status,
        "total": o.total,
        "currency": o.currency,
        "placed_at": o.placed_at.isoformat() if o.placed_at else None,
        "items": [
            {"sku": i.sku, "name": i.name, "quantity": i.quantity, "unit_price": i.unit_price}
            for i in sorted(o.items, key=lambda x: x.sku)
        ],
        "shipment": (
            {
                "carrier": o.shipment.carrier,
                "tracking_number": o.shipment.tracking_number,
                "status": o.shipment.status,
                "estimated_delivery": (
                    o.shipment.estimated_delivery.isoformat()
                    if o.shipment.estimated_delivery
                    else None
                ),
            }
            if o.shipment
            else None
        ),
    }


def find_order(db: Session, order_number: str) -> dict:
    o = db.scalar(select(Order).where(Order.order_number == order_number.strip().upper()))
    if o is None:
        return {
            "found": False,
            "searched": {"order_number": order_number},
            "note": "order not found — ask the customer to confirm the order number",
        }
    return order_card(o)


def list_orders_for_customer(db: Session, customer: Customer, limit: int = 5) -> list[dict]:
    rows = db.execute(
        select(Order)
        .where(Order.customer_id == customer.id)
        .order_by(Order.placed_at.desc())
        .limit(limit)
    ).scalars()
    return [order_card(o) for o in rows]
