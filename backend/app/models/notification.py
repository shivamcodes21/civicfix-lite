"""Notification model for database-backed citizen and admin alerts."""

from datetime import datetime, timezone

from app.extensions import db


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    complaint_id = db.Column(
        db.Integer, db.ForeignKey("complaints.id"), nullable=True, index=True
    )
    message = db.Column(db.Text, nullable=False)
    read_status = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    user = db.relationship("User", back_populates="notifications")
    complaint = db.relationship("Complaint", back_populates="notifications")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "complaint_id": self.complaint_id,
            "complaint_number": self.complaint.complaint_number if self.complaint else None,
            "complaint_title": self.complaint.title if self.complaint else None,
            "complaint_status": self.complaint.status if self.complaint else None,
            "message": self.message,
            "read_status": self.read_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
