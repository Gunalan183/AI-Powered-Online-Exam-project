"""Trust Score engine.

Score starts at 100; validated suspicious events deduct configured penalty
points (aggregated with cooldown so continuous events don't stack). The score
is a monitoring indicator, not proof of misconduct.
"""

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo import ReturnDocument

from app.core.config import get_settings
from app.database.connection import get_db

# Illustrative default weights; live values come from TRUST_PENALTY_* settings.
DEFAULT_PENALTY_WEIGHTS: dict[str, float] = {
    "MOBILE_PHONE_DETECTED": 20.0,
    "MULTIPLE_FACES_DETECTED": 25.0,
    "MULTIPLE_PERSONS_DETECTED": 25.0,
    "FACE_IDENTITY_MISMATCH": 30.0,
    "REPEATED_GAZE_DEVIATION": 5.0,
    "EXCESSIVE_HEAD_TURN": 8.0,
    "REPEATED_HEAD_MOVEMENT": 5.0,
    "LANDMARK_TRACKING_FAILURE": 3.0,
    "BROWSER_TAB_SWITCH": 5.0,
    "FACE_DISAPPEARED": 10.0,
    "FACE_NOT_VISIBLE": 10.0,
}

# Backwards-compatible alias for the defaults.
PENALTY_WEIGHTS = DEFAULT_PENALTY_WEIGHTS

_WEIGHT_SETTING_NAMES = {
    "MOBILE_PHONE_DETECTED": "TRUST_PENALTY_MOBILE_PHONE_DETECTED",
    "MULTIPLE_FACES_DETECTED": "TRUST_PENALTY_MULTIPLE_FACES_DETECTED",
    "MULTIPLE_PERSONS_DETECTED": "TRUST_PENALTY_MULTIPLE_PERSONS_DETECTED",
    "FACE_IDENTITY_MISMATCH": "TRUST_PENALTY_FACE_IDENTITY_MISMATCH",
    "REPEATED_GAZE_DEVIATION": "TRUST_PENALTY_REPEATED_GAZE_DEVIATION",
    "EXCESSIVE_HEAD_TURN": "TRUST_PENALTY_EXCESSIVE_HEAD_TURN",
    "REPEATED_HEAD_MOVEMENT": "TRUST_PENALTY_REPEATED_HEAD_MOVEMENT",
    "LANDMARK_TRACKING_FAILURE": "TRUST_PENALTY_LANDMARK_TRACKING_FAILURE",
    "BROWSER_TAB_SWITCH": "TRUST_PENALTY_BROWSER_TAB_SWITCH",
    "FACE_DISAPPEARED": "TRUST_PENALTY_FACE_DISAPPEARED",
    "FACE_NOT_VISIBLE": "TRUST_PENALTY_FACE_NOT_VISIBLE",
}


def penalty_weights() -> dict[str, float]:
    """Configured penalty weights (points deducted per validated event).

    Env defaults, overridden by any admin-saved values in platform_settings.
    """
    from app.services import platform_settings

    settings = get_settings()
    weights = dict(DEFAULT_PENALTY_WEIGHTS)
    for event_type, setting_name in _WEIGHT_SETTING_NAMES.items():
        weights[event_type] = float(getattr(settings, setting_name, weights[event_type]))
    for event_type, value in platform_settings.get_overrides()["penalty_weights"].items():
        if event_type in weights:
            weights[event_type] = float(value)
    return weights


def score_cooldown_seconds() -> int:
    from app.services import platform_settings

    override = platform_settings.get_overrides()["trust_cooldown_seconds"]
    if override is not None:
        return int(override)
    return int(get_settings().TRUST_SCORE_COOLDOWN_SECONDS)


def initial_trust_score(attempt_id: str) -> dict[str, Any]:
    return {
        "attempt_id": attempt_id,
        "initial_score": 100.0,
        "penalty_points": 0.0,
        "final_score": 100.0,
        "risk_level": "LOW",
        "calculation_details": {"applied_events": []},
        "updated_at": datetime.now(timezone.utc),
    }


def risk_level(score: float) -> str:
    from app.services import platform_settings

    thresholds = platform_settings.risk_thresholds()
    if score >= thresholds["low_min"]:
        return "LOW"
    if score >= thresholds["moderate_min"]:
        return "MODERATE"
    return "HIGH"


def recompute_trust_score(attempt_id: str) -> dict[str, Any]:
    """Rebuild a trust score from non-dismissed suspicious events with cooldown aggregation."""
    db = get_db()
    events = list(
        db["suspicious_events"]
        .find({"attempt_id": attempt_id, "review_status": {"$ne": "DISMISSED"}})
        .sort("timestamp", 1)
    )

    weights = penalty_weights()
    cooldown = score_cooldown_seconds()
    applied: list[dict[str, Any]] = []
    penalty = 0.0
    last_applied: dict[str, datetime] = {}

    for ev in events:
        etype = ev["event_type"]
        weight = weights.get(etype)
        if weight is None:
            continue
        ts = ev["timestamp"]
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        last = last_applied.get(etype)
        if last and (ts - last).total_seconds() < cooldown:
            applied.append({"event_id": str(ev["_id"]), "event_type": etype, "penalty": 0.0, "reason": "cooldown"})
            continue
        penalty += weight
        last_applied[etype] = ts
        applied.append({"event_id": str(ev["_id"]), "event_type": etype, "penalty": weight, "reason": "applied"})

    final = round(max(0.0, 100.0 - penalty), 2)
    details = {
        "applied_events": applied,
        "cooldown_seconds": cooldown,
        "weights": weights,
    }

    doc = db["trust_scores"].find_one_and_update(
        {"attempt_id": attempt_id},
        {
            "$set": {
                "penalty_points": round(penalty, 2),
                "final_score": final,
                "risk_level": risk_level(final),
                "calculation_details": details,
                "updated_at": datetime.now(timezone.utc),
            }
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    # Mirror onto the attempt for quick reads
    db["examination_attempts"].update_one(
        {"_id": ObjectId(attempt_id)},
        {"$set": {"trust_score": final, "total_warnings": len(events)}},
    )
    return doc
