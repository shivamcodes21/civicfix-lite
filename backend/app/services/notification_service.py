"""Database-backed in-app notification helpers."""

from app.extensions import db
from app.models.notification import Notification
from app.models.user import User


def create_notification(user_id: int, complaint_id: int | None, message: str) -> Notification:
    """Create and stage a notification record for a specific user."""
    notif = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        message=message,
        read_status=False,
    )
    db.session.add(notif)
    return notif


def notify_admins(complaint_id: int | None, message: str) -> list[Notification]:
    """Create a notification for every administrator account."""
    admins = User.query.filter_by(role="admin").all()
    created = []
    for admin in admins:
        created.append(create_notification(admin.id, complaint_id, message))
    return created
