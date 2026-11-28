import pytest
from decimal import Decimal
from fastapi.testclient import TestClient
from backend.main import app
from backend.database.connection import get_db_session
from backend.database.models import Customer, Product, Order, OrderItem, Payment, Delivery
from backend.agent.orchestrator import AgentOrchestrator

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert data["product"] == "OLIVINE"
    assert data["database"]["connected"] is True

def test_database_schema_reader():
    response = client.get("/api/database/schema")
    assert response.status_code == 200
    data = response.json()
    assert "tables" in data
    assert "customers" in data["tables"]
    assert "orders" in data["tables"]
    assert "order_items" in data["tables"]
    assert "products" in data["tables"]
    assert "payments" in data["tables"]
    assert "deliveries" in data["tables"]

def test_acceptance_scenario():
    """
    SECTION 23 ACCEPTANCE TEST:
    Preconditions:
    - Customer: Sharma ji exists.
    - Products: Lamp exists at ₹1,000, Mirror exists at ₹1,500.
    - Inventory: Sufficient stock.
    User prompt:
    'Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half.'
    """
    db = get_db_session()

    # Verify Preconditions
    sharma = db.query(Customer).filter(Customer.name == "Sharma ji").first()
    assert sharma is not None, "Customer 'Sharma ji' must exist in database"

    lamp = db.query(Product).filter(Product.name == "Lamp").first()
    mirror = db.query(Product).filter(Product.name == "Mirror").first()
    assert lamp is not None, "Product 'Lamp' must exist"
    assert mirror is not None, "Product 'Mirror' must exist"
    assert float(lamp.unit_price) == 1000.0
    assert float(mirror.unit_price) == 1500.0

    prompt = "Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half."

    # 1. Process message & generate operation plan
    msg_response = client.post("/api/agent/message", json={"message": prompt})
    assert msg_response.status_code == 200
    result = msg_response.json()

    plan = result["plan"]
    assert plan["intent"] == "CREATE_ORDER"
    assert plan["can_execute"] is True
    assert plan["customer"]["name"] == "Sharma ji"
    assert len(plan["items"]) == 2

    # Verify Calculations (2 * 1000 + 1 * 1500 = 3500; paid half = 1750; balance = 1750)
    calcs = plan["calculations"]
    assert calcs["total_amount"] == 3500.0
    assert calcs["payment_amount"] == 1750.0
    assert calcs["balance_amount"] == 1750.0
    assert plan["delivery"] is not None
    assert plan["delivery"]["raw_text"] == "friday"

    # 2. Approve and Execute Operation
    exec_response = client.post("/api/agent/execute", json={
        "plan_id": plan["plan_id"],
        "approved": True
    })
    assert exec_response.status_code == 200
    exec_data = exec_response.json()

    assert exec_data["success"] is True
    assert exec_data["verification"]["verified"] is True

    # 3. Verify Database Records & Relationships
    order_id = exec_data["executed_records"]["order_id"]
    order = db.query(Order).filter(Order.order_id == order_id).first()
    assert order is not None
    assert order.customer_id == sharma.customer_id
    assert float(order.total_amount) == 3500.0
    assert float(order.paid_amount) == 1750.0
    assert float(order.balance_amount) == 1750.0

    # Order Items verification
    items = db.query(OrderItem).filter(OrderItem.order_id == order_id).all()
    assert len(items) == 2
    lamp_item = next(i for i in items if i.product_id == lamp.product_id)
    mirror_item = next(i for i in items if i.product_id == mirror.product_id)
    assert lamp_item.quantity == 2
    assert float(lamp_item.unit_price) == 1000.0
    assert float(lamp_item.subtotal) == 2000.0
    assert mirror_item.quantity == 1
    assert float(mirror_item.unit_price) == 1500.0
    assert float(mirror_item.subtotal) == 1500.0

    # Payment record verification
    payments = db.query(Payment).filter(Payment.order_id == order_id).all()
    assert len(payments) == 1
    assert float(payments[0].amount) == 1750.0
    assert payments[0].payment_status == "COMPLETED"

    # Delivery record verification
    deliveries = db.query(Delivery).filter(Delivery.order_id == order_id).all()
    assert len(deliveries) == 1
    assert deliveries[0].delivery_status == "SCHEDULED"

    # Conversational output verification
    msg = exec_data["message"]
    assert "Sharma ji" in msg
    assert "₹3,500" in msg or "3,500" in msg
    assert "₹1,750" in msg or "1,750" in msg
    assert "Friday" in msg

    db.close()
