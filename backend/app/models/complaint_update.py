"""ComplaintUpdate model recording status transitions and admin remarks."""

from datetime import datetime, timezone

from app.extensions import db


class ComplaintUpdate(db.Model):
    __tablename__ = "complaint_updates"

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(
        db.Integer, db.ForeignKey("complaints.id"), nullable=False, index=True
    )
    previous_status = db.Column(db.String(30), nullable=True)
    new_status = db.Column(db.String(30), nullable=False)
    admin_remarks = db.Column(db.Text, nullable=True)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    complaint = db.relationship("Complaint", back_populates="updates")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "complaint_id": self.complaint_id,
            "previous_status": self.previous_status,
            "new_status": self.new_status,
            "admin_remarks": self.admin_remarks,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
