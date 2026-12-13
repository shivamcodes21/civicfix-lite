"""End-to-end verification script covering the 14-step CivicFix Lite presentation flow."""

from io import BytesIO
import os
import sys
import tempfile

from PIL import Image

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)

from app import create_app  # noqa: E402
from app.config import Config  # noqa: E402
from app.extensions import db  # noqa: E402
from app.seed import reset_and_seed  # noqa: E402


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp_dir:
        db_path = os.path.join(tmp_dir, "verify_e2e.db")
        upload_dir = os.path.join(tmp_dir, "uploads")

        class VerifyConfig(Config):
            TESTING = True
            AUTO_SEED = False
            SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
            UPLOAD_FOLDER = upload_dir

        app = create_app(VerifyConfig)
        with app.app_context():
            reset_and_seed(upload_folder=upload_dir)

        client = app.test_client()

        # 1. Health check
        health = client.get("/api/health")
        assert health.status_code == 200, health.get_json()
        assert health.get_json()["checks"]["database"]["status"] == "up"

        # 2. Citizen login
        cit_login = client.post(
            "/api/auth/login",
            json={"email": "ananya.kulkarni@civicfix.in", "password": "Citizen@123"},
        )
        assert cit_login.status_code == 200
        cit_token = cit_login.get_json()["access_token"]
        cit_headers = {"Authorization": f"Bearer {cit_token}"}

        # 3. Citizen submits complaint with photo and Pune coordinates
        img_buf = BytesIO()
        Image.new("RGB", (120, 90), color=(239, 68, 68)).save(img_buf, format="PNG")
        img_buf.seek(0)

        create_res = client.post(
            "/api/complaints",
            headers=cit_headers,
            data={
                "title": "Demo pothole near Kothrud depot",
                "description": "Large pothole slowing morning traffic near bus depot.",
                "category": "Road/Pothole",
                "location_name": "Kothrud Depot, Pune",
                "latitude": "18.5074",
                "longitude": "73.8077",
                "photo": (img_buf, "pothole.png", "image/png"),
            },
            content_type="multipart/form-data",
        )
        assert create_res.status_code == 201, create_res.get_json()
        created = create_res.get_json()["complaint"]
        cid = created["id"]
        cnum = created["complaint_number"]
        assert created["status"] == "Pending"

        # 4. Admin login
        adm_login = client.post(
            "/api/auth/login",
            json={"email": "admin@civicfix.in", "password": "Admin@123"},
        )
        assert adm_login.status_code == 200
        adm_token = adm_login.get_json()["access_token"]
        adm_headers = {"Authorization": f"Bearer {adm_token}"}

        # 5. Admin inspects photo and updates to In Progress, then Resolved
        photo_res = client.get(created["photo_path"])
        assert photo_res.status_code == 200
        photo_res.close()

        upd1 = client.put(
            f"/api/complaints/{cid}/status",
            headers=adm_headers,
            json={"status": "In Progress", "admin_remarks": "Crew dispatched."},
        )
        assert upd1.status_code == 200

        upd2 = client.put(
            f"/api/complaints/{cid}/status",
            headers=adm_headers,
            json={"status": "Resolved", "admin_remarks": "Pothole repaired."},
        )
        assert upd2.status_code == 200

        # 6. Citizen verifies notification & status history
        notifs = client.get("/api/notifications", headers=cit_headers).get_json()["items"]
        assert any(cnum in n["message"] and "Resolved" in n["message"] for n in notifs)

        hist = client.get(f"/api/complaints/{cid}/history", headers=cit_headers).get_json()["items"]
        assert [h["new_status"] for h in hist] == ["Pending", "In Progress", "Resolved"]

        # 7. Admin analytics reflects 17 complaints
        stats = client.get("/api/dashboard/stats", headers=adm_headers).get_json()
        assert stats["total_complaints"] == 17

        # Clean up SQLAlchemy engine connections before TempDir cleanup on Windows
        with app.app_context():
            db.session.remove()
            db.engine.dispose()

    print("CivicFix Lite E2E verification passed successfully!")


if __name__ == "__main__":
    main()
