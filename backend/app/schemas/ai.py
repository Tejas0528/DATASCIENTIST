"""AI Insights, Recommendations, Forecasting, and Chatbot schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class RecommendationStatusUpdateRequest(BaseModel):
    """Update status of a recommendation."""

    status: str = Field(..., pattern="^(Pending|Applied|Dismissed)$")


class ForecastRequest(BaseModel):
    """Request payload for predictive forecasting."""

    metric: str = Field(default="revenue", min_length=1, max_length=64)
    horizon_days: int = Field(default=30, ge=1, le=365)
    method: str = Field(
        default="auto",
        pattern="^(auto|moving_average|linear_regression|exponential_smoothing|arima)$",
    )


class ChatRequest(BaseModel):
    """Request payload for conversational AI business assistant."""

    dataset_id: str
    question: str = Field(..., min_length=1, max_length=2000)
    date_range: Optional[str] = Field(default="all")
