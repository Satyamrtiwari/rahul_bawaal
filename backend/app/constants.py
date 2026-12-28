from enum import Enum


class ComplaintStatus(str, Enum):
    PENDING = "Pending"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"


STATUS_META: list[dict[str, str]] = [
    {
        "value": ComplaintStatus.PENDING.value,
        "label_en": "Pending",
        "label_mr": "प्रलंबित",
        "color": "#D97706",
    },
    {
        "value": ComplaintStatus.IN_PROGRESS.value,
        "label_en": "In Progress",
        "label_mr": "कार्यवाही सुरू",
        "color": "#2563EB",
    },
    {
        "value": ComplaintStatus.RESOLVED.value,
        "label_en": "Resolved",
        "label_mr": "निवारण झाले",
        "color": "#138808",
    },
]

STATUS_LABEL_MR: dict[str, str] = {s["value"]: s["label_mr"] for s in STATUS_META}

WARDS: list[dict[str, str]] = [
    {"code": "gaonbhag", "label_en": "Gaonbhag", "label_mr": "गावभाग"},
    {"code": "rajwada", "label_en": "Rajwada / Palace Area", "label_mr": "राजवाडा / पॅलेस परिसर"},
    {"code": "vikas_nagar", "label_en": "Vikas Nagar", "label_mr": "विकास नगर"},
    {"code": "jawaharnagar", "label_en": "Jawaharnagar", "label_mr": "जवाहरनगर"},
    {"code": "kabnur", "label_en": "Kabnur", "label_mr": "कबनूर"},
    {"code": "shahapur", "label_en": "Shahapur", "label_mr": "शहापूर"},
    {"code": "kagwade_mala", "label_en": "Kagwade Mala", "label_mr": "कागवाडे मळा"},
    {"code": "chavan_mala", "label_en": "Chavan Mala", "label_mr": "चव्हाण मळा"},
    {"code": "tambe_mala", "label_en": "Tambe Mala", "label_mr": "तांबे मळा"},
    {"code": "asara_nagar", "label_en": "Asara Nagar", "label_mr": "आसरा नगर"},
    {"code": "ganganagar", "label_en": "Ganganagar", "label_mr": "गंगानगर"},
    {"code": "industrial_estate", "label_en": "Industrial Estate / MIDC", "label_mr": "औद्योगिक वसाहत"},
    {"code": "other", "label_en": "Other", "label_mr": "इतर"},
]

ISSUE_CATEGORIES: list[dict[str, str]] = [
    {"code": "water_supply", "label_en": "Water Supply", "label_mr": "पाणी पुरवठा"},
    {"code": "roads_potholes", "label_en": "Roads & Potholes", "label_mr": "रस्ते व खड्डे"},
    {"code": "streetlights", "label_en": "Streetlights", "label_mr": "पथदिवे"},
    {"code": "drainage_garbage", "label_en": "Drainage / Garbage", "label_mr": "गटार / कचरा"},
    {"code": "electricity", "label_en": "Electricity", "label_mr": "वीज समस्या"},
    {"code": "health_sanitation", "label_en": "Health & Sanitation", "label_mr": "आरोग्य व स्वच्छता"},
    {"code": "other", "label_en": "Other", "label_mr": "इतर"},
]

VALID_WARD_CODES: set[str] = {w["code"] for w in WARDS}
VALID_CATEGORY_CODES: set[str] = {c["code"] for c in ISSUE_CATEGORIES}

WARD_MAP: dict[str, dict[str, str]] = {w["code"]: w for w in WARDS}
CATEGORY_MAP: dict[str, dict[str, str]] = {c["code"]: c for c in ISSUE_CATEGORIES}
