"""Dataset MongoDB document helpers."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def build_dataset_document(
    user_id: str,
    name: str,
    filename: str,
    original_filename: str,
    file_type: str,
    file_size_bytes: int,
    columns: List[str],
    column_types: Dict[str, str],
    column_mapping: Dict[str, Optional[str]],
    row_count: int,
    storage_location: str,
    cleaned_storage_location: Optional[str] = None,
    quality_summary: Optional[Dict[str, Any]] = None,
    is_demo: bool = False,
) -> Dict[str, Any]:
    """Create a MongoDB document for the DATASETS collection."""
    now = datetime.now(timezone.utc)
    return {
        "user_id": user_id,
        "name": name,
        "filename": filename,
        "original_filename": original_filename,
        "file_type": file_type,
        "file_size_bytes": file_size_bytes,
        "columns": columns,
        "column_types": column_types,
        "column_mapping": column_mapping,
        "row_count": row_count,
        "upload_date": now,
        "updated_at": now,
        "processing_status": "ready",
        "storage_location": storage_location,
        "cleaned_storage_location": cleaned_storage_location,
        "is_cleaned": bool(cleaned_storage_location),
        "quality_summary": quality_summary or {},
        "is_demo": is_demo,
    }


def serialize_dataset(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Convert a MongoDB dataset document into a safe public dict (hiding absolute disk paths)."""
    return {
        "id": str(doc["_id"]),
        "user_id": doc["user_id"],
        "name": doc.get("name") or doc.get("original_filename"),
        "filename": doc["filename"],
        "original_filename": doc["original_filename"],
        "file_type": doc["file_type"],
        "file_size_bytes": doc.get("file_size_bytes", 0),
        "columns": doc.get("columns", []),
        "column_types": doc.get("column_types", {}),
        "column_mapping": doc.get("column_mapping", {}),
        "row_count": doc.get("row_count", 0),
        "upload_date": doc["upload_date"].isoformat() if doc.get("upload_date") else None,
        "updated_at": doc["updated_at"].isoformat() if doc.get("updated_at") else None,
        "processing_status": doc.get("processing_status", "ready"),
        "is_cleaned": doc.get("is_cleaned", False),
        "quality_summary": doc.get("quality_summary", {}),
        "is_demo": doc.get("is_demo", False),
    }
