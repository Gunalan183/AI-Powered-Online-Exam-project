"""Results, publishing, and exam reports."""

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo import ReturnDocument

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import ResultOut

router = APIRouter(tags=["results"])

RESULTS = "examination_results"
EXAMS = "examinations"
ATTEMPTS = "examination_attempts"
QUESTIONS = "questions"
ANSWERS = "student_answers"
USERS = "users"
EVENTS = "suspicious_events"


def _result_out(doc: dict) -> ResultOut:
    return ResultOut(**{k: serialize_doc(doc).get(k) for k in ResultOut.model_fields})


def _exam_for_user(user: dict, exam_id: str) -> dict:
    try:
        exam = get_db()[EXAMS].find_one({"_id": ObjectId(exam_id)})
    except Exception:
        exam = None
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    if user["role"] == "faculty" and exam["faculty_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if user["role"] == "student":
        assigned = get_db()["examination_assignments"].find_one({"exam_id": exam_id, "student_id": user["id"]})
        if not assigned:
            raise HTTPException(status_code=403, detail="Not assigned to this exam")
    return exam


@router.get("/results/mine", response_model=list[ResultOut])
def my_results(user: dict = Depends(require_role("student"))):
    cursor = get_db()[RESULTS].find({"student_id": user["id"], "published": True}).sort("evaluated_at", -1)
    return [_result_out(r) for r in cursor]


@router.get("/results", response_model=list[ResultOut])
def list_results(
    exam_id: str = Query(...),
    user: dict = Depends(require_role("admin", "faculty")),
):
    _exam_for_user(user, exam_id)
    cursor = get_db()[RESULTS].find({"exam_id": exam_id}).sort("percentage", -1)
    return [_result_out(r) for r in cursor]


@router.get("/results/{result_id}", response_model=ResultOut)
def get_result(result_id: str, user: dict = Depends(get_current_user)):
    try:
        result = get_db()[RESULTS].find_one({"_id": ObjectId(result_id)})
    except Exception:
        result = None
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    if user["role"] == "student":
        if result["student_id"] != user["id"] or not result.get("published"):
            raise HTTPException(status_code=403, detail="Result not available")
    else:
        _exam_for_user(user, result["exam_id"])
    return _result_out(result)


@router.post("/results/{result_id}/publish", response_model=ResultOut)
def publish_result(result_id: str, user: dict = Depends(require_role("admin", "faculty"))):
    try:
        result = get_db()[RESULTS].find_one({"_id": ObjectId(result_id)})
    except Exception:
        result = None
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    _exam_for_user(user, result["exam_id"])

    updated = get_db()[RESULTS].find_one_and_update(
        {"_id": result["_id"]},
        {"$set": {"published": True, "published_at": utcnow(), "published_by": user["id"]}},
        return_document=ReturnDocument.AFTER,
    )
    # Notify the student
    get_db()["notifications"].insert_one(
        {
            "user_id": result["student_id"],
            "title": "Exam result published",
            "message": f"Your result for exam {result['exam_id']} is now available.",
            "read": False,
            "created_at": utcnow(),
        }
    )
    return _result_out(updated)


@router.post("/results/{result_id}/descriptive-score", response_model=ResultOut)
def score_descriptive(
    result_id: str,
    marks: float,
    user: dict = Depends(require_role("admin", "faculty")),
):
    """Faculty enters marks for descriptive answers on a result."""
    try:
        result = get_db()[RESULTS].find_one({"_id": ObjectId(result_id)})
    except Exception:
        result = None
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    _exam_for_user(user, result["exam_id"])

    exam = get_db()[EXAMS].find_one({"_id": ObjectId(result["exam_id"])})
    new_total = round(result["marks_obtained"] + marks, 2)
    updated = get_db()[RESULTS].find_one_and_update(
        {"_id": result["_id"]},
        {
            "$set": {
                "marks_obtained": new_total,
                "percentage": round(new_total / exam["total_marks"] * 100, 2) if exam["total_marks"] else 0,
                "descriptive_pending": False,
                "descriptive_marks": marks,
            }
        },
        return_document=ReturnDocument.AFTER,
    )
    return _result_out(updated)


# ---------------- Individual attempt report ----------------


@router.get("/reports/attempts/{attempt_id}")
def attempt_report(attempt_id: str, user: dict = Depends(get_current_user)):
    """Individual report: result, per-question breakdown, trust score, events."""
    db = get_db()
    try:
        attempt = db[ATTEMPTS].find_one({"_id": ObjectId(attempt_id)})
    except Exception:
        attempt = None
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    exam = _exam_for_user(user, attempt["exam_id"])
    is_student_owner = user["role"] == "student" and attempt["student_id"] == user["id"]
    if user["role"] == "student" and not is_student_owner:
        raise HTTPException(status_code=403, detail="Not your attempt")

    finished = attempt["attempt_status"] in ("submitted", "auto_submitted", "terminated")
    # Students only see correctness after the attempt is closed.
    reveal_correctness = finished or user["role"] != "student"

    questions = {
        str(q["_id"]): q
        for q in db[QUESTIONS].find({"exam_id": attempt["exam_id"]}).sort("order", 1)
    }
    answers = {
        a["question_id"]: a
        for a in db[ANSWERS].find({"attempt_id": attempt_id})
    }
    result = db[RESULTS].find_one({"attempt_id": attempt_id})
    trust = db["trust_scores"].find_one({"attempt_id": attempt_id})
    events = list(
        db[EVENTS].find({"attempt_id": attempt_id}).sort("timestamp", 1).limit(200)
    )

    breakdown = []
    for qid, q in questions.items():
        ans = answers.get(qid)
        entry = {
            "question_id": qid,
            "type": q["type"],
            "text": q["text"],
            "marks": q.get("marks", 1.0),
            "answer": ans.get("answer") if ans else None,
            "flagged_for_review": ans.get("flagged_for_review", False) if ans else False,
        }
        if q["type"] == "mcq":
            entry["options"] = q.get("options", [])
        if reveal_correctness and q["type"] == "mcq":
            entry["correct_option_index"] = q.get("correct_option_index")
            entry["is_correct"] = (
                ans is not None and ans.get("answer") == q.get("correct_option_index")
            )
        breakdown.append(entry)

    return {
        "attempt": serialize_doc(attempt),
        "exam": {"id": str(exam["_id"]), "title": exam["title"], "total_marks": exam["total_marks"]},
        "result": _result_out(result) if result else None,
        "trust_score": serialize_doc(trust) if trust else None,
        "questions": breakdown,
        "events": [serialize_doc(e) for e in events],
    }


# ---------------- Reports ----------------


@router.get("/reports/exams/{exam_id}")
def exam_report(exam_id: str, user: dict = Depends(require_role("admin", "faculty"))):
    exam = _exam_for_user(user, exam_id)
    db = get_db()

    results = list(db[RESULTS].find({"exam_id": exam_id}))
    attempts = list(db[ATTEMPTS].find({"exam_id": exam_id}))
    events = list(db[EVENTS].find({"exam_id": exam_id}))

    scores = [r["percentage"] for r in results if r.get("percentage") is not None]
    by_type: dict[str, int] = {}
    for e in events:
        by_type[e["event_type"]] = by_type.get(e["event_type"], 0) + 1

    trust = list(db["trust_scores"].find({"attempt_id": {"$in": [str(a["_id"]) for a in attempts]}}))
    trust_dist = {"LOW": 0, "MODERATE": 0, "HIGH": 0}
    for t in trust:
        trust_dist[t.get("risk_level", "LOW")] = trust_dist.get(t.get("risk_level", "LOW"), 0) + 1

    return {
        "exam_id": exam_id,
        "title": exam["title"],
        "status": exam["status"],
        "assigned": len(exam.get("assigned_student_ids", [])),
        "attempts_started": len(attempts),
        "attempts_submitted": sum(1 for a in attempts if a["attempt_status"] in ("submitted", "auto_submitted")),
        "completion_rate": round(
            sum(1 for a in attempts if a["attempt_status"] in ("submitted", "auto_submitted"))
            / max(1, len(exam.get("assigned_student_ids", [])))
            * 100,
            1,
        ),
        "average_percentage": round(sum(scores) / len(scores), 2) if scores else None,
        "highest_percentage": max(scores) if scores else None,
        "lowest_percentage": min(scores) if scores else None,
        "suspicious_events_total": len(events),
        "suspicious_events_by_type": by_type,
        "trust_score_distribution": trust_dist,
    }


@router.get("/reports/dashboard")
def admin_dashboard_stats(user: dict = Depends(require_role("admin"))):
    db = get_db()
    exams = list(db[EXAMS].find())
    attempts = list(db[ATTEMPTS].find())
    results = list(db[RESULTS].find())
    events = list(db[EVENTS].find())
    users = list(db[USERS].find())

    scores = [r["percentage"] for r in results if r.get("percentage") is not None]
    return {
        "total_examinations": len(exams),
        "published_examinations": sum(1 for e in exams if e["status"] == "published"),
        "total_students": sum(1 for u in users if u["role"] == "student"),
        "total_faculty": sum(1 for u in users if u["role"] == "faculty"),
        "total_attempts": len(attempts),
        "completion_rate": round(
            sum(1 for a in attempts if a["attempt_status"] in ("submitted", "auto_submitted"))
            / max(1, len(attempts))
            * 100,
            1,
        ),
        "average_score": round(sum(scores) / len(scores), 2) if scores else None,
        "suspicious_events_total": len(events),
        "events_by_type": {
            t: sum(1 for e in events if e["event_type"] == t)
            for t in sorted({e["event_type"] for e in events})
        },
    }
