"""Insight MongoDB document helpers."""

from datetime import datetime, timezone
from typing import Any, Dict


def build_insight_document(
    user_id: str,
    dataset_id: str,
    title: str,
    description: str,
    insight_type: str,
    priority: str,
    evidence: str,
    related_metric: str,
) -> Dict[str, Any]:
    """Create a MongoDB document for the INSIGHTS collection."""
    return {
        "user_id": user_id,
        "dataset_id": dataset_id,
        "title": title,
        "description": description,
        "type": insight_type,
        "priority": priority,
        "evidence": evidence,
        "related_metric": related_metric,
        "created_at": datetime.now(timezone.utc),
    }


def serialize_insight(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Serialize an insight document for API responses."""
    return {
        "id": str(doc["_id"]),
        "dataset_id": doc["dataset_id"],
        "title": doc["title"],
        "description": doc["description"],
        "type": doc["type"],
        "priority": doc["priority"],
        "evidence": doc["evidence"],
        "related_metric": doc.get("related_metric", "General"),
        "timestamp": doc["created_at"].isoformat() if doc.get("created_at") else None,
    }
