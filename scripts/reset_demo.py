"""CLI script to reset and re-seed the CivicFix Lite SQLite database."""

import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)

from app import create_app  # noqa: E402
from app.seed import reset_and_seed  # noqa: E402

if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        reset_and_seed(upload_folder=app.config["UPLOAD_FOLDER"])
        print("Reset and re-seeded CivicFix Lite database successfully.")
