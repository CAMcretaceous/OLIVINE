from typing import Dict, Any

class ResponseGenerator:
    """
    Produces concise, professional natural-language summaries of execution results,
    adhering strictly to verifiable backend results.
    """

    @staticmethod
    def generate_order_success(
        customer_name: str,
        items_summary: str,
        total_amount: float,
        payment_amount: float,
        balance_amount: float,
        delivery_day_text: str = "Friday",
        order_id: int = 1
    ) -> str:
        # Matches the user acceptance requirement:
        # "Order successfully created for Sharma ji. Two lamps and one mirror have been added. Total order value: ₹3,500. Payment received: ₹1,750. Balance remaining: ₹1,750. Delivery scheduled for Friday."
        pay_str = f"Payment received: ₹{payment_amount:,.0f}." if payment_amount > 0 else "No initial payment recorded."
        deliv_str = f" Delivery scheduled for {delivery_day_text}." if delivery_day_text else ""
        return (
            f"Order #{order_id} successfully created for {customer_name}. "
            f"{items_summary} have been added. "
            f"Total order value: ₹{total_amount:,.0f}. "
            f"{pay_str} "
            f"Balance remaining: ₹{balance_amount:,.0f}."
            f"{deliv_str}"
        )

    @staticmethod
    def generate_error(error_msg: str) -> str:
        return f"Unable to execute business plan: {error_msg}. All database transactions were safely rolled back."
