import re
from datetime import datetime
from typing import Any, Optional

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorCollection
from pymongo import ASCENDING, DESCENDING, ReturnDocument

from app.common.utils import utcnow
from app.core.database import get_db


class ItemRepository:
    @property
    def collection(self) -> AsyncIOMotorCollection:
        return get_db()["items"]

    async def create(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def find_by_id(
        self, item_id: ObjectId, include_deleted: bool = False
    ) -> Optional[dict[str, Any]]:
        query: dict[str, Any] = {"_id": item_id}
        if not include_deleted:
            query["deleted_at"] = None
        return await self.collection.find_one(query)

    async def find_by_ids(
        self, item_ids: list[ObjectId], include_deleted: bool = False
    ) -> list[dict[str, Any]]:
        unique_ids = list({item_id for item_id in item_ids if item_id is not None})
        if not unique_ids:
            return []
        query: dict[str, Any] = {"_id": {"$in": unique_ids}}
        if not include_deleted:
            query["deleted_at"] = None
        items: list[dict[str, Any]] = []
        cursor = self.collection.find(query)
        async for item in cursor:
            items.append(item)
        return items

    async def update(
        self, item_id: ObjectId, update_data: dict[str, Any]
    ) -> Optional[dict[str, Any]]:
        update_data = {**update_data, "updated_at": utcnow()}
        return await self.collection.find_one_and_update(
            {"_id": item_id, "deleted_at": None},
            {"$set": update_data},
            return_document=ReturnDocument.AFTER,
        )

    async def soft_delete(self, item_id: ObjectId) -> Optional[dict[str, Any]]:
        now = utcnow()
        return await self.collection.find_one_and_update(
            {"_id": item_id, "deleted_at": None},
            {"$set": {"is_active": False, "deleted_at": now, "updated_at": now}},
            return_document=ReturnDocument.AFTER,
        )

    async def list(
        self,
        *,
        q: Optional[str],
        category: Optional[str],
        community: Optional[str],
        available: Optional[bool],
        currently_booked_ids: list[ObjectId],
        page: int,
        limit: int,
        sort: str,
    ) -> tuple[list[dict[str, Any]], int]:
        query: dict[str, Any] = {"is_active": True, "deleted_at": None}

        if community:
            query["community"] = community
        if category:
            query["category"] = category
        if q:
            pattern = re.escape(q)
            query["$or"] = [
                {"title": {"$regex": pattern, "$options": "i"}},
                {"description": {"$regex": pattern, "$options": "i"}},
            ]
        if available is True:
            query["_id"] = {"$nin": currently_booked_ids}
        elif available is False:
            query["_id"] = {"$in": currently_booked_ids}

        if sort == "oldest":
            sort_spec = [("created_at", ASCENDING), ("_id", ASCENDING)]
        elif sort == "title":
            sort_spec = [("title", ASCENDING), ("_id", ASCENDING)]
        else:
            sort_spec = [("created_at", DESCENDING), ("_id", DESCENDING)]

        total = await self.collection.count_documents(query)
        cursor = (
            self.collection.find(query)
            .sort(sort_spec)
            .skip((page - 1) * limit)
            .limit(limit)
        )
        items: list[dict[str, Any]] = []
        async for item in cursor:
            items.append(item)
        return items, total

    async def find_by_owner(self, owner_id: ObjectId) -> list[dict[str, Any]]:
        """Every non-deleted item of one owner, including unlisted items."""
        items: list[dict[str, Any]] = []
        cursor = self.collection.find(
            {"owner_id": owner_id, "deleted_at": None}
        ).sort([("created_at", DESCENDING), ("_id", DESCENDING)])
        async for item in cursor:
            items.append(item)
        return items
