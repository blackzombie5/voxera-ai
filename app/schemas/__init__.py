"""Pydantic request/response schemas (v2).

Kept deliberately thin: business logic lives in `app.services`, and these
schemas only validate and shape data at the HTTP boundary.
"""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


# ----------------------------------------------------------------- auth
class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=200)


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool


class CreateStaffUser(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    full_name: str = Field(default="", max_length=255)
    password: str = Field(min_length=6, max_length=200)
    role: str = Field(default="viewer", pattern="^(admin|operator|viewer)$")


# ----------------------------------------------------------- conversation
class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str | None
    channel: str
    status: str
    intent_detected: str
    ai_used: bool
    started_at: str
    last_message_at: str | None
    message_count: int = 0


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: str
    content: str
    tokens_in: int
    tokens_out: int
    latency_ms: int
    created_at: str


class TurnRequest(BaseModel):
    conversation_id: str
    text: str = Field(min_length=1, max_length=8000)
    customer_external_ref: str | None = None
    customer_email: str | None = None


class TurnResponse(BaseModel):
    conversation_id: str
    reply: str
    tool_trace: list[dict]
    tokens_in: int
    tokens_out: int
    latency_ms: int
    fallback: bool = False


class StartConversation(BaseModel):
    channel: str = Field(default="text", pattern="^(text|voice|audio_upload)$")
    customer_external_ref: str | None = None
    customer_email: str | None = None
    intent: str | None = None


class SummarizeResponse(BaseModel):
    conversation_id: str
    summary: str
    status: str


# ------------------------------------------------------------- customers
class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    external_ref: str
    full_name: str
    email: str
    phone: str
    tier: str
    support_status: str


class CustomerLookup(BaseModel):
    email: str | None = None
    phone: str | None = None
    external_ref: str | None = None
    full_name: str | None = None


class CustomerLookupResult(BaseModel):
    found: bool
    customer: CustomerOut | None = None
    searched: dict = {}
    note: str = ""


# ----------------------------------------------------------------- orders
class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sku: str
    name: str
    quantity: int
    unit_price: float


class ShipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    carrier: str
    tracking_number: str
    status: str
    estimated_delivery: str | None


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    customer_id: str
    status: str
    total: float
    currency: str
    placed_at: str
    shipping_address: str
    items: list[OrderItemOut] = []
    shipment: ShipmentOut | None = None


# --------------------------------------------------------------- tickets
class TicketOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    status: str
    category: str
    priority: str
    subject: str
    description: str
    escalated: bool
    created_at: str


class CreateTicket(BaseModel):
    subject: str = Field(min_length=1, max_length=255)
    description: str = ""
    category: str = "general"
    priority: str = "normal"
    customer_external_ref: str | None = None
    escalated: bool = False


class CreateTicketResult(BaseModel):
    created: bool
    ticket_number: str
    status: str
    priority: str
    category: str
    escalated: bool
    note: str


# ------------------------------------------------------------- knowledge
class KnowledgeDocOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    filename: str
    source: str
    status: str
    chunk_count: int
    created_at: str


class KnowledgeSearch(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    top_k: int = Field(default=4, ge=1, le=20)


class RetrievedChunkOut(BaseModel):
    document_title: str
    score: float
    method: str
    text: str


class KnowledgeSearchResult(BaseModel):
    query: str
    context: str
    chunks: list[RetrievedChunkOut]
