"""AI Insights endpoints."""

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.ai_service import get_or_generate_insights
from app.utils.response import success_response

router = APIRouter(prefix="/ai/insights", tags=["AI Insights"])


@router.get("/{dataset_id}")
def get_insights(
    dataset_id: str,
    refresh: bool = Query(default=False),
    current_user: dict = Depends(get_current_user),
):
    """Retrieve or generate AI-powered business insights for the selected dataset."""
    insights = get_or_generate_insights(current_user["id"], dataset_id, refresh=refresh)
    return success_response(data=insights, message="AI insights generated.")
