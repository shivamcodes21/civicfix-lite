"""In-app notification listing and read-state routes."""

from flask import Blueprint, jsonify

from app.extensions import db
from app.middleware.auth import get_current_user, role_required
from app.models.notification import Notification

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@role_required("citizen", "admin")
def list_notifications():
    user = get_current_user()
    items = (
        Notification.query.filter_by(user_id=user.id)
        .order_by(Notification.created_at.desc())
        .limit(100)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=user.id, read_status=False).count()
    return (
        jsonify({"items": [n.to_dict() for n in items], "unread_count": unread_count}),
        200,
    )


@notifications_bp.put("/<int:notification_id>/read")
@role_required("citizen", "admin")
def mark_notification_read(notification_id: int):
    user = get_current_user()
    notif = db.session.get(Notification, notification_id)
    if not notif:
        return jsonify({"error": "Not found", "message": "Notification not found"}), 404
    if notif.user_id != user.id:
        return jsonify({"error": "Forbidden", "message": "Cannot modify another user's notification"}), 403

    notif.read_status = True
    db.session.commit()
    unread_count = Notification.query.filter_by(user_id=user.id, read_status=False).count()
    return jsonify({"notification": notif.to_dict(), "unread_count": unread_count}), 200


@notifications_bp.put("/read-all")
@role_required("citizen", "admin")
def mark_all_read():
    user = get_current_user()
    Notification.query.filter_by(user_id=user.id, read_status=False).update({"read_status": True})
    db.session.commit()
    return jsonify({"unread_count": 0, "message": "All notifications marked as read"}), 200
