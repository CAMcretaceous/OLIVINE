from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.database.connection import get_db
from backend.database.schemas import (
    CustomerResponse, CustomerCreate, CustomerUpdate,
    ProductResponse, ProductCreate, ProductUpdate,
    OrderResponse, OrderCreate,
    PaymentResponse, PaymentCreate,
    DeliveryResponse, ActivityLogResponse,
    AgentMessageRequest, AgentPlanResponse, AgentExecuteRequest, AgentExecuteResponse,
    LoginRequest, LoginResponse, DatabaseConnectionRequest
)
from backend.security.authentication import create_access_token
from backend.business.customer_service import CustomerService
from backend.business.product_service import ProductService
from backend.business.order_service import OrderService
from backend.business.payment_service import PaymentService, DeliveryService
from backend.agent.orchestrator import AgentOrchestrator
from backend.agent.schema_reader import SchemaReader
from backend.database.connection import get_connection_info, activate_database, disconnect_database
from backend.database.models import ActivityLog, Order, Customer, Product, Payment, Delivery
from backend.config import settings
from sqlalchemy import func

router = APIRouter()

# ----------------- AUTHENTICATION -----------------
@router.post("/auth/login", response_model=LoginResponse)
def login(req: LoginRequest):
    # The MVP has one administrator, supplied through server-only environment
    # configuration. Never accept arbitrary credentials or ship a usable default.
    if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
        raise HTTPException(status_code=503, detail="Administrator login has not been configured")

    if req.email == settings.ADMIN_EMAIL and req.password == settings.ADMIN_PASSWORD:
        token = create_access_token({"sub": req.email, "role": "ADMIN"})
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "name": "Administrator",
                "email": req.email,
                "role": "ADMIN"
            }
        }
    raise HTTPException(status_code=401, detail="Invalid email or password")

# ----------------- HEALTH & SYSTEM -----------------
@router.get("/health")
def get_health():
    info = get_connection_info()
    return {
        "status": "online",
        "product": "OLIVINE",
        "tagline": "Your business. Your language. Your AI.",
        "database": info
    }

@router.get("/database/schema")
def get_database_schema():
    return SchemaReader.get_full_schema()

@router.post("/database/connection")
def link_database(data: DatabaseConnectionRequest):
    result = activate_database(data.database_url, data.initialize_olivine_schema)
    if not result["connected"]:
        raise HTTPException(status_code=400, detail=result["detail"])
    return {**result, "database": get_connection_info()}

@router.delete("/database/connection")
def unlink_database():
    disconnect_database()
    return {"connected": False, "detail": "Database unlinked. No data was deleted."}

@router.get("/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_customers = db.query(func.count(Customer.customer_id)).scalar() or 0
    total_orders = db.query(func.count(Order.order_id)).scalar() or 0
    total_products = db.query(func.count(Product.product_id)).scalar() or 0
    
    total_revenue = db.query(func.sum(Order.paid_amount)).scalar() or 0.0
    pending_payments = db.query(func.sum(Order.balance_amount)).scalar() or 0.0
    pending_deliveries = db.query(func.count(Delivery.delivery_id)).filter(Delivery.delivery_status == "SCHEDULED").scalar() or 0

    recent_orders = [o.to_dict() for o in db.query(Order).order_by(Order.order_date.desc()).limit(5).all()]
    recent_activities = [a.to_dict() for a in db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(8).all()]

    return {
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_products": total_products,
        "total_revenue": float(total_revenue),
        "pending_payments": float(pending_payments),
        "pending_deliveries": pending_deliveries,
        "recent_orders": recent_orders,
        "recent_activities": recent_activities
    }

# ----------------- AI AGENT -----------------
@router.post("/agent/message")
def agent_message(req: AgentMessageRequest, db: Session = Depends(get_db)):
    result = AgentOrchestrator.process_message(db, req.message)
    return result

@router.post("/agent/execute")
def agent_execute(req: AgentExecuteRequest, db: Session = Depends(get_db)):
    result = AgentOrchestrator.execute_plan(db, req.plan_id, req.approved)
    return result

@router.get("/agent/history")
def get_activity_history(db: Session = Depends(get_db), limit: int = 50):
    logs = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit).all()
    return [l.to_dict() for l in logs]

# ----------------- CUSTOMERS -----------------
@router.get("/customers", response_model=List[CustomerResponse])
def get_customers(skip: int = 0, limit: int = 100, search: Optional[str] = None, db: Session = Depends(get_db)):
    customers = CustomerService.get_all(db, skip=skip, limit=limit, search=search)
    return [CustomerResponse.model_validate(c.to_dict()) for c in customers]

@router.post("/customers", response_model=CustomerResponse)
def create_customer(data: CustomerCreate, db: Session = Depends(get_db)):
    c = CustomerService.create(db, data)
    return CustomerResponse.model_validate(c.to_dict())

@router.get("/customers/{customer_id}")
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    c = CustomerService.get_by_id(db, customer_id)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Include customer orders and stats
    orders = [o.to_dict() for o in c.orders]
    total_val = sum(o["total_amount"] for o in orders)
    paid_val = sum(o["paid_amount"] for o in orders)
    bal_val = sum(o["balance_amount"] for o in orders)

    res = c.to_dict()
    res["orders"] = orders
    res["total_order_value"] = total_val
    res["total_paid"] = paid_val
    res["outstanding_balance"] = bal_val
    return res

@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: int, data: CustomerUpdate, db: Session = Depends(get_db)):
    c = CustomerService.update(db, customer_id, data)
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return CustomerResponse.model_validate(c.to_dict())

# ----------------- PRODUCTS -----------------
@router.get("/products", response_model=List[ProductResponse])
def get_products(skip: int = 0, limit: int = 100, search: Optional[str] = None, db: Session = Depends(get_db)):
    products = ProductService.get_all(db, skip=skip, limit=limit, search=search)
    return [ProductResponse.model_validate(p.to_dict()) for p in products]

@router.post("/products", response_model=ProductResponse)
def create_product(data: ProductCreate, db: Session = Depends(get_db)):
    try:
        p = ProductService.create(db, data)
        return ProductResponse.model_validate(p.to_dict())
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = ProductService.get_by_id(db, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return ProductResponse.model_validate(p.to_dict())

@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db)):
    try:
        p = ProductService.update(db, product_id, data)
        if not p:
            raise HTTPException(status_code=404, detail="Product not found")
        return ProductResponse.model_validate(p.to_dict())
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

# ----------------- ORDERS -----------------
@router.get("/orders", response_model=List[OrderResponse])
def get_orders(skip: int = 0, limit: int = 100, status: Optional[str] = None, db: Session = Depends(get_db)):
    orders = OrderService.get_all(db, skip=skip, limit=limit, status=status)
    return [OrderResponse.model_validate(o.to_dict()) for o in orders]

@router.get("/orders/{order_id}")
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = OrderService.get_by_id(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order.to_dict()

# ----------------- PAYMENTS -----------------
@router.get("/payments", response_model=List[PaymentResponse])
def get_payments(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    payments = PaymentService.get_all(db, skip=skip, limit=limit)
    return [PaymentResponse.model_validate(p.to_dict()) for p in payments]

@router.post("/payments", response_model=PaymentResponse)
def record_payment(data: PaymentCreate, db: Session = Depends(get_db)):
    try:
        p = PaymentService.record_payment(db, data)
        return PaymentResponse.model_validate(p.to_dict())
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

# ----------------- DELIVERIES -----------------
@router.get("/deliveries", response_model=List[DeliveryResponse])
def get_deliveries(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    delivs = DeliveryService.get_all(db, skip=skip, limit=limit)
    return [DeliveryResponse.model_validate(d.to_dict()) for d in delivs]
