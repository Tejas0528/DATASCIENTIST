"""MongoDB collection accessors and index definitions."""

from pymongo import ASCENDING, DESCENDING
from pymongo.collection import Collection

from app.database.connection import get_database


def get_users_collection() -> Collection:
    """Return the USERS collection."""
    return get_database()["users"]


def get_datasets_collection() -> Collection:
    """Return the DATASETS collection."""
    return get_database()["datasets"]


def get_analysis_history_collection() -> Collection:
    """Return the ANALYSIS_HISTORY collection."""
    return get_database()["analysis_history"]


def get_insights_collection() -> Collection:
    """Return the INSIGHTS collection."""
    return get_database()["insights"]


def get_recommendations_collection() -> Collection:
    """Return the RECOMMENDATIONS collection."""
    return get_database()["recommendations"]


def get_reports_collection() -> Collection:
    """Return the REPORTS collection."""
    return get_database()["reports"]


def get_chat_history_collection() -> Collection:
    """Return the CHAT_HISTORY collection."""
    return get_database()["chat_history"]


def get_revoked_tokens_collection() -> Collection:
    """Return the REVOKED_TOKENS collection for invalidated JWTs."""
    return get_database()["revoked_tokens"]


def ensure_indexes() -> None:
    """Create MongoDB indexes for performance and uniqueness."""
    get_users_collection().create_index([("email", ASCENDING)], unique=True)
    get_datasets_collection().create_index([("user_id", ASCENDING), ("upload_date", DESCENDING)])
    get_analysis_history_collection().create_index(
        [("user_id", ASCENDING), ("dataset_id", ASCENDING), ("analysis_type", ASCENDING)]
    )
    get_insights_collection().create_index([("user_id", ASCENDING), ("dataset_id", ASCENDING)])
    get_recommendations_collection().create_index([("user_id", ASCENDING), ("dataset_id", ASCENDING)])
    get_reports_collection().create_index(
        [("user_id", ASCENDING), ("dataset_id", ASCENDING), ("created_at", DESCENDING)]
    )
    get_chat_history_collection().create_index([("user_id", ASCENDING), ("dataset_id", ASCENDING)])
    get_revoked_tokens_collection().create_index([("jti", ASCENDING)], unique=True)
