"""Descriptive statistics and frequency distribution analytics."""

from typing import Any, Dict, List

import numpy as np
import pandas as pd

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_types


def _safe_float(val: Any) -> float:
    if val is None or (isinstance(val, float) and (np.isnan(val) or np.isinf(val))):
        return 0.0
    return round(float(val), 4)


def compute_descriptive_statistics(
    df: pd.DataFrame,
    column_types: Dict[str, str] | None = None,
) -> Dict[str, Any]:
    """Compute descriptive statistics for numeric columns and frequency distributions for categorical columns."""
    if df.empty:
        return {
            "row_count": 0,
            "column_count": int(len(df.columns)),
            "numeric_summary": [],
            "categorical_summary": [],
            "scatter_pairs": [],
        }

    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)

    numeric_summary: List[Dict[str, Any]] = []
    numeric_cols = [c for c, t in col_types.items() if t == "numeric" and c in coerced.columns]

    for col in numeric_cols:
        series = coerced[col].dropna()
        if series.empty:
            continue
        modes = series.mode()
        mode_val = _safe_float(modes.iloc[0]) if not modes.empty else None
        col_min = _safe_float(series.min())
        col_max = _safe_float(series.max())

        # Histogram bins for distribution view
        hist_counts, hist_edges = np.histogram(series, bins=min(10, max(3, int(np.sqrt(len(series))))))
        distribution = [
            {
                "range": f"{round(float(hist_edges[i]), 1)} - {round(float(hist_edges[i + 1]), 1)}",
                "count": int(hist_counts[i]),
            }
            for i in range(len(hist_counts))
        ]

        numeric_summary.append(
            {
                "column": col,
                "count": int(series.count()),
                "missing": int(coerced[col].isna().sum()),
                "sum": _safe_float(series.sum()),
                "mean": _safe_float(series.mean()),
                "median": _safe_float(series.median()),
                "mode": mode_val,
                "min": col_min,
                "max": col_max,
                "range": round(col_max - col_min, 4),
                "std": _safe_float(series.std(ddof=1)) if len(series) > 1 else 0.0,
                "variance": _safe_float(series.var(ddof=1)) if len(series) > 1 else 0.0,
                "percentiles": {
                    "p10": _safe_float(series.quantile(0.10)),
                    "p25": _safe_float(series.quantile(0.25)),
                    "p50": _safe_float(series.quantile(0.50)),
                    "p75": _safe_float(series.quantile(0.75)),
                    "p90": _safe_float(series.quantile(0.90)),
                },
                "distribution": distribution,
            }
        )

    categorical_summary: List[Dict[str, Any]] = []
    categorical_cols = [c for c, t in col_types.items() if t == "categorical" and c in coerced.columns]
    for col in categorical_cols:
        series = coerced[col].dropna().astype(str).str.strip()
        series = series[series != ""]
        if series.empty:
            continue
        vc = series.value_counts().head(10)
        total = int(len(series))
        mode_val = str(vc.index[0]) if not vc.empty else None
        categorical_summary.append(
            {
                "column": col,
                "unique_count": int(series.nunique()),
                "missing": int(coerced[col].isna().sum()),
                "mode": mode_val,
                "top_frequencies": [
                    {
                        "label": str(idx),
                        "count": int(cnt),
                        "percentage": round((int(cnt) / total) * 100, 2),
                    }
                    for idx, cnt in vc.items()
                ],
            }
        )

    # Scatter plot sample points for top 2 numeric columns (or up to 200 sampled rows)
    scatter_data: List[Dict[str, Any]] = []
    scatter_x = numeric_cols[0] if len(numeric_cols) >= 1 else None
    scatter_y = numeric_cols[1] if len(numeric_cols) >= 2 else None
    if scatter_x and scatter_y:
        sub = coerced[[scatter_x, scatter_y]].dropna().head(200)
        scatter_data = [
            {
                "x": _safe_float(row[scatter_x]),
                "y": _safe_float(row[scatter_y]),
                "label": f"Row {idx + 1}",
            }
            for idx, row in sub.iterrows()
        ]

    return {
        "row_count": int(len(df)),
        "column_count": int(len(df.columns)),
        "numeric_summary": numeric_summary,
        "categorical_summary": categorical_summary,
        "scatter": {
            "x_column": scatter_x,
            "y_column": scatter_y,
            "points": scatter_data,
        },
    }
