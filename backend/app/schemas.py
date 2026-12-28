import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.constants import ComplaintStatus, STATUS_LABEL_MR


MOBILE_RE = re.compile(r"^[6-9]\d{9}$")


def normalize_indian_mobile(value: str) -> str:
    cleaned = re.sub(r"[\s\-()]", "", value.strip())
    if cleaned.startswith("+91"):
        cleaned = cleaned[3:]
    elif cleaned.startswith("91") and len(cleaned) == 12:
        cleaned = cleaned[2:]
    elif cleaned.startswith("0") and len(cleaned) == 11:
        cleaned = cleaned[1:]
    if not MOBILE_RE.match(cleaned):
        raise ValueError(
            "Enter a valid 10-digit Indian mobile number / कृपया वैध १० अंकी मोबाईल क्रमांक टाका."
        )
    return cleaned


def normalize_ticket_id(value: str) -> str:
    raw = value.strip().upper().replace(" ", "")
    if not raw.startswith("#"):
        raw = f"#{raw}"
    return raw


class BilingualOption(BaseModel):
    code: str
    label_en: str
    label_mr: str


class StatusOption(BaseModel):
    value: str
    label_en: str
    label_mr: str
    color: str


class MetaResponse(BaseModel):
    portal_title_mr: str
    portal_title_en: str
    wards: list[BilingualOption]
    categories: list[BilingualOption]
    statuses: list[StatusOption]
    max_upload_size_mb: int


class StatusHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    status: str
    status_label_mr: str
    note: str | None = None
    changed_by: str
    changed_at: datetime


class ComplaintPublicCreatedResponse(BaseModel):
    ticket_id: str
    full_name: str
    ward_label_en: str
    ward_label_mr: str
    exact_address: str | None = None
    category_label_en: str
    category_label_mr: str
    status: str
    status_label_mr: str
    photo_url: str | None = None
    created_at: datetime
    message_en: str
    message_mr: str


class ComplaintPublicTrackResponse(BaseModel):
    ticket_id: str
    full_name: str
    ward_label_en: str
    ward_label_mr: str
    exact_address: str | None = None
    category_label_en: str
    category_label_mr: str
    description: str
    status: str
    status_label_mr: str
    admin_remark: str | None = None
    photo_url: str | None = None
    created_at: datetime
    updated_at: datetime
    history: list[StatusHistoryItem]


class ComplaintAdminItem(BaseModel):
    id: int
    ticket_id: str
    full_name: str
    mobile_number: str
    ward_code: str
    ward_label_en: str
    ward_label_mr: str
    exact_address: str | None = None
    category_code: str
    category_label_en: str
    category_label_mr: str
    description: str
    photo_url: str | None = None
    status: str
    status_label_mr: str
    admin_remark: str | None = None
    created_at: datetime
    updated_at: datetime


class ComplaintAdminDetail(ComplaintAdminItem):
    history: list[StatusHistoryItem]


class ComplaintListResponse(BaseModel):
    items: list[ComplaintAdminItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminStatusUpdateRequest(BaseModel):
    status: ComplaintStatus
    admin_remark: str | None = Field(default=None, max_length=1000)

    @field_validator("admin_remark")
    @classmethod
    def strip_remark(cls, v: str | None) -> str | None:
        if v is None:
            return None
        stripped = v.strip()
        return stripped or None


class AdminLoginRequest(BaseModel):
    username: str = Field(min_length=2, max_length=64)
    password: str = Field(min_length=4, max_length=128)


class AdminUserInfo(BaseModel):
    username: str
    full_name: str
    role: str


class AdminLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    admin: AdminUserInfo


class AdminStatsResponse(BaseModel):
    total: int
    pending: int
    in_progress: int
    resolved: int
    by_category: dict[str, int]
    by_ward: dict[str, int]


def build_photo_url(photo_filename: str | None) -> str | None:
    if not photo_filename:
        return None
    return f"/uploads/{photo_filename}"


def serialize_history(entries) -> list[StatusHistoryItem]:
    return [
        StatusHistoryItem(
            status=entry.status,
            status_label_mr=STATUS_LABEL_MR.get(entry.status, entry.status),
            note=entry.note,
            changed_by=entry.changed_by,
            changed_at=entry.changed_at,
        )
        for entry in entries
    ]
