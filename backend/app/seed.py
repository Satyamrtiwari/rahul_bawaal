from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.config import settings
from app.constants import CATEGORY_MAP, ComplaintStatus, WARD_MAP
from app.models import AdminUser, Complaint, StatusHistory
from app.security import hash_password
from app.services.ticket_service import generate_next_ticket_id

DEMO_COMPLAINTS = [
    {
        "full_name": "संदीप पाटील (Sandeep Patil)",
        "mobile_number": "9822101122",
        "ward_code": "jawaharnagar",
        "exact_address": "गल्ली क्र. ३, हायस्कूल जवळ / Lane 3, near Jawaharnagar High School",
        "category_code": "water_supply",
        "description": "जवाहरनगर गल्ली क्र. ३ मध्ये गेल्या तीन दिवसांपासून पाणी पुरवठा कमी दाबाने होत आहे. Low water pressure in Lane 3 for 3 days.",
        "status": ComplaintStatus.IN_PROGRESS.value,
        "admin_remark": "Water supply engineer informed; valve inspection scheduled tomorrow morning.",
        "days_ago": 3,
    },
    {
        "full_name": "प्रिया कुलकर्णी (Priya Kulkarni)",
        "mobile_number": "9890456712",
        "ward_code": "gaonbhag",
        "exact_address": "मुख्य चौक, मारुती मंदिर जवळ / Main Chowk, near Maruti Temple",
        "category_code": "streetlights",
        "description": "गावभाग मुख्य चौकातील ३ पथदिवे बंद असल्याने रात्री नागरिकांना त्रास होत आहे. 3 streetlights not working at main chowk.",
        "status": ComplaintStatus.RESOLVED.value,
        "admin_remark": "LED bulbs replaced and tested working by municipal electrical team.",
        "days_ago": 5,
    },
    {
        "full_name": "अमित जाधव (Amit Jadhav)",
        "mobile_number": "9765334455",
        "ward_code": "kabnur",
        "exact_address": "जिल्हा परिषद शाळेसमोर / Opposite ZP School, Kabnur",
        "category_code": "roads_potholes",
        "description": "कबनूर शाळेसमोर मोठ्या खड्ड्यांमुळे अपघाताची शक्यता निर्माण झाली आहे. Large potholes near Kabnur school road.",
        "status": ComplaintStatus.PENDING.value,
        "admin_remark": None,
        "days_ago": 1,
    },
    {
        "full_name": "महेश शिंदे (Mahesh Shinde)",
        "mobile_number": "9422098765",
        "ward_code": "shahapur",
        "exact_address": "खंजीरे औद्योगिक वसाहत रोड / Khanjire Industrial Estate Road",
        "category_code": "drainage_garbage",
        "description": "शहापूर औद्योगिक वसाहतीजवळ गटार तुंबल्यामुळे दुर्गंधी पसरली आहे. Blocked drainage causing overflow near industrial road.",
        "status": ComplaintStatus.IN_PROGRESS.value,
        "admin_remark": "Sanitation squad assigned; desilting work started.",
        "days_ago": 2,
    },
    {
        "full_name": "स्नेहा देशमुख (Sneha Deshmukh)",
        "mobile_number": "9011223344",
        "ward_code": "vikas_nagar",
        "exact_address": "महानगरपालिका कार्यालयाजवळ, रोड क्र. २ / Near IMC Office, Road 2",
        "category_code": "electricity",
        "description": "विकास नगर परिसरात वारंवार वीज खंडित होत आहे. Frequent voltage fluctuations and power cuts in evening.",
        "status": ComplaintStatus.PENDING.value,
        "admin_remark": None,
        "days_ago": 0,
    },
    {
        "full_name": "राजेश कदम (Rajesh Kadam)",
        "mobile_number": "9850123456",
        "ward_code": "kagwade_mala",
        "exact_address": "क्रॉस रोड ३, सिटी हॉस्पिटल मागे / Cross Road 3, behind City Hospital",
        "category_code": "health_sanitation",
        "description": "कागवाडे मळा येथे डासांचा प्रादुर्भाव वाढल्याने फवारणीची गरज आहे. Mosquito fogging requested urgently.",
        "status": ComplaintStatus.RESOLVED.value,
        "admin_remark": "Fogging drive completed across Kagwade Mala lanes.",
        "days_ago": 6,
    },
]


def seed_admin_user(db: Session) -> None:
    existing = db.scalar(
        select(AdminUser).where(AdminUser.username == settings.admin_username)
    )
    if existing is None:
        db.add(
            AdminUser(
                username=settings.admin_username,
                full_name=settings.admin_full_name,
                password_hash=hash_password(settings.admin_password),
                role="admin",
            )
        )
        db.commit()


def seed_demo_complaints(db: Session) -> None:
    count = db.scalar(select(func.count(Complaint.id))) or 0
    if count > 0:
        return

    now = datetime.now(timezone.utc)
    for entry in DEMO_COMPLAINTS:
        ward = WARD_MAP[entry["ward_code"]]
        category = CATEGORY_MAP[entry["category_code"]]
        created_at = now - timedelta(days=entry["days_ago"])
        ticket_id = generate_next_ticket_id(db)

        complaint = Complaint(
            ticket_id=ticket_id,
            full_name=entry["full_name"],
            mobile_number=entry["mobile_number"],
            ward_code=ward["code"],
            ward_label_en=ward["label_en"],
            ward_label_mr=ward["label_mr"],
            exact_address=entry.get("exact_address"),
            category_code=category["code"],
            category_label_en=category["label_en"],
            category_label_mr=category["label_mr"],
            description=entry["description"],
            status=entry["status"],
            admin_remark=entry["admin_remark"],
            created_at=created_at,
            updated_at=created_at + timedelta(hours=6),
        )
        db.add(complaint)
        db.flush()

        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                status=ComplaintStatus.PENDING.value,
                note="Ticket registered / तक्रार नोंदवली गेली",
                changed_by="citizen_portal",
                changed_at=created_at,
            )
        )

        if entry["status"] in (
            ComplaintStatus.IN_PROGRESS.value,
            ComplaintStatus.RESOLVED.value,
        ):
            db.add(
                StatusHistory(
                    complaint_id=complaint.id,
                    status=ComplaintStatus.IN_PROGRESS.value,
                    note="Assigned to ward officer / प्रभाग अधिकाऱ्याकडे पाठवले",
                    changed_by=settings.admin_username,
                    changed_at=created_at + timedelta(hours=4),
                )
            )

        if entry["status"] == ComplaintStatus.RESOLVED.value:
            db.add(
                StatusHistory(
                    complaint_id=complaint.id,
                    status=ComplaintStatus.RESOLVED.value,
                    note=entry["admin_remark"] or "Resolved / निवारण झाले",
                    changed_by=settings.admin_username,
                    changed_at=created_at + timedelta(hours=24),
                )
            )

    db.commit()


def ensure_schema_migrations(db: Session) -> None:
    """Safely add exact_address column to pre-existing SQLite databases."""
    columns = {
        row[1] for row in db.execute(text("PRAGMA table_info(complaints)")).all()
    }
    if "exact_address" not in columns:
        db.execute(text("ALTER TABLE complaints ADD COLUMN exact_address VARCHAR(300)"))
        db.commit()


def run_seed(db: Session) -> None:
    ensure_schema_migrations(db)
    seed_admin_user(db)
    seed_demo_complaints(db)
