import csv
from io import StringIO
from typing import Iterable

from app.constants import STATUS_LABEL_MR
from app.models import Complaint


def generate_complaints_csv(complaints: Iterable[Complaint]) -> bytes:
    """
    Generate UTF-8 with BOM CSV so Marathi Devanagari text opens cleanly in Microsoft Excel.
    """
    buffer = StringIO()
    writer = csv.writer(buffer)

    writer.writerow(
        [
            "Ticket ID",
            "Full Name / पूर्ण नाव",
            "Mobile Number / मोबाईल",
            "Ward (EN)",
            "Ward (MR)",
            "Exact Address / अचूक पत्ता",
            "Category (EN)",
            "Category (MR)",
            "Description / वर्णन",
            "Status (EN)",
            "Status (MR)",
            "Admin Remark",
            "Photo File",
            "Created At (UTC)",
            "Updated At (UTC)",
        ]
    )

    for c in complaints:
        writer.writerow(
            [
                c.ticket_id,
                c.full_name,
                c.mobile_number,
                c.ward_label_en,
                c.ward_label_mr,
                c.exact_address or "",
                c.category_label_en,
                c.category_label_mr,
                c.description,
                c.status,
                STATUS_LABEL_MR.get(c.status, c.status),
                c.admin_remark or "",
                c.photo_filename or "",
                c.created_at.isoformat() if c.created_at else "",
                c.updated_at.isoformat() if c.updated_at else "",
            ]
        )

    return buffer.getvalue().encode("utf-8-sig")
