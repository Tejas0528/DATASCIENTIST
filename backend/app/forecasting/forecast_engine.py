"""Predictive forecasting engine supporting Moving Average, Linear Regression, Exponential Smoothing, and ARIMA."""

from typing import Any, Dict, List, Optional
import warnings

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from statsmodels.tsa.holtwinters import Holt
from statsmodels.tsa.arima.model import ARIMA

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_mapping, detect_column_types
from app.forecasting.evaluation import evaluate_predictions
from app.forecasting.model_selection import select_forecast_method


def _resolve_target_series(
    df: pd.DataFrame,
    metric: str,
    col_types: Dict[str, str],
    mapping: Dict[str, Optional[str]],
) -> tuple[Optional[str], Optional[pd.Series], str]:
    """Aggregate the requested metric chronologically by day."""
    date_col = mapping.get("date")
    if not date_col or date_col not in df.columns:
        return None, None, "A valid date column is required for time-series forecasting."

    metric_lower = metric.lower().strip()
    metric_col = None
    agg_mode = "sum"

    if metric_lower in ("orders", "order_count"):
        order_col = mapping.get("order_id")
        if order_col and order_col in df.columns:
            metric_col = order_col
            agg_mode = "nunique"
        else:
            metric_col = date_col
            agg_mode = "count"
    elif metric_lower in ("customers", "customer_growth"):
        cust_col = mapping.get("customer_id")
        if cust_col and cust_col in df.columns:
            metric_col = cust_col
            agg_mode = "nunique"
        else:
            return None, None, "No customer identifier column was detected in this dataset."
    elif metric_lower in mapping and mapping[metric_lower]:
        metric_col = mapping[metric_lower]
    elif metric in df.columns and col_types.get(metric) == "numeric":
        metric_col = metric
    else:
        metric_col = mapping.get("revenue") or mapping.get("sales") or mapping.get("quantity")
        if not metric_col:
            num_cols = [c for c, t in col_types.items() if t == "numeric"]
            metric_col = num_cols[0] if num_cols else None

    if not metric_col or metric_col not in df.columns:
        return None, None, f"Could not resolve a numeric or countable column for '{metric}'."

    valid = df[[date_col] + ([] if metric_col == date_col else [metric_col])].dropna(subset=[date_col]).copy()
    if valid.empty:
        return None, None, "Dataset contains no valid dates for forecasting."

    valid["_day"] = valid[date_col].dt.floor("D")
    if agg_mode == "nunique":
        daily = valid.groupby("_day")[metric_col].nunique().sort_index()
    elif agg_mode == "count":
        daily = valid.groupby("_day")[date_col].count().sort_index()
    else:
        daily = valid.groupby("_day")[metric_col].sum().sort_index()

    # If sparse daily data has few days but spans months, resample to weekly or daily continuous if dense
    if len(daily) >= 3:
        span = (daily.index.max() - daily.index.min()).days
        if span > 180 and len(daily) > 40:
            # Weekly aggregation gives smoother signal for long multi-month spans
            freq = "W"
            agg_series = daily.resample("W").sum()
            agg_series = agg_series[agg_series > 0] if (agg_series > 0).sum() >= 6 else agg_series
            return freq, agg_series, ""
    return "D", daily, ""


def _fit_and_predict(values: np.ndarray, steps: int, method: str) -> tuple[np.ndarray, np.ndarray, np.ndarray, float]:
    """Fit chosen time-series model and return (forecast, lower_bound, upper_bound, residual_std)."""
    n = len(values)
    x_hist = np.arange(n).reshape(-1, 1)
    x_fut = np.arange(n, n + steps).reshape(-1, 1)

    if method == "moving_average":
        window = min(5, max(2, n // 2))
        ma_val = float(np.mean(values[-window:]))
        # Slight dampened drift if enough points
        drift = float((values[-1] - values[0]) / max(1, n - 1)) * 0.25 if n >= 3 else 0.0
        preds = np.array([max(0.0, ma_val + drift * (i + 1)) for i in range(steps)])
        resid_std = float(np.std(values[-window:], ddof=1)) if window > 1 else max(1.0, abs(ma_val) * 0.1)

    elif method == "linear_regression":
        model = LinearRegression()
        model.fit(x_hist, values)
        fitted = model.predict(x_hist)
        preds = np.maximum(0.0, model.predict(x_fut))
        resid_std = float(np.std(values - fitted, ddof=1)) if n > 2 else max(1.0, float(np.std(values)))

    elif method == "exponential_smoothing":
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                fit = Holt(values, initialization_method="estimated").fit(optimized=True)
                fitted = fit.fittedvalues
                preds = np.maximum(0.0, fit.forecast(steps))
                resid_std = float(np.std(values - fitted, ddof=1)) if n > 2 else float(np.std(values))
        except Exception:
            return _fit_and_predict(values, steps, "linear_regression")

    elif method == "arima":
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                fit = ARIMA(values, order=(1, 1, 1)).fit()
                preds = np.maximum(0.0, np.asarray(fit.forecast(steps=steps)))
                fitted = np.asarray(fit.fittedvalues)
                resid_std = float(np.std(values[1:] - fitted[1:], ddof=1)) if n > 3 else float(np.std(values))
        except Exception:
            return _fit_and_predict(values, steps, "exponential_smoothing")
    else:
        return _fit_and_predict(values, steps, "linear_regression")

    if np.isnan(resid_std) or resid_std <= 0:
        resid_std = max(1.0, float(np.mean(values)) * 0.08)

    # Expanding uncertainty interval: 1.96 * sigma * sqrt(step)
    horizon_scale = np.sqrt(np.arange(1, steps + 1))
    margin = 1.645 * resid_std * horizon_scale * 0.5
    lower = np.maximum(0.0, preds - margin)
    upper = preds + margin
    return preds, lower, upper, resid_std


def run_forecast(
    df: pd.DataFrame,
    metric: str = "revenue",
    horizon_days: int = 30,
    method: str = "auto",
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
) -> Dict[str, Any]:
    """Execute full forecasting workflow including sufficiency check, holdout evaluation, and future predictions."""
    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)
    mapping = column_mapping or detect_column_mapping(coerced, col_types)

    freq, series, err_msg = _resolve_target_series(coerced, metric, col_types, mapping)
    if series is None:
        return {
            "feasible": False,
            "metric": metric,
            "reason": err_msg,
            "historical": [],
            "forecast": [],
        }

    if len(series) < 5:
        return {
            "feasible": False,
            "metric": metric,
            "observations": int(len(series)),
            "reason": (
                f"Insufficient historical time periods ({len(series)} observed). "
                "At least 5 distinct chronological observations are required to generate a statistically grounded forecast."
            ),
            "historical": [
                {"date": idx.strftime("%Y-%m-%d"), "actual": round(float(val), 2)}
                for idx, val in series.items()
            ],
            "forecast": [],
        }

    chosen_method, rationale = select_forecast_method(len(series), method)
    steps = max(1, (horizon_days // 7) if freq == "W" else horizon_days)
    if freq == "W" and steps < 2:
        steps = 2

    values = series.values.astype(float)

    # Backtest / holdout evaluation on last 20% (min 2 points) when enough data exists
    evaluation = {"mae": None, "rmse": None, "mape": None, "holdout_points": 0}
    if len(values) >= 8:
        holdout_n = max(2, int(len(values) * 0.2))
        train_vals = values[:-holdout_n]
        test_vals = values[-holdout_n:]
        bt_preds, _, _, _ = _fit_and_predict(train_vals, holdout_n, chosen_method)
        metrics_eval = evaluate_predictions(test_vals, bt_preds)
        evaluation = {**metrics_eval, "holdout_points": holdout_n}

    preds, lower, upper, _ = _fit_and_predict(values, steps, chosen_method)

    last_dt = series.index.max()
    step_delta = pd.Timedelta(days=7 if freq == "W" else 1)

    historical_out: List[Dict[str, Any]] = [
        {
            "date": idx.strftime("%Y-%m-%d"),
            "actual": round(float(val), 2),
            "predicted": None,
            "lower_bound": None,
            "upper_bound": None,
        }
        for idx, val in series.tail(90).items()
    ]

    forecast_out: List[Dict[str, Any]] = []
    for i in range(steps):
        fut_dt = last_dt + step_delta * (i + 1)
        forecast_out.append(
            {
                "date": fut_dt.strftime("%Y-%m-%d"),
                "actual": None,
                "predicted": round(float(preds[i]), 2),
                "lower_bound": round(float(lower[i]), 2),
                "upper_bound": round(float(upper[i]), 2),
            }
        )

    total_predicted = round(float(np.sum(preds)), 2)
    avg_predicted = round(float(np.mean(preds)), 2)
    recent_avg = round(float(np.mean(values[-min(len(values), steps):])), 2)
    expected_change_pct = (
        round(((avg_predicted - recent_avg) / abs(recent_avg)) * 100, 2)
        if recent_avg != 0
        else 0.0
    )

    explanation = (
        f"Using {chosen_method.replace('_', ' ').title()} on {len(series)} historical "
        f"{'weekly' if freq == 'W' else 'daily'} observations, projected {metric} averages "
        f"{avg_predicted:,.2f} per period over the next {horizon_days} days "
        f"({expected_change_pct:+.1f}% compared with the recent baseline of {recent_avg:,.2f})."
    )

    return {
        "feasible": True,
        "metric": metric,
        "frequency": "weekly" if freq == "W" else "daily",
        "horizon_days": horizon_days,
        "observations": int(len(series)),
        "method": chosen_method,
        "method_rationale": rationale,
        "evaluation": evaluation,
        "summary": {
            "projected_total": total_predicted,
            "projected_period_average": avg_predicted,
            "recent_period_average": recent_avg,
            "expected_change_pct": expected_change_pct,
        },
        "explanation": explanation,
        "historical": historical_out,
        "forecast": forecast_out,
        "combined_series": historical_out + forecast_out,
    }
