"""Backend health check and database connectivity endpoint."""

import os
import time
from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify
from sqlalchemy import text

from app.extensions import db

health_bp = Blueprint("health", __name__, url_prefix="/api/health")

START_TIME = time.monotonic()


@health_bp.get("")
def health_check():
    db_ok = False
    db_error = None
    db_dialect = "unknown"
    try:
        db.session.execute(text("SELECT 1"))
        db_ok = True
        db_dialect = db.engine.dialect.name
    except Exception as exc:
        db_error = str(exc)
        current_app.logger.error("Health check DB connectivity error: %s", exc)

    upload_dir = current_app.config.get("UPLOAD_FOLDER", "uploads")
    uploads_writable = os.path.isdir(upload_dir) and os.access(upload_dir, os.W_OK)

    status_code = 200 if db_ok else 503
    return (
        jsonify(
            {
                "status": "healthy" if db_ok else "unhealthy",
                "service": "civicfix-lite-backend",
                "uptime_seconds": round(time.monotonic() - START_TIME, 1),
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "checks": {
                    "database": {
                        "status": "up" if db_ok else "down",
                        "dialect": db_dialect,
                        "error": db_error,
                    },
                    "storage": {
                        "status": "writable" if uploads_writable else "missing",
                        "upload_dir": upload_dir,
                    },
                },
            }
        ),
        status_code,
    )
