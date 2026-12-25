"""End-to-end tests for Analytics, AI Insights, Recommendations, Forecasting, Chatbot, and Reports."""

from conftest import register_and_get_headers


def test_full_analytics_ai_forecast_chat_and_reports_workflow(client):
    headers = register_and_get_headers(client, "bi_user@example.com")

    # 1. Load synthetic demo dataset
    demo = client.post("/api/datasets/demo", headers=headers)
    assert demo.status_code == 201
    ds = demo.json()["data"]
    assert ds["is_demo"] is True
    assert "DEMO DATA" in ds["name"]
    ds_id = ds["id"]

    # 2. Analytics overview across date filters
    for dr in ("all", "30d", "90d"):
        ov = client.get(f"/api/analytics/{ds_id}/overview?date_range={dr}", headers=headers)
        assert ov.status_code == 200
        data = ov.json()["data"]
        assert len(data["kpis"]) == 6
        assert len(data["charts"]["revenue_over_time"]) > 0
        assert len(data["charts"]["sales_by_category"]) > 0

    assert client.get(f"/api/analytics/{ds_id}/statistics", headers=headers).status_code == 200
    assert client.get(f"/api/analytics/{ds_id}/trends", headers=headers).status_code == 200
    assert client.get(f"/api/analytics/{ds_id}/correlations", headers=headers).status_code == 200
    qual = client.get(f"/api/analytics/{ds_id}/quality", headers=headers)
    assert qual.status_code == 200
    assert "quality" in qual.json()["data"]

    # 3. AI Insights & Recommendations + status update
    ins = client.get(f"/api/ai/insights/{ds_id}", headers=headers)
    assert ins.status_code == 200
    assert len(ins.json()["data"]) >= 3

    recs = client.get(f"/api/ai/recommendations/{ds_id}", headers=headers)
    assert recs.status_code == 200
    rec_list = recs.json()["data"]
    assert len(rec_list) >= 2
    rec_id = rec_list[0]["id"]

    patch_rec = client.patch(
        f"/api/ai/recommendations/{rec_id}",
        headers=headers,
        json={"status": "Applied"},
    )
    assert patch_rec.status_code == 200
    assert patch_rec.json()["data"]["status"] == "Applied"

    # 4. Predictive Forecasting
    fc = client.post(
        f"/api/ai/forecast/{ds_id}",
        headers=headers,
        json={"metric": "revenue", "horizon_days": 30, "method": "auto"},
    )
    assert fc.status_code == 200
    fc_data = fc.json()["data"]
    assert fc_data["feasible"] is True
    assert len(fc_data["forecast"]) > 0
    assert "evaluation" in fc_data

    # 5. Chatbot Q&A, History & Clear
    chat = client.post(
        "/api/ai/chat",
        headers=headers,
        json={"dataset_id": ds_id, "question": "What is my total revenue?"},
    )
    assert chat.status_code == 200
    assert len(chat.json()["data"]["answer"]) > 10

    hist = client.get(f"/api/ai/chat/history?dataset_id={ds_id}", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()["data"]) == 2

    clr = client.delete(f"/api/ai/chat/history?dataset_id={ds_id}", headers=headers)
    assert clr.status_code == 200
    hist_after = client.get(f"/api/ai/chat/history?dataset_id={ds_id}", headers=headers)
    assert hist_after.json()["data"] == []

    # 6. Report Generation (PDF, CSV, XLSX) & Download
    for fmt in ("pdf", "csv", "xlsx"):
        rep = client.post(
            "/api/reports/generate",
            headers=headers,
            json={
                "dataset_id": ds_id,
                "report_type": "business_performance",
                "format": fmt,
                "horizon_days": 30,
            },
        )
        assert rep.status_code == 201, rep.text
        rep_id = rep.json()["data"]["id"]
        dl = client.get(f"/api/reports/{rep_id}/download", headers=headers)
        assert dl.status_code == 200
        assert len(dl.content) > 100


def test_sparse_and_non_business_dataset_handling(client):
    headers = register_and_get_headers(client, "edge@example.com")

    # Dataset without standard business column names & too few observations for forecasting
    csv_bytes = (
        "RecordedAt,SensorScore,Location\n"
        "2026-01-01,10.5,LabA\n"
        "2026-01-02,14.2,LabB\n"
    ).encode("utf-8")

    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("sensors.csv", csv_bytes, "text/csv")},
    )
    assert up.status_code == 201
    ds_id = up.json()["data"]["id"]

    # Overview still succeeds dynamically
    ov = client.get(f"/api/analytics/{ds_id}/overview", headers=headers)
    assert ov.status_code == 200
    assert len(ov.json()["data"]["kpis"]) == 6

    # Forecast honestly explains insufficiency instead of inventing predictions
    fc = client.post(
        f"/api/ai/forecast/{ds_id}",
        headers=headers,
        json={"metric": "revenue", "horizon_days": 30, "method": "auto"},
    )
    assert fc.status_code == 200
    assert fc.json()["data"]["feasible"] is False
    assert "insufficient" in fc.json()["data"]["reason"].lower()
