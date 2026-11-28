import re
from typing import Dict, Any

class IntentClassifier:
    """Classifies user intent into supported business database operations."""

    @staticmethod
    def classify(prompt: str) -> Dict[str, Any]:
        p = prompt.lower().strip()

        # Intent detection heuristics + keyword mapping
        is_order = bool(re.search(r"\b(order|ordered|buy|bought|purchase|book)\b", p))
        is_payment = bool(re.search(r"\b(pay|paid|payment|advance|partial payment)\b", p))
        is_customer = bool(re.search(r"\b(customer|client|add customer|new customer|create customer)\b", p))
        is_delivery = bool(re.search(r"\b(deliver|delivery|dispatch|ship|shipping)\b", p))
        is_search = bool(re.search(r"\b(find|search|lookup|check|show|list|get)\b", p))
        is_inventory = bool(re.search(r"\b(inventory|stock|available|remaining)\b", p))

        if is_order:
            intent = "CREATE_ORDER"
            confidence = 0.96
            description = "Create new order with optional customer, order items, payment, and delivery"
        elif is_payment and not is_order:
            intent = "RECORD_PAYMENT"
            confidence = 0.94
            description = "Record payment against an existing order"
        elif is_customer and not is_order:
            intent = "CREATE_CUSTOMER"
            confidence = 0.92
            description = "Register a new customer record"
        elif is_inventory or (is_search and "stock" in p):
            intent = "CHECK_INVENTORY"
            confidence = 0.90
            description = "Check inventory quantities and stock levels"
        elif is_delivery and not is_order:
            intent = "CHECK_DELIVERIES"
            confidence = 0.88
            description = "Inspect scheduled or pending deliveries"
        elif is_search:
            intent = "SEARCH_RECORDS"
            confidence = 0.85
            description = "Search customers, products or orders"
        else:
            intent = "GENERAL_QUERY"
            confidence = 0.70
            description = "General business query or command"

        return {
            "intent": intent,
            "confidence": confidence,
            "description": description
        }
