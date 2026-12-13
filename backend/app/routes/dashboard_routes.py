"""Administrative analytics endpoints computed from live SQLite records."""

from collections import defaultdict
from datetime import datetime

from flask import Blueprint, jsonify, request

from app.middleware.auth import role_required
from app.models.complaint import VALID_CATEGORIES, VALID_STATUSES, Complaint
from app.models.complaint_update import ComplaintUpdate

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


def _filtered_complaints():
    query = Complaint.query
    category = request.args.get("category")
    status = request.args.get("status")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")

    if category and category != "All":
        query = query.filter(Complaint.category == category)
    if status and status != "All":
        query = query.filter(Complaint.status == status)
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

    return query.order_by(Complaint.created_at.desc()).all()


@dashboard_bp.get("/stats")
@role_required("admin")
def get_dashboard_stats():
    complaints = _filtered_complaints()
    total = len(complaints)
    pending = sum(1 for c in complaints if c.status == "Pending")
    in_progress = sum(1 for c in complaints if c.status == "In Progress")
    resolved = sum(1 for c in complaints if c.status == "Resolved")
    rejected = sum(1 for c in complaints if c.status == "Rejected")
    resolution_percentage = round((resolved / total) * 100, 1) if total > 0 else 0.0

    status_counts = {s: 0 for s in VALID_STATUSES}
    for c in complaints:
        status_counts[c.status] = status_counts.get(c.status, 0) + 1

    recent_complaints = [c.to_dict() for c in complaints[:6]]

    filtered_ids = {c.id for c in complaints}
    recent_updates_raw = (
        ComplaintUpdate.query.order_by(ComplaintUpdate.updated_at.desc()).limit(30).all()
    )
    recent_updates = []
    for upd in recent_updates_raw:
        if filtered_ids and upd.complaint_id not in filtered_ids:
            continue
        item = upd.to_dict()
        item["complaint_number"] = upd.complaint.complaint_number if upd.complaint else None
        item["complaint_title"] = upd.complaint.title if upd.complaint else None
        recent_updates.append(item)
        if len(recent_updates) >= 6:
            break

    return (
        jsonify(
            {
                "total_complaints": total,
                "pending_complaints": pending,
                "in_progress_complaints": in_progress,
                "resolved_complaints": resolved,
                "rejected_complaints": rejected,
                "resolution_percentage": resolution_percentage,
                "status_distribution": [
                    {"status": s, "count": status_counts[s]} for s in VALID_STATUSES
                ],
                "recent_complaints": recent_complaints,
                "recent_updates": recent_updates,
            }
        ),
        200,
    )


@dashboard_bp.get("/category-stats")
@role_required("admin")
def get_category_stats():
    complaints = _filtered_complaints()
    counts = {cat: 0 for cat in VALID_CATEGORIES}
    for c in complaints:
        counts[c.category] = counts.get(c.category, 0) + 1

    return (
        jsonify(
            {
                "items": [
                    {"category": cat, "count": counts[cat]} for cat in VALID_CATEGORIES
                ]
            }
        ),
        200,
    )


@dashboard_bp.get("/monthly-stats")
@role_required("admin")
def get_monthly_stats():
    complaints = _filtered_complaints()
    buckets: dict[str, dict] = defaultdict(
        lambda: {"total": 0, "resolved": 0, "pending": 0, "in_progress": 0, "rejected": 0}
    )

    for c in complaints:
        if not c.created_at:
            continue
        key = c.created_at.strftime("%Y-%m")
        buckets[key]["total"] += 1
        if c.status == "Resolved":
            buckets[key]["resolved"] += 1
        elif c.status == "Pending":
            buckets[key]["pending"] += 1
        elif c.status == "In Progress":
            buckets[key]["in_progress"] += 1
        elif c.status == "Rejected":
            buckets[key]["rejected"] += 1

    items = []
    for month_key in sorted(buckets.keys()):
        dt = datetime.strptime(month_key, "%Y-%m")
        items.append(
            {
                "month": dt.strftime("%b %Y"),
                "month_key": month_key,
                **buckets[month_key],
            }
        )

    return jsonify({"items": items}), 200
