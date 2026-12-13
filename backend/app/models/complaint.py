"""Complaint model for CivicFix Lite."""

from datetime import datetime, timezone

from app.extensions import db

VALID_CATEGORIES = (
    "Road/Pothole",
    "Garbage/Sanitation",
    "Streetlight",
    "Water Leakage",
    "Drainage",
    "Other",
)

VALID_STATUSES = (
    "Pending",
    "In Progress",
    "Resolved",
    "Rejected",
)


class Complaint(db.Model):
    __tablename__ = "complaints"

    id = db.Column(db.Integer, primary_key=True)
    complaint_number = db.Column(db.String(20), unique=True, nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(60), nullable=False, index=True)
    photo_path = db.Column(db.String(255), nullable=True)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    location_name = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="Pending", index=True)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    citizen = db.relationship("User", back_populates="complaints")
    updates = db.relationship(
        "ComplaintUpdate",
        back_populates="complaint",
        order_by="ComplaintUpdate.updated_at.asc()",
        cascade="all, delete-orphan",
    )
    notifications = db.relationship(
        "Notification",
        back_populates="complaint",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_updates: bool = False) -> dict:
        ordered_updates = list(self.updates or [])
        latest_remarks = None
        for upd in reversed(ordered_updates):
            if upd.admin_remarks:
                latest_remarks = upd.admin_remarks
                break

        data = {
            "id": self.id,
            "complaint_number": self.complaint_number,
            "user_id": self.user_id,
            "citizen_name": self.citizen.name if self.citizen else None,
            "citizen_email": self.citizen.email if self.citizen else None,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "photo_path": self.photo_path,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "location_name": self.location_name,
            "status": self.status,
            "latest_remarks": latest_remarks,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_updates:
            data["updates"] = [u.to_dict() for u in ordered_updates]
        return data
