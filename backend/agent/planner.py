import uuid
from decimal import Decimal
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.agent.intent_classifier import IntentClassifier
from backend.agent.extractor import EntityExtractor
from backend.agent.entity_resolver import EntityResolver
from backend.config import settings
from backend.database.models import Order

class OperationPlanner:
    """
    Builds the structured database operation plan.
    Validates business constraints, inventory availability, foreign keys, and pricing.
    Generates preview cards and asks clarification questions if any entity is missing or ambiguous.
    """

    # In-memory plan cache for approval lookup
    ACTIVE_PLANS: Dict[str, Dict[str, Any]] = {}

    @classmethod
    def create_plan(cls, db: Session, user_prompt: str) -> Dict[str, Any]:
        plan_id = str(uuid.uuid4())

        # 1. Intent Classification
        classification = IntentClassifier.classify(user_prompt)
        intent = classification["intent"]

        # 2. Entity Extraction
        entities = EntityExtractor.extract(user_prompt, timezone_str=settings.TIMEZONE)

        # 3. Entity Resolution against Database
        customer_resolution = EntityResolver.resolve_customer(db, entities.get("customer_name"))
        items_resolution = EntityResolver.resolve_products(db, entities.get("raw_items", []))

        # 4. Plan Assembly & Business Validation
        missing_info = []
        ambiguities = []
        risks = []
        steps = []
        clarification_prompt = None
        new_customer = None

        if intent == "CREATE_ORDER":
            # Check customer
            cust_record = customer_resolution.get("matched_record")
            if customer_resolution["status"] == "MISSING":
                missing_info.append("Customer name is required for order creation.")
                clarification_prompt = "Who is this order for? Please specify the customer name."
            elif customer_resolution["status"] == "AMBIGUOUS":
                cand_names = [f"'{c['name']}' (ID: {c['customer_id']})" for c in customer_resolution["candidates"]]
                ambiguities.append(f"Multiple customers match: {', '.join(cand_names)}.")
                clarification_prompt = f"I found {len(customer_resolution['candidates'])} customers named {entities.get('customer_name')}. Which one do you mean?"
            elif customer_resolution["status"] == "NOT_FOUND":
                # A new name can be safely included in the same approval-gated
                # plan. Nothing is saved until the user approves the preview.
                new_customer = {"name": entities.get("customer_name")}
                risks.append(f"Customer '{entities.get('customer_name')}' is new and will be created with this order.")

            # Check items
            if not items_resolution:
                missing_info.append("No order items or products specified.")
                if not clarification_prompt:
                    clarification_prompt = "Which products and quantities would you like to add to this order?"
            else:
                for it in items_resolution:
                    if it["status"] == "AMBIGUOUS":
                        ambiguities.append(f"Product '{it['requested_name']}' is ambiguous.")
                        if not clarification_prompt:
                            clarification_prompt = f"There are multiple products matching '{it['requested_name']}'. Which product should I use?"
                    elif it["status"] == "NOT_FOUND":
                        missing_info.append(f"Product '{it['requested_name']}' not found in database.")
                        if not clarification_prompt:
                            clarification_prompt = f"I could not find '{it['requested_name']}' in the product database."
                    elif it["status"] == "MATCHED":
                        if not it["sufficient_stock"]:
                            risks.append(
                                f"Low inventory: Requested {it['quantity']} of '{it['product_name']}', but only {it['available_stock']} units available in stock."
                            )

            # Calculate Order Totals
            total_amount = Decimal("0.00")
            all_items_matched = bool(items_resolution) and all(it["status"] == "MATCHED" for it in items_resolution)
            
            if all_items_matched:
                for it in items_resolution:
                    total_amount += Decimal(str(it["subtotal"]))

            # Calculate Payment
            payment_info = entities.get("payment_info")
            payment_amount = Decimal("0.00")
            if payment_info:
                if payment_info["type"] == "fraction":
                    payment_amount = (total_amount * Decimal(str(payment_info["fraction"]))).quantize(Decimal("0.01"))
                elif payment_info["type"] == "fixed":
                    payment_amount = Decimal(str(payment_info["amount"]))

            if payment_amount > total_amount and total_amount > 0:
                risks.append(f"Payment amount (₹{payment_amount}) exceeds total order amount (₹{total_amount}).")

            balance_amount = total_amount - payment_amount

            # Delivery
            delivery_record = None
            if entities.get("delivery_date"):
                delivery_record = {
                    "scheduled_date": entities["delivery_date_str"],
                    "raw_text": entities["raw_delivery_text"],
                    "delivery_address": entities.get("delivery_address") or (cust_record.get("address") if cust_record else None)
                }

            # Steps for Operation Plan
            if (cust_record or new_customer) and all_items_matched and not ambiguities:
                step_num = 1
                if new_customer:
                    steps.append({
                        "step_id": f"step_{step_num}",
                        "action": "create_customer",
                        "description": f"Create new customer record for {new_customer['name']}",
                        "target_table": "customers",
                        "parameters": new_customer,
                    })
                    step_num += 1
                # Step: Verify Inventory & Deduct
                steps.append({
                    "step_id": f"step_{step_num}",
                    "action": "reserve_inventory",
                    "description": f"Verify & reserve inventory for {len(items_resolution)} order items",
                    "target_table": "products",
                    "parameters": {"items": [{"product_id": it["product_id"], "qty": it["quantity"]} for it in items_resolution]}
                })
                step_num += 1

                # Step: Create Order
                steps.append({
                    "step_id": f"step_{step_num}",
                    "action": "create_order",
                    "description": f"Create Order record for {cust_record['name'] if cust_record else new_customer['name']}",
                    "target_table": "orders",
                    "parameters": {
                        "customer_id": cust_record["customer_id"] if cust_record else None,
                        "total_amount": float(total_amount),
                        "paid_amount": float(payment_amount),
                        "balance_amount": float(balance_amount)
                    }
                })
                step_num += 1

                # Step: Create Order Items
                steps.append({
                    "step_id": f"step_{step_num}",
                    "action": "create_order_items",
                    "description": f"Insert {len(items_resolution)} line items with historical unit prices",
                    "target_table": "order_items",
                    "parameters": {"items": [
                        {"product_id": it["product_id"], "quantity": it["quantity"], "unit_price": it["unit_price"], "subtotal": it["subtotal"]}
                        for it in items_resolution
                    ]}
                })
                step_num += 1

                # Step: Record Payment if > 0
                if payment_amount > 0:
                    steps.append({
                        "step_id": f"step_{step_num}",
                        "action": "record_payment",
                        "description": f"Record advance payment of ₹{payment_amount} (Remaining: ₹{balance_amount})",
                        "target_table": "payments",
                        "parameters": {"amount": float(payment_amount), "payment_method": "CASH"}
                    })
                    step_num += 1

                # Step: Schedule Delivery if requested
                if delivery_record:
                    steps.append({
                        "step_id": f"step_{step_num}",
                        "action": "schedule_delivery",
                        "description": f"Schedule delivery for {delivery_record['scheduled_date']}",
                        "target_table": "deliveries",
                        "parameters": {
                            "scheduled_date": delivery_record["scheduled_date"],
                            "address": delivery_record["delivery_address"]
                        }
                    })

            can_execute = (len(missing_info) == 0 and len(ambiguities) == 0 and bool(cust_record or new_customer) and all_items_matched)

            plan = {
                "plan_id": plan_id,
                "user_prompt": user_prompt,
                "intent": intent,
                "summary": f"Create new order for {cust_record['name'] if cust_record else (new_customer['name'] if new_customer else entities.get('customer_name', 'Customer'))} ({len(items_resolution)} items, Total: ₹{total_amount:,.2f})",
                "confidence": classification["confidence"],
                "customer": cust_record,
                "items": items_resolution,
                "calculations": {
                    "total_amount": float(total_amount),
                    "payment_amount": float(payment_amount),
                    "balance_amount": float(balance_amount),
                    "currency": "INR",
                    "currency_symbol": "₹"
                },
                "delivery": delivery_record,
                "payment": {
                    "amount": float(payment_amount),
                    "fraction_text": payment_info.get("text") if payment_info else None,
                    "method": "CASH"
                } if payment_info else None,
                "missing_information": missing_info,
                "ambiguities": ambiguities,
                "risks": risks,
                "steps": steps,
                "requires_approval": True,
                "can_execute": can_execute,
                "clarification_prompt": clarification_prompt
            }

            # Cache plan for execution
            cls.ACTIVE_PLANS[plan_id] = plan
            return plan

        elif intent == "CREATE_CUSTOMER":
            customer_name = entities.get("customer_name")
            existing_customer = customer_resolution.get("matched_record")
            if not customer_name:
                missing_info.append("Customer name is required.")
                clarification_prompt = "What is the new customer's name?"
            elif customer_resolution["status"] == "AMBIGUOUS":
                ambiguities.append("More than one existing customer has a similar name.")
                clarification_prompt = "I found several customers with a similar name. Please use a more specific name."
            elif existing_customer:
                missing_info.append(f"Customer '{existing_customer['name']}' already exists.")
                clarification_prompt = "This customer is already in the database, so I will not create a duplicate."
            else:
                steps.append({
                    "step_id": "step_1",
                    "action": "create_customer",
                    "description": f"Create customer record for {customer_name}",
                    "target_table": "customers",
                    "parameters": {
                        "name": customer_name,
                        "phone": entities.get("customer_phone"),
                        "email": entities.get("customer_email"),
                        "address": entities.get("delivery_address"),
                    },
                })

            plan = {
                "plan_id": plan_id,
                "user_prompt": user_prompt,
                "intent": intent,
                "summary": f"Create customer record for {customer_name or 'new customer'}",
                "confidence": classification["confidence"],
                "customer": None,
                "items": [],
                "calculations": {"total_amount": 0.0, "payment_amount": 0.0, "balance_amount": 0.0, "currency": "INR", "currency_symbol": "₹"},
                "delivery": None,
                "payment": None,
                "missing_information": missing_info,
                "ambiguities": ambiguities,
                "risks": [],
                "steps": steps,
                "requires_approval": True,
                "can_execute": bool(steps) and not missing_info and not ambiguities,
                "clarification_prompt": clarification_prompt,
            }
            cls.ACTIVE_PLANS[plan_id] = plan
            return plan

        elif intent == "RECORD_PAYMENT":
            order_id = entities.get("order_id")
            payment_info = entities.get("payment_info")
            order = db.query(Order).filter(Order.order_id == order_id).first() if order_id else None
            amount = payment_info.get("amount") if payment_info and payment_info.get("type") == "fixed" else None
            if not order_id:
                missing_info.append("Order ID is required to record a payment.")
                clarification_prompt = "Please specify the order number, for example: record payment of ₹500 for order #12."
            elif not order:
                missing_info.append(f"Order #{order_id} was not found.")
                clarification_prompt = f"I could not find order #{order_id}. Please check the order number."
            elif amount is None:
                missing_info.append("A payment amount is required.")
                clarification_prompt = f"How much payment should be recorded for order #{order_id}?"
            elif amount <= 0 or amount > float(order.balance_amount):
                missing_info.append(f"Payment must be between ₹0.01 and the remaining balance of ₹{float(order.balance_amount):,.2f}.")
                clarification_prompt = "Please enter a valid payment amount."
            else:
                steps.append({
                    "step_id": "step_1",
                    "action": "record_payment",
                    "description": f"Record payment of ₹{amount:,.2f} for order #{order_id}",
                    "target_table": "payments",
                    "parameters": {"order_id": order_id, "amount": amount, "payment_method": "CASH"},
                })

            plan = {
                "plan_id": plan_id,
                "user_prompt": user_prompt,
                "intent": intent,
                "summary": "Record payment against order",
                "confidence": classification["confidence"],
                "customer": order.customer.to_dict() if order else customer_resolution.get("matched_record"),
                "items": [],
                "calculations": {"total_amount": float(order.total_amount) if order else 0.0, "payment_amount": amount or 0.0, "balance_amount": float(order.balance_amount) - (amount or 0.0) if order else 0.0, "currency": "INR", "currency_symbol": "₹"},
                "delivery": None,
                "payment": {"amount": amount, "method": "CASH"} if amount else None,
                "missing_information": missing_info,
                "ambiguities": ambiguities,
                "risks": [],
                "steps": steps,
                "requires_approval": True,
                "can_execute": bool(steps) and not missing_info,
                "clarification_prompt": clarification_prompt,
            }
            cls.ACTIVE_PLANS[plan_id] = plan
            return plan

        else:
            # General query / other intent
            plan = {
                "plan_id": plan_id,
                "user_prompt": user_prompt,
                "intent": intent,
                "summary": classification["description"],
                "confidence": classification["confidence"],
                "customer": customer_resolution.get("matched_record"),
                "items": items_resolution,
                "calculations": {"total_amount": 0.0, "payment_amount": 0.0, "balance_amount": 0.0},
                "delivery": None,
                "payment": None,
                "missing_information": [],
                "ambiguities": [],
                "risks": [],
                "steps": [],
                "requires_approval": False,
                "can_execute": False,
                "clarification_prompt": None
            }
            cls.ACTIVE_PLANS[plan_id] = plan
            return plan
