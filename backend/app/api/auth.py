from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.api.deps import get_current_user, require_role, serialize_doc, utcnow
from app.core.security import (
    create_access_token,
    create_reset_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.database.connection import get_db
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserCreate,
    UserOut,
    UserUpdate,
)

router = APIRouter(prefix="/auth", tags=["auth"])
users_router = APIRouter(prefix="/users", tags=["users"])

COLLECTION = "users"


def _user_out(user: dict) -> UserOut:
    data = serialize_doc(user)
    return UserOut(
        id=data["id"],
        name=data["name"],
        email=data["email"],
        role=data["role"],
        account_status=data.get("account_status", "active"),
    )


def _authenticate(email: str, password: str) -> dict:
    user = get_db()[COLLECTION].find_one({"email": email.lower()})
    if not user or not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if user.get("account_status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )
    return user


def _token_response(user: dict) -> TokenResponse:
    token = create_access_token(subject=str(user["_id"]), role=user["role"])
    return TokenResponse(access_token=token, user=_user_out(user))


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    # Public registration is limited to the student role.
    if payload.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only student accounts can self-register",
        )
    db = get_db()[COLLECTION]
    if db.find_one({"email": payload.email.lower()}):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": "student",
        "account_status": "active",
        "created_at": utcnow(),
    }
    try:
        result = db.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
    doc["_id"] = result.inserted_id
    return _token_response(doc)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    user = _authenticate(payload.email.lower(), payload.password)
    return _token_response(user)


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(get_current_user)):
    return _user_out(user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    db = get_db()[COLLECTION]
    user = db.find_one({"email": payload.email.lower()})
    # Always return success to avoid account enumeration.
    if user:
        token = create_reset_token(str(user["_id"]))
        db.update_one(
            {"_id": user["_id"]},
            {"$set": {"password_reset_token": token, "password_reset_expires": utcnow()}},
        )
        # TODO(Phase 2+): deliver via email. In development the token is logged.
        import logging

        logging.getLogger("ai_exam").info("Password reset token issued for user %s", user["_id"])
    return {"detail": "If the account exists, a reset link has been sent."}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    payload_data = decode_token(payload.token)
    if not payload_data or payload_data.get("type") != "password_reset":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    from bson import ObjectId

    try:
        user_id = ObjectId(payload_data["sub"])
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid reset token")

    db = get_db()[COLLECTION]
    user = db.find_one({"_id": user_id})
    if not user or user.get("password_reset_token") != payload.token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    db.update_one(
        {"_id": user_id},
        {
            "$set": {"password_hash": hash_password(payload.new_password)},
            "$unset": {"password_reset_token": "", "password_reset_expires": ""},
        },
    )
    return {"detail": "Password updated. Please log in."}


# ---------------- Admin user management ----------------


@users_router.get("", response_model=list[UserOut])
def list_users(
    skip: int = 0,
    limit: int = 50,
    role: str | None = None,
    _: dict = Depends(require_role("admin")),
):
    query: dict = {}
    if role:
        query["role"] = role
    cursor = (
        get_db()[COLLECTION]
        .find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(min(limit, 200))
    )
    return [_user_out(serialize_doc(u)) for u in cursor]


@users_router.get("/directory", response_model=list[UserOut])
def user_directory(
    role: str | None = None,
    _: dict = Depends(require_role("admin", "faculty")),
):
    """Minimal user listing for assignment pickers (faculty + admin)."""
    query: dict = {"account_status": "active"}
    if role in ("student", "faculty", "admin"):
        query["role"] = role
    cursor = get_db()[COLLECTION].find(query).sort("name", 1).limit(500)
    return [_user_out(serialize_doc(u)) for u in cursor]


@users_router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, _: dict = Depends(require_role("admin"))):
    db = get_db()[COLLECTION]
    if db.find_one({"email": payload.email.lower()}):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "account_status": "active",
        "created_at": utcnow(),
    }
    result = db.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _user_out(serialize_doc(doc))


@users_router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    payload: UserUpdate,
    _: dict = Depends(require_role("admin")),
):
    from bson import ObjectId

    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid user id")

    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

    from pymongo import ReturnDocument

    result = get_db()[COLLECTION].find_one_and_update(
        {"_id": oid}, {"$set": updates}, return_document=ReturnDocument.AFTER
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return _user_out(serialize_doc(result))
