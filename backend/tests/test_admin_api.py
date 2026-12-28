from fastapi.testclient import TestClient


def _seed_sample(client: TestClient, valid_png_bytes: bytes):
    client.post(
        "/api/v1/complaints",
        data={
            "full_name": "प्रिया कुलकर्णी",
            "mobile_number": "9822112233",
            "ward_code": "gaonbhag",
            "category_code": "water_supply",
            "description": "Water pipeline leaking near Gaonbhag chowk.",
        },
        files={"photo": ("leak.png", valid_png_bytes, "image/png")},
    )
    client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Rohan Kadam",
            "mobile_number": "9890998877",
            "ward_code": "kabnur",
            "category_code": "roads_potholes",
            "description": "Deep potholes outside Kabnur bus stop.",
        },
    )


def test_admin_endpoints_require_auth(client: TestClient):
    assert client.get("/api/v1/admin/me").status_code == 401
    assert client.get("/api/v1/admin/stats").status_code == 401
    assert client.get("/api/v1/admin/complaints").status_code == 401
    assert client.get("/api/v1/admin/export/csv").status_code == 401


def test_admin_login_invalid_credentials(client: TestClient):
    resp = client.post(
        "/api/v1/admin/login",
        json={"username": "admin", "password": "wrongpassword"},
    )
    assert resp.status_code == 401


def test_admin_full_workflow(
    client: TestClient,
    admin_headers: dict[str, str],
    valid_png_bytes: bytes,
):
    _seed_sample(client, valid_png_bytes)

    # /me
    me = client.get("/api/v1/admin/me", headers=admin_headers)
    assert me.status_code == 200
    assert me.json()["username"] == "admin"

    # Initial stats
    stats = client.get("/api/v1/admin/stats", headers=admin_headers)
    assert stats.status_code == 200
    assert stats.json()["total"] == 2
    assert stats.json()["pending"] == 2

    # Filter & search
    filtered = client.get(
        "/api/v1/admin/complaints",
        params={"ward_code": "kabnur", "search": "Rohan"},
        headers=admin_headers,
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    rohan_id = filtered.json()["items"][0]["id"]
    rohan_ticket = filtered.json()["items"][0]["ticket_id"]

    # Update status -> In Progress -> Resolved
    upd1 = client.patch(
        f"/api/v1/admin/complaints/{rohan_id}/status",
        json={"status": "In Progress", "admin_remark": "Crew dispatched"},
        headers=admin_headers,
    )
    assert upd1.status_code == 200
    assert upd1.json()["status"] == "In Progress"
    assert len(upd1.json()["history"]) == 2

    upd2 = client.patch(
        f"/api/v1/admin/complaints/{rohan_id}/status",
        json={"status": "Resolved", "admin_remark": "Road patched and inspected"},
        headers=admin_headers,
    )
    assert upd2.status_code == 200
    assert upd2.json()["status"] == "Resolved"
    assert len(upd2.json()["history"]) == 3

    # Verify citizen track view reflects latest status + history
    track = client.get(f"/api/v1/complaints/{rohan_ticket.lstrip('#')}")
    assert track.status_code == 200
    assert track.json()["status"] == "Resolved"
    assert track.json()["admin_remark"] == "Road patched and inspected"
    assert len(track.json()["history"]) == 3

    # Verify updated stats
    stats_after = client.get("/api/v1/admin/stats", headers=admin_headers).json()
    assert stats_after["pending"] == 1
    assert stats_after["resolved"] == 1

    # Verify UTF-8-BOM CSV export includes Marathi text
    csv_resp = client.get("/api/v1/admin/export/csv", headers=admin_headers)
    assert csv_resp.status_code == 200
    assert csv_resp.content.startswith(b"\xef\xbb\xbf")  # UTF-8 BOM for Excel
    decoded = csv_resp.content.decode("utf-8-sig")
    assert "प्रिया कुलकर्णी" in decoded
    assert "#ARS-1001" in decoded
    assert "#ARS-1002" in decoded

    # Delete complaint
    del_resp = client.delete(
        f"/api/v1/admin/complaints/{rohan_id}", headers=admin_headers
    )
    assert del_resp.status_code == 204
    assert (
        client.get(
            f"/api/v1/admin/complaints/{rohan_id}", headers=admin_headers
        ).status_code
        == 404
    )
