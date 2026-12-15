from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class RequestStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    BORROWED = "BORROWED"
    RETURNED = "RETURNED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


# Stored statuses. OVERDUE is computed and never stored.
ACTIVE_REQUEST_STATUSES = {
    RequestStatus.PENDING.value,
    RequestStatus.APPROVED.value,
    RequestStatus.BORROWED.value,
}
BLOCKING_REQUEST_STATUSES = {
    RequestStatus.APPROVED.value,
    RequestStatus.BORROWED.value,
}
PAST_REQUEST_STATUSES = {
    RequestStatus.RETURNED.value,
    RequestStatus.REJECTED.value,
    RequestStatus.CANCELLED.value,
}


class BorrowRequestCreate(BaseModel):
    item_id: str = Field(min_length=1, max_length=64)
    start_date: date
    end_date: date


class RequestItemBrief(BaseModel):
    id: str
    title: str
    category: str
    condition: str
    image_url: Optional[str] = None
    community: str
    is_active: bool
    owner_id: str


class UserBrief(BaseModel):
    id: str
    name: str
    community: str


class RequestPermissions(BaseModel):
    can_approve: bool = False
    can_reject: bool = False
    can_handover: bool = False
    can_return: bool = False
    can_cancel: bool = False


class BorrowRequestResponse(BaseModel):
    id: str
    item_id: str
    owner_id: str
    borrower_id: str
    start_date: date
    end_date: date
    status: RequestStatus
    display_status: str
    is_overdue: bool
    created_at: datetime
    updated_at: datetime
    item: RequestItemBrief
    borrower: UserBrief
    owner: UserBrief
    permissions: RequestPermissions


class RequestCounts(BaseModel):
    pending: int = 0
    approved: int = 0
    borrowed: int = 0
    returned: int = 0
    overdue: int = 0
    rejected: int = 0
    cancelled: int = 0


class RequestListResponse(BaseModel):
    requests: list[BorrowRequestResponse]
    counts: RequestCounts
    total: int
