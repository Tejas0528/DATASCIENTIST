"""Recommendation MongoDB document helpers."""

from datetime import datetime, timezone
from typing import Any, Dict


def build_recommendation_document(
    user_id: str,
    dataset_id: str,
    title: str,
    description: str,
    category: str,
    priority: str,
    expected_impact: str,
    evidence: str,
    suggested_action: str,
    status: str = "Pending",
) -> Dict[str, Any]:
    """Create a MongoDB document for the RECOMMENDATIONS collection."""
    return {
        "user_id": user_id,
        "dataset_id": dataset_id,
        "title": title,
        "description": description,
        "category": category,
        "priority": priority,
        "impact": expected_impact,
        "evidence": evidence,
        "suggested_action": suggested_action,
        "status": status,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }


def serialize_recommendation(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Serialize a recommendation document for API responses."""
    return {
        "id": str(doc["_id"]),
        "dataset_id": doc["dataset_id"],
        "title": doc["title"],
        "description": doc["description"],
        "category": doc["category"],
        "priority": doc["priority"],
        "expected_impact": doc.get("impact", ""),
        "evidence": doc.get("evidence", ""),
        "suggested_action": doc.get("suggested_action", ""),
        "status": doc.get("status", "Pending"),
        "created_at": doc["created_at"].isoformat() if doc.get("created_at") else None,
        "updated_at": doc["updated_at"].isoformat() if doc.get("updated_at") else None,
    }
