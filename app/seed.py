"""Seed synthetic demo data: customers, orders, knowledge documents.

Safe to re-run: idempotent (keyed on customer.external_ref / order_number /
document title+hash). All data is synthetic — no real PII.
"""
from __future__ import annotations

import json
import uuid
from datetime import timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import init_db
from app.db.models import (
    Customer,
    KnowledgeDocument,
    Order,
    OrderItem,
    Shipment,
    utcnow,
)
from app.services.knowledge.pipeline import chunk_text, index_document
from app.services.knowledge.embeddings import EmbeddingProvider, get_embedding_provider

DOCUMENTS: list[dict] = [
    {
        "title": "Return & Refund Policy",
        "filename": "return_policy.txt",
        "content": (
            "Voxera demo company: RETURN POLICY. Customers may return any item within 30 days of "
            "delivery for a full refund, provided the item is unused and in original packaging. "
            "Refunds are processed within 5-7 business days after the return is received. Final "
            "sale items (gift cards, open-box electronics) are not returnable. To start a return, "
            "the customer should contact support with their order number. Support agents can look "
            "up the order and create a return authorization (RA). Premium tier customers receive "
            "express refunds and free shipping labels; standard tier customers pay a $5.00 "
            "processing fee for refunds under $25.00."
        ),
    },
    {
        "title": "Shipping & Delivery FAQ",
        "filename": "shipping_faq.txt",
        "content": (
            "SHIPPING FAQ. Standard shipping (3-5 business days) is free on orders over $50. "
            "Express shipping (1-2 business days) costs $9.99 and is available on all orders. "
            "Orders are shipped from our Newark, NJ warehouse. Tracking numbers are generated at "
            "dispatch and emailed to the customer. International orders ship via DHL and may be "
            "subject to customs delays of 5-10 days. If a shipment is delayed beyond its "
            "estimated delivery date by more than 48 hours, support should proactively contact "
            "the customer and offer a 10% discount on their next order."
        ),
    },
    {
        "title": "Product Catalog Summary",
        "filename": "catalog.txt",
        "content": (
            "PRODUCT CATALOG. SKU-100 Aurora Desk Lamp ($49.99), SKU-200 Nimbus Mechanical Keyboard "
            "($89.99), SKU-300 Flux Wireless Mouse ($34.99), SKU-400 Stratus Monitor Stand "
            "($59.99), SKU-500 Vertex Laptop Sleeve 14in ($24.99), SKU-600 Quanta USB-C Hub ($39.99), "
            "SKU-700 Orbit Charging Dock ($74.99). All products include a 1-year warranty. "
            "Warranty claims require the order number and are handled through support tickets "
            "in the warranty category."
        ),
    },
    {
        "title": "Support Escalation Guidelines",
        "filename": "escalation.txt",
        "content": (
            "ESCALATION GUIDELINES. A human agent must be involved when: the customer explicitly "
            "requests a human, a complaint is unresolved after two attempts, any payment dispute "
            "or account security issue arises, or the customer requests a refund over $200. "
            "Escalated tickets are tagged urgent, assigned to a human queue, and the customer is "
            "told a human will follow up within 24 hours. The AI must never claim a human was "
            "contacted unless the escalation actually created a ticket in the human queue."
        ),
    },
]


def _seed_documents(db: Session, provider: EmbeddingProvider | None) -> int:
    created = 0
    for doc in DOCUMENTS:
        h = uuid.uuid5(uuid.NAMESPACE_URL, doc["title"]).hex
        existing = db.scalar(
            select(KnowledgeDocument).where(
                KnowledgeDocument.title == doc["title"],
                KnowledgeDocument.content_hash == h,
            )
        )
        if existing:
            continue
        index_document(
            db,
            provider,
            title=doc["title"],
            text=doc["content"],
            filename=doc["filename"],
            source="builtin",
            content_hash=h,
        )
        created += 1
    return created


def seed(db: Session | None = None) -> dict:
    """Run the seeder. Returns counts of created records."""
    if db is None:
        init_db()
        from app.db.session import get_session_factory

        db = get_session_factory()()
    created_customers = 0
    customers = [
        ("C-1001", "Alice Hartley", "alice.hartley@example.com", "+1-555-0101", "premium"),
        ("C-1002", "Marcus Chen", "marcus.chen@example.com", "+1-555-0102", "standard"),
        ("C-1003", "Priya Nair", "priya.nair@example.com", "+1-555-0103", "enterprise"),
        ("C-1004", "Diego Alvarez", "diego.alvarez@example.com", "+1-555-0104", "standard"),
        ("C-1005", "Sofia Bergström", "sofia.bergstrom@example.com", "+1-555-0105", "premium"),
    ]
    now = utcnow()
    customer_by_ref: dict[str, Customer] = {}
    for ref, name, email, phone, tier in customers:
        c = db.scalar(select(Customer).where(Customer.external_ref == ref))
        if c is None:
            c = Customer(external_ref=ref, full_name=name, email=email, phone=phone, tier=tier)
            db.add(c)
            created_customers += 1
        db.flush()
        customer_by_ref[ref] = c

    catalog = {
        "SKU-100": ("Aurora Desk Lamp", 49.99),
        "SKU-200": ("Nimbus Mechanical Keyboard", 89.99),
        "SKU-300": ("Flux Wireless Mouse", 34.99),
        "SKU-400": ("Stratus Monitor Stand", 59.99),
        "SKU-500": ("Vertex Laptop Sleeve 14in", 24.99),
        "SKU-600": ("Quanta USB-C Hub", 39.99),
        "SKU-700": ("Orbit Charging Dock", 74.99),
    }
    orders_spec = [
        ("ORD-2026-0001", "C-1001", "delivered", [("SKU-100", 2), ("SKU-300", 1)], "FedEx", "1Z-999-AA"),
        ("ORD-2026-0002", "C-1002", "shipped", [("SKU-200", 1)], "UPS", "1Z-888-BB"),
        ("ORD-2026-0003", "C-1001", "processing", [("SKU-400", 1), ("SKU-600", 2)], "", ""),
        ("ORD-2026-0004", "C-1003", "delivered", [("SKU-700", 1)], "DHL", "1Z-777-CC"),
        ("ORD-2026-0005", "C-1004", "shipped", [("SKU-500", 3), ("SKU-100", 1)], "USPS", "9400111"),
        ("ORD-2026-0006", "C-1005", "processing", [("SKU-200", 1), ("SKU-300", 2)], "", ""),
    ]
    created_orders = 0
    for order_number, cust_ref, ostatus, items_spec, carrier, tracking in orders_spec:
        o = db.scalar(select(Order).where(Order.order_number == order_number))
        if o is not None:
            continue
        customer = customer_by_ref[cust_ref]
        total = sum(
            catalog[sku][1] * qty for sku, qty in items_spec
        )
        placed = now - timedelta(days=12)
        o = Order(
            order_number=order_number,
            customer_id=customer.id,
            status=ostatus,
            total=round(total, 2),
            placed_at=placed,
            shipping_address=f"{customer.full_name}, Demo St 42, Springfield",
        )
        for sku, qty in items_spec:
            name, price = catalog[sku]
            o.items.append(OrderItem(sku=sku, name=name, quantity=qty, unit_price=price))
        if carrier:
            o.shipment = Shipment(
                carrier=carrier,
                tracking_number=tracking,
                status="in_transit" if ostatus == "shipped" else "delivered",
                estimated_delivery=now + timedelta(days=3),
            )
        db.add(o)
        created_orders += 1
    db.flush()

    provider = get_embedding_provider()
    # Documents are indexed even when no embedding backend is usable:
    # index_document stores chunks without vectors and retrieval falls
    # back to keyword scoring.
    created_docs = _seed_documents(db, provider)

    db.commit()
    return {
        "customers_created": created_customers,
        "orders_created": created_orders,
        "documents_created": created_docs,
    }


if __name__ == "__main__":
    init_db()
    from app.db.session import get_session_factory

    factory = get_session_factory()
    with factory() as session:
        result = seed(session)
        print(json.dumps(result, indent=2))
