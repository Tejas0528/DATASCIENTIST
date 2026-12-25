"""Authentication, JWT revocation, profile update, and user isolation tests."""

from conftest import register_and_get_headers


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"]["status"] == "connected"
    assert body["database"]["mode"] == "mongomock"


def test_register_login_me_and_logout_revocation(client):
    # Register
    reg = client.post(
        "/api/auth/register",
        json={"name": "Alice Analyst", "email": "alice@example.com", "password": "Password123"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate email blocked
    dup = client.post(
        "/api/auth/register",
        json={"name": "Alice 2", "email": "alice@example.com", "password": "Password123"},
    )
    assert dup.status_code == 409

    # Login
    login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "Password123"},
    )
    assert login.status_code == 200
    login_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401

    # Me & profile patch
    me = client.get("/api/auth/me", headers=login_headers)
    assert me.status_code == 200
    assert me.json()["data"]["email"] == "alice@example.com"

    upd = client.patch(
        "/api/auth/me",
        headers=login_headers,
        json={"name": "Alice Updated", "preferences": {"theme": "dark"}},
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["name"] == "Alice Updated"
    assert upd.json()["data"]["preferences"]["theme"] == "dark"

    # Logout revokes token
    out = client.post("/api/auth/logout", headers=login_headers)
    assert out.status_code == 200
    after_logout = client.get("/api/auth/me", headers=login_headers)
    assert after_logout.status_code == 401

    # Original registration token still works
    still_ok = client.get("/api/auth/me", headers=headers)
    assert still_ok.status_code == 200


def test_user_dataset_isolation(client):
    user_a = register_and_get_headers(client, "usera@example.com", "User A")
    user_b = register_and_get_headers(client, "userb@example.com", "User B")

    demo_res = client.post("/api/datasets/demo", headers=user_a)
    assert demo_res.status_code == 201
    dataset_id = demo_res.json()["data"]["id"]

    # User B cannot see or access User A's dataset
    list_b = client.get("/api/datasets", headers=user_b)
    assert list_b.status_code == 200
    assert list_b.json()["data"] == []

    for endpoint in (
        f"/api/datasets/{dataset_id}",
        f"/api/datasets/{dataset_id}/preview",
        f"/api/analytics/{dataset_id}/overview",
        f"/api/ai/insights/{dataset_id}",
        f"/api/ai/recommendations/{dataset_id}",
    ):
        resp = client.get(endpoint, headers=user_b)
        assert resp.status_code == 404
