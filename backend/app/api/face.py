"""Face profile registration and verification using FaceNet embeddings.

Frames arrive as base64 JPEG data URLs from the browser webcam. Embeddings are
encrypted at rest (Fernet, key derived from SECRET_KEY) and never returned to
clients.
"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.ai.face_recognition import service, storage
from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import FaceProfileOut

router = APIRouter(prefix="/face", tags=["face"])

COLLECTION = "face_profiles"
MODEL_NAME = "facenet-vggface2-mtcnn"
MAX_REGISTRATION_FRAMES = 8


class FaceRegisterRequest(BaseModel):
    frames: list[str] = Field(min_length=1, max_length=MAX_REGISTRATION_FRAMES)
    device_info: str | None = None


class FaceVerifyRequest(BaseModel):
    frame: str


def _out(doc: dict) -> FaceProfileOut:
    d = serialize_doc(doc)
    d.pop("embeddings_enc", None)
    return FaceProfileOut(**{k: d.get(k) for k in FaceProfileOut.model_fields})


def _profile(student_id: str) -> dict | None:
    return get_db()[COLLECTION].find_one({"student_id": student_id})


@router.post("/register", response_model=FaceProfileOut, status_code=status.HTTP_201_CREATED)
def register_face(payload: FaceRegisterRequest, user: dict = Depends(require_role("student"))):
    from app.api.consent import biometric_consent_granted

    if not biometric_consent_granted(user["id"]):
        raise HTTPException(
            status_code=403,
            detail="Webcam/biometric consent is required before face enrollment.",
        )
    db = get_db()[COLLECTION]
    if db.find_one({"student_id": user["id"]}):
        raise HTTPException(status_code=409, detail="Face profile already registered")

    embeddings: list[Any] = []
    frames_with_face = 0
    for frame in payload.frames:
        raw = service.decode_base64(frame)
        if raw is None:
            continue
        result = service.embed_frame(raw)
        if result["error"]:
            continue
        if result["faces"] > 0:
            frames_with_face += 1
            embeddings.extend(result["embeddings"][:1])  # one embedding per frame

    if frames_with_face == 0 or not embeddings:
        raise HTTPException(
            status_code=422,
            detail="No face detected in the captured frames. Ensure good lighting and face the camera.",
        )

    # Cap stored samples and deduplicate near-identical embeddings
    embeddings = embeddings[:MAX_REGISTRATION_FRAMES]
    doc = {
        "student_id": user["id"],
        "embeddings_enc": storage.encrypt_embeddings(embeddings),
        "embedding_count": len(embeddings),
        "embedding_model": MODEL_NAME,
        "sample_count": len(payload.frames),
        "frames_with_face": frames_with_face,
        "device_info": payload.device_info,
        "created_at": utcnow(),
        "verified_count": 0,
        "last_verified_at": None,
    }
    result = db.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _out(doc)


@router.delete("/profile")
def delete_face_profile(user: dict = Depends(require_role("student"))):
    """Delete the student's encrypted face profile (privacy/data-deletion request)."""
    result = get_db()[COLLECTION].delete_one({"student_id": user["id"]})
    return {"deleted": result.deleted_count > 0}


@router.get("/status", response_model=FaceProfileOut | None)
def face_status(user: dict = Depends(require_role("student"))):
    doc = _profile(user["id"])
    return _out(doc) if doc else None


@router.post("/verify")
def verify_face(payload: FaceVerifyRequest, user: dict = Depends(require_role("student"))):
    profile = _profile(user["id"])
    if not profile:
        return {"verified": False, "reason": "no_face_profile", "detail": "Register your face first."}
    if not profile.get("embeddings_enc"):
        return {"verified": False, "reason": "model_not_deployed", "detail": "Face profile has no embeddings."}

    raw = service.decode_base64(payload.frame)
    if raw is None:
        return {"verified": False, "reason": "undecodable_frame"}

    result = service.embed_frame(raw)
    if result["error"]:
        return {"verified": False, "reason": result["error"]}
    if result["faces"] == 0:
        return {"verified": False, "reason": "no_face_detected"}
    if result["faces"] > 1:
        return {"verified": False, "reason": "multiple_faces_detected"}

    stored = storage.decrypt_embeddings(profile["embeddings_enc"])
    match = service.match_against_profile(result["embeddings"][0], stored)

    if match["verified"]:
        get_db()[COLLECTION].update_one(
            {"_id": profile["_id"]},
            {"$inc": {"verified_count": 1}, "$set": {"last_verified_at": utcnow()}},
        )

    return {
        "verified": match["verified"],
        "similarity": match["similarity"],
        "threshold": match["threshold"],
        "reason": match["reason"],
    }
