"""Dataset upload, synthetic demo generation, profiling, cleaning, and secure file management."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import uuid

from bson import ObjectId
from fastapi import HTTPException, status
import numpy as np
import pandas as pd

from app.analytics.preprocessing import (
    apply_cleaning,
    compute_quality_summary,
    detect_column_mapping,
    detect_column_types,
    read_dataframe,
)
from app.core.config import get_settings
from app.database.collections import (
    get_analysis_history_collection,
    get_chat_history_collection,
    get_datasets_collection,
    get_insights_collection,
    get_recommendations_collection,
)
from app.models.dataset import build_dataset_document, serialize_dataset


def _user_upload_dir(user_id: str) -> Path:
    settings = get_settings()
    folder = (settings.upload_path / user_id).resolve()
    # Guard against path traversal
    if settings.upload_path.resolve() not in folder.parents and folder != settings.upload_path.resolve():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid storage path.")
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def get_dataset_doc_or_404(user_id: str, dataset_id: str) -> Dict[str, Any]:
    """Fetch a dataset ensuring strict user-level ownership isolation."""
    try:
        oid = ObjectId(dataset_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found.")

    doc = get_datasets_collection().find_one({"_id": oid, "user_id": user_id})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dataset not found.")
    return doc


def load_dataset_dataframe(doc: Dict[str, Any], prefer_cleaned: bool = True) -> pd.DataFrame:
    """Load either the cleaned dataset (if available and requested) or original uploaded file."""
    path_str = doc.get("cleaned_storage_location") if (prefer_cleaned and doc.get("cleaned_storage_location")) else doc["storage_location"]
    path = Path(path_str)
    if not path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset source file is missing from storage.",
        )
    file_type = "csv" if (prefer_cleaned and doc.get("cleaned_storage_location")) else doc["file_type"]
    return read_dataframe(str(path), file_type=file_type)


def upload_and_profile_dataset(
    user_id: str,
    original_filename: str,
    file_type: str,
    content_bytes: bytes,
) -> Dict[str, Any]:
    """Persist uploaded dataset safely, profile schema & quality, and store metadata in MongoDB."""
    user_dir = _user_upload_dir(user_id)
    unique_name = f"{uuid.uuid4().hex}_{original_filename}"
    file_path = user_dir / unique_name
    file_path.write_bytes(content_bytes)

    try:
        df = read_dataframe(str(file_path), file_type=file_type)
    except Exception as exc:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to parse dataset: {exc}",
        )

    if df.columns.empty:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dataset contains no columns.",
        )

    col_types = detect_column_types(df)
    col_mapping = detect_column_mapping(df, col_types)
    quality = compute_quality_summary(df, col_types)

    display_name = Path(original_filename).stem.replace("_", " ").replace("-", " ").title()
    doc = build_dataset_document(
        user_id=user_id,
        name=display_name,
        filename=unique_name,
        original_filename=original_filename,
        file_type=file_type,
        file_size_bytes=len(content_bytes),
        columns=list(df.columns),
        column_types=col_types,
        column_mapping=col_mapping,
        row_count=int(len(df)),
        storage_location=str(file_path),
        quality_summary=quality,
        is_demo=False,
    )
    res = get_datasets_collection().insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_dataset(doc)


def create_synthetic_demo_dataset(user_id: str) -> Dict[str, Any]:
    """Generate a clearly labeled synthetic DEMO DATA business dataset for immediate onboarding."""
    existing = get_datasets_collection().find_one({
        "user_id": user_id,
        "is_demo": True,
    })
    if existing:
        return serialize_dataset(existing)
    rng = np.random.default_rng(42)
    catalog = [
        ("Cloud Analytics Pro", "SaaS Subscriptions", 249.0),
        ("Enterprise BI Seat", "SaaS Subscriptions", 499.0),
        ("Smart POS Terminal", "Hardware", 320.0),
        ("Wireless Barcode Scanner", "Hardware", 145.0),
        ("Data Integration Pack", "Add-ons", 120.0),
        ("Executive Onboarding", "Services", 650.0),
        ("Retail Sensor Kit", "Hardware", 210.0),
        ("AI Forecast Module", "Add-ons", 180.0),
    ]
    regions = ["North America", "Europe", "Asia Pacific", "Latin America"]

    end_date = datetime.now(timezone.utc).date()
    start_date = end_date - timedelta(days=179)

    rows = []
    for idx in range(1, 241):
        day_offset = int(rng.integers(0, 180))
        order_dt = start_date + timedelta(days=day_offset)
        # Mild upward demand trend over time
        prod_idx = int(rng.integers(0, len(catalog)))
        product, category, unit_price = catalog[prod_idx]
        qty_boost = 1 if day_offset > 100 else 0
        quantity = int(rng.integers(1, 6)) + qty_boost
        revenue = round(quantity * unit_price, 2)
        customer_num = int(rng.integers(1001, 1095))
        region = regions[int(rng.integers(0, len(regions)))]
        inventory_level = int(rng.integers(5, 140))

        rows.append(
            {
                "Order ID": f"DEMO-{10000 + idx}",
                "Order Date": order_dt.strftime("%Y-%m-%d"),
                "Product": product,
                "Category": category,
                "Quantity": quantity,
                "Unit Price": unit_price,
                "Revenue": revenue,
                "Customer ID": f"CUST-{customer_num}",
                "Region": region,
                "Inventory": inventory_level,
            }
        )

    df = pd.DataFrame(rows).sort_values("Order Date").reset_index(drop=True)
    csv_bytes = df.to_csv(index=False).encode("utf-8")

    user_dir = _user_upload_dir(user_id)
    unique_name = f"demo_{uuid.uuid4().hex[:8]}_retail_business_demo.csv"
    file_path = user_dir / unique_name
    file_path.write_bytes(csv_bytes)

    col_types = detect_column_types(df)
    col_mapping = detect_column_mapping(df, col_types)
    quality = compute_quality_summary(df, col_types)

    doc = build_dataset_document(
        user_id=user_id,
        name="DEMO DATA: LiveBoard Retail & SaaS Sample",
        filename=unique_name,
        original_filename="DEMO_DATA_retail_saas_sample.csv",
        file_type="csv",
        file_size_bytes=len(csv_bytes),
        columns=list(df.columns),
        column_types=col_types,
        column_mapping=col_mapping,
        row_count=int(len(df)),
        storage_location=str(file_path),
        quality_summary=quality,
        is_demo=True,
    )
    res = get_datasets_collection().insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_dataset(doc)


def list_user_datasets(user_id: str) -> List[Dict[str, Any]]:
    """Return all datasets belonging exclusively to the current user."""
    docs = list(get_datasets_collection().find({"user_id": user_id}).sort("upload_date", -1))
    return [serialize_dataset(d) for d in docs]


def get_dataset_detail(user_id: str, dataset_id: str) -> Dict[str, Any]:
    """Return metadata for a single owned dataset."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    return serialize_dataset(doc)


def get_dataset_preview(user_id: str, dataset_id: str, limit: int = 50, version: str = "active") -> Dict[str, Any]:
    """Return preview rows and column metadata for the active or original version."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    prefer_cleaned = version != "original"
    df = load_dataset_dataframe(doc, prefer_cleaned=prefer_cleaned)
    preview_df = df.head(min(max(1, limit), 200)).copy()
    # Replace NaN/Inf with None for clean JSON serialization
    preview_df = preview_df.replace({np.nan: None, np.inf: None, -np.inf: None})
    records = preview_df.to_dict(orient="records")
    for row in records:
        for k, v in list(row.items()):
            if hasattr(v, "isoformat"):
                row[k] = v.isoformat()

    return {
        "dataset": serialize_dataset(doc),
        "version": "cleaned" if (prefer_cleaned and doc.get("cleaned_storage_location")) else "original",
        "columns": list(df.columns),
        "total_rows": int(len(df)),
        "preview_count": len(records),
        "rows": records,
    }


def rename_dataset(user_id: str, dataset_id: str, new_name: str) -> Dict[str, Any]:
    """Rename a dataset's display name."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    get_datasets_collection().update_one(
        {"_id": doc["_id"], "user_id": user_id},
        {"$set": {"name": new_name.strip(), "updated_at": datetime.now(timezone.utc)}},
    )
    updated = get_dataset_doc_or_404(user_id, dataset_id)
    return serialize_dataset(updated)


def update_dataset_mapping(user_id: str, dataset_id: str, mapping_updates: Dict[str, Optional[str]]) -> Dict[str, Any]:
    """Allow users to correct automatically detected semantic column mappings."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    valid_cols = set(doc.get("columns", []))
    current_mapping = dict(doc.get("column_mapping", {}))

    for key, col_name in mapping_updates.items():
        if col_name is None or col_name == "":
            current_mapping[key] = None
        elif col_name in valid_cols:
            current_mapping[key] = col_name
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Column '{col_name}' does not exist in dataset.",
            )

    get_datasets_collection().update_one(
        {"_id": doc["_id"], "user_id": user_id},
        {"$set": {"column_mapping": current_mapping, "updated_at": datetime.now(timezone.utc)}},
    )
    return serialize_dataset(get_dataset_doc_or_404(user_id, dataset_id))


def clean_dataset(user_id: str, dataset_id: str, options: Dict[str, Any]) -> Dict[str, Any]:
    """Run user-approved preprocessing into a separate cleaned CSV file, preserving the original file."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    # Always start from original file so original is preserved and operations are reproducible
    orig_df = load_dataset_dataframe(doc, prefer_cleaned=False)
    cleaned_df, report = apply_cleaning(orig_df, options)

    user_dir = _user_upload_dir(user_id)
    # Remove old cleaned file if replacing
    old_cleaned = doc.get("cleaned_storage_location")
    if old_cleaned:
        Path(old_cleaned).unlink(missing_ok=True)

    cleaned_path = user_dir / f"cleaned_{uuid.uuid4().hex[:10]}.csv"
    cleaned_df.to_csv(cleaned_path, index=False)

    col_types = report["column_types"]
    col_mapping = detect_column_mapping(cleaned_df, col_types)

    get_datasets_collection().update_one(
        {"_id": doc["_id"], "user_id": user_id},
        {
            "$set": {
                "cleaned_storage_location": str(cleaned_path),
                "is_cleaned": True,
                "columns": list(cleaned_df.columns),
                "column_types": col_types,
                "column_mapping": col_mapping,
                "row_count": int(len(cleaned_df)),
                "quality_summary": report["new_quality_summary"],
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated = serialize_dataset(get_dataset_doc_or_404(user_id, dataset_id))
    return {"dataset": updated, "cleaning_report": report}


def delete_dataset(user_id: str, dataset_id: str) -> None:
    """Delete dataset files and all dependent analytics, insights, recommendations, and chat history."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    for key in ("storage_location", "cleaned_storage_location"):
        path_val = doc.get(key)
        if path_val:
            Path(path_val).unlink(missing_ok=True)

    get_datasets_collection().delete_one({"_id": doc["_id"], "user_id": user_id})
    get_analysis_history_collection().delete_many({"user_id": user_id, "dataset_id": dataset_id})
    get_insights_collection().delete_many({"user_id": user_id, "dataset_id": dataset_id})
    get_recommendations_collection().delete_many({"user_id": user_id, "dataset_id": dataset_id})
    get_chat_history_collection().delete_many({"user_id": user_id, "dataset_id": dataset_id})
