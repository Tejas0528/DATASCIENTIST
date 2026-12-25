"""Predictive Forecasting endpoints."""

from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.schemas.ai import ForecastRequest
from app.services.ai_service import generate_dataset_forecast
from app.utils.response import success_response

router = APIRouter(prefix="/ai/forecast", tags=["Forecasting"])


@router.post("/{dataset_id}")
def forecast_dataset(
    dataset_id: str,
    payload: ForecastRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generate predictive time-series forecasts for a dataset metric."""
    result = generate_dataset_forecast(
        user_id=current_user["id"],
        dataset_id=dataset_id,
        metric=payload.metric,
        horizon_days=payload.horizon_days,
        method=payload.method,
    )
    return success_response(data=result, message="Forecast computation completed.")
