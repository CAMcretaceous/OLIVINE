from enum import Enum
from typing import List

class UserRole(str, Enum):
    ADMIN = "ADMIN"
    MANAGER = "MANAGER"
    OPERATOR = "OPERATOR"
    VIEWER = "VIEWER"

class Permissions:
    ROLE_PERMISSIONS = {
        UserRole.ADMIN: ["read", "write", "execute_plan", "manage_schema", "manage_users"],
        UserRole.MANAGER: ["read", "write", "execute_plan"],
        UserRole.OPERATOR: ["read", "write"],
        UserRole.VIEWER: ["read"]
    }

    @classmethod
    def has_permission(cls, role: UserRole, permission: str) -> bool:
        return permission in cls.ROLE_PERMISSIONS.get(role, [])
