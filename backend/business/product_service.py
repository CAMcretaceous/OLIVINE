from typing import List, Optional
from decimal import Decimal
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from backend.database.models import Product, ActivityLog
from backend.database.schemas import ProductCreate, ProductUpdate

class ProductService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100, search: Optional[str] = None) -> List[Product]:
        query = db.query(Product)
        if search:
            search_fmt = f"%{search}%"
            query = query.filter(
                or_(
                    Product.name.ilike(search_fmt),
                    Product.description.ilike(search_fmt)
                )
            )
        return query.order_by(desc(Product.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def get_by_id(db: Session, product_id: int) -> Optional[Product]:
        return db.query(Product).filter(Product.product_id == product_id).first()

    @staticmethod
    def find_by_name(db: Session, name: str) -> List[Product]:
        """Supports case-insensitive exact and fuzzy match for product entity resolution"""
        clean_name = name.strip()
        exact = db.query(Product).filter(Product.name.ilike(clean_name)).all()
        if exact:
            return exact
        return db.query(Product).filter(Product.name.ilike(f"%{clean_name}%")).all()

    @staticmethod
    def create(db: Session, data: ProductCreate) -> Product:
        if data.unit_price < 0:
            raise ValueError("Unit price cannot be negative")
        if data.stock_quantity < 0:
            raise ValueError("Stock quantity cannot be negative")

        product = Product(
            name=data.name.strip(),
            description=data.description.strip() if data.description else None,
            unit_price=data.unit_price,
            stock_quantity=data.stock_quantity
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        log = ActivityLog(
            operation_type="PRODUCT_CREATE",
            description=f"Created product '{product.name}' (ID: {product.product_id}) at ₹{product.unit_price}",
            status="SUCCESS",
            details=str(product.to_dict())
        )
        db.add(log)
        db.commit()

        return product

    @staticmethod
    def update(db: Session, product_id: int, data: ProductUpdate) -> Optional[Product]:
        product = ProductService.get_by_id(db, product_id)
        if not product:
            return None

        update_data = data.model_dump(exclude_unset=True)
        if "unit_price" in update_data and update_data["unit_price"] < 0:
            raise ValueError("Unit price cannot be negative")
        if "stock_quantity" in update_data and update_data["stock_quantity"] < 0:
            raise ValueError("Stock quantity cannot be negative")

        for key, value in update_data.items():
            setattr(product, key, value)

        db.commit()
        db.refresh(product)

        log = ActivityLog(
            operation_type="PRODUCT_UPDATE",
            description=f"Updated product '{product.name}' (ID: {product.product_id})",
            status="SUCCESS",
            details=str(update_data)
        )
        db.add(log)
        db.commit()

        return product
