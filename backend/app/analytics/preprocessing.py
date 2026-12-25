"""Data reading, profiling, column detection, and user-approved preprocessing engine."""

from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Tuple
import warnings

import numpy as np
import pandas as pd


COMMON_DATE_PATTERNS = re.compile(
    r"^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\w{3,9}\s+\d{1,2},?\s+\d{4})"
)


def read_dataframe(file_path: str, file_type: Optional[str] = None) -> pd.DataFrame:
    """Load a CSV, XLSX, or XLS file into a Pandas DataFrame safely."""
    path = Path(file_path)
    ext = (file_type or path.suffix.lstrip(".")).lower()

    if ext == "csv":
        last_err = None
        for encoding in ("utf-8-sig", "utf-8", "latin-1"):
            try:
                df = pd.read_csv(path, encoding=encoding)
                df.columns = [str(c).strip() for c in df.columns]
                return df
            except Exception as exc:
                last_err = exc
        raise ValueError(f"Unable to parse CSV file: {last_err}")

    if ext in ("xlsx", "xls"):
        engine = "openpyxl" if ext == "xlsx" else "xlrd"
        df = pd.read_excel(path, engine=engine)
        df.columns = [str(c).strip() for c in df.columns]
        return df

    raise ValueError(f"Unsupported dataset format: {ext}")


def _is_likely_date_series(series: pd.Series) -> bool:
    """Detect whether a string/object series represents dates without misclassifying numbers."""
    if pd.api.types.is_datetime64_any_dtype(series):
        return True
    if pd.api.types.is_numeric_dtype(series):
        return False

    non_null = series.dropna().astype(str).str.strip()
    non_null = non_null[non_null != ""]
    if non_null.empty:
        return False

    sample = non_null.head(50)
    # Require at least 70% matching date-like strings and valid parsing
    pattern_hits = sample.apply(lambda val: bool(COMMON_DATE_PATTERNS.match(val)))
    if pattern_hits.mean() < 0.6:
        return False

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        parsed = pd.to_datetime(sample, errors="coerce")
    return parsed.notna().mean() >= 0.75


def detect_column_types(df: pd.DataFrame) -> Dict[str, str]:
    """Classify each column as 'numeric', 'date', or 'categorical'."""
    col_types: Dict[str, str] = {}
    for col in df.columns:
        series = df[col]
        if pd.api.types.is_bool_dtype(series):
            col_types[col] = "categorical"
        elif pd.api.types.is_datetime64_any_dtype(series):
            col_types[col] = "date"
        elif pd.api.types.is_numeric_dtype(series):
            # If column name explicitly indicates ID and all integers, keep categorical if low-cardinality? No, keep numeric unless ID
            col_types[col] = "numeric"
        else:
            if _is_likely_date_series(series):
                col_types[col] = "date"
            else:
                # Check if numeric stored as currency/formatted string (e.g. "$1,234.50")
                non_null = series.dropna().astype(str).str.strip()
                non_null = non_null[non_null != ""]
                if not non_null.empty:
                    cleaned = non_null.head(50).str.replace(r"[$,€£,\s]", "", regex=True)
                    numeric_parsed = pd.to_numeric(cleaned, errors="coerce")
                    if numeric_parsed.notna().mean() >= 0.85:
                        col_types[col] = "numeric"
                        continue
                col_types[col] = "categorical"
    return col_types


def coerce_dataframe_types(df: pd.DataFrame, column_types: Dict[str, str]) -> pd.DataFrame:
    """Return a copy of DataFrame with detected numeric and date columns coerced cleanly."""
    out = df.copy()
    for col, ctype in column_types.items():
        if col not in out.columns:
            continue
        if ctype == "date" and not pd.api.types.is_datetime64_any_dtype(out[col]):
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                try:
                    out[col] = pd.to_datetime(out[col], format="mixed", errors="coerce")
                except (TypeError, ValueError):
                    out[col] = pd.to_datetime(out[col], errors="coerce")
        elif ctype == "numeric" and not pd.api.types.is_numeric_dtype(out[col]):
            cleaned = out[col].astype(str).str.replace(r"[$,€£,\s]", "", regex=True)
            out[col] = pd.to_numeric(cleaned, errors="coerce")

    date_name_pattern = re.compile(r"(date|time|timestamp|period|month|day|year)", re.IGNORECASE)
    for col in out.columns:
        if pd.api.types.is_datetime64_any_dtype(out[col]):
            continue
        if column_types.get(col) == "date" or date_name_pattern.search(str(col)):
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                try:
                    parsed = pd.to_datetime(out[col], format="mixed", errors="coerce")
                except (TypeError, ValueError):
                    parsed = pd.to_datetime(out[col], errors="coerce")
                if parsed.notna().sum() >= max(1, int(out[col].notna().sum() * 0.75)):
                    out[col] = parsed
    return out


def detect_column_mapping(df: pd.DataFrame, column_types: Dict[str, str]) -> Dict[str, Optional[str]]:
    """Infer semantic business role mappings from column names and detected types."""
    cols = list(df.columns)
    lower_map = {col.lower().replace("_", " ").replace("-", " "): col for col in cols}

    def match_col(keywords: List[str], preferred_type: Optional[str] = None) -> Optional[str]:
        # Exact/strong match first
        for kw in keywords:
            for norm, orig in lower_map.items():
                if norm == kw and (preferred_type is None or column_types.get(orig) == preferred_type):
                    return orig
        # Substring match
        for kw in keywords:
            for norm, orig in lower_map.items():
                if kw in norm and (preferred_type is None or column_types.get(orig) == preferred_type):
                    return orig
        return None

    date_col = match_col(["order date", "date", "timestamp", "created at", "transaction date", "period", "month", "day"], "date")
    if not date_col:
        date_cols = [c for c, t in column_types.items() if t == "date"]
        date_col = date_cols[0] if date_cols else None

    revenue_col = match_col(["revenue", "total revenue", "net revenue", "amount", "total price", "total amount", "income", "turnover"], "numeric")
    sales_col = match_col(["sales", "units sold", "total sales", "gross sales", "revenue", "amount"], "numeric")
    quantity_col = match_col(["quantity", "qty", "units", "volume", "count", "units sold"], "numeric")
    unit_price_col = match_col(["unit price", "price", "rate", "cost"], "numeric")
    order_id_col = match_col(["order id", "invoice", "transaction id", "order number", "receipt"])
    customer_id_col = match_col(["customer id", "client id", "user id", "customer name", "customer", "account"])
    product_col = match_col(["product", "product name", "item", "sku", "service", "plan"], "categorical")
    category_col = match_col(["category", "segment", "department", "product line", "group", "type"], "categorical")
    region_col = match_col(["region", "country", "state", "city", "territory", "market", "location"], "categorical")
    inventory_col = match_col(["inventory", "stock", "stock level", "on hand", "remaining stock"], "numeric")

    # Fallback if dataset has numeric columns without explicit business names
    numeric_cols = [c for c, t in column_types.items() if t == "numeric" and c not in {order_id_col, customer_id_col}]
    if not revenue_col and numeric_cols:
        revenue_col = numeric_cols[0]
    if not sales_col and revenue_col:
        sales_col = revenue_col

    return {
        "date": date_col,
        "revenue": revenue_col,
        "sales": sales_col,
        "quantity": quantity_col,
        "unit_price": unit_price_col,
        "order_id": order_id_col,
        "customer_id": customer_id_col,
        "product": product_col,
        "category": category_col,
        "region": region_col,
        "inventory": inventory_col,
    }


def compute_quality_summary(df: pd.DataFrame, column_types: Dict[str, str]) -> Dict[str, Any]:
    """Profile dataset quality: missing values, duplicates, outliers, invalid records, and quality score."""
    total_rows = int(len(df))
    total_cols = int(len(df.columns))

    if total_rows == 0 or total_cols == 0:
        return {
            "total_rows": total_rows,
            "total_columns": total_cols,
            "missing_values_total": 0,
            "missing_percentage": 0.0,
            "missing_by_column": {},
            "duplicate_rows": 0,
            "outlier_counts": {},
            "total_outliers": 0,
            "invalid_records": 0,
            "numeric_columns": [],
            "categorical_columns": [],
            "date_columns": [],
            "quality_score": 0.0,
        }

    coerced = coerce_dataframe_types(df, column_types)
    missing_by_col = {col: int(coerced[col].isna().sum()) for col in coerced.columns}
    missing_total = int(sum(missing_by_col.values()))
    total_cells = total_rows * total_cols
    missing_pct = round((missing_total / total_cells) * 100, 2) if total_cells else 0.0

    duplicate_rows = int(df.duplicated().sum())

    numeric_cols = [c for c, t in column_types.items() if t == "numeric"]
    categorical_cols = [c for c, t in column_types.items() if t == "categorical"]
    date_cols = [c for c, t in column_types.items() if t == "date"]

    outlier_counts: Dict[str, int] = {}
    for col in numeric_cols:
        series = coerced[col].dropna()
        if len(series) >= 4:
            q1 = series.quantile(0.25)
            q3 = series.quantile(0.75)
            iqr = q3 - q1
            if iqr > 0:
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                outliers = int(((series < lower) | (series > upper)).sum())
                if outliers > 0:
                    outlier_counts[col] = outliers

    total_outliers = int(sum(outlier_counts.values()))

    # Invalid records: negative values in clearly non-negative columns (price, quantity, revenue) or unparseable dates
    invalid_records = 0
    for col in date_cols:
        raw_non_null = df[col].notna().sum()
        parsed_non_null = coerced[col].notna().sum()
        invalid_records += max(0, int(raw_non_null - parsed_non_null))

    for col in numeric_cols:
        if any(k in col.lower() for k in ("price", "quantity", "qty", "revenue", "sales", "stock", "inventory")):
            neg_count = int((coerced[col].dropna() < 0).sum())
            invalid_records += neg_count

    # Weighted quality score (0-100)
    completeness_score = max(0.0, 100.0 - missing_pct * 1.5)
    uniqueness_pct = (duplicate_rows / total_rows) * 100 if total_rows else 0.0
    uniqueness_score = max(0.0, 100.0 - uniqueness_pct * 1.5)
    anomaly_pct = ((total_outliers + invalid_records) / max(1, total_rows * max(1, len(numeric_cols)))) * 100
    consistency_score = max(0.0, 100.0 - anomaly_pct * 1.2)

    quality_score = round(0.45 * completeness_score + 0.30 * uniqueness_score + 0.25 * consistency_score, 1)

    return {
        "total_rows": total_rows,
        "total_columns": total_cols,
        "missing_values_total": missing_total,
        "missing_percentage": missing_pct,
        "missing_by_column": missing_by_col,
        "duplicate_rows": duplicate_rows,
        "outlier_counts": outlier_counts,
        "total_outliers": total_outliers,
        "invalid_records": invalid_records,
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "date_columns": date_cols,
        "quality_score": quality_score,
    }


def apply_cleaning(df: pd.DataFrame, options: Dict[str, Any]) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Apply user-approved preprocessing operations to a copy of the dataset.
    Original uploaded file is never modified.
    """
    cleaned = df.copy()
    initial_rows = len(cleaned)
    actions_applied: List[str] = []

    selected_cols = options.get("selected_columns")
    if selected_cols:
        valid_cols = [c for c in selected_cols if c in cleaned.columns]
        if valid_cols:
            cleaned = cleaned[valid_cols].copy()
            actions_applied.append(f"Selected {len(valid_cols)} columns")

    if options.get("trim_whitespace", True):
        obj_cols = cleaned.select_dtypes(include=["object"]).columns
        for col in obj_cols:
            cleaned[col] = cleaned[col].apply(lambda x: x.strip() if isinstance(x, str) else x)
            cleaned[col] = cleaned[col].replace("", np.nan)
        actions_applied.append("Trimmed string whitespace and standardized blanks")

    col_types = detect_column_types(cleaned)
    type_overrides = options.get("type_overrides") or {}
    for col, forced_type in type_overrides.items():
        if col in col_types and forced_type in ("numeric", "date", "categorical"):
            col_types[col] = forced_type

    if options.get("parse_dates", True):
        cleaned = coerce_dataframe_types(cleaned, col_types)
        actions_applied.append("Parsed date and numeric formats")

    duplicates_removed = 0
    if options.get("drop_duplicates", True):
        before = len(cleaned)
        cleaned = cleaned.drop_duplicates().reset_index(drop=True)
        duplicates_removed = int(before - len(cleaned))
        actions_applied.append(f"Removed {duplicates_removed} duplicate rows")

    num_strategy = options.get("missing_numeric_strategy", "median")
    cat_strategy = options.get("missing_categorical_strategy", "mode")

    numeric_cols = [c for c, t in col_types.items() if t == "numeric" and c in cleaned.columns]
    categorical_cols = [c for c, t in col_types.items() if t == "categorical" and c in cleaned.columns]

    if num_strategy == "drop":
        cleaned = cleaned.dropna(subset=numeric_cols)
        actions_applied.append("Dropped rows with missing numeric values")
    elif num_strategy in ("mean", "median", "zero"):
        for col in numeric_cols:
            if cleaned[col].isna().any():
                if num_strategy == "mean":
                    fill_val = cleaned[col].mean()
                elif num_strategy == "median":
                    fill_val = cleaned[col].median()
                else:
                    fill_val = 0.0
                if pd.isna(fill_val):
                    fill_val = 0.0
                cleaned[col] = cleaned[col].fillna(fill_val)
        actions_applied.append(f"Imputed missing numeric values using {num_strategy}")

    if cat_strategy == "drop":
        cleaned = cleaned.dropna(subset=categorical_cols)
        actions_applied.append("Dropped rows with missing categorical values")
    elif cat_strategy in ("mode", "unknown"):
        for col in categorical_cols:
            if cleaned[col].isna().any():
                if cat_strategy == "mode":
                    modes = cleaned[col].mode(dropna=True)
                    fill_val = modes.iloc[0] if not modes.empty else "Unknown"
                else:
                    fill_val = "Unknown"
                cleaned[col] = cleaned[col].fillna(fill_val)
        actions_applied.append(f"Imputed missing categorical values using {cat_strategy}")

    if options.get("remove_outliers", False) and numeric_cols:
        before = len(cleaned)
        mask = pd.Series(True, index=cleaned.index)
        for col in numeric_cols:
            series = cleaned[col].dropna()
            if len(series) >= 8:
                q1, q3 = series.quantile(0.25), series.quantile(0.75)
                iqr = q3 - q1
                if iqr > 0:
                    lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
                    col_mask = cleaned[col].isna() | ((cleaned[col] >= lower) & (cleaned[col] <= upper))
                    mask &= col_mask
        cleaned = cleaned[mask].reset_index(drop=True)
        actions_applied.append(f"Filtered {before - len(cleaned)} IQR outlier rows")

    if options.get("normalize_numeric", False) and numeric_cols:
        for col in numeric_cols:
            col_min = cleaned[col].min()
            col_max = cleaned[col].max()
            if pd.notna(col_min) and pd.notna(col_max) and col_max > col_min:
                cleaned[f"{col}_normalized"] = ((cleaned[col] - col_min) / (col_max - col_min)).round(4)
        actions_applied.append("Added min-max normalized numeric columns")

    cleaned = cleaned.reset_index(drop=True)
    new_types = detect_column_types(cleaned)
    new_quality = compute_quality_summary(cleaned, new_types)

    final_rows = int(len(cleaned))
    report = {
        "initial_rows": int(initial_rows),
        "final_rows": final_rows,
        "rows_before": int(initial_rows),
        "rows_after": final_rows,
        "rows_removed": int(initial_rows - final_rows),
        "duplicates_removed": duplicates_removed,
        "actions_applied": actions_applied,
        "new_quality_summary": new_quality,
        "column_types": new_types,
    }
    return cleaned, report
