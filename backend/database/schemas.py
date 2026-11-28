from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

# Auth schemas
class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1)

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class DatabaseConnectionRequest(BaseModel):
    database_url: str = Field(..., min_length=8, max_length=2048)
    initialize_olivine_schema: bool = False

# Customer schemas
class CustomerBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

class CustomerResponse(CustomerBase):
    customer_id: int
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# Product schemas
class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    unit_price: Decimal = Field(..., ge=0)
    stock_quantity: int = Field(0, ge=0)

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    unit_price: Optional[Decimal] = Field(None, ge=0)
    stock_quantity: Optional[int] = Field(None, ge=0)

class ProductResponse(BaseModel):
    product_id: int
    name: str
    description: Optional[str] = None
    unit_price: float
    stock_quantity: int
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# Order schemas
class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0)
    unit_price: Optional[Decimal] = None  # If not provided, fetch from product table

class OrderItemResponse(BaseModel):
    item_id: int
    order_id: int
    product_id: int
    product_name: Optional[str] = None
    quantity: int
    unit_price: float
    subtotal: float

class OrderCreate(BaseModel):
    customer_id: int
    items: List[OrderItemCreate]
    initial_payment_amount: Optional[Decimal] = Decimal("0.00")
    payment_method: Optional[str] = "CASH"
    scheduled_delivery_date: Optional[datetime] = None
    delivery_address: Optional[str] = None

class OrderResponse(BaseModel):
    order_id: int
    customer_id: int
    customer_name: Optional[str] = None
    total_amount: float
    paid_amount: float
    balance_amount: float
    status: str
    order_date: Optional[str] = None
    created_at: Optional[str] = None
    items: List[OrderItemResponse] = []
    payments: List[dict] = []
    deliveries: List[dict] = []

    class Config:
        from_attributes = True


# Payment schemas
class PaymentCreate(BaseModel):
    order_id: int
    amount: Decimal = Field(..., gt=0)
    payment_method: str = "CASH"

class PaymentResponse(BaseModel):
    payment_id: int
    order_id: int
    customer_name: Optional[str] = None
    amount: float
    payment_method: str
    payment_date: Optional[str] = None
    payment_status: str

    class Config:
        from_attributes = True


# Delivery schemas
class DeliveryCreate(BaseModel):
    order_id: int
    scheduled_date: datetime
    delivery_address: Optional[str] = None

class DeliveryResponse(BaseModel):
    delivery_id: int
    order_id: int
    customer_name: Optional[str] = None
    scheduled_date: Optional[str] = None
    delivery_status: str
    delivery_address: Optional[str] = None

    class Config:
        from_attributes = True


# Activity Log schemas
class ActivityLogResponse(BaseModel):
    log_id: int
    operation_type: str
    description: str
    status: str
    details: Optional[str] = None
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# Agent schemas
class AgentMessageRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None

class AgentPlanStep(BaseModel):
    step_id: str
    action: str  # "create_order", "create_customer", "record_payment", "schedule_delivery", etc.
    description: str
    target_table: str
    parameters: dict

class AgentPlanResponse(BaseModel):
    plan_id: str
    intent: str
    summary: str
    confidence: float
    customer: Optional[dict] = None
    items: List[dict] = []
    calculations: dict
    delivery: Optional[dict] = None
    payment: Optional[dict] = None
    missing_information: List[str] = []
    ambiguities: List[str] = []
    risks: List[str] = []
    steps: List[AgentPlanStep] = []
    requires_approval: bool = True
    can_execute: bool = False
    clarification_prompt: Optional[str] = None

class AgentExecuteRequest(BaseModel):
    plan_id: str
    approved: bool
    modifications: Optional[dict] = None

class AgentExecuteResponse(BaseModel):
    success: bool
    plan_id: str
    message: str
    executed_records: dict
    verification: dict
    activity_log_id: Optional[int] = None
