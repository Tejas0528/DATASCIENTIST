"""AI Recommendations endpoints."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.schemas.ai import RecommendationStatusUpdateRequest
from app.services.ai_service import get_or_generate_recommendations, update_recommendation_status
from app.utils.response import success_response

router = APIRouter(prefix="/ai/recommendations", tags=["AI Recommendations"])


@router.get("/{dataset_id}")
def get_recommendations(
    dataset_id: str,
    refresh: bool = Query(default=False),
    current_user: dict = Depends(get_current_user),
):
    """Retrieve or generate actionable AI recommendations for the selected dataset."""
    recommendations = get_or_generate_recommendations(current_user["id"], dataset_id, refresh=refresh)
    return success_response(data=recommendations, message="AI recommendations retrieved.")


@router.patch("/{recommendation_id}")
def patch_recommendation_status(
    recommendation_id: str,
    payload: RecommendationStatusUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update a recommendation's status (Pending, Applied, or Dismissed)."""
    updated = update_recommendation_status(current_user["id"], recommendation_id, payload.status)
    return success_response(data=updated, message="Recommendation status updated.")
