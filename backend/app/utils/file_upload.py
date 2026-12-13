"""Secure image upload validation and filesystem storage utilities."""

import os
import uuid
from io import BytesIO

from flask import current_app
from PIL import Image
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

ALLOWED_PIL_FORMATS = {"PNG", "JPEG", "WEBP"}
ALLOWED_MIME_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}


def save_uploaded_image(file_storage: FileStorage) -> str:
    """Validate an uploaded image and store it under UPLOAD_FOLDER, returning its API URL."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No image file provided")

    original_name = secure_filename(file_storage.filename)
    if "." not in original_name:
        raise ValueError("Image must have an extension (.png, .jpg, .jpeg, .webp)")

    ext = original_name.rsplit(".", 1)[1].lower()
    allowed_ext = current_app.config.get("ALLOWED_EXTENSIONS", {"png", "jpg", "jpeg", "webp"})
    if ext not in allowed_ext:
        raise ValueError(
            f"Unsupported file extension '.{ext}'. Allowed: {', '.join(sorted(allowed_ext))}"
        )

    mimetype = (file_storage.mimetype or "").lower().split(";")[0].strip()
    if mimetype and mimetype not in ALLOWED_MIME_TYPES:
        raise ValueError(f"Unsupported MIME type '{mimetype}'. Allowed: PNG, JPEG, WEBP")

    raw_bytes = file_storage.read()
    max_bytes = current_app.config.get("MAX_CONTENT_LENGTH", 5 * 1024 * 1024)
    if not raw_bytes:
        raise ValueError("Uploaded image file is empty")
    if len(raw_bytes) > max_bytes:
        raise ValueError(f"Image exceeds maximum size limit of {max_bytes // (1024 * 1024)} MB")

    # Verify image integrity using Pillow so disguised non-images are rejected
    try:
        img = Image.open(BytesIO(raw_bytes))
        img.verify()
        if (img.format or "").upper() not in ALLOWED_PIL_FORMATS:
            raise ValueError("Invalid image format")
    except Exception as exc:
        raise ValueError(f"Invalid or corrupted image file: {exc}") from exc

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)

    unique_name = f"{uuid.uuid4().hex}.{ext}"
    dest_path = os.path.join(upload_dir, unique_name)
    with open(dest_path, "wb") as out_file:
        out_file.write(raw_bytes)

    return f"/api/uploads/{unique_name}"
