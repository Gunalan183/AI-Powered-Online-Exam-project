"""Trust Score engine.

Score starts at 100; validated suspicious events deduct configured penalty
points (aggregated with cooldown so continuous events don't stack). The score
is a monitoring indicator, not proof of misconduct.
"""

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo import ReturnDocument

from app.database.connection import get_db

# Configurable penalty weights (points deducted per validated event occurrence)
PENALTY_WEIGHTS: dict[str, float] = {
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

# Minimum seconds between repeated penalties for the same event type on an attempt
COOLDOWN_SECONDS = 60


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
    if score >= 80:
        return "LOW"
    if score >= 50:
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

    applied: list[dict[str, Any]] = []
    penalty = 0.0
    last_applied: dict[str, datetime] = {}

    for ev in events:
        etype = ev["event_type"]
        weight = PENALTY_WEIGHTS.get(etype)
        if weight is None:
            continue
        ts = ev["timestamp"]
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        last = last_applied.get(etype)
        if last and (ts - last).total_seconds() < COOLDOWN_SECONDS:
            applied.append({"event_id": str(ev["_id"]), "event_type": etype, "penalty": 0.0, "reason": "cooldown"})
            continue
        penalty += weight
        last_applied[etype] = ts
        applied.append({"event_id": str(ev["_id"]), "event_type": etype, "penalty": weight, "reason": "applied"})

    final = round(max(0.0, 100.0 - penalty), 2)
    details = {
        "applied_events": applied,
        "cooldown_seconds": COOLDOWN_SECONDS,
        "weights": PENALTY_WEIGHTS,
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
