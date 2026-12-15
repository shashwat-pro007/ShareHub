from typing import Annotated, Any, Literal, Optional

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    Query,
    Response,
    UploadFile,
    status,
)

from app.common.deps import get_current_user, get_optional_user
from app.modules.items.repository import ItemRepository
from app.modules.items.schemas import (
    Category,
    Condition,
    ItemDetailResponse,
    ItemListResponse,
    MyItemsResponse,
)
from app.modules.items.service import ItemService
from app.modules.requests.repository import RequestRepository
from app.modules.users.repository import UserRepository

router = APIRouter(prefix="/items", tags=["items"])
me_router = APIRouter(prefix="/me", tags=["my dashboards"])

service = ItemService(ItemRepository(), UserRepository(), RequestRepository())


@router.get("", response_model=ItemListResponse)
async def list_items(
    q: Annotated[Optional[str], Query(max_length=100)] = None,
    category: Annotated[Optional[Category], Query()] = None,
    available: Annotated[Optional[bool], Query()] = None,
    community: Annotated[Optional[str], Query(max_length=60)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=50)] = 12,
    sort: Annotated[Literal["newest", "oldest", "title"], Query()] = "newest",
) -> ItemListResponse:
    return await service.list_items(
        q=q,
        category=category,
        community=community,
        available=available,
        page=page,
        limit=limit,
        sort=sort,
    )


@router.post(
    "", response_model=ItemDetailResponse, status_code=status.HTTP_201_CREATED
)
async def create_item(
    title: Annotated[str, Form()],
    description: Annotated[str, Form()],
    category: Annotated[Category, Form()],
    condition: Annotated[Condition, Form()],
    is_active: Annotated[bool, Form()] = True,
    image: Optional[UploadFile] = File(None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ItemDetailResponse:
    return await service.create_item(
        {
            "title": title,
            "description": description,
            "category": category,
            "condition": condition,
            "is_active": is_active,
        },
        image,
        current_user,
    )


@router.get("/{item_id}", response_model=ItemDetailResponse)
async def get_item(
    item_id: str,
    viewer: Optional[dict[str, Any]] = Depends(get_optional_user),
) -> ItemDetailResponse:
    return await service.get_item(item_id, viewer)


@router.put("/{item_id}", response_model=ItemDetailResponse)
async def update_item(
    item_id: str,
    title: Annotated[str, Form()],
    description: Annotated[str, Form()],
    category: Annotated[Category, Form()],
    condition: Annotated[Condition, Form()],
    is_active: Annotated[bool, Form()] = True,
    remove_image: Annotated[bool, Form()] = False,
    image: Optional[UploadFile] = File(None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ItemDetailResponse:
    return await service.update_item(
        item_id,
        {
            "title": title,
            "description": description,
            "category": category,
            "condition": condition,
            "is_active": is_active,
        },
        image,
        remove_image,
        current_user,
    )


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_item(
    item_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    await service.delete_item(item_id, current_user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@me_router.get("/items", response_model=MyItemsResponse)
async def my_items(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> MyItemsResponse:
    return await service.list_my_items(current_user)
