"""Automated backend API tests for CivicFix Lite."""

from io import BytesIO
from PIL import Image

from tests.conftest import login_as


def _make_test_png() -> BytesIO:
    buf = BytesIO()
    img = Image.new("RGB", (64, 64), color=(57, 133, 214))
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["status"] == "healthy"
    assert body["checks"]["database"]["status"] == "up"
    assert body["checks"]["database"]["dialect"] == "sqlite"


def test_citizen_registration_and_duplicate_block(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "name": "Siddharth More",
            "email": "siddharth@civicfix.in",
            "password": "Password123",
        },
    )
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["user"]["role"] == "citizen"
    assert data["access_token"]

    dup = client.post(
        "/api/auth/register",
        json={
            "name": "Siddharth More",
            "email": "siddharth@civicfix.in",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409


def test_login_and_invalid_login(client):
    ok = client.post(
        "/api/auth/login",
        json={"email": "ananya.kulkarni@civicfix.in", "password": "Citizen@123"},
    )
    assert ok.status_code == 200
    token = ok.get_json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "ananya.kulkarni@civicfix.in"

    bad_pw = client.post(
        "/api/auth/login",
        json={"email": "ananya.kulkarni@civicfix.in", "password": "WrongPassword"},
    )
    assert bad_pw.status_code == 401

    unknown = client.post(
        "/api/auth/login",
        json={"email": "nobody@civicfix.in", "password": "Password123"},
    )
    assert unknown.status_code == 401


def test_complaint_submission_with_photo_and_retrieval(client):
    citizen_token = login_as(client, "ananya.kulkarni@civicfix.in", "Citizen@123")
    headers = {"Authorization": f"Bearer {citizen_token}"}

    png_buf = _make_test_png()
    resp = client.post(
        "/api/complaints",
        headers=headers,
        data={
            "title": "Broken streetlight near Paud Phata",
            "description": "Streetlight pole #14 has been dark for 4 nights causing visibility issues.",
            "category": "Streetlight",
            "location_name": "Paud Phata, Kothrud, Pune",
            "latitude": "18.5089",
            "longitude": "73.8165",
            "photo": (png_buf, "streetlight.png", "image/png"),
        },
        content_type="multipart/form-data",
    )
    assert resp.status_code == 201
    complaint = resp.get_json()["complaint"]
    assert complaint["complaint_number"].startswith("CF-")
    assert complaint["status"] == "Pending"
    assert complaint["photo_path"].startswith("/api/uploads/")

    # Photo is retrievable via upload endpoint
    photo_resp = client.get(complaint["photo_path"])
    assert photo_resp.status_code == 200

    # Citizen sees it in /my
    my_resp = client.get("/api/complaints/my", headers=headers)
    assert my_resp.status_code == 200
    numbers = [c["complaint_number"] for c in my_resp.get_json()["items"]]
    assert complaint["complaint_number"] in numbers


def test_invalid_photo_upload_rejected(client):
    citizen_token = login_as(client, "ananya.kulkarni@civicfix.in", "Citizen@123")
    headers = {"Authorization": f"Bearer {citizen_token}"}

    resp = client.post(
        "/api/complaints",
        headers=headers,
        data={
            "title": "Test invalid image upload",
            "description": "Trying to upload a plain text file disguised as png.",
            "category": "Other",
            "location_name": "Kothrud, Pune",
            "latitude": "18.5074",
            "longitude": "73.8077",
            "photo": (BytesIO(b"not-an-image"), "fake.png", "image/png"),
        },
        content_type="multipart/form-data",
    )
    assert resp.status_code == 400


def test_citizen_access_restrictions(client):
    ananya_token = login_as(client, "ananya.kulkarni@civicfix.in", "Citizen@123")
    rohan_token = login_as(client, "rohan.joshi@civicfix.in", "Citizen@123")

    # Citizen cannot list all complaints
    all_resp = client.get(
        "/api/complaints", headers={"Authorization": f"Bearer {ananya_token}"}
    )
    assert all_resp.status_code == 403

    # Citizen cannot access admin analytics
    stats_resp = client.get(
        "/api/dashboard/stats", headers={"Authorization": f"Bearer {ananya_token}"}
    )
    assert stats_resp.status_code == 403

    # Find a complaint owned by Rohan
    rohan_my = client.get(
        "/api/complaints/my", headers={"Authorization": f"Bearer {rohan_token}"}
    )
    rohan_complaint_id = rohan_my.get_json()["items"][0]["id"]

    # Ananya cannot view Rohan's complaint or history or update status
    forbidden_detail = client.get(
        f"/api/complaints/{rohan_complaint_id}",
        headers={"Authorization": f"Bearer {ananya_token}"},
    )
    assert forbidden_detail.status_code == 403

    forbidden_history = client.get(
        f"/api/complaints/{rohan_complaint_id}/history",
        headers={"Authorization": f"Bearer {ananya_token}"},
    )
    assert forbidden_history.status_code == 403

    forbidden_status = client.put(
        f"/api/complaints/{rohan_complaint_id}/status",
        headers={"Authorization": f"Bearer {ananya_token}"},
        json={"status": "Resolved"},
    )
    assert forbidden_status.status_code == 403


def test_admin_permissions_status_updates_and_notifications(client):
    citizen_token = login_as(client, "ananya.kulkarni@civicfix.in", "Citizen@123")
    admin_token = login_as(client, "admin@civicfix.in", "Admin@123")

    # Citizen submits a new complaint
    create_resp = client.post(
        "/api/complaints",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={
            "title": "Water leak near Karve statue",
            "description": "Continuous pipe leakage soaking pedestrian crossing at Karve statue.",
            "category": "Water Leakage",
            "location_name": "Karve Statue, Kothrud, Pune",
            "latitude": 18.5062,
            "longitude": 73.8124,
        },
    )
    assert create_resp.status_code == 201
    complaint_id = create_resp.get_json()["complaint"]["id"]
    comp_number = create_resp.get_json()["complaint"]["complaint_number"]

    # Admin can view all complaints
    admin_all = client.get(
        "/api/complaints", headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert admin_all.status_code == 200
    assert admin_all.get_json()["total"] >= 17

    # Admin updates status to In Progress, then Resolved
    upd1 = client.put(
        f"/api/complaints/{complaint_id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "In Progress", "admin_remarks": "Water crew dispatched."},
    )
    assert upd1.status_code == 200
    assert upd1.get_json()["complaint"]["status"] == "In Progress"

    upd2 = client.put(
        f"/api/complaints/{complaint_id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "Resolved", "admin_remarks": "Joint sealed and tested."},
    )
    assert upd2.status_code == 200
    assert upd2.get_json()["complaint"]["status"] == "Resolved"

    # History contains 3 transitions (Pending -> In Progress -> Resolved)
    hist_resp = client.get(
        f"/api/complaints/{complaint_id}/history",
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert hist_resp.status_code == 200
    statuses = [item["new_status"] for item in hist_resp.get_json()["items"]]
    assert statuses == ["Pending", "In Progress", "Resolved"]

    # Citizen received notifications and can mark read / read-all
    notif_resp = client.get(
        "/api/notifications", headers={"Authorization": f"Bearer {citizen_token}"}
    )
    assert notif_resp.status_code == 200
    notifs = notif_resp.get_json()["items"]
    assert any(comp_number in n["message"] and "Resolved" in n["message"] for n in notifs)
    first_unread = next(n for n in notifs if not n["read_status"])

    read_one = client.put(
        f"/api/notifications/{first_unread['id']}/read",
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert read_one.status_code == 200
    assert read_one.get_json()["notification"]["read_status"] is True

    read_all = client.put(
        "/api/notifications/read-all",
        headers={"Authorization": f"Bearer {citizen_token}"},
    )
    assert read_all.status_code == 200
    assert read_all.get_json()["unread_count"] == 0

    # Admin dashboard endpoints return live calculated stats
    stats = client.get(
        "/api/dashboard/stats", headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert stats.status_code == 200
    assert stats.get_json()["total_complaints"] >= 17

    cat_stats = client.get(
        "/api/dashboard/category-stats", headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert cat_stats.status_code == 200
    assert len(cat_stats.get_json()["items"]) == 6

    monthly_stats = client.get(
        "/api/dashboard/monthly-stats", headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert monthly_stats.status_code == 200
    assert len(monthly_stats.get_json()["items"]) >= 1
