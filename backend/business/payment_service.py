from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from backend.database.models import Payment, Order, ActivityLog
from backend.database.schemas import PaymentCreate

class PaymentService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[Payment]:
        return db.query(Payment).order_by(desc(Payment.payment_date)).offset(skip).limit(limit).all()

    @staticmethod
    def record_payment(db: Session, data: PaymentCreate) -> Payment:
        amount = Decimal(str(data.amount))
        if amount <= 0:
            raise ValueError("Payment amount must be greater than zero.")

        order = db.query(Order).filter(Order.order_id == data.order_id).with_for_update().first()
        if not order:
            raise ValueError(f"Order #{data.order_id} not found.")

        current_balance = Decimal(str(order.balance_amount))
        if amount > current_balance:
            raise ValueError(f"Payment amount (₹{amount}) exceeds current outstanding balance (₹{current_balance}).")

        payment = Payment(
            order_id=order.order_id,
            amount=amount,
            payment_method=data.payment_method,
            payment_date=datetime.utcnow(),
            payment_status="COMPLETED"
        )
        db.add(payment)

        # Update order amounts
        order.paid_amount = Decimal(str(order.paid_amount)) + amount
        order.balance_amount = Decimal(str(order.balance_amount)) - amount
        if order.balance_amount == Decimal("0.00"):
            order.status = "PAID"
        else:
            order.status = "PARTIALLY_PAID"

        log = ActivityLog(
            operation_type="PAYMENT_RECORDED",
            description=f"Recorded payment of ₹{amount} for order #{order.order_id}. Remaining balance: ₹{order.balance_amount}.",
            status="SUCCESS",
            details=str({"order_id": order.order_id, "amount": float(amount), "remaining_balance": float(order.balance_amount)})
        )
        db.add(log)

        db.commit()
        db.refresh(payment)
        return payment


class DeliveryService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[Delivery]:
        return db.query(Delivery).order_by(desc(Delivery.scheduled_date)).offset(skip).limit(limit).all()

    @staticmethod
    def update_status(db: Session, delivery_id: int, status: str) -> Optional[Delivery]:
        from backend.database.models import Delivery
        delivery = db.query(Delivery).filter(Delivery.delivery_id == delivery_id).first()
        if not delivery:
            return None
        delivery.delivery_status = status
        db.commit()
        db.refresh(delivery)
        return delivery
