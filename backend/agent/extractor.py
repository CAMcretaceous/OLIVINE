import re
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import pytz

class EntityExtractor:
    """
    Extracts structured entities:
    - Customer names (e.g., 'Sharma ji', 'John Doe')
    - Products and quantities (e.g., '2 lamps and a mirror')
    - Payment amounts or fractions (e.g., 'paid half', 'paid 500', 'advance 1000')
    - Delivery dates and relative calendar targets (e.g., 'Friday', 'tomorrow', 'next week')
    - Delivery addresses
    """

    WORD_NUMBERS = {
        "one": 1, "a": 1, "an": 1, "two": 2, "three": 3, "four": 4, "five": 5,
        "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10
    }

    DAYS_MAP = {
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
        "friday": 4, "saturday": 5, "sunday": 6
    }

    @staticmethod
    def extract(prompt: str, timezone_str: str = "Asia/Kolkata") -> Dict[str, Any]:
        p = prompt.strip()
        entities = {
            "customer_name": None,
            "customer_phone": None,
            "customer_email": None,
            "order_id": None,
            "raw_items": [],
            "payment_info": None,
            "delivery_date": None,
            "delivery_date_str": None,
            "raw_delivery_text": None,
            "delivery_address": None
        }

        # 1. Extract Customer Name
        # Common patterns: "Sharma ji ordered ...", "Customer Ramesh ordered ...", "Order for Rajesh: ..."
        cust_match = re.search(r"^(?:customer\s+)?([A-Za-z0-9\s]+?)\s+(?:ordered|orders|bought|purchased|wants)\b", p, re.IGNORECASE)
        if cust_match:
            entities["customer_name"] = cust_match.group(1).strip()
        else:
            cust_for_match = re.search(r"\b(?:for|customer)\s+([A-Z][a-zA-Z0-9\s]+?)(?:,|\.|\b ordered|\b paid|$)", p)
            if cust_for_match:
                entities["customer_name"] = cust_for_match.group(1).strip()

        # Customer registration phrases: "add Anthony as a customer" or
        # "create customer Anthony". These are deliberately separate from
        # order parsing so the name is never mistaken for an unresolved order.
        new_customer_match = re.search(
            r"\b(?:add|create|new|register)\s+(?:a\s+)?(?:new\s+)?customer\s+([A-Za-z][A-Za-z0-9 '\-]{0,80})",
            p,
            re.IGNORECASE,
        )
        if not new_customer_match:
            new_customer_match = re.search(
                r"\b(?:add|register)\s+([A-Za-z][A-Za-z0-9 '\-]{0,80}?)\s+as\s+(?:a\s+)?customer\b",
                p,
                re.IGNORECASE,
            )
        if new_customer_match:
            entities["customer_name"] = new_customer_match.group(1).strip()

        phone_match = re.search(r"\b(?:phone|mobile|contact)\s*[:\-]?\s*(\+?[0-9][0-9\-\s]{6,18})", p, re.IGNORECASE)
        if phone_match:
            entities["customer_phone"] = phone_match.group(1).strip()
        email_match = re.search(r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b", p)
        if email_match:
            entities["customer_email"] = email_match.group(0)
        order_id_match = re.search(r"\b(?:order\s*(?:id|number|#)?\s*#?|#)(\d+)\b", p, re.IGNORECASE)
        if order_id_match:
            entities["order_id"] = int(order_id_match.group(1))

        # 2. Extract Items and Quantities
        # e.g., "2 lamps and a mirror", "3 chairs, 1 table"
        # Find segment after 'ordered' or before 'deliver'/'paid'
        order_seg_match = re.search(r"(?:ordered|orders|buy|buying|bought|purchased)\s+(.*?)(?:,\s*deliver|\s+deliver|\s+paid|\s+with\s+payment|$)", p, re.IGNORECASE)
        if order_seg_match:
            items_str = order_seg_match.group(1)
        else:
            items_str = p

        # Split on 'and', ',', ';'
        parts = re.split(r",|\band\b|;", items_str, flags=re.IGNORECASE)
        for part in parts:
            part = part.strip()
            if not part:
                continue
            # Look for: (number or word-number) + (product name)
            item_match = re.search(r"^(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\s+(.+)$", part, re.IGNORECASE)
            if item_match:
                q_str = item_match.group(1).lower()
                qty = EntityExtractor.WORD_NUMBERS.get(q_str, None)
                if qty is None and q_str.isdigit():
                    qty = int(q_str)
                prod_name = item_match.group(2).strip()
                # Clean up any trailing clauses
                prod_name = re.sub(r"\b(deliver|paid|pay|half|tomorrow|friday|monday|tuesday|wednesday|thursday|saturday|sunday).*$", "", prod_name, flags=re.IGNORECASE).strip()
                if prod_name and qty:
                    entities["raw_items"].append({
                        "product_query": prod_name,
                        "quantity": qty
                    })

        # 3. Extract Payment
        # e.g., "paid half", "paid 50%", "paid 1500", "advance 500"
        pay_half_match = re.search(r"\b(?:paid|pay|advance)\s+(?:a\s+)?(half|50%|full|quarter)\b", p, re.IGNORECASE)
        if pay_half_match:
            fraction_str = pay_half_match.group(1).lower()
            if fraction_str in ["half", "50%"]:
                entities["payment_info"] = {"type": "fraction", "fraction": 0.5, "text": "half (50%)"}
            elif fraction_str == "full":
                entities["payment_info"] = {"type": "fraction", "fraction": 1.0, "text": "full (100%)"}
            elif fraction_str == "quarter":
                entities["payment_info"] = {"type": "fraction", "fraction": 0.25, "text": "quarter (25%)"}
        else:
            pay_num_match = re.search(r"\b(?:paid|pay|advance|payment\s+of)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)\b", p, re.IGNORECASE)
            if pay_num_match:
                amount = float(pay_num_match.group(1))
                entities["payment_info"] = {"type": "fixed", "amount": amount, "text": f"₹{amount}"}

        # 4. Extract Delivery Date
        # e.g., "deliver Friday", "delivery on 2026-12-01", "deliver tomorrow"
        tz = pytz.timezone(timezone_str)
        now_in_tz = datetime.now(tz)

        deliv_match = re.search(r"\b(?:deliver|delivery|delivering)\s+(?:on\s+)?([A-Za-z0-9\-\/]+)\b", p, re.IGNORECASE)
        if deliv_match:
            raw_date_str = deliv_match.group(1).lower().strip()
            entities["raw_delivery_text"] = raw_date_str

            if raw_date_str in EntityExtractor.DAYS_MAP:
                target_day = EntityExtractor.DAYS_MAP[raw_date_str]
                current_day = now_in_tz.weekday()
                # Days ahead to the upcoming specified weekday
                days_ahead = (target_day - current_day) % 7
                if days_ahead == 0:
                    days_ahead = 7  # If today is Friday and user says "deliver Friday", schedule for next Friday
                resolved_date = now_in_tz + timedelta(days=days_ahead)
                entities["delivery_date"] = resolved_date.replace(hour=14, minute=0, second=0, microsecond=0)
                entities["delivery_date_str"] = entities["delivery_date"].strftime("%Y-%m-%d %H:%M")
            elif raw_date_str == "tomorrow":
                resolved_date = now_in_tz + timedelta(days=1)
                entities["delivery_date"] = resolved_date.replace(hour=14, minute=0, second=0, microsecond=0)
                entities["delivery_date_str"] = entities["delivery_date"].strftime("%Y-%m-%d %H:%M")
            elif raw_date_str == "today":
                entities["delivery_date"] = now_in_tz.replace(hour=18, minute=0, second=0, microsecond=0)
                entities["delivery_date_str"] = entities["delivery_date"].strftime("%Y-%m-%d %H:%M")
            else:
                # Try explicit dates YYYY-MM-DD
                for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y"):
                    try:
                        parsed = datetime.strptime(raw_date_str, fmt)
                        entities["delivery_date"] = tz.localize(parsed)
                        entities["delivery_date_str"] = entities["delivery_date"].strftime("%Y-%m-%d %H:%M")
                        break
                    except ValueError:
                        pass

        # 5. Extract Address
        addr_match = re.search(r"\b(?:address|at|to)\s+(?:address:)?\s*([0-9A-Za-z\s,\.\-#]+?)(?:$|\.|\band\b)", p, re.IGNORECASE)
        if addr_match and "deliver" not in addr_match.group(1).lower():
            entities["delivery_address"] = addr_match.group(1).strip()

        return entities
