from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from backend.database.models import Customer, ActivityLog
from backend.database.schemas import CustomerCreate, CustomerUpdate

class CustomerService:
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100, search: Optional[str] = None) -> List[Customer]:
        query = db.query(Customer)
        if search:
            search_fmt = f"%{search}%"
            query = query.filter(
                or_(
                    Customer.name.ilike(search_fmt),
                    Customer.phone.ilike(search_fmt),
                    Customer.email.ilike(search_fmt),
                    Customer.address.ilike(search_fmt)
                )
            )
        return query.order_by(desc(Customer.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def get_by_id(db: Session, customer_id: int) -> Optional[Customer]:
        return db.query(Customer).filter(Customer.customer_id == customer_id).first()

    @staticmethod
    def find_by_name(db: Session, name: str) -> List[Customer]:
        """Supports case-insensitive exact and prefix/fuzzy search for entity resolution"""
        clean_name = name.strip()
        # Exact match first
        exact = db.query(Customer).filter(Customer.name.ilike(clean_name)).all()
        if exact:
            return exact
        # Substring/fuzzy match
        return db.query(Customer).filter(Customer.name.ilike(f"%{clean_name}%")).all()

    @staticmethod
    def create(db: Session, data: CustomerCreate) -> Customer:
        customer = Customer(
            name=data.name.strip(),
            phone=data.phone.strip() if data.phone else None,
            email=data.email.strip() if data.email else None,
            address=data.address.strip() if data.address else None
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)

        # Audit log
        log = ActivityLog(
            operation_type="CUSTOMER_CREATE",
            description=f"Created customer '{customer.name}' (ID: {customer.customer_id})",
            status="SUCCESS",
            details=str(customer.to_dict())
        )
        db.add(log)
        db.commit()

        return customer

    @staticmethod
    def update(db: Session, customer_id: int, data: CustomerUpdate) -> Optional[Customer]:
        customer = CustomerService.get_by_id(db, customer_id)
        if not customer:
            return None

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(customer, key, value)

        db.commit()
        db.refresh(customer)

        log = ActivityLog(
            operation_type="CUSTOMER_UPDATE",
            description=f"Updated customer '{customer.name}' (ID: {customer.customer_id})",
            status="SUCCESS",
            details=str(update_data)
        )
        db.add(log)
        db.commit()

        return customer
