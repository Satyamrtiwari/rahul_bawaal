import logging

from app.config import settings
from app.models import Complaint

logger = logging.getLogger(__name__)


def sync_complaint_created(complaint: Complaint) -> bool:
    """
    Hook for Phase 2 Google Sheets live sync when a complaint is submitted.
    Currently a clean no-op when GOOGLE_SHEETS_ENABLED=false.
    """
    if not settings.google_sheets_enabled:
        logger.debug("Google Sheets sync disabled; skipping create sync for %s", complaint.ticket_id)
        return False

    # Phase 2: Plug in gspread append_row() using settings.google_credentials_file & google_sheet_id
    logger.info("Would sync new complaint %s to Google Sheet %s", complaint.ticket_id, settings.google_sheet_id)
    return True


def sync_complaint_status_updated(complaint: Complaint) -> bool:
    """
    Hook for Phase 2 Google Sheets live sync when an admin updates complaint status.
    """
    if not settings.google_sheets_enabled:
        logger.debug("Google Sheets sync disabled; skipping status sync for %s", complaint.ticket_id)
        return False

    logger.info(
        "Would update complaint %s status=%s in Google Sheet %s",
        complaint.ticket_id,
        complaint.status,
        settings.google_sheet_id,
    )
    return True
