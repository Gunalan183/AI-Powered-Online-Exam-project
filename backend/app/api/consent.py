"""Biometric / webcam monitoring consent records.

Students must grant informed consent before face enrollment and before starting
an exam attempt. Consent is versioned so policy updates can require re-consent.
"""

from typing import Any, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from pymongo import ReturnDocument

from app.api.deps import get_current_user, serialize_doc, utcnow
from app.database.connection import get_db

router = APIRouter(prefix="/consent", tags=["consent"])

COLLECTION = "consent_records"
POLICY_VERSION = "1.0"
ConsentType = Literal["webcam_biometric"]


class ConsentRequest(BaseModel):
    consent_type: ConsentType = "webcam_biometric"
    granted: bool
    policy_version: str = Field(default=POLICY_VERSION, max_length=20)


def biometric_consent_granted(user_id: str) -> bool:
    """True when the user has an active (granted, not revoked) consent record."""
    doc = get_db()[COLLECTION].find_one(
        {"user_id": user_id, "consent_type": "webcam_biometric", "granted": True}
    )
    return doc is not None


def _out(doc: dict) -> dict[str, Any]:
    d = serialize_doc(doc)
    d.pop("user_id", None)
    return d


@router.post("")
def record_consent(payload: ConsentRequest, user: dict = Depends(get_current_user)):
    """Grant or revoke consent. Re-granting updates the stored record."""
    doc = {
        "user_id": user["id"],
        "consent_type": payload.consent_type,
        "granted": payload.granted,
        "policy_version": payload.policy_version,
        "updated_at": utcnow(),
    }
    result = get_db()[COLLECTION].find_one_and_update(
        {"user_id": user["id"], "consent_type": payload.consent_type},
        {"$set": doc, "$setOnInsert": {"created_at": utcnow()}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return _out(result)


@router.get("/status")
def consent_status(user: dict = Depends(get_current_user)):
    cursor = get_db()[COLLECTION].find({"user_id": user["id"]}).sort("updated_at", -1)
    return [_out(d) for d in cursor]


@router.delete("")
def revoke_consent(user: dict = Depends(get_current_user)):
    """Revoke webcam/biometric consent (data deletion is handled separately)."""
    get_db()[COLLECTION].update_one(
        {"user_id": user["id"], "consent_type": "webcam_biometric"},
        {"$set": {"granted": False, "updated_at": utcnow()}},
    )
    return {"detail": "Consent revoked"}
