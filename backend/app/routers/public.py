from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.constants import (
    CATEGORY_MAP,
    ComplaintStatus,
    ISSUE_CATEGORIES,
    STATUS_LABEL_MR,
    STATUS_META,
    VALID_CATEGORY_CODES,
    VALID_WARD_CODES,
    WARD_MAP,
    WARDS,
)
from app.database import get_db
from app.models import Complaint, StatusHistory
from app.schemas import (
    BilingualOption,
    ComplaintPublicCreatedResponse,
    ComplaintPublicTrackResponse,
    MetaResponse,
    StatusOption,
    build_photo_url,
    normalize_indian_mobile,
    normalize_ticket_id,
    serialize_history,
)
from app.services.file_service import save_complaint_photo
from app.services.sheets_sync import sync_complaint_created
from app.services.ticket_service import generate_next_ticket_id

router = APIRouter(tags=["Public Portal"])


@router.api_route("/", methods=["GET", "HEAD"])
def root_status():
    return {
        "status": "ok",
        "service": settings.app_name,
        "health": "/health",
        "docs": "/docs",
    }


@router.api_route("/health", methods=["GET", "HEAD"])
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "google_sheets_sync": settings.google_sheets_enabled,
    }


@router.get("/api/v1/meta", response_model=MetaResponse)
def get_portal_meta():
    return MetaResponse(
        portal_title_mr="आपले राहुल साहेब - जनसंवाद व तक्रार निवारण पोर्टल",
        portal_title_en="Aaple Rahul Saheb — Public Grievance Portal",
        wards=[BilingualOption(**w) for w in WARDS],
        categories=[BilingualOption(**c) for c in ISSUE_CATEGORIES],
        statuses=[StatusOption(**s) for s in STATUS_META],
        max_upload_size_mb=settings.max_upload_size_mb,
    )


@router.post(
    "/api/v1/complaints",
    response_model=ComplaintPublicCreatedResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_complaint(
    full_name: str = Form(..., description="Citizen full name"),
    mobile_number: str = Form(..., description="10-digit Indian mobile number"),
    ward_code: str = Form(..., description="Ward / area code from /api/v1/meta"),
    exact_address: str = Form(default="", description="Exact lane / house / landmark address"),
    category_code: str = Form(..., description="Issue category code from /api/v1/meta"),
    description: str = Form(..., description="Detailed complaint description"),
    photo: UploadFile | None = File(default=None, description="Optional complaint photo"),
    db: Session = Depends(get_db),
):
    clean_name = full_name.strip()
    if len(clean_name) < 2 or len(clean_name) > 120:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Full name must be between 2 and 120 characters. / पूर्ण नाव २ ते १२० अक्षरांमध्ये असावे.",
        )

    try:
        clean_mobile = normalize_indian_mobile(mobile_number)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )

    clean_ward = ward_code.strip().lower()
    if clean_ward not in VALID_WARD_CODES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid ward/area selected. / कृपया वैध प्रभाग / परिसर निवडा.",
        )

    clean_address = exact_address.strip() or None
    if clean_address and len(clean_address) > 300:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Exact address must be under 300 characters. / अचूक पत्ता ३०० अक्षरांपेक्षा कमी असावा.",
        )

    clean_category = category_code.strip().lower()
    if clean_category not in VALID_CATEGORY_CODES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid issue category selected. / कृपया वैध समस्येचा प्रकार निवडा.",
        )

    clean_description = description.strip()
    if len(clean_description) < 10 or len(clean_description) > 2000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Description must be between 10 and 2000 characters. / तक्रारीचे वर्णन किमान १० अक्षरांचे असावे.",
        )

    photo_filename: str | None = None
    if photo is not None and (photo.filename or "").strip():
        photo_filename = await save_complaint_photo(photo)

    ward = WARD_MAP[clean_ward]
    category = CATEGORY_MAP[clean_category]

    ticket_id = generate_next_ticket_id(db)
    complaint = Complaint(
        ticket_id=ticket_id,
        full_name=clean_name,
        mobile_number=clean_mobile,
        ward_code=ward["code"],
        ward_label_en=ward["label_en"],
        ward_label_mr=ward["label_mr"],
        exact_address=clean_address,
        category_code=category["code"],
        category_label_en=category["label_en"],
        category_label_mr=category["label_mr"],
        description=clean_description,
        photo_filename=photo_filename,
        status=ComplaintStatus.PENDING.value,
    )
    db.add(complaint)
    db.flush()

    initial_history = StatusHistory(
        complaint_id=complaint.id,
        status=ComplaintStatus.PENDING.value,
        note="Ticket registered / तक्रार नोंदवली गेली",
        changed_by="citizen_portal",
    )
    db.add(initial_history)
    db.commit()
    db.refresh(complaint)

    # Non-blocking plug-and-play hook for Phase 2 Google Sheets sync
    sync_complaint_created(complaint)

    return ComplaintPublicCreatedResponse(
        ticket_id=complaint.ticket_id,
        full_name=complaint.full_name,
        ward_label_en=complaint.ward_label_en,
        ward_label_mr=complaint.ward_label_mr,
        exact_address=complaint.exact_address,
        category_label_en=complaint.category_label_en,
        category_label_mr=complaint.category_label_mr,
        status=complaint.status,
        status_label_mr=STATUS_LABEL_MR[complaint.status],
        photo_url=build_photo_url(complaint.photo_filename),
        created_at=complaint.created_at,
        message_en="Your complaint has been registered successfully.",
        message_mr="तुमची तक्रार यशस्वीरित्या नोंदवली गेली आहे!",
    )


@router.get("/api/v1/complaints/{ticket_id}", response_model=ComplaintPublicTrackResponse)
def track_complaint(ticket_id: str, db: Session = Depends(get_db)):
    normalized = normalize_ticket_id(ticket_id)
    complaint = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.history))
        .where(Complaint.ticket_id == normalized)
    )
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No complaint found for Ticket ID {normalized}. / तक्रार क्रमांक {normalized} आढळला नाही.",
        )

    return ComplaintPublicTrackResponse(
        ticket_id=complaint.ticket_id,
        full_name=complaint.full_name,
        ward_label_en=complaint.ward_label_en,
        ward_label_mr=complaint.ward_label_mr,
        exact_address=complaint.exact_address,
        category_label_en=complaint.category_label_en,
        category_label_mr=complaint.category_label_mr,
        description=complaint.description,
        status=complaint.status,
        status_label_mr=STATUS_LABEL_MR.get(complaint.status, complaint.status),
        admin_remark=complaint.admin_remark,
        photo_url=build_photo_url(complaint.photo_filename),
        created_at=complaint.created_at,
        updated_at=complaint.updated_at,
        history=serialize_history(complaint.history),
    )
