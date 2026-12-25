"""MongoDB client management supporting MongoDB Atlas, local MongoDB, and mongomock for tests."""

import logging
from typing import Optional

import mongomock
from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import get_settings

logger = logging.getLogger("liveboard.database")

_client: Optional[MongoClient] = None
_db: Optional[Database] = None


def get_database() -> Database:
    """Return active MongoDB database handle, initializing client on first call."""
    global _client, _db
    if _db is not None:
        return _db

    settings = get_settings()
    if settings.USE_MONGOMOCK or settings.MONGODB_URI.startswith("mongomock://"):
        logger.info("Using mongomock in-memory MongoDB client.")
        _client = mongomock.MongoClient()
    else:
        logger.info("Connecting to MongoDB database '%s'.", settings.MONGODB_DB_NAME)
        _client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )

    _db = _client[settings.MONGODB_DB_NAME]
    return _db


def check_database_health() -> dict:
    """Check MongoDB connectivity status without exposing credentials."""
    settings = get_settings()
    try:
        db = get_database()
        db.command("ping")
        mode = "mongomock" if (settings.USE_MONGOMOCK or settings.MONGODB_URI.startswith("mongomock://")) else "mongodb"
        return {"status": "connected", "mode": mode, "database": settings.MONGODB_DB_NAME}
    except Exception as exc:
        logger.warning("Database health check failed: %s", exc)
        return {"status": "disconnected", "error": "Database unreachable"}


def close_database() -> None:
    """Close MongoDB client connection."""
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def reset_database_for_tests(use_mongomock: bool = True) -> Database:
    """Reset the cached client (used in automated tests)."""
    global _client, _db
    close_database()
    if use_mongomock:
        settings = get_settings()
        _client = mongomock.MongoClient()
        _db = _client[settings.MONGODB_DB_NAME]
        return _db
    return get_database()
