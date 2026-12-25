"""Dataset upload, validation, preview, mapping, and non-destructive cleaning tests."""

import io
import pandas as pd

from conftest import register_and_get_headers


SAMPLE_CSV = (
    "Order ID,Order Date,Product,Category,Quantity,Unit Price,Revenue,Customer ID,Region\n"
    "ORD-1,2026-01-01,Widget A,Hardware,2,50,100,C-1,North\n"
    "ORD-1,2026-01-01,Widget A,Hardware,2,50,100,C-1,North\n"
    "ORD-2,2026-01-02,Widget B,Software,1,120,120,C-2,South\n"
    "ORD-3,2026-01-03,,Software,,120,240,C-3,East\n"
)


def test_reject_invalid_and_spoofed_uploads(client):
    headers = register_and_get_headers(client, "upload_guard@example.com")

    # Unsupported extension
    res_ext = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("script.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert res_ext.status_code == 400

    # Spoofed CSV containing PNG header
    res_spoof = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("fake.csv", b"\x89PNG\r\n\x1a\n", "text/csv")},
    )
    assert res_spoof.status_code == 400

    # Empty CSV
    res_empty = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("empty.csv", b"   ", "text/csv")},
    )
    assert res_empty.status_code == 400


def test_upload_xlsx_and_non_destructive_cleaning(client):
    headers = register_and_get_headers(client, "cleaner@example.com")

    # Upload CSV with duplicate + missing values
    up = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={"file": ("sales_dirty.csv", SAMPLE_CSV.encode("utf-8"), "text/csv")},
    )
    assert up.status_code == 201
    ds = up.json()["data"]
    ds_id = ds["id"]
    assert ds["row_count"] == 4
    assert ds["quality_summary"]["duplicate_rows"] == 1
    assert ds["quality_summary"]["missing_values_total"] >= 2

    # Clean into separate copy (original must remain 4 rows)
    cleaned = client.post(
        f"/api/datasets/{ds_id}/clean",
        headers=headers,
        json={
            "drop_duplicates": True,
            "missing_numeric_strategy": "median",
            "missing_categorical_strategy": "mode",
            "parse_dates": True,
            "trim_whitespace": True,
        },
    )
    assert cleaned.status_code == 200
    clean_data = cleaned.json()["data"]
    assert clean_data["dataset"]["is_cleaned"] is True
    assert clean_data["dataset"]["row_count"] == 3
    assert clean_data["cleaning_report"]["duplicates_removed"] == 1

    # Verify original version still has 4 rows
    orig_prev = client.get(f"/api/datasets/{ds_id}/preview?version=original", headers=headers)
    assert orig_prev.status_code == 200
    assert orig_prev.json()["data"]["total_rows"] == 4
    assert orig_prev.json()["data"]["version"] == "original"

    # Verify active cleaned version has 3 rows
    clean_prev = client.get(f"/api/datasets/{ds_id}/preview?version=active", headers=headers)
    assert clean_prev.status_code == 200
    assert clean_prev.json()["data"]["total_rows"] == 3
    assert clean_prev.json()["data"]["version"] == "cleaned"

    # Rename, mapping update, download original, and delete
    ren = client.patch(f"/api/datasets/{ds_id}", headers=headers, json={"name": "Q1 Clean Sales"})
    assert ren.status_code == 200
    assert ren.json()["data"]["name"] == "Q1 Clean Sales"

    mp = client.patch(f"/api/datasets/{ds_id}/mapping", headers=headers, json={"region": "Region"})
    assert mp.status_code == 200
    assert mp.json()["data"]["column_mapping"]["region"] == "Region"

    dl = client.get(f"/api/datasets/{ds_id}/download", headers=headers)
    assert dl.status_code == 200
    assert b"ORD-1" in dl.content

    # Also verify XLSX upload works
    df_xl = pd.DataFrame({"Date": ["2026-01-01", "2026-01-02"], "Amount": [100, 150]})
    buf = io.BytesIO()
    df_xl.to_excel(buf, index=False)
    buf.seek(0)
    up_xl = client.post(
        "/api/datasets/upload",
        headers=headers,
        files={
            "file": (
                "metrics.xlsx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
        },
    )
    assert up_xl.status_code == 201
    assert up_xl.json()["data"]["file_type"] == "xlsx"

    # Delete original dataset
    dele = client.delete(f"/api/datasets/{ds_id}", headers=headers)
    assert dele.status_code == 200
    assert client.get(f"/api/datasets/{ds_id}", headers=headers).status_code == 404
