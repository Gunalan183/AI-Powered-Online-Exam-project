"""Suspicious events, trust scores, and live-monitoring feeds."""

import pydantic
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


# ---------------- Continuous frame verification (AI pipeline) ----------------

FACE_EVENT_COOLDOWN_SECONDS = 30
EVIDENCE_DIR = "storage/evidence"


class FrameCheckRequest(pydantic.BaseModel):
    attempt_id: str
    frame: str = pydantic.Field(max_length=2_000_000)  # base64 JPEG data URL


class ObjectDetectRequest(pydantic.BaseModel):
    frame: str = pydantic.Field(max_length=2_000_000)  # base64 JPEG data URL
    include_overlay: bool = True


def _record_event(
    attempt: dict,
    event_type: str,
    severity: str,
    confidence: float,
    cooldown_seconds: int = FACE_EVENT_COOLDOWN_SECONDS,
    evidence_reference: str | None = None,
    metadata: dict | None = None,
) -> dict:
    """Insert a PENDING suspicious event unless one of the same type was
    recorded for this attempt within the cooldown window."""
    from datetime import timedelta

    from app.services.trust import recompute_trust_score

    db = get_db()
    cutoff = utcnow() - timedelta(seconds=cooldown_seconds)
    recent = db[EVENTS].find_one(
        {
            "attempt_id": str(attempt["_id"]),
            "event_type": event_type,
            "timestamp": {"$gte": cutoff},
        }
    )
    if recent:
        return {"status": "warning", "event_type": event_type, "deduplicated": True}

    doc = {
        "exam_id": attempt["exam_id"],
        "attempt_id": str(attempt["_id"]),
        "student_id": attempt["student_id"],
        "event_type": event_type,
        "confidence": confidence,
        "severity": severity,
        "timestamp": utcnow(),
        "evidence_reference": evidence_reference,
        "metadata": metadata,
        "review_status": "PENDING",
        "faculty_feedback": None,
    }
    result = db[EVENTS].insert_one(doc)
    db[ATTEMPTS].update_one({"_id": attempt["_id"]}, {"$inc": {"total_warnings": 1}})
    recompute_trust_score(str(attempt["_id"]))
    return {
        "status": "warning",
        "event_type": event_type,
        "deduplicated": False,
        "event_id": str(result.inserted_id),
    }


def _save_evidence(attempt_id: str, jpeg_bytes: bytes) -> str:
    import os
    from datetime import datetime

    folder = os.path.join(EVIDENCE_DIR, attempt_id)
    os.makedirs(folder, exist_ok=True)
    name = f"{datetime.utcnow().strftime('%Y%m%d_%H%M%S_%f')}.jpg"
    path = os.path.join(folder, name)
    with open(path, "wb") as f:
        f.write(jpeg_bytes)
    return f"{EVIDENCE_DIR}/{attempt_id}/{name}".replace("\\", "/")


def _load_attempt_for_check(attempt_id: str, user: dict) -> dict:
    try:
        attempt = get_db()[ATTEMPTS].find_one({"_id": ObjectId(attempt_id)})
    except Exception:
        attempt = None
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    if user["role"] == "student" and attempt["student_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your attempt")
    if attempt["attempt_status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Attempt is not in progress")
    return attempt


@router.post("/frame-check")
def frame_check(payload: FrameCheckRequest, user: dict = Depends(get_current_user)):
    """Unified periodic check: face identity + YOLOv8 object detection."""
    from app.ai.face_recognition import service as face_service
    from app.ai.face_recognition import storage as face_storage
    from app.ai.object_detection import service as object_service

    attempt = _load_attempt_for_check(payload.attempt_id, user)
    student_id = attempt["student_id"]

    raw = face_service.decode_base64(payload.frame)
    if raw is None:
        return {"status": "error", "detail": "undecodable_frame"}

    image_bgr = object_service.decode_frame(payload.frame)
    if image_bgr is None:
        return {"status": "error", "detail": "undecodable_frame"}

    warnings: list[dict] = []
    evidence_ref = None
    object_summary = None

    # ---- Object detection (YOLOv8) ----
    try:
        det = object_service.detect(image_bgr)
        summary = object_service.summarize(det["detections"])
        object_summary = summary
        object_events: list[dict] = []

        if summary["mobile_phone_count"] > 0:
            object_events.append(
                ("MOBILE_PHONE_DETECTED", "HIGH", summary["max_phone_confidence"])
            )
        if summary["person_count"] >= 2:
            object_events.append(
                ("MULTIPLE_PERSONS_DETECTED", "HIGH", summary["max_person_confidence"])
            )

        monitored_detections = [
            d for d in det["detections"] if d.get("is_monitored")
        ]
        object_metadata = {
            "model": object_service.model_info(),
            "summary": summary,
            "detections": monitored_detections,
        }

        if object_events and det.get("annotated_jpeg"):
            evidence_ref = _save_evidence(payload.attempt_id, det["annotated_jpeg"])

        for etype, sev, conf in object_events:
            warnings.append(
                _record_event(
                    attempt,
                    etype,
                    sev,
                    conf,
                    evidence_reference=evidence_ref,
                    metadata=object_metadata,
                )
            )
    except Exception:
        # Object detection failure must not break face checks
        object_summary = {"error": "object_detection_failed"}

    # ---- Face analysis ----
    result = face_service.embed_frame(raw)
    if result.get("error"):
        return {"status": "error", "detail": result["error"], "warnings": warnings}

    faces = result["faces"]
    face_status = "ok"

    if faces == 0:
        warnings.append(_record_event(attempt, "FACE_NOT_VISIBLE", "MEDIUM", 0.9))
        face_status = "warning"
    elif faces > 1:
        warnings.append(_record_event(attempt, "MULTIPLE_FACES_DETECTED", "HIGH", min(0.99, 0.7 + 0.1 * faces)))
        face_status = "warning"
    else:
        profile = get_db()["face_profiles"].find_one({"student_id": student_id})
        if not profile or not profile.get("embeddings_enc"):
            face_status = "unverified"
        else:
            stored = face_storage.decrypt_embeddings(profile["embeddings_enc"])
            match = face_service.match_against_profile(result["embeddings"][0], stored)
            if match["verified"]:
                if attempt.get("face_verification_status") != "verified":
                    get_db()[ATTEMPTS].update_one(
                        {"_id": attempt["_id"]}, {"$set": {"face_verification_status": "verified"}}
                    )
                get_db()["face_profiles"].update_one(
                    {"_id": profile["_id"]},
                    {"$inc": {"verified_count": 1}, "$set": {"last_verified_at": utcnow()}},
                )
                face_status = "verified"
            else:
                warnings.append(
                    _record_event(attempt, "FACE_IDENTITY_MISMATCH", "HIGH", round(1 - match["similarity"], 4))
                )
                face_status = "warning"

    # ---- Gaze / head-pose tracking (MediaPipe FaceLandmarker) ----
    gaze_status = None
    gaze_baseline_ready = None
    gaze_summary = None
    try:
        from app.ai.gaze_tracking import service as gaze_service

        try:
            gaze_analysis = gaze_service.analyze_frame(image_bgr)
        except Exception:
            gaze_analysis = {
                "status": "tracking_failure",
                "face_count": 0,
                "error": "gaze_analysis_failed",
            }
        gaze_eval = gaze_service.evaluate_tracking_state(
            attempt, gaze_analysis, reference_face_count=faces
        )
        gaze_state = gaze_eval["state"]
        get_db()[ATTEMPTS].update_one(
            {"_id": attempt["_id"]}, {"$set": {"gaze_tracking": gaze_state}}
        )
        for event in gaze_eval["events"]:
            warnings.append(
                _record_event(
                    attempt,
                    event["event_type"],
                    event["severity"],
                    event["confidence"],
                    cooldown_seconds=event.get("cooldown_seconds", FACE_EVENT_COOLDOWN_SECONDS),
                    metadata=event.get("metadata"),
                )
            )
        gaze_status = gaze_state.get("status")
        gaze_baseline_ready = gaze_state.get("baseline_ready")
        gaze_summary = gaze_state.get("last_metrics")
    except Exception:
        gaze_status = "error"

    overall = "warning" if warnings else face_status
    return {
        "status": overall,
        "face_status": face_status,
        "gaze_status": gaze_status,
        "gaze_baseline_ready": gaze_baseline_ready,
        "gaze_summary": gaze_summary,
        "warnings": warnings,
        "object_summary": object_summary,
    }


@router.post("/object-detect")
def object_detect(
    payload: ObjectDetectRequest,
    user: dict = Depends(require_role("admin", "faculty")),
):
    """Run YOLOv8 on a single frame for development/faculty review.

    Returns detections, a monitored-class summary, model metadata, and an
    optional annotated overlay image. This endpoint does not create suspicious
    events; exam attempts use /frame-check for monitored event generation.
    """
    import base64

    from app.ai.object_detection import service as object_service

    image_bgr = object_service.decode_frame(payload.frame)
    if image_bgr is None:
        raise HTTPException(status_code=422, detail="Undecodable image frame")

    try:
        detection = object_service.detect(image_bgr)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Object detection model unavailable") from exc

    overlay_image = None
    if payload.include_overlay and detection.get("annotated_jpeg"):
        overlay_image = (
            "data:image/jpeg;base64,"
            + base64.b64encode(detection["annotated_jpeg"]).decode("ascii")
        )

    return {
        "status": "ok",
        "model": object_service.model_info(),
        "detections": detection["detections"],
        "summary": object_service.summarize(detection["detections"]),
        "overlay_image": overlay_image,
    }


class FaceCheckRequest(pydantic.BaseModel):
    attempt_id: str
    frame: str = pydantic.Field(max_length=2_000_000)  # base64 JPEG data URL


@router.post("/face-check")
def face_check(payload: FaceCheckRequest, user: dict = Depends(get_current_user)):
    """Periodic webcam frame check during an attempt.

    Returns a status the client can display; suspicious outcomes also write a
    PENDING suspicious_events record (deduplicated by a short cooldown).
    """
    from app.ai.face_recognition import service, storage
    from app.services.trust import recompute_trust_score

    try:
        attempt = get_db()[ATTEMPTS].find_one({"_id": ObjectId(payload.attempt_id)})
    except Exception:
        attempt = None
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    if user["role"] == "student" and attempt["student_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your attempt")
    if attempt["attempt_status"] != "in_progress":
        return {"status": "inactive", "detail": "Attempt is not in progress"}

    exam = get_db()[EXAMS].find_one({"_id": ObjectId(attempt["exam_id"])})
    student_id = attempt["student_id"]

    raw = service.decode_base64(payload.frame)
    if raw is None:
        return {"status": "error", "detail": "undecodable_frame"}
    result = service.embed_frame(raw)
    if result.get("error"):
        return {"status": "error", "detail": result["error"]}

    faces = result["faces"]

    def flag(event_type: str, severity: str, confidence: float) -> dict:
        # Cooldown: skip if same event type recorded for this attempt recently
        cutoff_dt = utcnow().replace(microsecond=0)
        from datetime import timedelta

        recent = get_db()[EVENTS].find_one(
            {
                "attempt_id": payload.attempt_id,
                "event_type": event_type,
                "timestamp": {"$gte": cutoff_dt - timedelta(seconds=FACE_EVENT_COOLDOWN_SECONDS)},
            }
        )
        if recent:
            return {"status": "warning", "event_type": event_type, "deduplicated": True}
        doc = {
            "exam_id": attempt["exam_id"],
            "attempt_id": payload.attempt_id,
            "student_id": student_id,
            "event_type": event_type,
            "confidence": confidence,
            "severity": severity,
            "timestamp": utcnow(),
            "evidence_reference": None,
            "review_status": "PENDING",
            "faculty_feedback": None,
        }
        get_db()[EVENTS].insert_one(doc)
        get_db()[ATTEMPTS].update_one({"_id": attempt["_id"]}, {"$inc": {"total_warnings": 1}})
        recompute_trust_score(payload.attempt_id)
        return {"status": "warning", "event_type": event_type, "deduplicated": False}

    if faces == 0:
        return flag("FACE_NOT_VISIBLE", "MEDIUM", 0.9)
    if faces > 1:
        return flag("MULTIPLE_FACES_DETECTED", "HIGH", min(0.99, 0.7 + 0.1 * faces))

    profile = get_db()["face_profiles"].find_one({"student_id": student_id})
    if not profile or not profile.get("embeddings_enc"):
        # No enrolled face — cannot verify identity; do not penalize.
        return {"status": "unverified", "detail": "no_face_profile"}

    stored = storage.decrypt_embeddings(profile["embeddings_enc"])
    match = service.match_against_profile(result["embeddings"][0], stored)

    if match["verified"]:
        if attempt.get("face_verification_status") != "verified":
            get_db()[ATTEMPTS].update_one({"_id": attempt["_id"]}, {"$set": {"face_verification_status": "verified"}})
        get_db()["face_profiles"].update_one(
            {"_id": profile["_id"]},
            {"$inc": {"verified_count": 1}, "$set": {"last_verified_at": utcnow()}},
        )
        return {"status": "verified", "similarity": match["similarity"]}

    return flag("FACE_IDENTITY_MISMATCH", "HIGH", round(1 - match["similarity"], 4))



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


# ---------------- Evidence ----------------


@router.get("/evidence/{event_id}")
def get_event_evidence(event_id: str, user: dict = Depends(get_current_user)):
    """Serve the annotated evidence frame for a suspicious event."""
    import os

    from fastapi.responses import FileResponse

    try:
        event = get_db()[EVENTS].find_one({"_id": ObjectId(event_id)})
    except Exception:
        event = None
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    allowed = user["role"] == "student" and event.get("student_id") == user["id"]
    if user["role"] == "admin":
        allowed = True
    elif user["role"] == "faculty":
        try:
            exam = get_db()[EXAMS].find_one({"_id": ObjectId(event["exam_id"])})
        except Exception:
            exam = None
        allowed = bool(exam and _can_view_exam(user, exam))
    if not allowed:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    ref = event.get("evidence_reference")
    if not ref:
        raise HTTPException(status_code=404, detail="No evidence captured for this event")

    path = os.path.normpath(ref)
    root = os.path.abspath(EVIDENCE_DIR)
    full = os.path.abspath(path)
    try:
        inside_root = os.path.commonpath([root, full]) == root
    except ValueError:
        inside_root = False
    if not inside_root or not os.path.isfile(full):
        raise HTTPException(status_code=404, detail="Evidence file missing")

    return FileResponse(full, media_type="image/jpeg")
