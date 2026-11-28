from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from sqlalchemy import (
    Column, Integer, String, Text, Numeric, DateTime, ForeignKey, Index, func, inspect
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class Customer(Base):
    __tablename__ = "customers"

    customer_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False, index=True)
    phone = Column(String(50), nullable=True, index=True)
    email = Column(String(255), nullable=True, index=True)
    address = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    orders = relationship("Order", back_populates="customer", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "customer_id": self.customer_id,
            "name": self.name,
            "phone": self.phone,
            "email": self.email,
            "address": self.address,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class Product(Base):
    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True)
    unit_price = Column(Numeric(12, 2), nullable=False)
    stock_quantity = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    order_items = relationship("OrderItem", back_populates="product")

    def to_dict(self):
        return {
            "product_id": self.product_id,
            "name": self.name,
            "description": self.description,
            "unit_price": float(self.unit_price) if self.unit_price is not None else 0.0,
            "stock_quantity": self.stock_quantity,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class Order(Base):
    __tablename__ = "orders"

    order_id = Column(Integer, primary_key=True, autoincrement=True)
    customer_id = Column(Integer, ForeignKey("customers.customer_id"), nullable=False, index=True)
    total_amount = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    paid_amount = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    balance_amount = Column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    status = Column(String(50), nullable=False, default="PENDING", index=True)
    order_date = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    customer = relationship("Customer", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")
    deliveries = relationship("Delivery", back_populates="order", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "order_id": self.order_id,
            "customer_id": self.customer_id,
            "customer_name": self.customer.name if self.customer else None,
            "total_amount": float(self.total_amount) if self.total_amount is not None else 0.0,
            "paid_amount": float(self.paid_amount) if self.paid_amount is not None else 0.0,
            "balance_amount": float(self.balance_amount) if self.balance_amount is not None else 0.0,
            "status": self.status,
            "order_date": self.order_date.isoformat() if self.order_date else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "items": [item.to_dict() for item in self.items] if self.items else [],
            "payments": [p.to_dict() for p in self.payments] if self.payments else [],
            "deliveries": [d.to_dict() for d in self.deliveries] if self.deliveries else []
        }


class OrderItem(Base):
    __tablename__ = "order_items"

    item_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.order_id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(12, 2), nullable=False)  # Historical unit price locked at time of order
    subtotal = Column(Numeric(12, 2), nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")

    def to_dict(self):
        return {
            "item_id": self.item_id,
            "order_id": self.order_id,
            "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "quantity": self.quantity,
            "unit_price": float(self.unit_price) if self.unit_price is not None else 0.0,
            "subtotal": float(self.subtotal) if self.subtotal is not None else 0.0
        }


class Payment(Base):
    __tablename__ = "payments"

    payment_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.order_id"), nullable=False, index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    payment_method = Column(String(50), nullable=False, default="CASH")
    payment_date = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    payment_status = Column(String(50), nullable=False, default="COMPLETED")

    order = relationship("Order", back_populates="payments")

    def to_dict(self):
        return {
            "payment_id": self.payment_id,
            "order_id": self.order_id,
            "customer_name": self.order.customer.name if (self.order and self.order.customer) else None,
            "amount": float(self.amount) if self.amount is not None else 0.0,
            "payment_method": self.payment_method,
            "payment_date": self.payment_date.isoformat() if self.payment_date else None,
            "payment_status": self.payment_status
        }


class Delivery(Base):
    __tablename__ = "deliveries"

    delivery_id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.order_id"), nullable=False, index=True)
    scheduled_date = Column(DateTime, nullable=False, index=True)
    delivery_status = Column(String(50), nullable=False, default="SCHEDULED")
    delivery_address = Column(Text, nullable=True)

    order = relationship("Order", back_populates="deliveries")

    def to_dict(self):
        return {
            "delivery_id": self.delivery_id,
            "order_id": self.order_id,
            "customer_name": self.order.customer.name if (self.order and self.order.customer) else None,
            "scheduled_date": self.scheduled_date.isoformat() if self.scheduled_date else None,
            "delivery_status": self.delivery_status,
            "delivery_address": self.delivery_address
        }


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    log_id = Column(Integer, primary_key=True, autoincrement=True)
    operation_type = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)
    status = Column(String(50), nullable=False, default="SUCCESS", index=True)
    details = Column(Text, nullable=True)  # JSON or structured string
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    def to_dict(self):
        return {
            "log_id": self.log_id,
            "operation_type": self.operation_type,
            "description": self.description,
            "status": self.status,
            "details": self.details,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
