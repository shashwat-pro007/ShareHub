import logging
import math
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any, Optional

from bson import ObjectId
from fastapi import UploadFile
from starlette.concurrency import run_in_threadpool

from app.common.errors import AppError, validation_error
from app.common.utils import (
    clean_single_line,
    date_to_utc_start,
    format_date_label,
    parse_object_id,
    to_date,
    today_utc,
    utcnow,
    validate_model,
)
from app.core.config import get_settings
from app.modules.items.repository import ItemRepository
from app.modules.items.schemas import (
    AvailabilityInfo,
    BookedRange,
    ItemDetailResponse,
    ItemFields,
    ItemListResponse,
    ItemResponse,
    MyItemResponse,
    MyItemsResponse,
    OwnerBrief,
)
from app.modules.requests.repository import RequestRepository
from app.modules.users.repository import UserRepository

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _looks_like_image(content_type: str, data: bytes) -> bool:
    if content_type == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if content_type == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/webp":
        return (
            len(data) >= 12
            and data[:4] == b"RIFF"
            and data[8:12] == b"WEBP"
        )
    return False


def _owner_brief(
    owner: Optional[dict[str, Any]],
    fallback_id: ObjectId,
    fallback_community: str,
    fallback_date: datetime,
) -> OwnerBrief:
    if owner is None:
        return OwnerBrief(
            id=str(fallback_id),
            name="Unknown member",
            community=fallback_community,
            member_since=fallback_date,
        )
    return OwnerBrief(
        id=str(owner["_id"]),
        name=owner["name"],
        community=owner.get("community", ""),
        member_since=owner["created_at"],
    )


def _availability(
    item: dict[str, Any],
    bookings: list[dict[str, Any]],
    today: date,
) -> AvailabilityInfo:
    if not item.get("is_active", False):
        return AvailabilityInfo(is_available=False, status_label="Not listed")

    covering = [
        booking
        for booking in bookings
        if to_date(booking["start_date"]) <= today <= to_date(booking["end_date"])
    ]
    if covering:
        current = min(covering, key=lambda booking: to_date(booking["end_date"]))
        ends_on = to_date(current["end_date"])
        return AvailabilityInfo(
            is_available=False,
            status_label=f"Borrowed until {format_date_label(ends_on)}",
            borrowed_until=ends_on,
        )
    return AvailabilityInfo(is_available=True, status_label="Available")


def _base_fields(
    item: dict[str, Any],
    owner: OwnerBrief,
    bookings: list[dict[str, Any]],
    today: date,
) -> dict[str, Any]:
    return {
        "id": str(item["_id"]),
        "owner_id": str(item["owner_id"]),
        "owner": owner,
        "community": item.get("community", ""),
        "title": item["title"],
        "description": item["description"],
        "category": item["category"],
        "condition": item["condition"],
        "image_url": item.get("image_url"),
        "is_active": bool(item.get("is_active", False)),
        "created_at": item["created_at"],
        "updated_at": item.get("updated_at", item["created_at"]),
        "availability": _availability(item, bookings, today),
    }


class ItemService:
    def __init__(
        self,
        item_repository: ItemRepository,
        user_repository: UserRepository,
        request_repository: RequestRepository,
    ) -> None:
        self.items = item_repository
        self.users = user_repository
        self.requests = request_repository

    async def _save_image(self, image: UploadFile) -> str:
        settings = get_settings()
        content_type = (image.content_type or "").split(";")[0].strip().lower()
        details: list[dict[str, str]] = []

        if content_type not in ALLOWED_IMAGE_TYPES:
            details.append(
                {
                    "field": "image",
                    "message": "Only JPG, PNG, and WebP images are allowed",
                }
            )
            raise validation_error(details)

        data = await image.read(settings.max_upload_bytes + 1)
        await image.close()

        if len(data) > settings.max_upload_bytes:
            raise validation_error(
                [
                    {
                        "field": "image",
                        "message": (
                            f"Image must be {settings.max_upload_size_mb} MB or smaller"
                        ),
                    }
                ]
            )
        if not data or not _looks_like_image(content_type, data):
            raise validation_error(
                [
                    {
                        "field": "image",
                        "message": "This file is not a valid JPG, PNG, or WebP image",
                    }
                ]
            )

        filename = f"{uuid.uuid4().hex}{ALLOWED_IMAGE_TYPES[content_type]}"
        uploads_path = settings.uploads_path
        uploads_path.mkdir(parents=True, exist_ok=True)
        await run_in_threadpool((uploads_path / filename).write_bytes, data)
        return f"/uploads/{filename}"

    async def _delete_image(self, image_url: Optional[str]) -> None:
        if not image_url or not image_url.startswith("/uploads/"):
            return
        filename = Path(image_url).name
        if not filename:
            return
        path = get_settings().uploads_path / filename
        try:
            if path.exists():
                await run_in_threadpool(path.unlink)
        except OSError:
            logger.warning("Could not remove old image file: %s", filename)

    async def list_items(
        self,
        *,
        q: Optional[str],
        category: Optional[Any],
        community: Optional[str],
        available: Optional[bool],
        page: int,
        limit: int,
        sort: str,
    ) -> ItemListResponse:
        today = today_utc()
        today_start = date_to_utc_start(today)
        currently_booked_ids = (
            await self.requests.find_currently_booked_item_ids(today_start)
        )

        search_text = clean_single_line(q) or None
        community_name = clean_single_line(community) or None
        category_value = (
            category.value if hasattr(category, "value") else category
        )

        documents, total = await self.items.list(
            q=search_text,
            category=category_value,
            community=community_name,
            available=available,
            currently_booked_ids=currently_booked_ids,
            page=page,
            limit=limit,
            sort=sort,
        )

        item_ids = [document["_id"] for document in documents]
        owner_ids = [document["owner_id"] for document in documents]
        owners = await self.users.find_by_ids(owner_ids)
        bookings = await self.requests.find_blocking_for_items(item_ids, today_start)
        owners_by_id = {str(owner["_id"]): owner for owner in owners}
        bookings_by_item: dict[str, list[dict[str, Any]]] = {}
        for booking in bookings:
            bookings_by_item.setdefault(str(booking["item_id"]), []).append(booking)

        items = []
        for document in documents:
            owner = _owner_brief(
                owners_by_id.get(str(document["owner_id"])),
                document["owner_id"],
                document.get("community", ""),
                document["created_at"],
            )
            item_bookings = bookings_by_item.get(str(document["_id"]), [])
            items.append(
                ItemResponse(
                    **_base_fields(document, owner, item_bookings, today)
                )
            )

        pages = math.ceil(total / limit) if total else 0
        return ItemListResponse(
            items=items,
            page=page,
            limit=limit,
            total=total,
            pages=pages,
            has_next=page * limit < total,
            has_prev=page > 1,
        )

    async def _detail(
        self, document: dict[str, Any], owner_doc: Optional[dict[str, Any]]
    ) -> ItemDetailResponse:
        today = today_utc()
        today_start = date_to_utc_start(today)
        bookings = await self.requests.find_blocking_for_items(
            [document["_id"]], today_start
        )
        owner = _owner_brief(
            owner_doc,
            document["owner_id"],
            document.get("community", ""),
            document["created_at"],
        )
        base = _base_fields(document, owner, bookings, today)
        booked_ranges = [
            BookedRange(
                start_date=to_date(booking["start_date"]),
                end_date=to_date(booking["end_date"]),
                status=booking["status"],
            )
            for booking in bookings
            if to_date(booking["end_date"]) >= today
        ]
        return ItemDetailResponse(**base, booked_ranges=booked_ranges)

    async def get_item(
        self, item_id: str, viewer: Optional[dict[str, Any]]
    ) -> ItemDetailResponse:
        oid = parse_object_id(item_id, "item ID")
        document = await self.items.find_by_id(oid)
        if document is None:
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")

        is_owner = viewer is not None and document["owner_id"] == viewer["_id"]
        if not document.get("is_active", False) and not is_owner:
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")

        owner_doc = (
            viewer
            if is_owner
            else await self.users.find_by_id(document["owner_id"])
        )
        return await self._detail(document, owner_doc)

    async def create_item(
        self,
        data: dict[str, Any],
        image: Optional[UploadFile],
        owner: dict[str, Any],
    ) -> ItemDetailResponse:
        fields = validate_model(ItemFields, data)
        image_url: Optional[str] = None
        if image is not None and image.filename:
            image_url = await self._save_image(image)

        now = utcnow()
        document = {
            "owner_id": owner["_id"],
            "community": owner["community"],
            "title": fields.title,
            "description": fields.description,
            "category": fields.category.value,
            "condition": fields.condition.value,
            "image_url": image_url,
            "is_active": fields.is_active,
            "deleted_at": None,
            "created_at": now,
            "updated_at": now,
        }
        try:
            created = await self.items.create(document)
        except Exception:
            await self._delete_image(image_url)
            raise

        return await self._detail(created, owner)

    async def update_item(
        self,
        item_id: str,
        data: dict[str, Any],
        image: Optional[UploadFile],
        remove_image: bool,
        user: dict[str, Any],
    ) -> ItemDetailResponse:
        oid = parse_object_id(item_id, "item ID")
        document = await self.items.find_by_id(oid)
        if document is None:
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")
        if document["owner_id"] != user["_id"]:
            raise AppError(403, "FORBIDDEN", "You can only edit your own items")

        fields = validate_model(ItemFields, data)

        new_image_url: Optional[str] = None
        if image is not None and image.filename:
            new_image_url = await self._save_image(image)

        old_image_url = document.get("image_url")
        update_data: dict[str, Any] = {
            "title": fields.title,
            "description": fields.description,
            "category": fields.category.value,
            "condition": fields.condition.value,
            "is_active": fields.is_active,
        }
        if new_image_url is not None:
            update_data["image_url"] = new_image_url
        elif remove_image:
            update_data["image_url"] = None

        try:
            updated = await self.items.update(oid, update_data)
        except Exception:
            if new_image_url is not None:
                await self._delete_image(new_image_url)
            raise
        if updated is None:
            if new_image_url is not None:
                await self._delete_image(new_image_url)
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")

        if old_image_url and (
            new_image_url is not None or remove_image
        ):
            await self._delete_image(old_image_url)

        return await self._detail(updated, user)

    async def delete_item(self, item_id: str, user: dict[str, Any]) -> None:
        oid = parse_object_id(item_id, "item ID")
        document = await self.items.find_by_id(oid)
        if document is None:
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")
        if document["owner_id"] != user["_id"]:
            raise AppError(403, "FORBIDDEN", "You can only delete your own items")

        active_requests = await self.requests.count_active_for_item(oid)
        if active_requests > 0:
            raise AppError(
                409,
                "ITEM_HAS_ACTIVE_REQUEST",
                "Cannot delete an item with an active request or loan",
            )
        await self.items.soft_delete(oid)

    async def list_my_items(self, user: dict[str, Any]) -> MyItemsResponse:
        today = today_utc()
        today_start = date_to_utc_start(today)
        documents = await self.items.find_by_owner(user["_id"])
        item_ids = [document["_id"] for document in documents]
        bookings = await self.requests.find_blocking_for_items(item_ids, today_start)
        pending_counts = await self.requests.count_pending_by_owner(user["_id"])

        bookings_by_item: dict[str, list[dict[str, Any]]] = {}
        for booking in bookings:
            bookings_by_item.setdefault(str(booking["item_id"]), []).append(booking)

        items = []
        for document in documents:
            owner = _owner_brief(
                user,
                document["owner_id"],
                document.get("community", ""),
                document["created_at"],
            )
            fields = _base_fields(
                document,
                owner,
                bookings_by_item.get(str(document["_id"]), []),
                today,
            )
            items.append(
                MyItemResponse(
                    **fields,
                    pending_request_count=pending_counts.get(str(document["_id"]), 0),
                )
            )
        return MyItemsResponse(items=items, total=len(items))
