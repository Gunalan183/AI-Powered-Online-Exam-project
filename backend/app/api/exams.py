from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo import ReturnDocument

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import (
    AssignmentOut,
    ExamCreate,
    ExamOut,
    ExamRescheduleRequest,
    ExamUpdate,
    QuestionCreate,
    QuestionOut,
)
from app.services.audit import audit

router = APIRouter(prefix="/exams", tags=["exams"])

EXAMS = "examinations"
QUESTIONS = "questions"
ASSIGNMENTS = "examination_assignments"


def _exam_out(doc: dict) -> ExamOut:
    d = serialize_doc(doc)
    return ExamOut(**{k: d.get(k) for k in ExamOut.model_fields})


def _question_out(doc: dict) -> QuestionOut:
    d = serialize_doc(doc)
    return QuestionOut(**{k: d.get(k) for k in QuestionOut.model_fields})


def _get_exam_or_404(exam_id: str) -> dict:
    try:
        oid = ObjectId(exam_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid exam id")
    exam = get_db()[EXAMS].find_one({"_id": oid})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return exam


def _can_manage_exam(user: dict, exam: dict) -> bool:
    return user["role"] == "admin" or (user["role"] == "faculty" and exam.get("faculty_id") == user["id"])


def _student_question_view(q: dict) -> dict:
    """Strip answer keys before sending questions to students."""
    d = serialize_doc(q)
    d.pop("correct_option_index", None)
    return d


# ---------------- Exams ----------------


@router.get("", response_model=list[ExamOut])
def list_exams(
    status_filter: str | None = Query(default=None, alias="status"),
    user: dict = Depends(get_current_user),
):
    query: dict[str, Any] = {}
    if user["role"] == "faculty":
        query["faculty_id"] = user["id"]
    elif user["role"] == "student":
        assigned = [
            a["exam_id"]
            for a in get_db()[ASSIGNMENTS].find({"student_id": user["id"]})
        ]
        query["_id"] = {"$in": [ObjectId(e) for e in assigned if ObjectId.is_valid(e)]}
        query["status"] = "published"
    if status_filter:
        query["status"] = status_filter
    cursor = get_db()[EXAMS].find(query).sort("start_time", -1).limit(200)
    return [_exam_out(e) for e in cursor]


@router.post("", response_model=ExamOut, status_code=status.HTTP_201_CREATED)
def create_exam(payload: ExamCreate, user: dict = Depends(require_role("faculty"))):
    if payload.end_time <= payload.start_time:
        raise HTTPException(status_code=400, detail="end_time must be after start_time")

    db = get_db()
    now = utcnow()
    doc = {
        "title": payload.title.strip(),
        "description": payload.description,
        "faculty_id": user["id"],
        "duration_minutes": payload.duration_minutes,
        "total_marks": payload.total_marks,
        "start_time": payload.start_time,
        "end_time": payload.end_time,
        "negative_marking": payload.negative_marking,
        "randomize_questions": payload.randomize_questions,
        "randomize_options": payload.randomize_options,
        "assigned_student_ids": [],
        "question_ids": [],
        "status": "draft",
        "created_at": now,
    }
    result = db[EXAMS].insert_one(doc)
    doc["_id"] = result.inserted_id

    # Attach pre-existing questions and create assignments
    if payload.question_ids:
        valid = [ObjectId(q) for q in payload.question_ids if ObjectId.is_valid(q)]
        owned = db[QUESTIONS].count_documents({"_id": {"$in": valid}, "exam_id": {"$exists": False}})
        if owned != len(valid):
            raise HTTPException(status_code=400, detail="Some question ids are invalid")
        db[QUESTIONS].update_many({"_id": {"$in": valid}}, {"$set": {"exam_id": str(result.inserted_id)}})
        db[EXAMS].update_one({"_id": result.inserted_id}, {"$set": {"question_ids": payload.question_ids}})
        doc["question_ids"] = payload.question_ids

    if payload.assigned_student_ids:
        _assign_students(db, str(result.inserted_id), payload.assigned_student_ids)
        db[EXAMS].update_one(
            {"_id": result.inserted_id},
            {"$set": {"assigned_student_ids": payload.assigned_student_ids}},
        )
        doc["assigned_student_ids"] = payload.assigned_student_ids

    audit(user, "exam.create", EXAMS, {"exam_id": str(result.inserted_id)})
    return _exam_out(doc)


def _assign_students(db, exam_id: str, student_ids: list[str]) -> None:
    for sid in student_ids:
        if not ObjectId.is_valid(sid):
            continue
        db[ASSIGNMENTS].update_one(
            {"exam_id": exam_id, "student_id": sid},
            {"$setOnInsert": {"exam_id": exam_id, "student_id": sid, "assigned_at": utcnow()}},
            upsert=True,
        )


@router.get("/{exam_id}", response_model=ExamOut)
def get_exam(exam_id: str, user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if user["role"] == "student":
        assigned = get_db()[ASSIGNMENTS].find_one({"exam_id": exam_id, "student_id": user["id"]})
        if not assigned:
            raise HTTPException(status_code=403, detail="You are not assigned to this exam")
    elif not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return _exam_out(exam)


@router.get("/{exam_id}/questions")
def list_questions(exam_id: str, user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if user["role"] == "student":
        assigned = get_db()[ASSIGNMENTS].find_one({"exam_id": exam_id, "student_id": user["id"]})
        if not assigned:
            raise HTTPException(status_code=403, detail="You are not assigned to this exam")
    elif not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    cursor = get_db()[QUESTIONS].find({"exam_id": exam_id}).sort("order", 1)
    questions = [_question_out(q) for q in cursor]
    if user["role"] == "student":
        questions = [_student_question_view(q) for q in cursor]
    return questions


@router.patch("/{exam_id}", response_model=ExamOut)
def update_exam(exam_id: str, payload: ExamUpdate, user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if exam["status"] == "closed":
        raise HTTPException(status_code=400, detail="Closed exams cannot be edited")

    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "status" in updates and updates["status"] == "published" and exam["status"] != "published":
        updates["published_at"] = utcnow()

    updated = get_db()[EXAMS].find_one_and_update(
        {"_id": exam["_id"]}, {"$set": updates}, return_document=ReturnDocument.AFTER
    )
    audit(user, "exam.update", EXAMS, {"exam_id": exam_id, "fields": list(updates)})
    return _exam_out(updated)


@router.post("/{exam_id}/reschedule", response_model=ExamOut, status_code=status.HTTP_201_CREATED)
def reschedule_exam(exam_id: str, payload: ExamRescheduleRequest, user: dict = Depends(get_current_user)):
    """Clone a closed exam into a new draft exam with a new schedule and a
    manually selected set of students. Attempts/results stay on the old exam."""
    exam = _get_exam_or_404(exam_id)
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if exam["status"] != "closed":
        raise HTTPException(status_code=400, detail="Only closed exams can be rescheduled")
    if payload.end_time <= payload.start_time:
        raise HTTPException(status_code=400, detail="end_time must be after start_time")

    db = get_db()
    now = utcnow()

    src = serialize_doc(exam)
    doc = {
        "title": src["title"],
        "description": src.get("description"),
        "faculty_id": src["faculty_id"],
        "duration_minutes": src["duration_minutes"],
        "total_marks": src["total_marks"],
        "start_time": payload.start_time,
        "end_time": payload.end_time,
        "negative_marking": src.get("negative_marking", 0.0),
        "randomize_questions": src.get("randomize_questions", False),
        "randomize_options": src.get("randomize_options", False),
        "assigned_student_ids": [],
        "question_ids": [],
        "status": "draft",
        "rescheduled_from": exam_id,
        "created_at": now,
    }
    result = db[EXAMS].insert_one(doc)
    new_exam_id = str(result.inserted_id)

    # Clone questions so the new exam owns its own copies
    old_questions = list(db[QUESTIONS].find({"exam_id": exam_id}).sort("order", 1))
    new_question_ids: list[str] = []
    for q in old_questions:
        qd = serialize_doc(q)
        qd.pop("id", None)
        qd.pop("_id", None)
        qd["exam_id"] = new_exam_id
        qd["created_at"] = now
        qres = db[QUESTIONS].insert_one(qd)
        new_question_ids.append(str(qres.inserted_id))
    if new_question_ids:
        db[EXAMS].update_one({"_id": result.inserted_id}, {"$set": {"question_ids": new_question_ids}})
        doc["question_ids"] = new_question_ids

    # Validate and assign selected students
    valid = [s for s in payload.student_ids if ObjectId.is_valid(s)]
    existing = {
        str(u["_id"])
        for u in db["users"].find({"_id": {"$in": [ObjectId(s) for s in valid]}, "role": "student"})
    }
    if not existing:
        db[EXAMS].delete_one({"_id": result.inserted_id})
        db[QUESTIONS].delete_many({"exam_id": new_exam_id})
        raise HTTPException(status_code=400, detail="No valid students selected")
    _assign_students(db, new_exam_id, list(existing))
    db[EXAMS].update_one(
        {"_id": result.inserted_id},
        {"$set": {"assigned_student_ids": sorted(existing)}},
    )
    doc["assigned_student_ids"] = sorted(existing)

    audit(user, "exam.reschedule", EXAMS, {"source_exam_id": exam_id, "new_exam_id": new_exam_id})
    return _exam_out(doc)


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(exam_id: str, user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if exam["status"] != "draft":
        raise HTTPException(status_code=400, detail="Only draft exams can be deleted")
    get_db()[EXAMS].delete_one({"_id": exam["_id"]})
    get_db()[QUESTIONS].delete_many({"exam_id": exam_id})
    audit(user, "exam.delete", EXAMS, {"exam_id": exam_id})


@router.post("/{exam_id}/assign", response_model=list[AssignmentOut])
def assign_students(exam_id: str, student_ids: list[str], user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    db = get_db()
    valid = [s for s in student_ids if ObjectId.is_valid(s)]
    existing = {
        str(u["_id"])
        for u in db["users"].find({"_id": {"$in": [ObjectId(s) for s in valid]}, "role": "student"})
    }
    _assign_students(db, exam_id, list(existing))
    db[EXAMS].update_one(
        {"_id": exam["_id"]},
        {"$addToSet": {"assigned_student_ids": {"$each": list(existing)}}},
    )
    audit(user, "exam.assign", EXAMS, {"exam_id": exam_id, "count": len(existing)})
    cursor = db[ASSIGNMENTS].find({"exam_id": exam_id, "student_id": {"$in": list(existing)}})
    return [AssignmentOut(**{k: serialize_doc(a).get(k) for k in AssignmentOut.model_fields}) for a in cursor]


# ---------------- Questions ----------------


@router.post("/{exam_id}/questions", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def add_question(exam_id: str, payload: QuestionCreate, user: dict = Depends(get_current_user)):
    exam = _get_exam_or_404(exam_id)
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    if payload.type == "mcq" and (not payload.options or len(payload.options) < 2):
        raise HTTPException(status_code=400, detail="MCQ questions need at least 2 options")
    if payload.type == "mcq" and payload.correct_option_index is None:
        raise HTTPException(status_code=400, detail="MCQ questions need correct_option_index")

    doc = {
        "exam_id": exam_id,
        "type": payload.type,
        "text": payload.text,
        "options": payload.options,
        "correct_option_index": payload.correct_option_index,
        "marks": payload.marks,
        "order": payload.order,
        "created_at": utcnow(),
    }
    result = get_db()[QUESTIONS].insert_one(doc)
    get_db()[EXAMS].update_one({"_id": exam["_id"]}, {"$addToSet": {"question_ids": str(result.inserted_id)}})
    doc["_id"] = result.inserted_id
    return _question_out(doc)


@router.patch("/questions/{question_id}", response_model=QuestionOut)
def update_question(question_id: str, payload: QuestionCreate, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(question_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid question id")
    q = get_db()[QUESTIONS].find_one({"_id": oid})
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    exam = _get_exam_or_404(q["exam_id"])
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    updates = payload.model_dump(exclude_unset=True)
    get_db()[QUESTIONS].update_one({"_id": oid}, {"$set": updates})
    q.update(updates)
    return _question_out(q)


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(question_id: str, user: dict = Depends(get_current_user)):
    try:
        oid = ObjectId(question_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid question id")
    q = get_db()[QUESTIONS].find_one({"_id": oid})
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    exam = _get_exam_or_404(q["exam_id"])
    if not _can_manage_exam(user, exam):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    get_db()[QUESTIONS].delete_one({"_id": oid})
    get_db()[EXAMS].update_one({"_id": exam["_id"]}, {"$pull": {"question_ids": question_id}})


# ---------------- Profiles ----------------


@router.get("/me/profile")
def get_my_profile(user: dict = Depends(get_current_user)):
    profile = get_db()["student_profiles" if user["role"] == "student" else "faculty_profiles"].find_one(
        {"user_id": user["id"]}
    )
    return serialize_doc(profile) if profile else {}
