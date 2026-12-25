"""Business analytics endpoints: overview, descriptive statistics, trends, correlations, and quality."""

from typing import Optional
from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.analytics_service import (
    get_correlations_analytics,
    get_overview_analytics,
    get_quality_analytics,
    get_statistics_analytics,
    get_trends_analytics,
)
from app.utils.response import success_response

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/{dataset_id}/overview")
def overview(
    dataset_id: str,
    date_range: str = Query(default="all", pattern="^(7d|30d|90d|12m|all|custom)$"),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    """Return dynamic KPIs and dashboard chart series for the selected dataset and timeframe."""
    data = get_overview_analytics(
        user_id=current_user["id"],
        dataset_id=dataset_id,
        date_range=date_range,
        start_date=start_date,
        end_date=end_date,
    )
    return success_response(data=data, message="Business overview computed.")


@router.get("/{dataset_id}/statistics")
def statistics(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Return descriptive statistics and frequency distributions."""
    data = get_statistics_analytics(current_user["id"], dataset_id)
    return success_response(data=data, message="Descriptive statistics computed.")


@router.get("/{dataset_id}/trends")
def trends(
    dataset_id: str,
    granularity: str = Query(default="auto", pattern="^(auto|daily|weekly|monthly|quarterly|yearly)$"),
    current_user: dict = Depends(get_current_user),
):
    """Return time-series trends, growth rates, and seasonality patterns."""
    data = get_trends_analytics(current_user["id"], dataset_id, granularity=granularity)
    return success_response(data=data, message="Trend analytics computed.")


@router.get("/{dataset_id}/correlations")
def correlations(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Return correlation matrix and top variable relationships."""
    data = get_correlations_analytics(current_user["id"], dataset_id)
    return success_response(data=data, message="Correlation analytics computed.")


@router.get("/{dataset_id}/quality")
def quality(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Return data quality diagnostics and statistical anomaly report."""
    data = get_quality_analytics(current_user["id"], dataset_id)
    return success_response(data=data, message="Data quality and anomaly diagnostics computed.")
