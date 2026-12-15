from datetime import date
from typing import Any, Optional

from bson import ObjectId

from app.common.errors import AppError, validation_error
from app.common.utils import (
    date_to_utc_start,
    parse_object_id,
    to_date,
    today_utc,
    utcnow,
)
from app.modules.items.repository import ItemRepository
from app.modules.requests.repository import RequestRepository
from app.modules.requests.schemas import (
    BLOCKING_REQUEST_STATUSES,
    BorrowRequestCreate,
    BorrowRequestResponse,
    RequestCounts,
    RequestListResponse,
    RequestPermissions,
    RequestStatus,
    UserBrief,
)
from app.modules.users.repository import UserRepository

_STATUS_PHRASES = {
    RequestStatus.PENDING.value: "pending",
    RequestStatus.APPROVED.value: "approved",
    RequestStatus.BORROWED.value: "borrowed",
    RequestStatus.RETURNED.value: "already returned",
    RequestStatus.REJECTED.value: "already rejected",
    RequestStatus.CANCELLED.value: "already cancelled",
}


def _user_brief(user: Optional[dict[str, Any]], fallback_id: ObjectId) -> UserBrief:
    if user is None:
        return UserBrief(id=str(fallback_id), name="Unknown member", community="")
    return UserBrief(
        id=str(user["_id"]),
        name=user["name"],
        community=user.get("community", ""),
    )


def _serialize_request(
    document: dict[str, Any],
    *,
    item: Optional[dict[str, Any]],
    borrower: Optional[dict[str, Any]],
    owner: Optional[dict[str, Any]],
    viewer: dict[str, Any],
    today: date,
) -> BorrowRequestResponse:
    status = document["status"]
    end_date = to_date(document["end_date"])
    is_overdue = status == RequestStatus.BORROWED.value and end_date < today
    display_status = "OVERDUE" if is_overdue else status

    viewer_id = str(viewer["_id"])
    is_owner = str(document["owner_id"]) == viewer_id
    is_borrower = str(document["borrower_id"]) == viewer_id

    if item is None:
        item_brief = {
            "id": str(document["item_id"]),
            "title": "Item no longer available",
            "category": "Others",
            "condition": "Good",
            "image_url": None,
            "community": "",
            "is_active": False,
            "owner_id": str(document["owner_id"]),
        }
    else:
        item_brief = {
            "id": str(item["_id"]),
            "title": item["title"],
            "category": item["category"],
            "condition": item["condition"],
            "image_url": item.get("image_url"),
            "community": item.get("community", ""),
            "is_active": bool(item.get("is_active", False)),
            "owner_id": str(item["owner_id"]),
        }

    permissions = RequestPermissions(
        can_approve=is_owner and status == RequestStatus.PENDING.value,
        can_reject=is_owner and status == RequestStatus.PENDING.value,
        can_handover=is_owner and status == RequestStatus.APPROVED.value,
        can_return=is_owner and status == RequestStatus.BORROWED.value,
        can_cancel=is_borrower
        and status in (RequestStatus.PENDING.value, RequestStatus.APPROVED.value),
    )

    return BorrowRequestResponse(
        id=str(document["_id"]),
        item_id=str(document["item_id"]),
        owner_id=str(document["owner_id"]),
        borrower_id=str(document["borrower_id"]),
        start_date=to_date(document["start_date"]),
        end_date=end_date,
        status=status,
        display_status=display_status,
        is_overdue=is_overdue,
        created_at=document["created_at"],
        updated_at=document["updated_at"],
        item=item_brief,
        borrower=_user_brief(borrower, document["borrower_id"]),
        owner=_user_brief(owner, document["owner_id"]),
        permissions=permissions,
    )


def _display_key(document: dict[str, Any], today: date) -> str:
    if (
        document["status"] == RequestStatus.BORROWED.value
        and to_date(document["end_date"]) < today
    ):
        return "overdue"
    return document["status"].lower()


class RequestService:
    def __init__(
        self,
        repository: RequestRepository,
        item_repository: ItemRepository,
        user_repository: UserRepository,
    ) -> None:
        self.repository = repository
        self.item_repository = item_repository
        self.user_repository = user_repository

    async def _enrich(
        self, documents: list[dict[str, Any]], viewer: dict[str, Any]
    ) -> list[BorrowRequestResponse]:
        if not documents:
            return []

        item_ids = list({document["item_id"] for document in documents})
        user_ids = list(
            {
                user_id
                for document in documents
                for user_id in (document["owner_id"], document["borrower_id"])
            }
        )
        items = await self.item_repository.find_by_ids(
            item_ids, include_deleted=True
        )
        users = await self.user_repository.find_by_ids(user_ids)
        items_by_id = {str(item["_id"]): item for item in items}
        users_by_id = {str(user["_id"]): user for user in users}
        today = today_utc()

        return [
            _serialize_request(
                document,
                item=items_by_id.get(str(document["item_id"])),
                borrower=users_by_id.get(str(document["borrower_id"])),
                owner=users_by_id.get(str(document["owner_id"])),
                viewer=viewer,
                today=today,
            )
            for document in documents
        ]

    async def _enrich_one(
        self, document: dict[str, Any], viewer: dict[str, Any]
    ) -> BorrowRequestResponse:
        return (await self._enrich([document], viewer))[0]

    @staticmethod
    def _counts(documents: list[dict[str, Any]]) -> RequestCounts:
        counts = RequestCounts()
        today = today_utc()
        for document in documents:
            key = _display_key(document, today)
            setattr(counts, key, getattr(counts, key) + 1)
        return counts

    async def create_request(
        self, payload: BorrowRequestCreate, borrower: dict[str, Any]
    ) -> BorrowRequestResponse:
        if len(payload.item_id) != 24 or not ObjectId.is_valid(payload.item_id):
            raise validation_error(
                [{"field": "item_id", "message": "Invalid item ID"}]
            )
        item_id = ObjectId(payload.item_id)
        item = await self.item_repository.find_by_id(item_id, include_deleted=True)

        if item is None or not item.get("is_active", False):
            raise AppError(404, "ITEM_NOT_FOUND", "Item not found")
        if item["owner_id"] == borrower["_id"]:
            raise AppError(
                403, "CANNOT_BORROW_OWN_ITEM", "You cannot borrow your own item"
            )

        start_date = payload.start_date
        end_date = payload.end_date
        today = today_utc()
        details: list[dict[str, str]] = []
        if start_date < today:
            details.append(
                {"field": "start_date", "message": "Start date cannot be in the past"}
            )
        if end_date <= start_date:
            details.append(
                {
                    "field": "end_date",
                    "message": "Return date must be after the start date",
                }
            )
        if details:
            raise validation_error(details)

        if await self.repository.has_overdue(
            borrower["_id"], date_to_utc_start(today)
        ):
            raise AppError(
                409,
                "OVERDUE_ITEMS",
                "You have overdue items. Return them before making a new request.",
            )

        start_dt = date_to_utc_start(start_date)
        end_dt = date_to_utc_start(end_date)

        duplicate = await self.repository.find_duplicate_pending(
            item_id, borrower["_id"], start_dt, end_dt
        )
        if duplicate is not None:
            raise AppError(
                409,
                "DUPLICATE_REQUEST",
                "You already have a pending request for this item and these dates",
            )

        overlap = await self.repository.find_overlapping(
            item_id, start_dt, end_dt, BLOCKING_REQUEST_STATUSES
        )
        if overlap is not None:
            raise AppError(
                409, "BOOKING_OVERLAP", "These dates overlap an existing booking"
            )

        now = utcnow()
        document = {
            "item_id": item_id,
            "owner_id": item["owner_id"],
            "borrower_id": borrower["_id"],
            "start_date": start_dt,
            "end_date": end_dt,
            "status": RequestStatus.PENDING.value,
            "created_at": now,
            "updated_at": now,
        }
        created = await self.repository.create(document)
        return await self._enrich_one(created, borrower)

    async def _transition(
        self,
        request_id: str,
        user: dict[str, Any],
        *,
        actor_field: str,
        deny_message: str,
        allowed_from: set[str],
        to_status: str,
        invalid_template: str,
        check_overlap: bool = False,
    ) -> BorrowRequestResponse:
        oid = parse_object_id(request_id, "request ID")
        document = await self.repository.find_by_id(oid)
        if document is None:
            raise AppError(404, "REQUEST_NOT_FOUND", "Borrow request not found")

        if str(document[actor_field]) != str(user["_id"]):
            raise AppError(403, "FORBIDDEN", deny_message)

        current_status = document["status"]
        if current_status not in allowed_from:
            phrase = _STATUS_PHRASES.get(current_status, current_status.lower())
            raise AppError(
                409,
                "INVALID_STATE_TRANSITION",
                invalid_template.format(status=phrase),
            )

        if check_overlap:
            overlap = await self.repository.find_overlapping(
                document["item_id"],
                document["start_date"],
                document["end_date"],
                BLOCKING_REQUEST_STATUSES,
                exclude_id=document["_id"],
            )
            if overlap is not None:
                raise AppError(
                    409,
                    "BOOKING_OVERLAP",
                    "These dates overlap another approved or borrowed booking",
                )

        updated = await self.repository.transition(oid, current_status, to_status)
        if updated is None:
            # Another request changed the status between our read and write.
            raise AppError(
                409,
                "INVALID_STATE_TRANSITION",
                "This request was just updated. Refresh and try again.",
            )
        return await self._enrich_one(updated, user)

    async def approve(
        self, request_id: str, user: dict[str, Any]
    ) -> BorrowRequestResponse:
        return await self._transition(
            request_id,
            user,
            actor_field="owner_id",
            deny_message="Only the item owner can approve this request",
            allowed_from={RequestStatus.PENDING.value},
            to_status=RequestStatus.APPROVED.value,
            invalid_template="Cannot approve a request that is {status}",
            check_overlap=True,
        )

    async def reject(
        self, request_id: str, user: dict[str, Any]
    ) -> BorrowRequestResponse:
        return await self._transition(
            request_id,
            user,
            actor_field="owner_id",
            deny_message="Only the item owner can reject this request",
            allowed_from={RequestStatus.PENDING.value},
            to_status=RequestStatus.REJECTED.value,
            invalid_template="Cannot reject a request that is {status}",
        )

    async def handover(
        self, request_id: str, user: dict[str, Any]
    ) -> BorrowRequestResponse:
        return await self._transition(
            request_id,
            user,
            actor_field="owner_id",
            deny_message="Only the item owner can mark this request as handed over",
            allowed_from={RequestStatus.APPROVED.value},
            to_status=RequestStatus.BORROWED.value,
            invalid_template="Cannot mark a request as handed over when it is {status}",
        )

    async def mark_returned(
        self, request_id: str, user: dict[str, Any]
    ) -> BorrowRequestResponse:
        return await self._transition(
            request_id,
            user,
            actor_field="owner_id",
            deny_message="Only the item owner can mark this request as returned",
            allowed_from={RequestStatus.BORROWED.value},
            to_status=RequestStatus.RETURNED.value,
            invalid_template="Cannot mark a request as returned when it is {status}",
        )

    async def cancel(
        self, request_id: str, user: dict[str, Any]
    ) -> BorrowRequestResponse:
        return await self._transition(
            request_id,
            user,
            actor_field="borrower_id",
            deny_message="Only the borrower can cancel this request",
            allowed_from={
                RequestStatus.PENDING.value,
                RequestStatus.APPROVED.value,
            },
            to_status=RequestStatus.CANCELLED.value,
            invalid_template="Cannot cancel a request that is {status}",
        )

    async def list_my_requests(self, user: dict[str, Any]) -> RequestListResponse:
        documents = await self.repository.list_for_borrower(user["_id"])
        requests = await self._enrich(documents, user)
        return RequestListResponse(
            requests=requests,
            counts=self._counts(documents),
            total=len(requests),
        )

    async def list_incoming(
        self, user: dict[str, Any]
    ) -> RequestListResponse:
        documents = await self.repository.list_for_owner(user["_id"])
        requests = await self._enrich(documents, user)
        return RequestListResponse(
            requests=requests,
            counts=self._counts(documents),
            total=len(requests),
        )
