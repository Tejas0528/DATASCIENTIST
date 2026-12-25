"""User MongoDB document helpers."""

from datetime import datetime, timezone
from typing import Any, Dict


def build_user_document(
    name: str,
    email: str,
    password_hash: str,
    role: str = "Business Analyst",
    company: str = "",
) -> Dict[str, Any]:
    """Create a MongoDB document for the USERS collection."""
    now = datetime.now(timezone.utc)
    return {
        "name": name.strip(),
        "email": email.strip().lower(),
        "password_hash": password_hash,
        "role": role,
        "company": company,
        "preferences": {
            "theme": "light",
            "currency": "USD",
            "default_date_range": "30d",
            "notifications_enabled": True,
        },
        "created_at": now,
        "updated_at": now,
    }


def serialize_user(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Convert a MongoDB user document into a safe API response dict (never exposing password_hash)."""
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "role": doc.get("role", "Business Analyst"),
        "company": doc.get("company", ""),
        "preferences": doc.get("preferences", {}),
        "created_at": doc["created_at"].isoformat() if doc.get("created_at") else None,
        "updated_at": doc["updated_at"].isoformat() if doc.get("updated_at") else None,
    }
