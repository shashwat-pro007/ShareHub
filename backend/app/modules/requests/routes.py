from typing import Any

from fastapi import APIRouter, Depends, status

from app.common.deps import get_current_user
from app.modules.items.repository import ItemRepository
from app.modules.requests.repository import RequestRepository
from app.modules.requests.schemas import (
    BorrowRequestCreate,
    BorrowRequestResponse,
    RequestListResponse,
)
from app.modules.requests.service import RequestService
from app.modules.users.repository import UserRepository

router = APIRouter(prefix="/requests", tags=["requests"])
me_router = APIRouter(prefix="/me", tags=["my dashboards"])

service = RequestService(RequestRepository(), ItemRepository(), UserRepository())


@router.post("", response_model=BorrowRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_request(
    payload: BorrowRequestCreate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.create_request(payload, current_user)


@router.patch("/{request_id}/approve", response_model=BorrowRequestResponse)
async def approve_request(
    request_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.approve(request_id, current_user)


@router.patch("/{request_id}/reject", response_model=BorrowRequestResponse)
async def reject_request(
    request_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.reject(request_id, current_user)


@router.patch("/{request_id}/handover", response_model=BorrowRequestResponse)
async def handover_request(
    request_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.handover(request_id, current_user)


@router.patch("/{request_id}/return", response_model=BorrowRequestResponse)
async def return_request(
    request_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.mark_returned(request_id, current_user)


@router.patch("/{request_id}/cancel", response_model=BorrowRequestResponse)
async def cancel_request(
    request_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> BorrowRequestResponse:
    return await service.cancel(request_id, current_user)


@me_router.get("/requests", response_model=RequestListResponse)
async def my_requests(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> RequestListResponse:
    return await service.list_my_requests(current_user)


@me_router.get("/incoming", response_model=RequestListResponse)
async def incoming_requests(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> RequestListResponse:
    return await service.list_incoming(current_user)
