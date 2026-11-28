from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_
from backend.database.models import Customer, Product

class EntityResolver:
    """
    Resolves extracted names and item queries against the live database.
    Detects ambiguity (multiple matches) and missing records.
    Never creates or guesses ambiguous records silently.
    """

    @staticmethod
    def resolve_customer(db: Session, query_name: Optional[str]) -> Dict[str, Any]:
        if not query_name:
            return {
                "status": "MISSING",
                "message": "No customer name specified in request.",
                "matched_record": None,
                "candidates": []
            }

        clean = query_name.strip()
        # 1. Exact match (case insensitive)
        exact = db.query(Customer).filter(Customer.name.ilike(clean)).all()
        if len(exact) == 1:
            return {
                "status": "EXACT_MATCH",
                "matched_record": exact[0].to_dict(),
                "candidates": []
            }
        elif len(exact) > 1:
            return {
                "status": "AMBIGUOUS",
                "message": f"Found {len(exact)} customers with the exact name '{clean}'.",
                "matched_record": None,
                "candidates": [c.to_dict() for c in exact]
            }

        # 2. Fuzzy/Substring match
        fuzzy = db.query(Customer).filter(Customer.name.ilike(f"%{clean}%")).all()
        if len(fuzzy) == 1:
            return {
                "status": "FUZZY_MATCH",
                "matched_record": fuzzy[0].to_dict(),
                "candidates": []
            }
        elif len(fuzzy) > 1:
            return {
                "status": "AMBIGUOUS",
                "message": f"Found {len(fuzzy)} customers matching '{clean}'. Which one do you mean?",
                "matched_record": None,
                "candidates": [c.to_dict() for c in fuzzy]
            }

        # 3. Not found
        return {
            "status": "NOT_FOUND",
            "message": f"Customer '{clean}' was not found in the database.",
            "matched_record": None,
            "candidates": []
        }

    @staticmethod
    def resolve_products(db: Session, raw_items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        resolved_items = []

        for item in raw_items:
            prod_query = item["product_query"].strip()
            qty = item["quantity"]

            # Singularize common plurals for lookup: lamps -> lamp, mirrors -> mirror, chairs -> chair
            lookup_terms = [prod_query]
            if prod_query.endswith("s") and len(prod_query) > 3:
                lookup_terms.append(prod_query[:-1])
            if prod_query.endswith("es") and len(prod_query) > 4:
                lookup_terms.append(prod_query[:-2])

            matches = []
            for term in lookup_terms:
                found = db.query(Product).filter(Product.name.ilike(term)).all()
                if found:
                    matches = found
                    break

            if not matches:
                # Substring search
                for term in lookup_terms:
                    found = db.query(Product).filter(Product.name.ilike(f"%{term}%")).all()
                    if found:
                        matches = found
                        break

            if len(matches) == 1:
                p = matches[0]
                unit_price = float(p.unit_price)
                subtotal = unit_price * qty
                has_stock = p.stock_quantity >= qty

                resolved_items.append({
                    "status": "MATCHED",
                    "product_id": p.product_id,
                    "product_name": p.name,
                    "requested_name": prod_query,
                    "quantity": qty,
                    "unit_price": unit_price,
                    "subtotal": subtotal,
                    "available_stock": p.stock_quantity,
                    "sufficient_stock": has_stock,
                    "candidates": []
                })
            elif len(matches) > 1:
                resolved_items.append({
                    "status": "AMBIGUOUS",
                    "product_id": None,
                    "product_name": None,
                    "requested_name": prod_query,
                    "quantity": qty,
                    "unit_price": None,
                    "subtotal": None,
                    "message": f"Multiple products match '{prod_query}'.",
                    "candidates": [p.to_dict() for p in matches]
                })
            else:
                resolved_items.append({
                    "status": "NOT_FOUND",
                    "product_id": None,
                    "product_name": None,
                    "requested_name": prod_query,
                    "quantity": qty,
                    "unit_price": None,
                    "subtotal": None,
                    "message": f"Product '{prod_query}' not found in database.",
                    "candidates": []
                })

        return resolved_items
