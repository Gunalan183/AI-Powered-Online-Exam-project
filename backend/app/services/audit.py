"""Append-only audit trail for sensitive actions."""

from typing import Any

from app.api.deps import utcnow
from app.database.connection import get_db


def audit(user: dict[str, Any] | None, action: str, resource: str, details: dict | None = None) -> None:
    get_db()["audit_logs"].insert_one(
        {
            "user_id": user.get("id") if user else None,
            "user_role": user.get("role") if user else None,
            "action": action,
            "resource": resource,
            "details": details or {},
            "timestamp": utcnow(),
        }
    )
