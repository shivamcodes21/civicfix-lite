"""Idempotent sample demonstration data seed for CivicFix Lite (Pune, Maharashtra)."""

from datetime import datetime, timedelta, timezone
import os

from PIL import Image, ImageDraw

from app.extensions import db
from app.models.complaint import Complaint
from app.models.complaint_update import ComplaintUpdate
from app.models.notification import Notification
from app.models.user import User


def _create_sample_photo(upload_folder: str, filename: str, title: str, accent_rgb: tuple[int, int, int]) -> str:
    """Create a clean demonstration PNG photo in UPLOAD_FOLDER if missing."""
    os.makedirs(upload_folder, exist_ok=True)
    dest = os.path.join(upload_folder, filename)
    if not os.path.isfile(dest):
        img = Image.new("RGB", (640, 360), color=(15, 30, 54))
        draw = ImageDraw.Draw(img)
        draw.rectangle([0, 230, 640, 360], fill=(30, 41, 59))
        draw.rectangle([28, 28, 612, 200], outline=accent_rgb, width=4)
        draw.ellipse([260, 120, 380, 220], fill=accent_rgb)
        draw.text((48, 52), "CivicFix Pune Field Evidence", fill=(255, 255, 255))
        draw.text((48, 84), title[:48], fill=(186, 230, 253))
        img.save(dest, format="PNG")
    return f"/api/uploads/{filename}"


def ensure_seeded(upload_folder: str | None = None) -> bool:
    """Seed demo users, 16 Pune complaints, history, and notifications if DB is empty."""
    if User.query.first() is not None:
        return False
    _populate_demo_data(upload_folder=upload_folder)
    return True


def reset_and_seed(upload_folder: str | None = None) -> None:
    """Drop all tables, recreate schema, and seed fresh demo records."""
    db.drop_all()
    db.create_all()
    _populate_demo_data(upload_folder=upload_folder)


def _populate_demo_data(upload_folder: str | None = None) -> None:
    now = datetime.now(timezone.utc)

    # 1. Users (1 Admin + 3 Citizens)
    admin = User(
        name="Vikram Deshmukh",
        email="admin@civicfix.in",
        role="admin",
    )
    admin.set_password("Admin@123")

    citizens_data = [
        ("Ananya Kulkarni", "ananya.kulkarni@civicfix.in"),
        ("Rohan Joshi", "rohan.joshi@civicfix.in"),
        ("Meera Patil", "meera.patil@civicfix.in"),
    ]
    citizens: list[User] = []
    for name, email in citizens_data:
        citizen = User(name=name, email=email, role="citizen")
        citizen.set_password("Citizen@123")
        citizens.append(citizen)

    db.session.add(admin)
    db.session.add_all(citizens)
    db.session.flush()

    # Optional sample demonstration photographs
    sample_photos = {}
    if upload_folder:
        photo_specs = [
            ("demo_pothole.png", "Kothrud Road Pothole", (239, 68, 68)),
            ("demo_garbage.png", "Shivajinagar Waste Overflow", (245, 158, 11)),
            ("demo_streetlight.png", "Baner Streetlight Outage", (57, 133, 214)),
            ("demo_water.png", "Sinhagad Road Water Leakage", (22, 163, 106)),
        ]
        for fname, label, rgb in photo_specs:
            sample_photos[fname] = _create_sample_photo(upload_folder, fname, label, rgb)

    # 2. 16 Realistic Pune, Maharashtra Complaints across categories, statuses, and months
    # Tuple: (num, citizen_idx, title, desc, category, location_name, lat, lng, status, days_ago, photo_key, remarks)
    sample_complaints = [
        (
            "CF-001", 0,
            "Deep pothole outside Fergusson College gate",
            "Large crater pothole on FC Road causing two-wheelers to skid during evening peak hours.",
            "Road/Pothole", "Fergusson College Road, Deccan Gymkhana, Pune", 18.5226, 73.8412,
            "In Progress", 4, "demo_pothole.png",
            "Road patching crew inspected site and scheduled hot-mix asphalt repair.",
        ),
        (
            "CF-002", 0,
            "Overflowing garbage bin near Kothrud bus stand",
            "Municipal waste container has not been cleared for three days, creating foul odor near shops.",
            "Garbage/Sanitation", "Karve Road, Kothrud Stand, Pune", 18.5074, 73.8077,
            "Pending", 1, "demo_garbage.png",
            None,
        ),
        (
            "CF-003", 1,
            "Non-functional streetlights along Baner High Street",
            "Four consecutive LED streetlight poles are dark near Pancard Club junction creating safety risk.",
            "Streetlight", "Baner High Street, Baner, Pune", 18.5590, 73.7868,
            "Resolved", 18, "demo_streetlight.png",
            "Electrical team replaced faulty feeder fuse and restored all 4 LED fixtures.",
        ),
        (
            "CF-004", 1,
            "Main water pipeline leakage near Rajaram Bridge",
            "Continuous clean water leakage from underground municipal valve flooding the service lane.",
            "Water Leakage", "Sinhagad Road, Rajaram Bridge, Pune", 18.4865, 73.8295,
            "In Progress", 6, "demo_water.png",
            "Valve pressure isolated; pipe joint replacement underway.",
        ),
        (
            "CF-005", 2,
            "Blocked stormwater drain at Shivajinagar chowk",
            "Rainwater stagnating over carriageway due to plastic debris clogging the roadside storm drain.",
            "Drainage", "JM Road, Shivajinagar, Pune", 18.5314, 73.8446,
            "Resolved", 25, None,
            "Drain desilted and grating cleared by sanitation and drainage unit.",
        ),
        (
            "CF-006", 2,
            "Broken footpath railing near Swargate metro gate",
            "Damaged pedestrian safety railing posing hazard to commuters exiting Swargate bus terminal.",
            "Other", "Swargate Terminal Road, Pune", 18.5018, 73.8636,
            "Pending", 2, None,
            None,
        ),
        (
            "CF-007", 0,
            "Road cave-in near Viman Nagar Symbiosis lane",
            "Asphalt surface sunk by 6 inches around a manhole cover near the college junction.",
            "Road/Pothole", "Viman Nagar Road, Pune", 18.5679, 73.9143,
            "Resolved", 38, "demo_pothole.png",
            "Manhole collar reconstructed and surface resurfaced.",
        ),
        (
            "CF-008", 1,
            "Illegal construction waste dumping in Wakad",
            "Debris and household garbage dumped beside the morning walk track near Datta Mandir road.",
            "Garbage/Sanitation", "Datta Mandir Road, Wakad, Pune", 18.5987, 73.7618,
            "Pending", 3, "demo_garbage.png",
            None,
        ),
        (
            "CF-009", 2,
            "Flickering streetlight pole near Aundh ITI road",
            "Streetlight keeps tripping every 5 minutes and sparks during light drizzle.",
            "Streetlight", "ITI Road, Aundh, Pune", 18.5602, 73.8037,
            "In Progress", 8, None,
            "Technician dispatched with bucket truck to replace ballast.",
        ),
        (
            "CF-010", 0,
            "Water meter chamber leak in Koregaon Park Lane 5",
            "Continuous water seepage from damaged chamber cover making footpath slippery.",
            "Water Leakage", "Lane 5, Koregaon Park, Pune", 18.5362, 73.8940,
            "Resolved", 45, None,
            "Replaced washer gasket and sealed chamber.",
        ),
        (
            "CF-011", 1,
            "Open sewage manhole cover in Hadapsar",
            "Missing cast-iron cover on residential lane near Magarpatta corner.",
            "Drainage", "Magarpatta Road, Hadapsar, Pune", 18.5018, 73.9260,
            "Resolved", 12, None,
            "New heavy-duty FRP manhole cover installed and secured.",
        ),
        (
            "CF-012", 2,
            "Private society internal garden bench request",
            "Request to repair private gated apartment clubhouse seating inside private premises.",
            "Other", "Pashan Sus Road, Pune", 18.5416, 73.7924,
            "Rejected", 32, None,
            "Location falls inside private housing society jurisdiction rather than municipal property.",
        ),
        (
            "CF-013", 0,
            "Multiple potholes near Karve Nagar canal road",
            "Uneven road patch after utility digging makes braking difficult for school buses.",
            "Road/Pothole", "Canal Road, Karve Nagar, Pune", 18.4914, 73.8205,
            "Pending", 5, None,
            None,
        ),
        (
            "CF-014", 1,
            "Missed door-to-door waste collection in Camp",
            "Commercial lane bins overflowing behind MG Road market area.",
            "Garbage/Sanitation", "MG Road, Camp, Pune", 18.5167, 73.8794,
            "Resolved", 58, None,
            "Additional morning compactor round assigned to Camp beat.",
        ),
        (
            "CF-015", 2,
            "Dark pedestrian underpass near Yerwada",
            "Three tube lights inside pedestrian subway are fused and need replacement.",
            "Streetlight", "Nagar Road, Yerwada, Pune", 18.5529, 73.8797,
            "Pending", 2, "demo_streetlight.png",
            None,
        ),
        (
            "CF-016", 0,
            "Drainage backflow near Katraj dairy chowk",
            "Stormwater chamber overflowing onto service road near bus stop.",
            "Drainage", "Satara Road, Katraj, Pune", 18.4575, 73.8677,
            "Rejected", 65, None,
            "Duplicate report merged with ongoing highway authority maintenance ticket.",
        ),
    ]

    for (
        comp_num,
        c_idx,
        title,
        desc,
        category,
        loc_name,
        lat,
        lng,
        status,
        days_ago,
        photo_key,
        remarks,
    ) in sample_complaints:
        created_dt = now - timedelta(days=days_ago)
        updated_dt = created_dt + timedelta(hours=6) if status != "Pending" else created_dt
        citizen = citizens[c_idx]

        complaint = Complaint(
            complaint_number=comp_num,
            user_id=citizen.id,
            title=title,
            description=desc,
            category=category,
            photo_path=sample_photos.get(photo_key) if photo_key else None,
            latitude=lat,
            longitude=lng,
            location_name=loc_name,
            status=status,
            created_at=created_dt,
            updated_at=updated_dt,
        )
        db.session.add(complaint)
        db.session.flush()

        # Initial Pending update
        db.session.add(
            ComplaintUpdate(
                complaint_id=complaint.id,
                previous_status=None,
                new_status="Pending",
                admin_remarks="Complaint submitted by citizen and logged in CivicFix Pune.",
                updated_at=created_dt,
            )
        )

        if status == "In Progress":
            db.session.add(
                ComplaintUpdate(
                    complaint_id=complaint.id,
                    previous_status="Pending",
                    new_status="In Progress",
                    admin_remarks=remarks,
                    updated_at=updated_dt,
                )
            )
            db.session.add(
                Notification(
                    user_id=citizen.id,
                    complaint_id=complaint.id,
                    message=f"Status for complaint {comp_num} changed from Pending to In Progress. Remarks: {remarks}",
                    read_status=False,
                    created_at=updated_dt,
                )
            )
        elif status == "Resolved":
            mid_dt = created_dt + timedelta(hours=3)
            db.session.add(
                ComplaintUpdate(
                    complaint_id=complaint.id,
                    previous_status="Pending",
                    new_status="In Progress",
                    admin_remarks="Municipal field crew dispatched for resolution.",
                    updated_at=mid_dt,
                )
            )
            db.session.add(
                ComplaintUpdate(
                    complaint_id=complaint.id,
                    previous_status="In Progress",
                    new_status="Resolved",
                    admin_remarks=remarks,
                    updated_at=updated_dt,
                )
            )
            db.session.add(
                Notification(
                    user_id=citizen.id,
                    complaint_id=complaint.id,
                    message=f"Complaint {comp_num} ('{title}') has been marked Resolved. Remarks: {remarks}",
                    read_status=days_ago > 20,
                    created_at=updated_dt,
                )
            )
        elif status == "Rejected":
            db.session.add(
                ComplaintUpdate(
                    complaint_id=complaint.id,
                    previous_status="Pending",
                    new_status="Rejected",
                    admin_remarks=remarks,
                    updated_at=updated_dt,
                )
            )
            db.session.add(
                Notification(
                    user_id=citizen.id,
                    complaint_id=complaint.id,
                    message=f"Complaint {comp_num} ('{title}') was Rejected. Remarks: {remarks}",
                    read_status=True,
                    created_at=updated_dt,
                )
            )
        else:
            # Pending complaint notifications for citizen & admin
            db.session.add(
                Notification(
                    user_id=citizen.id,
                    complaint_id=complaint.id,
                    message=f"Your complaint {comp_num} ('{title}') has been submitted and is Pending review.",
                    read_status=False,
                    created_at=created_dt,
                )
            )
            db.session.add(
                Notification(
                    user_id=admin.id,
                    complaint_id=complaint.id,
                    message=f"New complaint {comp_num} ({category}) reported at {loc_name}.",
                    read_status=False,
                    created_at=created_dt,
                )
            )

    db.session.commit()
