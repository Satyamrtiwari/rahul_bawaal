from fastapi.testclient import TestClient


def test_health_check(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["google_sheets_sync"] is False


def test_get_portal_meta(client: TestClient):
    resp = client.get("/api/v1/meta")
    assert resp.status_code == 200
    data = resp.json()
    assert "आपले राहुल साहेब" in data["portal_title_mr"]
    assert len(data["wards"]) >= 12
    assert len(data["categories"]) == 7
    assert [s["value"] for s in data["statuses"]] == [
        "Pending",
        "In Progress",
        "Resolved",
    ]


def test_submit_complaint_without_photo_and_sequential_ids(client: TestClient):
    payload_1 = {
        "full_name": "राहुल देशमुख",
        "mobile_number": "+91 98220-12345",
        "ward_code": "jawaharnagar",
        "category_code": "water_supply",
        "description": "जवाहरनगर भागात दोन दिवसांपासून पाणी आलेले नाही.",
    }
    resp1 = client.post("/api/v1/complaints", data=payload_1)
    assert resp1.status_code == 201
    data1 = resp1.json()
    assert data1["ticket_id"] == "#ARS-1001"
    assert data1["status"] == "Pending"
    assert data1["status_label_mr"] == "प्रलंबित"
    assert data1["photo_url"] is None

    payload_2 = {
        **payload_1,
        "full_name": "Amit Patil",
        "mobile_number": "9876543210",
        "ward_code": "kabnur",
        "category_code": "streetlights",
    }
    resp2 = client.post("/api/v1/complaints", data=payload_2)
    assert resp2.status_code == 201
    assert resp2.json()["ticket_id"] == "#ARS-1002"


def test_submit_complaint_with_valid_photo(client: TestClient, valid_png_bytes: bytes):
    resp = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Sandeep Shinde",
            "mobile_number": "9890123456",
            "ward_code": "shahapur",
            "category_code": "roads_potholes",
            "description": "Huge pothole near main chowk causing traffic issues daily.",
        },
        files={"photo": ("pothole.png", valid_png_bytes, "image/png")},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["photo_url"] is not None
    assert data["photo_url"].startswith("/uploads/complaint_")
    assert data["photo_url"].endswith(".png")


def test_submit_complaint_rejects_invalid_photo_content(client: TestClient):
    resp = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Test User",
            "mobile_number": "9890123456",
            "ward_code": "gaonbhag",
            "category_code": "other",
            "description": "Attempting to upload fake image bytes for validation.",
        },
        files={"photo": ("fake.jpg", b"not-a-real-image", "image/jpeg")},
    )
    assert resp.status_code == 400


def test_submit_complaint_rejects_disallowed_extension(client: TestClient):
    resp = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Test User",
            "mobile_number": "9890123456",
            "ward_code": "gaonbhag",
            "category_code": "other",
            "description": "Attempting to upload an unsupported script extension.",
        },
        files={"photo": ("evil.svg", b"<svg></svg>", "image/svg+xml")},
    )
    assert resp.status_code == 400


def test_submit_complaint_validations(client: TestClient):
    # Invalid mobile number
    r_mob = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Test User",
            "mobile_number": "12345",
            "ward_code": "gaonbhag",
            "category_code": "water_supply",
            "description": "Valid description length here.",
        },
    )
    assert r_mob.status_code == 422

    # Invalid ward
    r_ward = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Test User",
            "mobile_number": "9876543210",
            "ward_code": "unknown_ward",
            "category_code": "water_supply",
            "description": "Valid description length here.",
        },
    )
    assert r_ward.status_code == 422

    # Short description
    r_desc = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Test User",
            "mobile_number": "9876543210",
            "ward_code": "gaonbhag",
            "category_code": "water_supply",
            "description": "Short",
        },
    )
    assert r_desc.status_code == 422


def test_track_complaint_case_and_hash_insensitive(client: TestClient):
    create_resp = client.post(
        "/api/v1/complaints",
        data={
            "full_name": "Sneha Joshi",
            "mobile_number": "9765001122",
            "ward_code": "vikas_nagar",
            "category_code": "electricity",
            "description": "Street transformer flickering continuously at night.",
        },
    )
    ticket_id = create_resp.json()["ticket_id"]  # "#ARS-1001"
    raw_lower = ticket_id.lstrip("#").lower()  # "ars-1001"

    track_resp = client.get(f"/api/v1/complaints/{raw_lower}")
    assert track_resp.status_code == 200
    data = track_resp.json()
    assert data["ticket_id"] == ticket_id
    assert len(data["history"]) == 1
    assert data["history"][0]["status"] == "Pending"

    missing = client.get("/api/v1/complaints/ARS-9999")
    assert missing.status_code == 404
