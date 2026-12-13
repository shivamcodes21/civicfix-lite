"""Complaint submission, retrieval, status update, and history routes."""

from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import or_

from app.extensions import db
from app.middleware.auth import get_current_user, role_required
from app.models.complaint import VALID_CATEGORIES, VALID_STATUSES, Complaint
from app.models.complaint_update import ComplaintUpdate
from app.services.notification_service import create_notification, notify_admins
from app.utils.file_upload import save_uploaded_image

complaints_bp = Blueprint("complaints", __name__, url_prefix="/api/complaints")


def _generate_complaint_number() -> str:
    latest = Complaint.query.order_by(Complaint.id.desc()).first()
    next_num = (latest.id + 1) if latest else 1
    candidate = f"CF-{next_num:03d}"
    while Complaint.query.filter_by(complaint_number=candidate).first() is not None:
        next_num += 1
        candidate = f"CF-{next_num:03d}"
    return candidate


def _apply_filters(query):
    search = (request.args.get("search") or "").strip()
    category = request.args.get("category")
    status = request.args.get("status")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")

    if status and status != "All":
        query = query.filter(Complaint.status == status)
    if category and category != "All":
        query = query.filter(Complaint.category == category)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Complaint.complaint_number.ilike(pattern),
                Complaint.title.ilike(pattern),
                Complaint.description.ilike(pattern),
                Complaint.location_name.ilike(pattern),
            )
        )
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from)
            query = query.filter(Complaint.created_at >= dt_from)
        except ValueError:
            pass
    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to)
            if dt_to.hour == 0 and dt_to.minute == 0 and dt_to.second == 0 and "T" not in date_to:
                dt_to = dt_to.replace(hour=23, minute=59, second=59)
            query = query.filter(Complaint.created_at <= dt_to)
        except ValueError:
            pass
    return query


@complaints_bp.post("")
@role_required("citizen", "admin")
def create_complaint():
    user = get_current_user()
    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        photo_file = request.files.get("photo")
    else:
        data = request.get_json(silent=True) or {}
        photo_file = None

    title = str(data.get("title") or "").strip()
    description = str(data.get("description") or "").strip()
    category = str(data.get("category") or "").strip()
    location_name = str(data.get("location_name") or "").strip()
    raw_lat = data.get("latitude")
    raw_lng = data.get("longitude")

    if len(title) < 4:
        return jsonify({"error": "Validation error", "message": "Complaint title must be at least 4 characters"}), 400
    if len(description) < 10:
        return jsonify({"error": "Validation error", "message": "Description must be at least 10 characters"}), 400
    if category not in VALID_CATEGORIES:
        return jsonify({"error": "Validation error", "message": f"Invalid category. Choose from: {', '.join(VALID_CATEGORIES)}"}), 400
    if len(location_name) < 3:
        return jsonify({"error": "Validation error", "message": "Location name must be at least 3 characters"}), 400

    try:
        latitude = float(raw_lat)
        longitude = float(raw_lng)
    except (TypeError, ValueError):
        return jsonify({"error": "Validation error", "message": "Valid latitude and longitude coordinates are required"}), 400

    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return jsonify({"error": "Validation error", "message": "Latitude/longitude coordinates out of range"}), 400

    photo_path = None
    if photo_file and photo_file.filename:
        try:
            photo_path = save_uploaded_image(photo_file)
        except ValueError as exc:
            return jsonify({"error": "Invalid photo", "message": str(exc)}), 400

    complaint_number = _generate_complaint_number()
    now = datetime.now(timezone.utc)

    complaint = Complaint(
        complaint_number=complaint_number,
        user_id=user.id,
        title=title,
        description=description,
        category=category,
        photo_path=photo_path,
        latitude=round(latitude, 6),
        longitude=round(longitude, 6),
        location_name=location_name,
        status="Pending",
        created_at=now,
        updated_at=now,
    )
    db.session.add(complaint)
    db.session.flush()

    initial_update = ComplaintUpdate(
        complaint_id=complaint.id,
        previous_status=None,
        new_status="Pending",
        admin_remarks="Complaint submitted by citizen and queued for review.",
        updated_at=now,
    )
    db.session.add(initial_update)

    create_notification(
        user.id,
        complaint.id,
        f"Your complaint {complaint.complaint_number} ('{complaint.title}') has been submitted and is Pending review.",
    )
    notify_admins(
        complaint.id,
        f"New complaint {complaint.complaint_number} ({complaint.category}) reported at {complaint.location_name}.",
    )

    db.session.commit()
    current_app.logger.info(
        "Created complaint %s by user_id=%s (%s)", complaint.complaint_number, user.id, complaint.category
    )
    return jsonify({"complaint": complaint.to_dict(include_updates=True)}), 201


@complaints_bp.get("")
@role_required("admin")
def list_all_complaints():
    query = _apply_filters(Complaint.query)
    complaints = query.order_by(Complaint.created_at.desc()).all()
    return jsonify({"items": [c.to_dict() for c in complaints], "total": len(complaints)}), 200


@complaints_bp.get("/my")
@role_required("citizen", "admin")
def list_my_complaints():
    user = get_current_user()
    query = _apply_filters(Complaint.query.filter_by(user_id=user.id))
    complaints = query.order_by(Complaint.created_at.desc()).all()
    return jsonify({"items": [c.to_dict() for c in complaints], "total": len(complaints)}), 200


@complaints_bp.get("/<int:complaint_id>")
@role_required("citizen", "admin")
def get_complaint(complaint_id: int):
    user = get_current_user()
    complaint = db.session.get(Complaint, complaint_id)
    if not complaint:
        return jsonify({"error": "Not found", "message": "Complaint not found"}), 404

    if user.role != "admin" and complaint.user_id != user.id:
        return jsonify({"error": "Forbidden", "message": "You can only view your own complaints"}), 403

    return jsonify({"complaint": complaint.to_dict(include_updates=True)}), 200


@complaints_bp.put("/<int:complaint_id>/status")
@role_required("admin")
def update_complaint_status(complaint_id: int):
    complaint = db.session.get(Complaint, complaint_id)
    if not complaint:
        return jsonify({"error": "Not found", "message": "Complaint not found"}), 404

    data = request.get_json(silent=True) or {}
    new_status = str(data.get("status") or "").strip()
    admin_remarks = str(data.get("admin_remarks") or "").strip() or None

    if new_status not in VALID_STATUSES:
        return jsonify({"error": "Validation error", "message": f"Invalid status. Allowed: {', '.join(VALID_STATUSES)}"}), 400

    previous_status = complaint.status
    if previous_status == new_status and not admin_remarks:
        return jsonify({"error": "Validation error", "message": "Select a new status or enter administrative remarks"}), 400

    now = datetime.now(timezone.utc)
    complaint.status = new_status
    complaint.updated_at = now

    update_record = ComplaintUpdate(
        complaint_id=complaint.id,
        previous_status=previous_status,
        new_status=new_status,
        admin_remarks=admin_remarks,
        updated_at=now,
    )
    db.session.add(update_record)

    remark_suffix = f" Remarks: {admin_remarks}" if admin_remarks else ""
    if new_status == "Resolved":
        msg = f"Complaint {complaint.complaint_number} ('{complaint.title}') has been marked Resolved.{remark_suffix}"
    elif new_status == "Rejected":
        msg = f"Complaint {complaint.complaint_number} ('{complaint.title}') was Rejected.{remark_suffix}"
    else:
        msg = f"Status for complaint {complaint.complaint_number} changed from {previous_status} to {new_status}.{remark_suffix}"

    create_notification(complaint.user_id, complaint.id, msg)
    db.session.commit()

    current_app.logger.info(
        "Complaint %s status updated %s -> %s", complaint.complaint_number, previous_status, new_status
    )
    return jsonify({"complaint": complaint.to_dict(include_updates=True)}), 200


@complaints_bp.get("/<int:complaint_id>/history")
@role_required("citizen", "admin")
def get_complaint_history(complaint_id: int):
    user = get_current_user()
    complaint = db.session.get(Complaint, complaint_id)
    if not complaint:
        return jsonify({"error": "Not found", "message": "Complaint not found"}), 404

    if user.role != "admin" and complaint.user_id != user.id:
        return jsonify({"error": "Forbidden", "message": "You can only view history for your own complaints"}), 403

    history = [u.to_dict() for u in complaint.updates]
    return jsonify({"complaint_number": complaint.complaint_number, "items": history}), 200
