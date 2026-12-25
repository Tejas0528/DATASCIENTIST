"""Forecasting model selection based on series length and statistical properties."""

from typing import Tuple


def select_forecast_method(n_observations: int, requested_method: str = "auto") -> Tuple[str, str]:
    """
    Select an appropriate forecasting method based on observation count.
    Returns (method_key, rationale).
    """
    if requested_method != "auto":
        rationales = {
            "moving_average": "User-selected Moving Average smoothing model.",
            "linear_regression": "User-selected Linear Trend Regression model.",
            "exponential_smoothing": "User-selected Holt-Winters Exponential Smoothing model.",
            "arima": "User-selected ARIMA time-series model.",
        }
        return requested_method, rationales.get(requested_method, "User-selected forecasting model.")

    if n_observations < 8:
        return (
            "moving_average",
            f"Selected Moving Average because the series has {n_observations} aggregated observations (compact horizon).",
        )
    if n_observations < 18:
        return (
            "linear_regression",
            f"Selected Linear Trend Regression for {n_observations} observations to capture directional slope reliably.",
        )
    if n_observations < 35:
        return (
            "exponential_smoothing",
            f"Selected Holt's Exponential Smoothing for {n_observations} observations to adapt to level and trend shifts.",
        )
    return (
        "arima",
        f"Selected ARIMA(1,1,1) for {n_observations} observations to model autoregressive dynamics and trend.",
    )
