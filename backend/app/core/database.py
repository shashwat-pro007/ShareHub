import logging
from typing import Optional

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, TEXT

from app.core.config import Settings

logger = logging.getLogger(__name__)

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def create_indexes(db: AsyncIOMotorDatabase) -> None:
    """Create every index from the design document. Safe to run on each startup."""
    await db.users.create_index("email", unique=True, name="users_email_unique")

    await db.items.create_index(
        [("community", ASCENDING), ("category", ASCENDING)],
        name="items_community_category",
    )
    await db.items.create_index([("owner_id", ASCENDING)], name="items_owner_id")
    await db.items.create_index(
        [("title", TEXT), ("description", TEXT)],
        name="items_text_title_description",
    )

    await db.borrow_requests.create_index(
        [
            ("item_id", ASCENDING),
            ("status", ASCENDING),
            ("start_date", ASCENDING),
            ("end_date", ASCENDING),
        ],
        name="requests_item_status_dates",
    )
    await db.borrow_requests.create_index(
        [("borrower_id", ASCENDING)], name="requests_borrower_id"
    )
    await db.borrow_requests.create_index(
        [("owner_id", ASCENDING)], name="requests_owner_id"
    )


async def connect_to_mongo(settings: Settings) -> None:
    """Connect, ping, and create indexes. Raises a clear error on failure."""
    global _client, _db
    client: Optional[AsyncIOMotorClient] = None
    try:
        client = AsyncIOMotorClient(
            settings.mongodb_uri,
            serverSelectionTimeoutMS=settings.mongo_timeout_ms,
            connectTimeoutMS=settings.mongo_timeout_ms,
            tz_aware=True,
            appname="ShareHub",
        )
        # Fail fast: this sends a real command to Atlas.
        await client.admin.command("ping")
        db = client[settings.db_name]
        await create_indexes(db)
    except Exception as exc:  # noqa: BLE001 - re-raised with a clear message
        if client is not None:
            client.close()
        raise RuntimeError(
            "Could not connect to MongoDB Atlas or create indexes. "
            "Check MONGODB_URI and DB_NAME in backend/.env, the database user's "
            "password, and the Atlas IP access list. "
            f"Cause: {type(exc).__name__}: {exc}"
        ) from exc

    _client = client
    _db = db
    logger.info("Connected to MongoDB (database: %s)", settings.db_name)


async def close_mongo() -> None:
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def get_db() -> AsyncIOMotorDatabase:
    if _db is None:
        raise RuntimeError("Database is not connected")
    return _db


async def ping_database() -> bool:
    await get_db().command("ping")
    return True
