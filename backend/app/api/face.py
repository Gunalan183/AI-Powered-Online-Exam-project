"""Face profile registration/verification records.

NOTE: actual embedding generation and similarity matching are implemented in
Phase 5 (deep-learning face recognition). These endpoints manage the profile
records and expose an honest verification status until the model is deployed.
"""

from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import FaceProfileOut

router = APIRouter(prefix="/face", tags=["face"])

COLLECTION = "face_profiles"


class FaceRegisterRequest(BaseModel):
    # In Phase 5 this will carry captured frame metadata / embedding payloads.
    sample_count: int = Field(default=1, ge=1, le=50)
    device_info: str | None = None


class FaceVerifyRequest(BaseModel):
    frame_reference: str | None = None


def _out(doc: dict) -> FaceProfileOut:
    return FaceProfileOut(**{k: serialize_doc(doc).get(k) for k in FaceProfileOut.model_fields})


@router.post("/register", response_model=FaceProfileOut, status_code=status.HTTP_201_CREATED)
def register_face(payload: FaceRegisterRequest, user: dict = Depends(require_role("student"))):
    db = get_db()[COLLECTION]
    existing = db.find_one({"student_id": user["id"]})
    if existing:
        raise HTTPException(status_code=409, detail="Face profile already registered")
    doc = {
        "student_id": user["id"],
        "embedding_count": 0,  # embeddings arrive in Phase 5
        "embedding_model": None,
        "sample_count": payload.sample_count,
        "device_info": payload.device_info,
        "created_at": utcnow(),
        "verified_count": 0,
        "last_verified_at": None,
    }
    result = db.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _out(doc)


@router.get("/status", response_model=FaceProfileOut | None)
def face_status(user: dict = Depends(require_role("student"))):
    doc = get_db()[COLLECTION].find_one({"student_id": user["id"]})
    return _out(doc) if doc else None


@router.post("/verify")
def verify_face(payload: FaceVerifyRequest, user: dict = Depends(require_role("student"))):
    profile = get_db()[COLLECTION].find_one({"student_id": user["id"]})
    if not profile:
        return {"verified": False, "reason": "no_face_profile", "detail": "Register your face first."}
    if profile.get("embedding_model") is None:
        return {
            "verified": False,
            "reason": "model_not_deployed",
            "detail": "Face recognition model ships in Phase 5.",
        }
    # Phase 5 will perform real embedding comparison here.
    return {"verified": False, "reason": "verification_not_implemented"}
