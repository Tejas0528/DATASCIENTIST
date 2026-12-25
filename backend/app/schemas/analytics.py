"""Analytics query and response schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class AnalyticsFilterParams(BaseModel):
    """Date range and granularity filters for analytics queries."""

    date_range: str = Field(default="all", pattern="^(7d|30d|90d|12m|all|custom)$")
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    granularity: str = Field(default="auto", pattern="^(auto|daily|weekly|monthly|quarterly|yearly)$")


class ReportGenerateRequest(BaseModel):
    """Request payload for report generation."""

    dataset_id: str
    report_type: str = Field(
        default="business_performance",
        pattern="^(business_performance|sales|revenue|product_analysis|customer_analysis|ai_insights|forecast)$",
    )
    format: str = Field(default="pdf", pattern="^(pdf|csv|xlsx)$")
    horizon_days: int = Field(default=30, ge=7, le=365)
