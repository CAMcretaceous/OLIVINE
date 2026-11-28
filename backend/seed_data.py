"""
Seed script for OLIVINE database.
Seeds initial test fixtures required by the specification:
- Customer: 'Sharma ji'
- Products: 'Lamp' at ₹1,000, 'Mirror' at ₹1,500
- Inventory: Sufficient stock
"""

import sys
import os

# Add project root to python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from decimal import Decimal
from backend.database.connection import get_db_session, init_db
from backend.database.models import Customer, Product, ActivityLog

def seed():
    init_db()
    db = get_db_session()

    try:
        # 1. Seed Customer 'Sharma ji'
        existing_cust = db.query(Customer).filter(Customer.name == "Sharma ji").first()
        if not existing_cust:
            cust = Customer(
                name="Sharma ji",
                phone="+91 98765 43210",
                email="sharmaji@example.com",
                address="42 MG Road, Bangalore, Karnataka"
            )
            db.add(cust)
            print("Seeded Customer: Sharma ji")
        else:
            print("Customer 'Sharma ji' already exists.")

        # 2. Seed Product 'Lamp' at ₹1,000
        existing_lamp = db.query(Product).filter(Product.name == "Lamp").first()
        if not existing_lamp:
            lamp = Product(
                name="Lamp",
                description="Brass bedside table lamp",
                unit_price=Decimal("1000.00"),
                stock_quantity=50
            )
            db.add(lamp)
            print("Seeded Product: Lamp at ₹1,000")
        else:
            print("Product 'Lamp' already exists.")

        # 3. Seed Product 'Mirror' at ₹1,500
        existing_mirror = db.query(Product).filter(Product.name == "Mirror").first()
        if not existing_mirror:
            mirror = Product(
                name="Mirror",
                description="Decorative wall-hanging mirror",
                unit_price=Decimal("1500.00"),
                stock_quantity=30
            )
            db.add(mirror)
            print("Seeded Product: Mirror at ₹1,500")
        else:
            print("Product 'Mirror' already exists.")

        log = ActivityLog(
            operation_type="SYSTEM_SEED",
            description="Database seeded with initial retail test fixtures (Sharma ji, Lamp, Mirror)",
            status="SUCCESS"
        )
        db.add(log)
        db.commit()
        print("Database seeded successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
