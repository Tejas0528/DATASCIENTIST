"""Analytics orchestration service connecting datasets to analytical engines and MongoDB history."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional

from app.analytics.anomalies import detect_anomalies
from app.analytics.business_metrics import compute_business_overview
from app.analytics.correlations import compute_correlations
from app.analytics.preprocessing import compute_quality_summary
from app.analytics.statistics import compute_descriptive_statistics
from app.analytics.trends import compute_trends
from app.database.collections import get_analysis_history_collection
from app.services.dataset_service import get_dataset_doc_or_404, load_dataset_dataframe


def _record_analysis_history(user_id: str, dataset_id: str, analysis_type: str, summary: Dict[str, Any]) -> None:
    """Persist lightweight analysis execution record in ANALYSIS_HISTORY."""
    try:
        get_analysis_history_collection().insert_one(
            {
                "user_id": user_id,
                "dataset_id": dataset_id,
                "analysis_type": analysis_type,
                "result": summary,
                "created_at": datetime.now(timezone.utc),
            }
        )
    except Exception:
        pass


def get_overview_analytics(
    user_id: str,
    dataset_id: str,
    date_range: str = "all",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    """Compute dashboard KPIs and core charts for a user-owned dataset."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    result = compute_business_overview(
        df=df,
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
        date_range=date_range,
        start_date=start_date,
        end_date=end_date,
    )
    result["dataset_id"] = dataset_id
    result["dataset_name"] = doc.get("name") or doc.get("original_filename")
    result["is_demo"] = doc.get("is_demo", False)
    _record_analysis_history(
        user_id,
        dataset_id,
        "overview",
        {"date_range": date_range, "filtered_rows": result["filtered_rows"]},
    )
    return result


def get_statistics_analytics(user_id: str, dataset_id: str) -> Dict[str, Any]:
    """Compute descriptive statistics and frequency distributions."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    result = compute_descriptive_statistics(df, column_types=doc.get("column_types"))
    result["dataset_id"] = dataset_id
    return result


def get_trends_analytics(user_id: str, dataset_id: str, granularity: str = "auto") -> Dict[str, Any]:
    """Compute time-series trends and seasonal patterns."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    result = compute_trends(
        df,
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
        granularity=granularity,
    )
    result["dataset_id"] = dataset_id
    return result


def get_correlations_analytics(user_id: str, dataset_id: str) -> Dict[str, Any]:
    """Compute Pearson correlation matrix and bivariate relationships."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    result = compute_correlations(df, column_types=doc.get("column_types"))
    result["dataset_id"] = dataset_id
    return result


def get_quality_analytics(user_id: str, dataset_id: str) -> Dict[str, Any]:
    """Compute data quality profile plus outlier and anomaly diagnostics."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    col_types = doc.get("column_types")
    quality = compute_quality_summary(df, col_types)
    anomalies = detect_anomalies(df, col_types, doc.get("column_mapping"))
    return {
        "dataset_id": dataset_id,
        "is_cleaned": doc.get("is_cleaned", False),
        "quality": quality,
        "anomalies": anomalies,
    }
