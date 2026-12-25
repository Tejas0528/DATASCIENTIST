"""Standardized API response helpers."""

from typing import Any, Dict, Optional


def success_response(data: Any = None, message: str = "Success", meta: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Build a uniform success payload."""
    payload: Dict[str, Any] = {
        "success": True,
        "message": message,
        "data": data,
    }
    if meta is not None:
        payload["meta"] = meta
    return payload
