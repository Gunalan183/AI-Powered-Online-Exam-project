"""Admin-editable platform settings persisted in MongoDB.

Stored as a single document in the ``platform_settings`` collection
(``_id="global"``). Only override fields are persisted — resolution against
env defaults happens in the consumers (trust engine, monitoring API).
"""

from datetime import datetime, timezone
from typing import Any

from app.database.connection import get_db

COLLECTION = "platform_settings"
DOC_ID = "global"

# Risk buckets: score >= low_min -> LOW, >= moderate_min -> MODERATE, else HIGH.
DEFAULT_RISK_THRESHOLDS = {"moderate_min": 50.0, "low_min": 80.0}


def _stored() -> dict[str, Any]:
    try:
        return get_db()[COLLECTION].find_one({"_id": DOC_ID}) or {}
    except Exception:
        return {}


def get_overrides() -> dict[str, Any]:
    """Raw stored override fields (empty dict when unset)."""
    doc = _stored()
    return {
        "trust_cooldown_seconds": doc.get("trust_cooldown_seconds"),
        "risk_thresholds": doc.get("risk_thresholds") or {},
        "penalty_weights": doc.get("penalty_weights") or {},
        "disabled_event_types": doc.get("disabled_event_types") or [],
        "updated_at": doc.get("updated_at"),
        "updated_by": doc.get("updated_by"),
    }


def risk_thresholds() -> dict[str, float]:
    merged = dict(DEFAULT_RISK_THRESHOLDS)
    merged.update(get_overrides()["risk_thresholds"])
    return merged


def is_event_type_enabled(event_type: str) -> bool:
    return event_type not in get_overrides()["disabled_event_types"]


def save_overrides(fields: dict[str, Any], updated_by: str) -> None:
    """Upsert only the provided fields; ``None`` values are ignored."""
    update = {k: v for k, v in fields.items() if v is not None}
    if not update:
        return
    update["updated_at"] = datetime.now(timezone.utc)
    update["updated_by"] = updated_by
    get_db()[COLLECTION].update_one({"_id": DOC_ID}, {"$set": update}, upsert=True)


def clear_overrides() -> None:
    get_db()[COLLECTION].delete_one({"_id": DOC_ID})
