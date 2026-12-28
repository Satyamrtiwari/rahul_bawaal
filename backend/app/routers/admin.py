from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.constants import ComplaintStatus, STATUS_LABEL_MR
from app.database import get_db
from app.models import AdminUser, Complaint, StatusHistory, utcnow
from app.schemas import (
    AdminLoginRequest,
    AdminLoginResponse,
    AdminStatsResponse,
    AdminStatusUpdateRequest,
    AdminUserInfo,
    ComplaintAdminDetail,
    ComplaintAdminItem,
    ComplaintListResponse,
    build_photo_url,
    serialize_history,
)
from app.security import create_access_token, get_current_admin, verify_password
from app.services.export_service import generate_complaints_csv
from app.services.file_service import delete_complaint_photo
from app.services.sheets_sync import sync_complaint_status_updated

router = APIRouter(prefix="/api/v1/admin", tags=["Admin Panel"])


def _to_admin_item(c: Complaint) -> ComplaintAdminItem:
    return ComplaintAdminItem(
        id=c.id,
        ticket_id=c.ticket_id,
        full_name=c.full_name,
        mobile_number=c.mobile_number,
        ward_code=c.ward_code,
        ward_label_en=c.ward_label_en,
        ward_label_mr=c.ward_label_mr,
        exact_address=c.exact_address,
        category_code=c.category_code,
        category_label_en=c.category_label_en,
        category_label_mr=c.category_label_mr,
        description=c.description,
        photo_url=build_photo_url(c.photo_filename),
        status=c.status,
        status_label_mr=STATUS_LABEL_MR.get(c.status, c.status),
        admin_remark=c.admin_remark,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


def _apply_filters(
    stmt,
    status_filter: str | None,
    ward_code: str | None,
    category_code: str | None,
    search: str | None,
):
    if status_filter:
        stmt = stmt.where(Complaint.status == status_filter)
    if ward_code:
        stmt = stmt.where(Complaint.ward_code == ward_code.strip().lower())
    if category_code:
        stmt = stmt.where(Complaint.category_code == category_code.strip().lower())
    if search:
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Complaint.ticket_id.ilike(term),
                Complaint.full_name.ilike(term),
                Complaint.mobile_number.ilike(term),
                Complaint.exact_address.ilike(term),
                Complaint.description.ilike(term),
            )
        )
    return stmt


@router.post("/login", response_model=AdminLoginResponse)
def admin_login(payload: AdminLoginRequest, db: Session = Depends(get_db)):
    admin = db.scalar(
        select(AdminUser).where(AdminUser.username == payload.username.strip())
    )
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password / चुकीचे युजरनेम किंवा पासवर्ड",
        )

    token = create_access_token(username=admin.username, role=admin.role)
    return AdminLoginResponse(
        access_token=token,
        expires_in_minutes=settings.jwt_expire_minutes,
        admin=AdminUserInfo(
            username=admin.username,
            full_name=admin.full_name,
            role=admin.role,
        ),
    )


@router.get("/me", response_model=AdminUserInfo)
def admin_me(current_admin: AdminUser = Depends(get_current_admin)):
    return AdminUserInfo(
        username=current_admin.username,
        full_name=current_admin.full_name,
        role=current_admin.role,
    )


@router.get("/stats", response_model=AdminStatsResponse)
def admin_stats(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    total = db.scalar(select(func.count(Complaint.id))) or 0

    status_rows = db.execute(
        select(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status)
    ).all()
    status_counts = {row[0]: row[1] for row in status_rows}

    cat_rows = db.execute(
        select(Complaint.category_label_en, func.count(Complaint.id)).group_by(
            Complaint.category_label_en
        )
    ).all()

    ward_rows = db.execute(
        select(Complaint.ward_label_en, func.count(Complaint.id)).group_by(
            Complaint.ward_label_en
        )
    ).all()

    return AdminStatsResponse(
        total=total,
        pending=status_counts.get(ComplaintStatus.PENDING.value, 0),
        in_progress=status_counts.get(ComplaintStatus.IN_PROGRESS.value, 0),
        resolved=status_counts.get(ComplaintStatus.RESOLVED.value, 0),
        by_category={row[0]: row[1] for row in cat_rows},
        by_ward={row[0]: row[1] for row in ward_rows},
    )


@router.get("/complaints", response_model=ComplaintListResponse)
def list_complaints(
    status_filter: str | None = Query(default=None, alias="status"),
    ward_code: str | None = Query(default=None),
    category_code: str | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    base_stmt = _apply_filters(
        select(Complaint), status_filter, ward_code, category_code, search
    )
    count_stmt = select(func.count()).select_from(base_stmt.subquery())
    total = db.scalar(count_stmt) or 0

    rows = db.scalars(
        base_stmt.order_by(Complaint.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    total_pages = max(1, ceil(total / page_size)) if total else 1
    return ComplaintListResponse(
        items=[_to_admin_item(c) for c in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/complaints/{complaint_id}", response_model=ComplaintAdminDetail)
def get_complaint_detail(
    complaint_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    complaint = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.history))
        .where(Complaint.id == complaint_id)
    )
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )

    item = _to_admin_item(complaint)
    return ComplaintAdminDetail(**item.model_dump(), history=serialize_history(complaint.history))


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintAdminDetail)
def update_complaint_status(
    complaint_id: int,
    payload: AdminStatusUpdateRequest,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    complaint = db.scalar(
        select(Complaint)
        .options(selectinload(Complaint.history))
        .where(Complaint.id == complaint_id)
    )
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )

    new_status = payload.status.value
    complaint.status = new_status
    if payload.admin_remark is not None:
        complaint.admin_remark = payload.admin_remark
    complaint.updated_at = utcnow()

    note = payload.admin_remark or f"Status updated to {new_status}"
    history_entry = StatusHistory(
        complaint_id=complaint.id,
        status=new_status,
        note=note,
        changed_by=current_admin.username,
    )
    db.add(history_entry)
    db.commit()
    db.refresh(complaint)

    sync_complaint_status_updated(complaint)

    item = _to_admin_item(complaint)
    return ComplaintAdminDetail(**item.model_dump(), history=serialize_history(complaint.history))


@router.delete("/complaints/{complaint_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_complaint(
    complaint_id: int,
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    complaint = db.scalar(select(Complaint).where(Complaint.id == complaint_id))
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found",
        )

    photo_filename = complaint.photo_filename
    db.delete(complaint)
    db.commit()
    delete_complaint_photo(photo_filename)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/export/csv")
def export_complaints_csv(
    status_filter: str | None = Query(default=None, alias="status"),
    ward_code: str | None = Query(default=None),
    category_code: str | None = Query(default=None),
    search: str | None = Query(default=None),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    stmt = _apply_filters(
        select(Complaint), status_filter, ward_code, category_code, search
    ).order_by(Complaint.created_at.desc())
    complaints = db.scalars(stmt).all()
    csv_bytes = generate_complaints_csv(complaints)

    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="aaple_rahul_saheb_complaints.csv"'
        },
    )
