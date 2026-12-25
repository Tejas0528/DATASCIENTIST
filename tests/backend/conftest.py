"""Pytest configuration and isolated mongomock fixtures for LiveBoard AI backend tests."""

import os
from pathlib import Path
import sys

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[2] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """Provide a FastAPI TestClient backed by fresh mongomock and temporary storage dirs."""
    uploads_dir = tmp_path / "uploads"
    reports_dir = tmp_path / "reports"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    monkeypatch.setenv("USE_MONGOMOCK", "true")
    monkeypatch.setenv("MONGODB_DB_NAME", "liveboard_test_db")
    monkeypatch.setenv("UPLOAD_DIR", str(uploads_dir))
    monkeypatch.setenv("REPORTS_DIR", str(reports_dir))
    monkeypatch.setenv("LLM_PROVIDER", "none")
    monkeypatch.setenv("LLM_API_KEY", "")

    from app.core.config import get_settings
    from app.database.collections import ensure_indexes
    from app.database.connection import close_database, reset_database_for_tests
    from app.main import app

    get_settings.cache_clear()
    reset_database_for_tests(use_mongomock=True)
    ensure_indexes()

    with TestClient(app) as test_client:
        yield test_client

    close_database()
    get_settings.cache_clear()


def register_and_get_headers(client: TestClient, email: str, name: str = "Test Analyst") -> dict:
    """Register a user and return Authorization headers."""
    res = client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "Password123",
            "company": "LiveBoard QA",
        },
    )
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
