"""Correlation and bivariate relationship analytics."""

from typing import Any, Dict, List

import numpy as np
import pandas as pd

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_types


def compute_correlations(
    df: pd.DataFrame,
    column_types: Dict[str, str] | None = None,
) -> Dict[str, Any]:
    """Compute Pearson correlation matrix and top variable relationships."""
    if df.empty:
        return {"columns": [], "matrix": [], "strong_relationships": [], "scatter_points": []}

    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)
    numeric_cols = [c for c, t in col_types.items() if t == "numeric" and c in coerced.columns]

    if len(numeric_cols) < 2:
        return {
            "columns": numeric_cols,
            "matrix": [],
            "strong_relationships": [],
            "scatter_points": [],
            "message": "At least two numeric columns are required for correlation analysis.",
        }

    num_df = coerced[numeric_cols].dropna(how="all")
    # Drop constant columns to prevent NaN correlations
    varying_cols = [c for c in numeric_cols if num_df[c].nunique(dropna=True) > 1]
    if len(varying_cols) < 2:
        return {
            "columns": varying_cols,
            "matrix": [],
            "strong_relationships": [],
            "scatter_points": [],
            "message": "Numeric columns lack variance for correlation calculation.",
        }

    corr = num_df[varying_cols].corr(method="pearson").fillna(0.0)
    matrix: List[Dict[str, Any]] = []
    for row_col in varying_cols:
        row_entry: Dict[str, Any] = {"variable": row_col}
        for col_col in varying_cols:
            row_entry[col_col] = round(float(corr.loc[row_col, col_col]), 4)
        matrix.append(row_entry)

    pairs: List[Dict[str, Any]] = []
    for i in range(len(varying_cols)):
        for j in range(i + 1, len(varying_cols)):
            c1, c2 = varying_cols[i], varying_cols[j]
            val = float(corr.loc[c1, c2])
            if np.isnan(val):
                continue
            strength = (
                "Strong" if abs(val) >= 0.7 else "Moderate" if abs(val) >= 0.4 else "Weak"
            )
            direction = "Positive" if val >= 0 else "Negative"
            pairs.append(
                {
                    "feature_a": c1,
                    "feature_b": c2,
                    "correlation": round(val, 4),
                    "abs_correlation": round(abs(val), 4),
                    "strength": strength,
                    "direction": direction,
                }
            )

    pairs.sort(key=lambda x: x["abs_correlation"], reverse=True)

    # Provide scatter data for the strongest pair
    scatter_points: List[Dict[str, Any]] = []
    top_pair = pairs[0] if pairs else None
    if top_pair:
        sub = num_df[[top_pair["feature_a"], top_pair["feature_b"]]].dropna().head(250)
        scatter_points = [
            {
                "x": round(float(r[top_pair["feature_a"]]), 4),
                "y": round(float(r[top_pair["feature_b"]]), 4),
            }
            for _, r in sub.iterrows()
        ]

    return {
        "columns": varying_cols,
        "matrix": matrix,
        "strong_relationships": pairs[:10],
        "top_pair": top_pair,
        "scatter_points": scatter_points,
    }
