"""Authentication and user profile service."""

from datetime import datetime, timezone
from typing import Any, Dict

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.core.security import create_access_token, hash_password, verify_password
from app.database.collections import get_revoked_tokens_collection, get_users_collection
from app.models.user import build_user_document, serialize_user
from app.schemas.auth import UserLoginRequest, UserProfileUpdateRequest, UserRegisterRequest


def register_user(payload: UserRegisterRequest) -> Dict[str, Any]:
    """Register a new user account and issue a JWT access token."""
    users = get_users_collection()
    email_norm = payload.email.strip().lower()

    if users.find_one({"email": email_norm}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    pw_hash = hash_password(payload.password)
    doc = build_user_document(
        name=payload.name,
        email=email_norm,
        password_hash=pw_hash,
        role=payload.role or "Business Analyst",
        company=payload.company or "",
    )
    try:
        res = users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    doc["_id"] = res.inserted_id
    user_out = serialize_user(doc)
    token = create_access_token(subject=user_out["id"], extra_claims={"email": user_out["email"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_out,
    }


def login_user(payload: UserLoginRequest) -> Dict[str, Any]:
    """Authenticate an existing user and issue a JWT access token."""
    users = get_users_collection()
    email_norm = payload.email.strip().lower()
    doc = users.find_one({"email": email_norm})

    if not doc or not verify_password(payload.password, doc.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_out = serialize_user(doc)
    token = create_access_token(subject=user_out["id"], extra_claims={"email": user_out["email"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_out,
    }


def logout_user(jti: str | None, exp: Any = None) -> None:
    """Revoke the current JWT token identifier so it cannot be reused."""
    if not jti:
        return
    revoked = get_revoked_tokens_collection()
    revoked.update_one(
        {"jti": jti},
        {
            "$set": {
                "jti": jti,
                "revoked_at": datetime.now(timezone.utc),
                "expires_at": exp,
            }
        },
        upsert=True,
    )


def update_user_profile(user_id: str, payload: UserProfileUpdateRequest) -> Dict[str, Any]:
    """Update user profile fields and UI preferences."""
    users = get_users_collection()
    oid = ObjectId(user_id)
    doc = users.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    updates: Dict[str, Any] = {"updated_at": datetime.now(timezone.utc)}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.company is not None:
        updates["company"] = payload.company.strip()
    if payload.role is not None:
        updates["role"] = payload.role.strip()
    if payload.preferences is not None:
        merged_prefs = dict(doc.get("preferences", {}))
        merged_prefs.update(payload.preferences)
        updates["preferences"] = merged_prefs

    users.update_one({"_id": oid}, {"$set": updates})
    updated = users.find_one({"_id": oid})
    return serialize_user(updated)
