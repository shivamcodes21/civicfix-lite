"""Uploaded complaint photograph serving endpoint."""

import os

from flask import Blueprint, abort, current_app, send_from_directory

uploads_bp = Blueprint("uploads", __name__, url_prefix="/api/uploads")


@uploads_bp.get("/<path:filename>")
def serve_upload(filename: str):
    upload_dir = os.path.abspath(current_app.config["UPLOAD_FOLDER"])
    safe_path = os.path.abspath(os.path.join(upload_dir, filename))
    if not safe_path.startswith(upload_dir + os.sep) or not os.path.isfile(safe_path):
        abort(404)
    return send_from_directory(upload_dir, filename)
