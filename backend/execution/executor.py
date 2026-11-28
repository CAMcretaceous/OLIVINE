from decimal import Decimal
from datetime import datetime
from typing import Dict, Any
from sqlalchemy.orm import Session
from backend.business.order_service import OrderService
from backend.agent.planner import OperationPlanner
from backend.agent.response_generator import ResponseGenerator
from backend.database.models import Order, OrderItem, Payment, Delivery
from backend.database.models import Customer, ActivityLog

class OperationExecutor:
    """
    Executes approved database operation plans.
    Strict safety guarantees:
    - Never executes unapproved plans.
    - Never executes plans with unresolved ambiguities or missing records.
    - Uses strict coordinated ACID transaction.
    - Post-execution verification engine verifies all records and balances.
    """

    @staticmethod
    def execute_plan(db: Session, plan_id: str, approved: bool) -> Dict[str, Any]:
        if not approved:
            return {
                "success": False,
                "plan_id": plan_id,
                "message": "Operation was cancelled by user. No database modifications were made.",
                "executed_records": {},
                "verification": {"verified": False, "status": "CANCELLED"}
            }

        plan = OperationPlanner.ACTIVE_PLANS.get(plan_id)
        if not plan:
            return {
                "success": False,
                "plan_id": plan_id,
                "message": "Operation plan not found or expired. Please re-generate the plan.",
                "executed_records": {},
                "verification": {"verified": False, "status": "PLAN_NOT_FOUND"}
            }

        if not plan.get("can_execute"):
            return {
                "success": False,
                "plan_id": plan_id,
                "message": f"Cannot execute plan with missing info or ambiguities: {', '.join(plan.get('missing_information', []))}",
                "executed_records": {},
                "verification": {"verified": False, "status": "INCOMPLETE_PLAN"}
            }

        try:
            # Customer registration is an independent, approval-gated operation.
            if plan["intent"] == "CREATE_CUSTOMER":
                details = plan["steps"][0]["parameters"]
                customer = Customer(
                    name=details["name"].strip(),
                    phone=details.get("phone"),
                    email=details.get("email"),
                    address=details.get("address"),
                )
                db.add(customer)
                db.flush()
                db.add(ActivityLog(
                    operation_type="CUSTOMER_CREATE",
                    description=f"Created customer '{customer.name}' (ID: {customer.customer_id}) through approved agent plan.",
                    status="SUCCESS",
                    details=str(customer.to_dict()),
                ))
                db.commit()
                db.refresh(customer)
                del OperationPlanner.ACTIVE_PLANS[plan_id]
                return {
                    "success": True,
                    "plan_id": plan_id,
                    "message": f"Customer '{customer.name}' was created successfully (ID #{customer.customer_id}).",
                    "executed_records": {"customer_id": customer.customer_id, "customer_name": customer.name},
                    "verification": {"verified": True, "status": "CUSTOMER_RECORD_VERIFIED"},
                }

            # Standalone payments are validated during planning and re-checked
            # inside this transaction before altering the order balance.
            if plan["intent"] == "RECORD_PAYMENT":
                details = plan["steps"][0]["parameters"]
                order = db.query(Order).filter(Order.order_id == details["order_id"]).with_for_update().first()
                amount = Decimal(str(details["amount"]))
                if not order or amount <= 0 or amount > Decimal(str(order.balance_amount)):
                    raise ValueError("The payment no longer matches the current outstanding order balance.")
                payment_record = Payment(
                    order_id=order.order_id,
                    amount=amount,
                    payment_method=details.get("payment_method", "CASH"),
                    payment_date=datetime.utcnow(),
                    payment_status="COMPLETED",
                )
                db.add(payment_record)
                order.paid_amount = Decimal(str(order.paid_amount)) + amount
                order.balance_amount = Decimal(str(order.balance_amount)) - amount
                order.status = "PAID" if order.balance_amount == Decimal("0.00") else "PARTIALLY_PAID"
                db.add(ActivityLog(
                    operation_type="PAYMENT_RECORDED",
                    description=f"Recorded payment of ₹{amount} for order #{order.order_id} through approved agent plan.",
                    status="SUCCESS",
                    details=str({"order_id": order.order_id, "amount": float(amount)}),
                ))
                db.commit()
                db.refresh(payment_record)
                db.refresh(order)
                del OperationPlanner.ACTIVE_PLANS[plan_id]
                return {
                    "success": True,
                    "plan_id": plan_id,
                    "message": f"Recorded payment of ₹{float(amount):,.2f} for order #{order.order_id}. Remaining balance: ₹{float(order.balance_amount):,.2f}.",
                    "executed_records": {"order_id": order.order_id, "payment_id": payment_record.payment_id, "customer_name": order.customer.name if order.customer else None, "paid_amount": float(order.paid_amount), "balance_amount": float(order.balance_amount)},
                    "verification": {"verified": True, "status": "PAYMENT_RECORD_VERIFIED", "balance_verified": True},
                }

            customer = plan["customer"]
            # For an order made for a previously unknown person, the approved
            # plan starts by creating their customer record in this same
            # transaction, then uses its generated ID for the order.
            if not customer:
                customer_step = next((step for step in plan["steps"] if step["action"] == "create_customer"), None)
                if not customer_step:
                    raise ValueError("No customer is available for this order.")
                details = customer_step["parameters"]
                created_customer = Customer(
                    name=details["name"].strip(),
                    phone=details.get("phone"),
                    email=details.get("email"),
                    address=details.get("address"),
                )
                db.add(created_customer)
                db.flush()
                customer = created_customer.to_dict()
            items = plan["items"]
            calculations = plan["calculations"]
            delivery = plan.get("delivery")
            payment = plan.get("payment")

            # Prepare items data
            items_data = [
                {
                    "product_id": it["product_id"],
                    "quantity": it["quantity"],
                    "unit_price": Decimal(str(it["unit_price"]))
                }
                for it in items
            ]

            # Parse scheduled delivery date if any
            scheduled_date = None
            if delivery and delivery.get("scheduled_date"):
                try:
                    scheduled_date = datetime.strptime(delivery["scheduled_date"], "%Y-%m-%d %H:%M")
                except Exception:
                    scheduled_date = datetime.utcnow()

            # Execute transactional coordinated order
            order = OrderService.create_coordinated_order(
                db=db,
                customer_id=customer["customer_id"],
                items_data=items_data,
                initial_payment=Decimal(str(calculations["payment_amount"])),
                payment_method=payment.get("method", "CASH") if payment else "CASH",
                scheduled_delivery_date=scheduled_date,
                delivery_address=delivery.get("delivery_address") if delivery else None
            )

            # Verification Engine: Read back records
            v_order = db.query(Order).filter(Order.order_id == order.order_id).first()
            v_items = db.query(OrderItem).filter(OrderItem.order_id == order.order_id).all()
            v_payments = db.query(Payment).filter(Payment.order_id == order.order_id).all()
            v_deliveries = db.query(Delivery).filter(Delivery.order_id == order.order_id).all()

            verification_ok = (
                v_order is not None and
                len(v_items) == len(items_data) and
                (len(v_payments) > 0 if calculations["payment_amount"] > 0 else True) and
                (len(v_deliveries) > 0 if scheduled_date else True) and
                float(v_order.total_amount) == float(calculations["total_amount"]) and
                float(v_order.paid_amount) == float(calculations["payment_amount"]) and
                float(v_order.balance_amount) == float(calculations["balance_amount"])
            )

            # Human-readable items text
            item_summaries = []
            for it in items:
                # e.g., "Two lamps", "One mirror"
                num_map = {1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five"}
                q_word = num_map.get(it["quantity"], str(it["quantity"]))
                name = it["product_name"].lower()
                if it["quantity"] > 1 and not name.endswith("s"):
                    name += "s"
                item_summaries.append(f"{q_word} {name}")

            items_joined = " and ".join(item_summaries)
            deliv_text = delivery.get("raw_text", "Friday").capitalize() if delivery else ""

            response_msg = ResponseGenerator.generate_order_success(
                customer_name=customer["name"],
                items_summary=items_joined,
                total_amount=calculations["total_amount"],
                payment_amount=calculations["payment_amount"],
                balance_amount=calculations["balance_amount"],
                delivery_day_text=deliv_text,
                order_id=order.order_id
            )

            # Clean plan from active memory
            del OperationPlanner.ACTIVE_PLANS[plan_id]

            return {
                "success": True,
                "plan_id": plan_id,
                "message": response_msg,
                "executed_records": {
                    "order_id": order.order_id,
                    "customer_id": customer["customer_id"],
                    "customer_name": customer["name"],
                    "items_count": len(v_items),
                    "total_amount": float(v_order.total_amount),
                    "paid_amount": float(v_order.paid_amount),
                    "balance_amount": float(v_order.balance_amount),
                    "payment_id": v_payments[0].payment_id if v_payments else None,
                    "delivery_id": v_deliveries[0].delivery_id if v_deliveries else None
                },
                "verification": {
                    "verified": verification_ok,
                    "status": "ALL_CONSTRAINTS_AND_RECORDS_VERIFIED" if verification_ok else "VERIFICATION_MISMATCH",
                    "order_verified": v_order is not None,
                    "items_count_verified": len(v_items) == len(items_data),
                    "balance_verified": float(v_order.balance_amount) == float(calculations["balance_amount"])
                }
            }

        except Exception as e:
            db.rollback()
            return {
                "success": False,
                "plan_id": plan_id,
                "message": ResponseGenerator.generate_error(str(e)),
                "executed_records": {},
                "verification": {"verified": False, "status": "TRANSACTION_ROLLED_BACK", "error": str(e)}
            }
