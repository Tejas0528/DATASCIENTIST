"""Anomaly and unusual pattern detection using IQR and Z-score methods."""

from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_mapping, detect_column_types


def detect_anomalies(
    df: pd.DataFrame,
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
) -> Dict[str, Any]:
    """Detect statistical outliers and time-series spikes/drops without inventing findings."""
    if df.empty:
        return {"total_anomalies": 0, "metric_outliers": [], "time_series_anomalies": [], "low_stock_items": []}

    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)
    mapping = column_mapping or detect_column_mapping(coerced, col_types)

    metric_outliers: List[Dict[str, Any]] = []
    numeric_cols = [c for c, t in col_types.items() if t == "numeric" and c in coerced.columns]

    for col in numeric_cols[:8]:
        series = coerced[col].dropna()
        if len(series) < 6:
            continue
        q1, q3 = float(series.quantile(0.25)), float(series.quantile(0.75))
        iqr = q3 - q1
        if iqr <= 0:
            continue
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        outlier_mask = (series < lower) | (series > upper)
        count = int(outlier_mask.sum())
        if count > 0:
            metric_outliers.append(
                {
                    "column": col,
                    "outlier_count": count,
                    "percentage": round((count / len(series)) * 100, 2),
                    "lower_bound": round(lower, 2),
                    "upper_bound": round(upper, 2),
                    "max_observed": round(float(series.max()), 2),
                    "min_observed": round(float(series.min()), 2),
                }
            )

    time_series_anomalies: List[Dict[str, Any]] = []
    date_col = mapping.get("date")
    metric_col = mapping.get("revenue") or mapping.get("sales") or (numeric_cols[0] if numeric_cols else None)

    if date_col and metric_col and date_col in coerced.columns and metric_col in coerced.columns:
        ts = coerced[[date_col, metric_col]].dropna()
        if not ts.empty:
            daily = ts.groupby(ts[date_col].dt.strftime("%Y-%m-%d"))[metric_col].sum().sort_index()
            if len(daily) >= 7:
                mean_val = float(daily.mean())
                std_val = float(daily.std(ddof=1))
                if std_val > 0:
                    z_scores = (daily - mean_val) / std_val
                    anomalous = daily[z_scores.abs() >= 2.0]
                    for dt_str, val in anomalous.items():
                        z = float(z_scores.loc[dt_str])
                        time_series_anomalies.append(
                            {
                                "date": str(dt_str),
                                "metric": metric_col,
                                "value": round(float(val), 2),
                                "expected_mean": round(mean_val, 2),
                                "z_score": round(z, 2),
                                "kind": "spike" if z > 0 else "drop",
                            }
                        )

    # Inventory shortage check if inventory column exists
    low_stock_items: List[Dict[str, Any]] = []
    inv_col = mapping.get("inventory")
    prod_col = mapping.get("product")
    if inv_col and inv_col in coerced.columns:
        inv_series = coerced[inv_col].dropna()
        if not inv_series.empty:
            threshold = max(10.0, float(inv_series.quantile(0.15)))
            low_df = coerced[coerced[inv_col] <= threshold]
            if prod_col and prod_col in low_df.columns:
                grouped = low_df.groupby(prod_col)[inv_col].min().sort_values().head(5)
                low_stock_items = [
                    {"product": str(p), "stock_level": round(float(v), 2), "threshold": round(threshold, 2)}
                    for p, v in grouped.items()
                ]
            elif not low_df.empty:
                low_stock_items = [
                    {"product": f"Record #{idx}", "stock_level": round(float(r[inv_col]), 2), "threshold": round(threshold, 2)}
                    for idx, r in low_df.head(5).iterrows()
                ]

    total = sum(m["outlier_count"] for m in metric_outliers) + len(time_series_anomalies)
    return {
        "total_anomalies": total,
        "metric_outliers": metric_outliers,
        "time_series_anomalies": time_series_anomalies[:12],
        "low_stock_items": low_stock_items,
    }
