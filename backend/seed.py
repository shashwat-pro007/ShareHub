"""Seed demo users, items, and borrow requests.

Run from the backend folder with the virtual environment active:
    python seed.py

WARNING: this script clears the users, items, and borrow_requests collections.
Use it on a fresh or demo database only.
"""

import asyncio
from datetime import date, datetime, timedelta, timezone
from typing import Any

from app.common.utils import date_to_utc_start, utcnow
from app.core.config import get_settings
from app.core.database import close_mongo, connect_to_mongo, get_db
from app.core.security import hash_password

DEMO_PASSWORD = "Password123"

USERS = [
    {
        "name": "Aarav Mehta",
        "email": "aarav@example.com",
        "community": "Greenwood College",
        "days_ago": 40,
    },
    {
        "name": "Priya Sharma",
        "email": "priya@example.com",
        "community": "Greenwood College",
        "days_ago": 35,
    },
    {
        "name": "Rohan Verma",
        "email": "rohan@example.com",
        "community": "Maple Hostel",
        "days_ago": 32,
    },
    {
        "name": "Sneha Iyer",
        "email": "sneha@example.com",
        "community": "Maple Hostel",
        "days_ago": 28,
    },
    {
        "name": "Imran Khan",
        "email": "imran@example.com",
        "community": "Sunrise Society",
        "days_ago": 25,
    },
    {
        "name": "Kavya Nair",
        "email": "kavya@example.com",
        "community": "Sunrise Society",
        "days_ago": 22,
    },
]

ITEMS = [
    {
        "title": "Casio FX-991EX Calculator",
        "owner": "aarav@example.com",
        "category": "Calculators",
        "condition": "Like New",
        "hours_ago": 2,
        "description": (
            "Scientific calculator with a slide cover. All keys work, and the "
            "battery was replaced last month. Great for engineering exams."
        ),
    },
    {
        "title": "Bosch Cordless Drill",
        "owner": "aarav@example.com",
        "category": "Tools",
        "condition": "Good",
        "hours_ago": 9,
        "description": (
            "18V cordless drill with two bits and a charger. It has light signs "
            "of use and is strong enough for shelves and wall fixings."
        ),
    },
    {
        "title": "Canon EOS 200D DSLR",
        "owner": "aarav@example.com",
        "category": "Cameras",
        "condition": "Good",
        "hours_ago": 26,
        "description": (
            "Entry-level DSLR with an 18-55mm kit lens, strap, and one battery. "
            "Please handle it with care and return it in the bag."
        ),
    },
    {
        "title": "Sony Noise Cancelling Headphones",
        "owner": "aarav@example.com",
        "category": "Electronics",
        "condition": "Good",
        "hours_ago": 30,
        "description": (
            "Over-ear wireless headphones with active noise cancelling and a "
            "charging cable. Ideal for long study sessions or travel."
        ),
    },
    {
        "title": "DSLR Camera Bag",
        "owner": "aarav@example.com",
        "category": "Others",
        "condition": "Good",
        "hours_ago": 100,
        "is_active": False,
        "description": (
            "Padded shoulder bag with space for one camera and two lenses. "
            "Currently unlisted while the zip is being repaired."
        ),
    },
    {
        "title": "Engineering Mathematics Textbook",
        "owner": "priya@example.com",
        "category": "Books",
        "condition": "Good",
        "hours_ago": 5,
        "description": (
            "Second-year engineering mathematics textbook covering linear "
            "algebra, calculus, and transforms. A few pencil notes inside."
        ),
    },
    {
        "title": "Yonex Badminton Racket",
        "owner": "priya@example.com",
        "category": "Sports",
        "condition": "Like New",
        "hours_ago": 14,
        "description": (
            "Lightweight badminton racket with a fresh grip and a full cover. "
            "Good balance for beginners and club players."
        ),
    },
    {
        "title": "Electric Kettle",
        "owner": "priya@example.com",
        "category": "Kitchen",
        "condition": "Good",
        "hours_ago": 50,
        "description": (
            "1.5 litre stainless steel electric kettle with auto shut-off. "
            "Clean inside and works well for tea, coffee, and noodles."
        ),
    },
    {
        "title": "Camping Tent (2 Person)",
        "owner": "priya@example.com",
        "category": "Others",
        "condition": "Good",
        "hours_ago": 75,
        "description": (
            "Compact two-person dome tent with pegs and a carry bag. Easy to "
            "set up and dry after every trip. Good for weekend treks."
        ),
    },
    {
        "title": "Cricket Bat (English Willow)",
        "owner": "rohan@example.com",
        "category": "Sports",
        "condition": "Good",
        "hours_ago": 3,
        "description": (
            "Full-size English willow bat, oiled and ready for the nets. Comes "
            "with a bat cover. Please do not use it on hard tennis balls."
        ),
    },
    {
        "title": "Arduino Uno Starter Kit",
        "owner": "sneha@example.com",
        "category": "Electronics",
        "condition": "Like New",
        "hours_ago": 7,
        "description": (
            "Arduino Uno board with breadboard, jumper wires, LEDs, sensors, "
            "and a USB cable. Everything fits in one box for project work."
        ),
    },
    {
        "title": "Scientific Calculator",
        "owner": "sneha@example.com",
        "category": "Calculators",
        "condition": "Good",
        "hours_ago": 20,
        "description": (
            "Reliable scientific calculator with 240 functions. Small scratch "
            "on the back, but the screen and keys are in great shape."
        ),
    },
    {
        "title": "Non-stick Frying Pan",
        "owner": "rohan@example.com",
        "category": "Kitchen",
        "condition": "Good",
        "hours_ago": 40,
        "description": (
            "28 cm non-stick frying pan with a glass lid. The coating is still "
            "smooth. Hand wash only, please."
        ),
    },
    {
        "title": "Higher Engineering Mathematics",
        "owner": "rohan@example.com",
        "category": "Books",
        "condition": "Fair",
        "hours_ago": 90,
        "description": (
            "Classic reference book for engineering mathematics. The cover is "
            "worn, but all pages are intact and readable."
        ),
    },
    {
        "title": "Step Ladder (6 ft)",
        "owner": "imran@example.com",
        "category": "Tools",
        "condition": "Good",
        "hours_ago": 4,
        "description": (
            "Folding aluminium step ladder with six steps and a safety latch. "
            "Light enough to carry and stable for indoor use."
        ),
    },
    {
        "title": "Pressure Cooker (5 L)",
        "owner": "kavya@example.com",
        "category": "Kitchen",
        "condition": "Good",
        "hours_ago": 8,
        "description": (
            "5 litre aluminium pressure cooker with a new gasket and whistle. "
            "Works on gas stoves and is cleaned before every loan."
        ),
    },
    {
        "title": "Mystery Novel Box Set",
        "owner": "imran@example.com",
        "category": "Books",
        "condition": "Like New",
        "hours_ago": 22,
        "description": (
            "Box set of five classic mystery novels. Read once and kept on a "
            "shelf. Perfect for a quiet weekend."
        ),
    },
    {
        "title": "Cordless Hammer Drill",
        "owner": "imran@example.com",
        "category": "Tools",
        "condition": "Good",
        "hours_ago": 36,
        "description": (
            "20V hammer drill with a charger, two batteries, and a small set "
            "of masonry bits. Good for concrete walls and furniture work."
        ),
    },
    {
        "title": "Bluetooth Speaker",
        "owner": "kavya@example.com",
        "category": "Electronics",
        "condition": "Like New",
        "hours_ago": 60,
        "description": (
            "Portable waterproof Bluetooth speaker with about ten hours of "
            "battery life. Comes with a USB-C charging cable."
        ),
    },
]

# (item title, borrower email, start offset in days, end offset in days, status, created hours ago)
REQUESTS = [
    ("Casio FX-991EX Calculator", "priya@example.com", -2, 2, "BORROWED", 72),
    ("Bosch Cordless Drill", "priya@example.com", 1, 3, "PENDING", 6),
    ("Engineering Mathematics Textbook", "aarav@example.com", -20, -12, "RETURNED", 500),
    ("Yonex Badminton Racket", "aarav@example.com", 1, 2, "APPROVED", 20),
    ("Canon EOS 200D DSLR", "priya@example.com", 4, 6, "REJECTED", 120),
    ("Sony Noise Cancelling Headphones", "priya@example.com", 2, 4, "CANCELLED", 48),
    ("Cricket Bat (English Willow)", "sneha@example.com", -6, -2, "BORROWED", 170),
    ("Arduino Uno Starter Kit", "rohan@example.com", 2, 4, "PENDING", 10),
    ("Non-stick Frying Pan", "sneha@example.com", 0, 1, "APPROVED", 30),
    ("Step Ladder (6 ft)", "kavya@example.com", 1, 3, "PENDING", 5),
    ("Pressure Cooker (5 L)", "imran@example.com", 0, 2, "APPROVED", 15),
    ("Mystery Novel Box Set", "kavya@example.com", -15, -8, "RETURNED", 400),
]


async def seed_demo_data() -> None:
    settings = get_settings()
    await connect_to_mongo(settings)
    try:
        db = get_db()
        now = utcnow()
        today: date = now.date()

        # Clear in dependency order so no request points at a missing record.
        await db.borrow_requests.delete_many({})
        await db.items.delete_many({})
        await db.users.delete_many({})

        password_hash = hash_password(DEMO_PASSWORD)
        users_by_email: dict[str, dict[str, Any]] = {}
        for entry in USERS:
            created_at = now - timedelta(days=entry["days_ago"])
            document = {
                "name": entry["name"],
                "email": entry["email"],
                "password_hash": password_hash,
                "community": entry["community"],
                "created_at": created_at,
                "updated_at": created_at,
            }
            result = await db.users.insert_one(document)
            document["_id"] = result.inserted_id
            users_by_email[entry["email"]] = document

        items_by_title: dict[str, dict[str, Any]] = {}
        for entry in ITEMS:
            owner = users_by_email[entry["owner"]]
            created_at = now - timedelta(hours=entry["hours_ago"])
            document = {
                "owner_id": owner["_id"],
                "community": owner["community"],
                "title": entry["title"],
                "description": entry["description"],
                "category": entry["category"],
                "condition": entry["condition"],
                "image_url": None,
                "is_active": entry.get("is_active", True),
                "deleted_at": None,
                "created_at": created_at,
                "updated_at": created_at,
            }
            result = await db.items.insert_one(document)
            document["_id"] = result.inserted_id
            items_by_title[entry["title"]] = document

        for title, borrower_email, start_offset, end_offset, status, created_hours in REQUESTS:
            item = items_by_title[title]
            borrower = users_by_email[borrower_email]
            created_at = now - timedelta(hours=created_hours)
            await db.borrow_requests.insert_one(
                {
                    "item_id": item["_id"],
                    "owner_id": item["owner_id"],
                    "borrower_id": borrower["_id"],
                    "start_date": date_to_utc_start(
                        today + timedelta(days=start_offset)
                    ),
                    "end_date": date_to_utc_start(today + timedelta(days=end_offset)),
                    "status": status,
                    "created_at": created_at,
                    "updated_at": created_at,
                }
            )

        print("Seed complete.")
        print(f"  Users: {len(USERS)}")
        print(f"  Items: {len(ITEMS)}")
        print(f"  Borrow requests: {len(REQUESTS)}")
        print("")
        print(f"Demo password for every account: {DEMO_PASSWORD}")
        for entry in USERS:
            print(f"  {entry['email']}  ({entry['community']})")
    finally:
        await close_mongo()


def main() -> None:
    try:
        asyncio.run(seed_demo_data())
    except Exception as exc:  # noqa: BLE001
        raise SystemExit(f"Seed failed: {exc}") from exc


if __name__ == "__main__":
    main()
