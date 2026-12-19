"""In-app notifications."""

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import ReturnDocument

from app.api.deps import get_current_user, serialize_doc, utcnow
from app.database.connection import get_db
from app.schemas.exam import NotificationOut

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _out(doc: dict) -> NotificationOut:
    return NotificationOut(**{k: serialize_doc(doc).get(k) for k in NotificationOut.model_fields})


@router.get("/mine", response_model=list[NotificationOut])
def my_notifications(user: dict = Depends(get_current_user)):
    cursor = (
        get_db()["notifications"]
        .find({"user_id": user["id"]})
        .sort("created_at", -1)
        .limit(100)
    )
    return [_out(n) for n in cursor]


@router.post("/{notification_id}/read", response_model=NotificationOut)
def mark_read(notification_id: str, user: dict = Depends(get_current_user)):
    from bson import ObjectId

    try:
        oid = ObjectId(notification_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid notification id")
    doc = get_db()["notifications"].find_one_and_update(
        {"_id": oid, "user_id": user["id"]},
        {"$set": {"read": True}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Notification not found")
    return _out(doc)


@router.post("/read-all", status_code=status.HTTP_200_OK)
def mark_all_read(user: dict = Depends(get_current_user)):
    result = get_db()["notifications"].update_many(
        {"user_id": user["id"], "read": False}, {"$set": {"read": True}}
    )
    return {"marked": result.modified_count}
