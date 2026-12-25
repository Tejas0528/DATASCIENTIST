"""Time-series trend, growth rate, and seasonality analytics."""

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_mapping, detect_column_types


FREQ_MAP = {
    "daily": "D",
    "weekly": "W",
    "monthly": "ME",
    "quarterly": "QE",
    "yearly": "YE",
}


def compute_trends(
    df: pd.DataFrame,
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
    granularity: str = "auto",
) -> Dict[str, Any]:
    """Compute time-series aggregations, growth rates, and seasonal patterns."""
    if df.empty:
        return {"available": False, "series": [], "granularity": granularity, "message": "Dataset is empty."}

    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)
    mapping = column_mapping or detect_column_mapping(coerced, col_types)

    date_col = mapping.get("date")
    metric_col = mapping.get("revenue") or mapping.get("sales") or mapping.get("quantity")
    if not metric_col:
        num_cols = [c for c, t in col_types.items() if t == "numeric"]
        metric_col = num_cols[0] if num_cols else None

    if not date_col or date_col not in coerced.columns or not metric_col or metric_col not in coerced.columns:
        return {
            "available": False,
            "series": [],
            "granularity": granularity,
            "message": "Time-series trends require both a valid date column and a numeric metric column.",
        }

    ts_df = coerced[[date_col, metric_col]].dropna().sort_values(date_col)
    if ts_df.empty:
        return {
            "available": False,
            "series": [],
            "granularity": granularity,
            "message": "No valid timestamped metric observations found.",
        }

    span_days = max(1, (ts_df[date_col].max() - ts_df[date_col].min()).days)
    resolved_granularity = granularity
    if granularity == "auto":
        if span_days <= 45:
            resolved_granularity = "daily"
        elif span_days <= 180:
            resolved_granularity = "weekly"
        elif span_days <= 730:
            resolved_granularity = "monthly"
        else:
            resolved_granularity = "quarterly"

    pandas_freq = FREQ_MAP.get(resolved_granularity, "ME")
    grouped = (
        ts_df.set_index(date_col)[metric_col]
        .resample(pandas_freq)
        .agg(["sum", "mean", "count"])
        .reset_index()
    )
    grouped = grouped[grouped["count"] > 0].reset_index(drop=True)

    series: List[Dict[str, Any]] = []
    values = grouped["sum"].tolist()
    for i, row in grouped.iterrows():
        dt = row[date_col]
        if resolved_granularity == "daily":
            label = dt.strftime("%Y-%m-%d")
        elif resolved_granularity == "weekly":
            label = dt.strftime("%Y-%m-%d")
        elif resolved_granularity == "monthly":
            label = dt.strftime("%Y-%m")
        elif resolved_granularity == "quarterly":
            label = f"{dt.year}-Q{(dt.month - 1) // 3 + 1}"
        else:
            label = dt.strftime("%Y")

        prev_val = values[i - 1] if i > 0 else None
        pct_change = (
            round(((row["sum"] - prev_val) / abs(prev_val)) * 100, 2)
            if prev_val is not None and prev_val != 0
            else 0.0
        )
        ma_window = values[max(0, i - 2) : i + 1]
        moving_avg = round(float(np.mean(ma_window)), 2)

        series.append(
            {
                "period": label,
                "value": round(float(row["sum"]), 2),
                "average": round(float(row["mean"]), 2),
                "records": int(row["count"]),
                "growth_rate": pct_change,
                "moving_average": moving_avg,
            }
        )

    # Overall trend direction via linear slope
    overall_growth = 0.0
    if len(values) >= 2 and values[0] != 0:
        overall_growth = round(((values[-1] - values[0]) / abs(values[0])) * 100, 2)

    direction = "flat"
    if len(values) >= 3:
        x = np.arange(len(values))
        slope = float(np.polyfit(x, values, 1)[0])
        direction = "upward" if slope > 0 else "downward" if slope < 0 else "flat"
    elif len(values) == 2:
        direction = "upward" if values[1] > values[0] else "downward" if values[1] < values[0] else "flat"

    # Seasonality by day of week and month of year
    day_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    ts_df["dow"] = ts_df[date_col].dt.day_name()
    dow_agg = ts_df.groupby("dow")[metric_col].agg(["sum", "mean", "count"]).reindex(day_order).dropna()
    day_of_week_pattern = [
        {
            "day": str(idx),
            "total": round(float(r["sum"]), 2),
            "average": round(float(r["mean"]), 2),
            "orders": int(r["count"]),
        }
        for idx, r in dow_agg.iterrows()
    ]

    monthly_seasonality: List[Dict[str, Any]] = []
    if span_days >= 120:
        ts_df["month_num"] = ts_df[date_col].dt.month
        ts_df["month_name"] = ts_df[date_col].dt.strftime("%b")
        m_agg = (
            ts_df.groupby(["month_num", "month_name"])[metric_col]
            .agg(["sum", "mean", "count"])
            .reset_index()
            .sort_values("month_num")
        )
        monthly_seasonality = [
            {
                "month": str(r["month_name"]),
                "total": round(float(r["sum"]), 2),
                "average": round(float(r["mean"]), 2),
                "orders": int(r["count"]),
            }
            for _, r in m_agg.iterrows()
        ]

    return {
        "available": True,
        "date_column": date_col,
        "metric_column": metric_col,
        "granularity": resolved_granularity,
        "span_days": span_days,
        "overall_growth_pct": overall_growth,
        "direction": direction,
        "series": series,
        "day_of_week_pattern": day_of_week_pattern,
        "monthly_seasonality": monthly_seasonality,
    }
