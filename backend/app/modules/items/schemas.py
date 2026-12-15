from datetime import date, datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator

from app.common.utils import clean_multiline, clean_single_line


class Category(str, Enum):
    BOOKS = "Books"
    TOOLS = "Tools"
    SPORTS = "Sports"
    ELECTRONICS = "Electronics"
    CALCULATORS = "Calculators"
    CAMERAS = "Cameras"
    KITCHEN = "Kitchen"
    OTHERS = "Others"


class Condition(str, Enum):
    NEW = "New"
    LIKE_NEW = "Like New"
    GOOD = "Good"
    FAIR = "Fair"


class ItemFields(BaseModel):
    """Validated fields for creating or replacing an item."""

    title: str = Field(min_length=3, max_length=100)
    description: str = Field(min_length=10, max_length=2000)
    category: Category
    condition: Condition
    is_active: bool = True

    @field_validator("title", mode="before")
    @classmethod
    def clean_title(cls, value: Any) -> Any:
        return clean_single_line(value)

    @field_validator("description", mode="before")
    @classmethod
    def clean_description(cls, value: Any) -> Any:
        return clean_multiline(value)


class OwnerBrief(BaseModel):
    id: str
    name: str
    community: str
    member_since: datetime


class AvailabilityInfo(BaseModel):
    is_available: bool
    status_label: str
    borrowed_until: Optional[date] = None


class BookedRange(BaseModel):
    start_date: date
    end_date: date
    status: str


class ItemResponse(BaseModel):
    id: str
    owner_id: str
    owner: OwnerBrief
    community: str
    title: str
    description: str
    category: Category
    condition: Condition
    image_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    availability: AvailabilityInfo


class MyItemResponse(ItemResponse):
    pending_request_count: int = 0


class ItemDetailResponse(ItemResponse):
    booked_ranges: list[BookedRange] = []


class ItemListResponse(BaseModel):
    items: list[ItemResponse]
    page: int
    limit: int
    total: int
    pages: int
    has_next: bool
    has_prev: bool


class MyItemsResponse(BaseModel):
    items: list[MyItemResponse]
    total: int
