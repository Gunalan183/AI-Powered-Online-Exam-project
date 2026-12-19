"""Examination attempts: start, answer, submit — with server-side timing."""

import random
from datetime import datetime, timedelta, timezone
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo import ReturnDocument

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import (
    AnswerOut,
    AnswerSaveRequest,
    AttemptOut,
    AttemptStartRequest,
)
from app.services.audit import audit

router = APIRouter(prefix="/attempts", tags=["attempts"])

EXAMS = "examinations"
ATTEMPTS = "examination_attempts"
ANSWERS = "student_answers"
ASSIGNMENTS = "examination_assignments"
QUESTIONS = "questions"
RESULTS = "examination_results"
TRUST_SCORES = "trust_scores"


def _oid(value: str, label: str = "id") -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(status_code=400, detail=f"Invalid {label}")
    return ObjectId(value)


def _attempt_out(doc: dict) -> AttemptOut:
    return AttemptOut(**{k: serialize_doc(doc).get(k) for k in AttemptOut.model_fields})


def _get_attempt(attempt_id: str, user: dict) -> dict:
    attempt = get_db()[ATTEMPTS].find_one({"_id": _oid(attempt_id, "attempt id")})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    is_owner = attempt["student_id"] == user["id"]
    is_staff = user["role"] in ("admin", "faculty")
    if not (is_owner or is_staff):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return attempt


def _deadline(attempt: dict, exam: dict) -> datetime:
    """Get the deadline for an attempt.
    
    The end_time field is set when the attempt starts and represents the actual deadline.
    This is the authoritative deadline that students see in their countdown timer.
    """
    # Use the stored end_time as the deadline (set at attempt creation)
    end_time = attempt.get("end_time")
    if end_time:
        if isinstance(end_time, datetime):
            return end_time if end_time.tzinfo else end_time.replace(tzinfo=timezone.utc)
        # If end_time is somehow not a datetime, fall back to calculation
    
    # Fallback: calculate from start_time (should rarely happen)
    start = attempt["start_time"]
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    return start + timedelta(minutes=exam["duration_minutes"])


def _auto_submit_if_expired(attempt: dict, exam: dict) -> dict:
    """Flip status to auto_submitted when the server-side deadline passed."""
    if attempt["attempt_status"] == "in_progress" and utcnow() > _deadline(attempt, exam):
        _finalize_attempt(attempt, exam, auto=True)
        attempt = get_db()[ATTEMPTS].find_one({"_id": attempt["_id"]})
    return attempt


def _finalize_attempt(attempt: dict, exam: dict, auto: bool = False) -> None:
    """Score MCQ answers, write result + trust score, mark attempt closed."""
    db = get_db()
    questions = {
        str(q["_id"]): q
        for q in db[QUESTIONS].find({"exam_id": str(exam["_id"])})
    }
    answers = {
        a["question_id"]: a["answer"]
        for a in db[ANSWERS].find({"attempt_id": str(attempt["_id"])})
    }

    marks = 0.0
    evaluated = 0
    total_auto = 0.0
    for qid, q in questions.items():
        if q["type"] != "mcq":
            continue
        total_auto += q.get("marks", 1.0)
        given = answers.get(qid)
        if given is None:
            continue
        evaluated += 1
        if given == q.get("correct_option_index"):
            marks += q.get("marks", 1.0)
        elif exam.get("negative_marking", 0) > 0:
            marks -= exam["negative_marking"]
    marks = round(max(0.0, marks), 2)

    now = utcnow()
    db[ATTEMPTS].update_one(
        {"_id": attempt["_id"]},
        {
            "$set": {
                "attempt_status": "auto_submitted" if auto else "submitted",
                "end_time": now,
            }
        },
    )
    db[RESULTS].update_one(
        {"exam_id": str(exam["_id"]), "student_id": attempt["student_id"]},
        {
            "$set": {
                "exam_id": str(exam["_id"]),
                "student_id": attempt["student_id"],
                "attempt_id": str(attempt["_id"]),
                "marks_obtained": marks,
                "mcq_total_marks": total_auto,
                "total_marks": exam["total_marks"],
                "percentage": round(marks / exam["total_marks"] * 100, 2) if exam["total_marks"] else 0,
                "published": False,
                "evaluated_at": now,
                "descriptive_pending": True,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )

    # Trust score snapshot (recomputed by monitoring service as events arrive)
    ts = db[TRUST_SCORES].find_one({"attempt_id": str(attempt["_id"])})
    if ts is None:
        from app.services.trust import initial_trust_score

        db[TRUST_SCORES].insert_one(initial_trust_score(str(attempt["_id"])))


# ---------------- Student endpoints ----------------


@router.post("/start", response_model=AttemptOut, status_code=status.HTTP_201_CREATED)
def start_attempt(payload: AttemptStartRequest, user: dict = Depends(require_role("student"))):
    db = get_db()
    exam = db[EXAMS].find_one({"_id": _oid(payload.exam_id, "exam id")})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if exam["status"] != "published":
        raise HTTPException(status_code=400, detail="Exam is not open")

    now = utcnow()
    if now < _aware(exam["start_time"]) or now > _aware(exam["end_time"]):
        raise HTTPException(status_code=400, detail="Exam is outside its scheduled window")

    assigned = db[ASSIGNMENTS].find_one({"exam_id": payload.exam_id, "student_id": user["id"]})
    if not assigned:
        raise HTTPException(status_code=403, detail="You are not assigned to this exam")

    from app.api.consent import biometric_consent_granted

    if not biometric_consent_granted(user["id"]):
        raise HTTPException(
            status_code=403,
            detail="Webcam/biometric monitoring consent is required to start an exam.",
        )

    existing = db[ATTEMPTS].find_one({"exam_id": payload.exam_id, "student_id": user["id"]})
    if existing:
        if existing["attempt_status"] == "in_progress":
            return _attempt_out(_auto_submit_if_expired(existing, exam))
        raise HTTPException(status_code=409, detail="Attempt already submitted")

    deadline = now + timedelta(minutes=exam["duration_minutes"])
    doc = {
        "exam_id": payload.exam_id,
        "student_id": user["id"],
        "start_time": now,
        "end_time": deadline,  # Authoritative deadline: start_time + duration_minutes
        "attempt_status": "in_progress",
        "face_verification_status": "pending",
        "trust_score": 100.0,
        "total_warnings": 0,
        "created_at": now,
    }
    result = db[ATTEMPTS].insert_one(doc)
    doc["_id"] = result.inserted_id

    from app.services.trust import initial_trust_score

    db[TRUST_SCORES].insert_one(initial_trust_score(str(result.inserted_id)))
    audit(user, "attempt.start", ATTEMPTS, {"attempt_id": str(result.inserted_id), "exam_id": payload.exam_id})
    return _attempt_out(doc)


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@router.get("/mine", response_model=list[AttemptOut])
def my_attempts(user: dict = Depends(require_role("student"))):
    cursor = get_db()[ATTEMPTS].find({"student_id": user["id"]}).sort("start_time", -1)
    return [_attempt_out(a) for a in cursor]


@router.get("/{attempt_id}", response_model=AttemptOut)
def get_attempt(attempt_id: str, user: dict = Depends(get_current_user)):
    attempt = _get_attempt(attempt_id, user)
    exam = get_db()[EXAMS].find_one({"_id": _oid(attempt["exam_id"], "exam id")})
    if exam:
        attempt = _auto_submit_if_expired(attempt, exam)
    return _attempt_out(attempt)


@router.get("/{attempt_id}/questions")
def attempt_questions(attempt_id: str, user: dict = Depends(get_current_user)):
    """Questions for an in-progress attempt (answers stripped for students)."""
    attempt = _get_attempt(attempt_id, user)
    exam = get_db()[EXAMS].find_one({"_id": _oid(attempt["exam_id"], "exam id")})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    attempt = _auto_submit_if_expired(attempt, exam)
    if attempt["attempt_status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Attempt is no longer in progress")

    cursor = get_db()[QUESTIONS].find({"exam_id": attempt["exam_id"]}).sort("order", 1)
    out = []
    for q in cursor:
        d = serialize_doc(q)
        d.pop("correct_option_index", None)
        if exam.get("randomize_options") and d.get("options") and user["role"] == "student":
            idx = list(range(len(d["options"])))
            random.Random(f"{attempt_id}:{d['id']}").shuffle(idx)
            d["options"] = [d["options"][i] for i in idx]
            d["option_map"] = idx  # client sends back original index via this map
        out.append(d)
    return out


@router.post("/{attempt_id}/answers", response_model=AnswerOut)
def save_answer(attempt_id: str, payload: AnswerSaveRequest, user: dict = Depends(get_current_user)):
    attempt = _get_attempt(attempt_id, user)
    if attempt["student_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Only the attempt owner can save answers")

    exam = get_db()[EXAMS].find_one({"_id": _oid(attempt["exam_id"], "exam id")})
    attempt = _auto_submit_if_expired(attempt, exam)
    if attempt["attempt_status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Attempt is no longer in progress")

    question = get_db()[QUESTIONS].find_one({"_id": _oid(payload.question_id, "question id"), "exam_id": attempt["exam_id"]})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this exam")

    doc = {
        "attempt_id": attempt_id,
        "student_id": user["id"],
        "question_id": payload.question_id,
        "answer": payload.answer,
        "flagged_for_review": payload.flagged_for_review,
        "saved_at": utcnow(),
    }
    result = get_db()[ANSWERS].find_one_and_update(
        {"attempt_id": attempt_id, "question_id": payload.question_id},
        {"$set": doc},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return AnswerOut(**{k: serialize_doc(result).get(k) for k in AnswerOut.model_fields})


@router.get("/{attempt_id}/answers", response_model=list[AnswerOut])
def get_answers(attempt_id: str, user: dict = Depends(get_current_user)):
    attempt = _get_attempt(attempt_id, user)
    cursor = get_db()[ANSWERS].find({"attempt_id": attempt_id})
    return [AnswerOut(**{k: serialize_doc(a).get(k) for k in AnswerOut.model_fields}) for a in cursor]


@router.post("/{attempt_id}/submit", response_model=AttemptOut)
def submit_attempt(attempt_id: str, user: dict = Depends(require_role("student"))):
    attempt = _get_attempt(attempt_id, user)
    if attempt["student_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your attempt")
    if attempt["attempt_status"] != "in_progress":
        return _attempt_out(attempt)  # idempotent

    exam = get_db()[EXAMS].find_one({"_id": _oid(attempt["exam_id"], "exam id")})
    _finalize_attempt(attempt, exam, auto=False)
    audit(user, "attempt.submit", ATTEMPTS, {"attempt_id": attempt_id})
    return _attempt_out(get_db()[ATTEMPTS].find_one({"_id": attempt["_id"]}))


# ---------------- Staff endpoints ----------------


@router.get("", response_model=list[AttemptOut])
def list_attempts(
    exam_id: str | None = Query(default=None),
    student_id: str | None = Query(default=None),
    user: dict = Depends(require_role("admin", "faculty")),
):
    query: dict[str, Any] = {}
    if exam_id:
        exam = get_db()[EXAMS].find_one({"_id": _oid(exam_id, "exam id")})
        if not exam:
            raise HTTPException(status_code=404, detail="Exam not found")
        if user["role"] == "faculty" and exam["faculty_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        query["exam_id"] = exam_id
    if student_id:
        query["student_id"] = student_id
    cursor = get_db()[ATTEMPTS].find(query).sort("start_time", -1).limit(500)
    return [_attempt_out(a) for a in cursor]
