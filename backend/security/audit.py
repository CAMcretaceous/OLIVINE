from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from backend.database.models import ActivityLog

class AuditLogger:
    @staticmethod
    def log(
        db: Session,
        operation_type: str,
        description: str,
        status: str = "SUCCESS",
        details: Optional[str] = None
    ) -> ActivityLog:
        # Sensitive field stripping to ensure security
        clean_details = details
        if details:
            for secret_key in ["password", "secret", "token", "api_key"]:
                if secret_key in details.lower():
                    clean_details = "[FILTERED_CREDENTIALS]"
                    break

        log = ActivityLog(
            operation_type=operation_type,
            description=description,
            status=status,
            details=clean_details,
            created_at=datetime.utcnow()
        )
        db.add(log)
        db.commit()
        db.refresh(log)
        return log
