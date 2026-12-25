"""AI insights, recommendations, forecasting, and chatbot orchestration service."""

from datetime import datetime, timezone
from typing import Any, Dict, List

from bson import ObjectId
from fastapi import HTTPException, status

from app.ai.chatbot_engine import answer_business_question
from app.ai.insight_generator import generate_insights
from app.ai.recommendation_engine import generate_recommendations
from app.database.collections import (
    get_chat_history_collection,
    get_insights_collection,
    get_recommendations_collection,
)
from app.forecasting.forecast_engine import run_forecast
from app.models.insight import build_insight_document, serialize_insight
from app.models.recommendation import build_recommendation_document, serialize_recommendation
from app.services.dataset_service import get_dataset_doc_or_404, load_dataset_dataframe


def get_or_generate_insights(user_id: str, dataset_id: str, refresh: bool = False) -> List[Dict[str, Any]]:
    """Return persisted insights for a dataset, generating fresh ones if empty or refreshed."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    col = get_insights_collection()

    if not refresh:
        existing = list(col.find({"user_id": user_id, "dataset_id": dataset_id}).sort("created_at", -1))
        if existing:
            return [serialize_insight(item) for item in existing]

    df = load_dataset_dataframe(doc)
    generated = generate_insights(
        df=df,
        dataset_name=doc.get("name") or doc.get("original_filename"),
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
    )

    col.delete_many({"user_id": user_id, "dataset_id": dataset_id})
    docs_to_insert = [
        build_insight_document(
            user_id=user_id,
            dataset_id=dataset_id,
            title=item["title"],
            description=item["description"],
            insight_type=item["type"],
            priority=item["priority"],
            evidence=item["evidence"],
            related_metric=item.get("related_metric", "General"),
        )
        for item in generated
    ]
    if docs_to_insert:
        col.insert_many(docs_to_insert)

    saved = list(col.find({"user_id": user_id, "dataset_id": dataset_id}).sort("created_at", -1))
    return [serialize_insight(item) for item in saved]


def get_or_generate_recommendations(user_id: str, dataset_id: str, refresh: bool = False) -> List[Dict[str, Any]]:
    """Return persisted recommendations for a dataset, generating if empty or refreshed."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    col = get_recommendations_collection()

    if not refresh:
        existing = list(col.find({"user_id": user_id, "dataset_id": dataset_id}).sort("created_at", -1))
        if existing:
            return [serialize_recommendation(item) for item in existing]

    # Preserve status by title if refreshing
    prev_statuses = {
        item["title"]: item.get("status", "Pending")
        for item in col.find({"user_id": user_id, "dataset_id": dataset_id})
    }

    df = load_dataset_dataframe(doc)
    generated = generate_recommendations(
        df=df,
        dataset_name=doc.get("name") or doc.get("original_filename"),
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
    )

    col.delete_many({"user_id": user_id, "dataset_id": dataset_id})
    docs_to_insert = [
        build_recommendation_document(
            user_id=user_id,
            dataset_id=dataset_id,
            title=item["title"],
            description=item["description"],
            category=item["category"],
            priority=item["priority"],
            expected_impact=item["expected_impact"],
            evidence=item["evidence"],
            suggested_action=item["suggested_action"],
            status=prev_statuses.get(item["title"], item.get("status", "Pending")),
        )
        for item in generated
    ]
    if docs_to_insert:
        col.insert_many(docs_to_insert)

    saved = list(col.find({"user_id": user_id, "dataset_id": dataset_id}).sort("created_at", -1))
    return [serialize_recommendation(item) for item in saved]


def update_recommendation_status(user_id: str, recommendation_id: str, new_status: str) -> Dict[str, Any]:
    """Update a recommendation's status (Pending, Applied, Dismissed) with ownership verification."""
    try:
        oid = ObjectId(recommendation_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")

    col = get_recommendations_collection()
    existing = col.find_one({"_id": oid, "user_id": user_id})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")

    col.update_one(
        {"_id": oid, "user_id": user_id},
        {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc)}},
    )
    updated = col.find_one({"_id": oid, "user_id": user_id})
    return serialize_recommendation(updated)


def generate_dataset_forecast(
    user_id: str,
    dataset_id: str,
    metric: str = "revenue",
    horizon_days: int = 30,
    method: str = "auto",
) -> Dict[str, Any]:
    """Run predictive time-series forecasting for an owned dataset."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    result = run_forecast(
        df=df,
        metric=metric,
        horizon_days=horizon_days,
        method=method,
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
    )
    result["dataset_id"] = dataset_id
    result["dataset_name"] = doc.get("name") or doc.get("original_filename")
    return result


def handle_chat_question(
    user_id: str,
    dataset_id: str,
    question: str,
    date_range: str = "all",
) -> Dict[str, Any]:
    """Process a user's natural-language analytics question and persist chat history."""
    doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(doc)
    chat_col = get_chat_history_collection()

    thread = chat_col.find_one({"user_id": user_id, "dataset_id": dataset_id})
    history: List[Dict[str, Any]] = thread.get("messages", []) if thread else []

    ai_result = answer_business_question(
        df=df,
        dataset_name=doc.get("name") or doc.get("original_filename"),
        question=question,
        history=history,
        column_types=doc.get("column_types"),
        column_mapping=doc.get("column_mapping"),
        date_range=date_range or "all",
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    new_messages = history + [
        {"role": "user", "content": question, "timestamp": now_iso},
        {
            "role": "assistant",
            "content": ai_result["answer"],
            "mode": ai_result["mode"],
            "suggested_followups": ai_result["suggested_followups"],
            "timestamp": now_iso,
        },
    ]

    now_dt = datetime.now(timezone.utc)
    if thread:
        chat_col.update_one(
            {"_id": thread["_id"]},
            {"$set": {"messages": new_messages[-50:], "updated_at": now_dt}},
        )
    else:
        chat_col.insert_one(
            {
                "user_id": user_id,
                "dataset_id": dataset_id,
                "messages": new_messages,
                "created_at": now_dt,
                "updated_at": now_dt,
            }
        )

    return {
        "dataset_id": dataset_id,
        "question": question,
        "answer": ai_result["answer"],
        "mode": ai_result["mode"],
        "metrics_used": ai_result["metrics_used"],
        "suggested_followups": ai_result["suggested_followups"],
        "messages": new_messages,
    }


def get_chat_history(user_id: str, dataset_id: str) -> List[Dict[str, Any]]:
    """Retrieve conversation history for a user and dataset."""
    get_dataset_doc_or_404(user_id, dataset_id)
    thread = get_chat_history_collection().find_one({"user_id": user_id, "dataset_id": dataset_id})
    return thread.get("messages", []) if thread else []


def clear_chat_history(user_id: str, dataset_id: str) -> None:
    """Clear conversation history for a user and dataset."""
    get_dataset_doc_or_404(user_id, dataset_id)
    get_chat_history_collection().delete_many({"user_id": user_id, "dataset_id": dataset_id})
