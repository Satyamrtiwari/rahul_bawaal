from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import TicketCounter

COUNTER_NAME = "complaint_ticket"


def generate_next_ticket_id(db: Session) -> str:
    """
    Atomically allocate the next sequential complaint Ticket ID (e.g. #ARS-1001).
    Uses a dedicated counter row so deleted tickets never cause ID collisions.
    """
    counter = db.scalar(
        select(TicketCounter).where(TicketCounter.name == COUNTER_NAME)
    )
    if counter is None:
        counter = TicketCounter(
            name=COUNTER_NAME,
            current_value=settings.ticket_start_number,
        )
        db.add(counter)
        db.flush()
        next_num = counter.current_value
    else:
        counter.current_value += 1
        db.flush()
        next_num = counter.current_value

    return f"#{settings.ticket_prefix.upper()}-{next_num}"
