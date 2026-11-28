from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from backend.database.models import Order, OrderItem, Payment, Delivery, Product, ActivityLog
from backend.database.schemas import OrderCreate

class OrderService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100, status: Optional[str] = None) -> List[Order]:
        query = db.query(Order)
        if status:
            query = query.filter(Order.status == status)
        return query.order_by(desc(Order.order_date)).offset(skip).limit(limit).all()

    @staticmethod
    def get_by_id(db: Session, order_id: int) -> Optional[Order]:
        return db.query(Order).filter(Order.order_id == order_id).first()

    @staticmethod
    def create_coordinated_order(
        db: Session,
        customer_id: int,
        items_data: List[dict],  # [{"product_id": int, "quantity": int, "unit_price": Optional[Decimal]}]
        initial_payment: Optional[Decimal] = Decimal("0.00"),
        payment_method: str = "CASH",
        scheduled_delivery_date: Optional[datetime] = None,
        delivery_address: Optional[str] = None
    ) -> Order:
        """
        Coordinates full transactional creation of:
        - Order
        - OrderItems (capturing historical unit price and verifying inventory)
        - Initial Payment (if provided > 0)
        - Delivery record (if scheduled date provided)
        - ActivityLog
        All inside a coordinated ACID transaction. Roll back on any failure.
        """
        if not items_data:
            raise ValueError("An order must contain at least one item.")

        total_amount = Decimal("0.00")
        processed_items = []

        # Begin transaction validation
        for it in items_data:
            p_id = it["product_id"]
            qty = int(it["quantity"])
            if qty <= 0:
                raise ValueError(f"Quantity for product ID {p_id} must be greater than zero.")

            product = db.query(Product).filter(Product.product_id == p_id).with_for_update().first()
            if not product:
                raise ValueError(f"Product with ID {p_id} does not exist.")

            if product.stock_quantity < qty:
                raise ValueError(
                    f"Insufficient stock for '{product.name}'. Requested: {qty}, Available: {product.stock_quantity}."
                )

            # Historical unit price: use price provided or retrieve from product record
            unit_price = Decimal(str(it["unit_price"])) if it.get("unit_price") is not None else Decimal(str(product.unit_price))
            subtotal = unit_price * Decimal(qty)
            total_amount += subtotal

            # Deduct stock
            product.stock_quantity -= qty

            processed_items.append({
                "product_id": p_id,
                "quantity": qty,
                "unit_price": unit_price,
                "subtotal": subtotal
            })

        paid = Decimal(str(initial_payment)) if initial_payment else Decimal("0.00")
        if paid < 0:
            raise ValueError("Payment amount cannot be negative.")
        if paid > total_amount:
            raise ValueError(f"Payment amount (₹{paid}) cannot exceed total order amount (₹{total_amount}).")

        balance = total_amount - paid
        status = "COMPLETED" if balance == Decimal("0.00") and not scheduled_delivery_date else (
            "PARTIALLY_PAID" if paid > 0 else "PENDING"
        )

        # 1. Create Order
        order = Order(
            customer_id=customer_id,
            total_amount=total_amount,
            paid_amount=paid,
            balance_amount=balance,
            status=status,
            order_date=datetime.utcnow()
        )
        db.add(order)
        db.flush()  # Generate order_id

        # 2. Create OrderItems
        for item in processed_items:
            order_item = OrderItem(
                order_id=order.order_id,
                product_id=item["product_id"],
                quantity=item["quantity"],
                unit_price=item["unit_price"],
                subtotal=item["subtotal"]
            )
            db.add(order_item)

        # 3. Create Payment if any
        if paid > 0:
            payment = Payment(
                order_id=order.order_id,
                amount=paid,
                payment_method=payment_method,
                payment_date=datetime.utcnow(),
                payment_status="COMPLETED"
            )
            db.add(payment)

        # 4. Create Delivery if scheduled
        if scheduled_delivery_date:
            delivery = Delivery(
                order_id=order.order_id,
                scheduled_date=scheduled_delivery_date,
                delivery_status="SCHEDULED",
                delivery_address=delivery_address
            )
            db.add(delivery)

        # 5. Activity Log
        log = ActivityLog(
            operation_type="ORDER_CREATE_COORDINATED",
            description=f"Created order #{order.order_id} for customer ID {customer_id}. Total: ₹{total_amount}, Paid: ₹{paid}, Balance: ₹{balance}.",
            status="SUCCESS",
            details=str({
                "order_id": order.order_id,
                "customer_id": customer_id,
                "total": float(total_amount),
                "paid": float(paid),
                "balance": float(balance),
                "items_count": len(processed_items),
                "delivery_scheduled": scheduled_delivery_date.isoformat() if scheduled_delivery_date else None
            })
        )
        db.add(log)

        db.commit()
        db.refresh(order)
        return order
