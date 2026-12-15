from typing import Any, Optional

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorCollection

from app.core.database import get_db


class UserRepository:
    @property
    def collection(self) -> AsyncIOMotorCollection:
        return get_db()["users"]

    async def create(self, document: dict[str, Any]) -> dict[str, Any]:
        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id
        return document

    async def find_by_email(self, email: str) -> Optional[dict[str, Any]]:
        return await self.collection.find_one({"email": email})

    async def find_by_id(self, user_id: ObjectId) -> Optional[dict[str, Any]]:
        return await self.collection.find_one({"_id": user_id})

    async def find_by_ids(self, user_ids: list[ObjectId]) -> list[dict[str, Any]]:
        unique_ids = list({user_id for user_id in user_ids if user_id is not None})
        if not unique_ids:
            return []
        users: list[dict[str, Any]] = []
        cursor = self.collection.find({"_id": {"$in": unique_ids}})
        async for user in cursor:
            users.append(user)
        return users
