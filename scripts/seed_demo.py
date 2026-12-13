"""Idempotent CLI script to seed CivicFix Lite sample demonstration data."""

import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)

from app import create_app  # noqa: E402
from app.seed import ensure_seeded  # noqa: E402

if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        seeded = ensure_seeded(upload_folder=app.config["UPLOAD_FOLDER"])
        print("Seeded sample data." if seeded else "Database already contains users; skipping seed.")
