from datetime import datetime
from typing import Any, Optional

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorCollection
from pymongo import DESCENDING, ReturnDocument

from app.common.utils import utcnow
from app.core.database import get_db
from app.modules.requests.schemas import (
    ACTIVE_REQUEST_STATUSES,
    BLOCKING_REQUEST_STATUSES,
    RequestStatus,
)


class RequestRepository:
    @property
    def collection(self) -> AsyncIOMotorCollection:
        return get_db()["borrow_requests"]

    async def create(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def find_by_id(self, request_id: ObjectId) -> Optional[dict[str, Any]]:
        return await self.collection.find_one({"_id": request_id})

    async def transition(
        self, request_id: ObjectId, from_status: str, to_status: str
    ) -> Optional[dict[str, Any]]:
        """Change status only when it still has the expected value."""
        return await self.collection.find_one_and_update(
            {"_id": request_id, "status": from_status},
            {"$set": {"status": to_status, "updated_at": utcnow()}},
            return_document=ReturnDocument.AFTER,
        )

    async def find_overlapping(
        self,
        item_id: ObjectId,
        start_date: datetime,
        end_date: datetime,
        statuses: set[str],
        exclude_id: Optional[ObjectId] = None,
    ) -> Optional[dict[str, Any]]:
        query: dict[str, Any] = {
            "item_id": item_id,
            "status": {"$in": list(statuses)},
            "start_date": {"$lte": end_date},
            "end_date": {"$gte": start_date},
        }
        if exclude_id is not None:
            query["_id"] = {"$ne": exclude_id}
        return await self.collection.find_one(query)

    async def find_duplicate_pending(
        self,
        item_id: ObjectId,
        borrower_id: ObjectId,
        start_date: datetime,
        end_date: datetime,
    ) -> Optional[dict[str, Any]]:
        return await self.collection.find_one(
            {
                "item_id": item_id,
                "borrower_id": borrower_id,
                "start_date": start_date,
                "end_date": end_date,
                "status": RequestStatus.PENDING.value,
            }
        )

    async def has_overdue(
        self, borrower_id: ObjectId, today_start: datetime
    ) -> bool:
        document = await self.collection.find_one(
            {
                "borrower_id": borrower_id,
                "status": RequestStatus.BORROWED.value,
                "end_date": {"$lt": today_start},
            },
            {"_id": 1},
        )
        return document is not None

    async def count_active_for_item(self, item_id: ObjectId) -> int:
        return await self.collection.count_documents(
            {
                "item_id": item_id,
                "status": {"$in": list(ACTIVE_REQUEST_STATUSES)},
            }
        )

    async def list_for_borrower(
        self, borrower_id: ObjectId
    ) -> list[dict[str, Any]]:
        documents: list[dict[str, Any]] = []
        cursor = self.collection.find({"borrower_id": borrower_id}).sort(
            [("created_at", DESCENDING), ("_id", DESCENDING)]
        )
        async for document in cursor:
            documents.append(document)
        return documents

    async def list_for_owner(self, owner_id: ObjectId) -> list[dict[str, Any]]:
        documents: list[dict[str, Any]] = []
        cursor = self.collection.find({"owner_id": owner_id}).sort(
            [("created_at", DESCENDING), ("_id", DESCENDING)]
        )
        async for document in cursor:
            documents.append(document)
        return documents

    async def count_pending_by_owner(self, owner_id: ObjectId) -> dict[str, int]:
        """Return {item_id_string: pending_count} for one owner."""
        pipeline = [
            {
                "$match": {
                    "owner_id": owner_id,
                    "status": RequestStatus.PENDING.value,
                }
            },
            {"$group": {"_id": "$item_id", "count": {"$sum": 1}}},
        ]
        counts: dict[str, int] = {}
        cursor = self.collection.aggregate(pipeline)
        async for row in cursor:
            counts[str(row["_id"])] = int(row["count"])
        return counts

    async def find_blocking_for_items(
        self, item_ids: list[ObjectId], today_start: datetime
    ) -> list[dict[str, Any]]:
        """Approved or borrowed bookings that are not finished yet."""
        if not item_ids:
            return []
        documents: list[dict[str, Any]] = []
        cursor = self.collection.find(
            {
                "item_id": {"$in": item_ids},
                "status": {"$in": list(BLOCKING_REQUEST_STATUSES)},
                "end_date": {"$gte": today_start},
            }
        ).sort("start_date", 1)
        async for document in cursor:
            documents.append(document)
        return documents

    async def find_currently_booked_item_ids(
        self, today_start: datetime
    ) -> list[ObjectId]:
        """Items with an approved or borrowed booking that covers today."""
        result = await self.collection.distinct(
            "item_id",
            {
                "status": {"$in": list(BLOCKING_REQUEST_STATUSES)},
                "start_date": {"$lte": today_start},
                "end_date": {"$gte": today_start},
            },
        )
        return [item_id for item_id in result if isinstance(item_id, ObjectId)]
