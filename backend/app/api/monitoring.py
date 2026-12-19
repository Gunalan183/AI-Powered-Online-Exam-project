"""Suspicious events, trust scores, and live-monitoring feeds."""

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo import ReturnDocument

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import (
    EventReviewRequest,
    SuspiciousEventCreate,
    SuspiciousEventOut,
    TrustScoreOut,
)
from app.services.trust import recompute_trust_score

router = APIRouter(prefix="/monitoring", tags=["monitoring"])

EVENTS = "suspicious_events"
ATTEMPTS = "examination_attempts"
EXAMS = "examinations"


def _event_out(doc: dict) -> SuspiciousEventOut:
    return SuspiciousEventOut(**{k: serialize_doc(doc).get(k) for k in SuspiciousEventOut.model_fields})


def _trust_out(doc: dict) -> TrustScoreOut:
    return TrustScoreOut(**{k: serialize_doc(doc).get(k) for k in TrustScoreOut.model_fields})


def _can_view_exam(user: dict, exam: dict) -> bool:
    return user["role"] == "admin" or (user["role"] == "faculty" and exam.get("faculty_id") == user["id"])


# ---------------- Event ingestion (student clients / AI pipeline) ----------------


@router.post("/events", response_model=SuspiciousEventOut, status_code=status.HTTP_201_CREATED)
def create_event(payload: SuspiciousEventCreate, user: dict = Depends(get_current_user)):
    db = get_db()
    attempt = db[ATTEMPTS].find_one({"_id": ObjectId(payload.attempt_id)})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    # Students may only report events for their own attempts; staff may report for any.
    if user["role"] == "student" and attempt["student_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your attempt")

    doc = {
        "exam_id": payload.exam_id,
        "attempt_id": payload.attempt_id,
        "student_id": payload.student_id,
        "event_type": payload.event_type,
        "confidence": payload.confidence,
        "severity": payload.severity,
        "timestamp": utcnow(),
        "evidence_reference": payload.evidence_reference,
        "review_status": "PENDING",
        "faculty_feedback": None,
    }
    result = db[EVENTS].insert_one(doc)
    doc["_id"] = result.inserted_id
    db[ATTEMPTS].update_one({"_id": attempt["_id"]}, {"$inc": {"total_warnings": 1}})
    recompute_trust_score(payload.attempt_id)
    return _event_out(doc)


# ---------------- Reads ----------------


@router.get("/exams/{exam_id}/events", response_model=list[SuspiciousEventOut])
def exam_events(
    exam_id: str,
    review_status: str | None = Query(default=None),
    user: dict = Depends(require_role("admin", "faculty")),
):
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(exam_id)})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if not _can_view_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    query: dict = {"exam_id": exam_id}
    if review_status:
        query["review_status"] = review_status
    cursor = get_db()[EVENTS].find(query).sort("timestamp", -1).limit(500)
    return [_event_out(e) for e in cursor]


@router.get("/attempts/{attempt_id}/events", response_model=list[SuspiciousEventOut])
def attempt_events(attempt_id: str, user: dict = Depends(get_current_user)):
    attempt = get_db()[ATTEMPTS].find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(attempt["exam_id"])})
    is_owner = attempt["student_id"] == user["id"]
    if not (is_owner or (exam and _can_view_exam(user, exam))):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    cursor = get_db()[EVENTS].find({"attempt_id": attempt_id}).sort("timestamp", -1)
    return [_event_out(e) for e in cursor]


@router.patch("/events/{event_id}/review", response_model=SuspiciousEventOut)
def review_event(event_id: str, payload: EventReviewRequest, user: dict = Depends(require_role("admin", "faculty"))):
    try:
        from bson import ObjectId

        oid = ObjectId(event_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid event id")

    event = get_db()[EVENTS].find_one({"_id": oid})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(event["exam_id"])})
    if not exam or not _can_view_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    updated = get_db()[EVENTS].find_one_and_update(
        {"_id": oid},
        {
            "$set": {
                "review_status": payload.review_status,
                "faculty_feedback": payload.faculty_feedback,
                "reviewed_by": user["id"],
                "reviewed_at": utcnow(),
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    recompute_trust_score(event["attempt_id"])
    return _event_out(updated)


# ---------------- Trust scores ----------------


@router.get("/attempts/{attempt_id}/trust-score", response_model=TrustScoreOut)
def attempt_trust_score(attempt_id: str, user: dict = Depends(get_current_user)):
    attempt = get_db()[ATTEMPTS].find_one({"_id": ObjectId(attempt_id)})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(attempt["exam_id"])})
    is_owner = attempt["student_id"] == user["id"]
    if not (is_owner or (exam and _can_view_exam(user, exam))):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    ts = get_db()["trust_scores"].find_one({"attempt_id": attempt_id})
    if not ts:
        raise HTTPException(status_code=404, detail="Trust score not found")
    return _trust_out(ts)


@router.get("/exams/{exam_id}/trust-scores", response_model=list[TrustScoreOut])
def exam_trust_scores(exam_id: str, user: dict = Depends(require_role("admin", "faculty"))):
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(exam_id)})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if not _can_view_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    attempts = get_db()[ATTEMPTS].find({"exam_id": exam_id})
    ids = [a["_id"] for a in attempts]
    # trust_scores.attempt_id stores the attempt's hex string
    str_ids = [str(i) for i in ids]
    cursor = get_db()["trust_scores"].find({"attempt_id": {"$in": str_ids}})
    return [_trust_out(t) for t in cursor]


# ---------------- Live feed ----------------


@router.get("/live/{exam_id}")
def live_exam_status(exam_id: str, user: dict = Depends(require_role("admin", "faculty"))):
    """Aggregate snapshot for the live monitoring dashboard."""
    exam = get_db()[EXAMS].find_one({"_id": ObjectId(exam_id)})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if not _can_view_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    db = get_db()
    attempts = list(db[ATTEMPTS].find({"exam_id": exam_id}))
    attempt_ids = [str(a["_id"]) for a in attempts]
    student_ids = [a["student_id"] for a in attempts]

    users = {str(u["_id"]): u for u in db["users"].find({"_id": {"$in": [ObjectId(s) for s in student_ids]}})}

    events = list(db[EVENTS].find({"exam_id": exam_id, "timestamp": {"$gte": utcnow().replace(hour=0, minute=0, second=0)}}))

    cards = []
    for a in attempts:
        sid = a["student_id"]
        u = users.get(sid)
        attempt_events = [e for e in events if e["attempt_id"] == str(a["_id"])]
        cards.append(
            {
                "attempt_id": str(a["_id"]),
                "student_id": sid,
                "student_name": u["name"] if u else "Unknown",
                "attempt_status": a["attempt_status"],
                "face_verification_status": a.get("face_verification_status", "pending"),
                "trust_score": a.get("trust_score"),
                "total_warnings": a.get("total_warnings", 0),
                "latest_event": serialize_doc(attempt_events[0]) if attempt_events else None,
            }
        )

    return {
        "exam_id": exam_id,
        "exam_title": exam["title"],
        "total_assigned": len(exam.get("assigned_student_ids", [])),
        "active_attempts": sum(1 for a in attempts if a["attempt_status"] == "in_progress"),
        "submitted": sum(1 for a in attempts if a["attempt_status"] in ("submitted", "auto_submitted")),
        "students": cards,
        "recent_events": [_event_out(e) for e in events[:50]],
    }
