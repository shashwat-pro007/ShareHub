import re
from datetime import date, datetime, time, timezone
from typing import Any, TypeVar

from bson import ObjectId
from bson.errors import InvalidId
from pydantic import BaseModel, ValidationError

from app.common.errors import AppError, validation_error

T = TypeVar("T", bound=BaseModel)

_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def today_utc() -> date:
    return utcnow().date()


def ensure_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def to_iso(value: datetime) -> str:
    return ensure_utc(value).isoformat()


def date_to_utc_start(value: date) -> datetime:
    return datetime(value.year, value.month, value.day, tzinfo=timezone.utc)


def to_date(value: Any) -> date:
    if isinstance(value, datetime):
        return ensure_utc(value).date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return date.fromisoformat(value[:10])
    raise ValueError(f"Cannot convert {type(value).__name__} to a date")


def format_date_label(value: date) -> str:
    return f"{value.day} {value.strftime('%b')}"


def parse_object_id(
    value: Any,
    field: str = "ID",
    status_code: int = 400,
    code: str = "INVALID_ID",
) -> ObjectId:
    """Convert a 24-character hex string to ObjectId, or raise a clean 400."""
    if not isinstance(value, str) or len(value) != 24 or not ObjectId.is_valid(value):
        raise AppError(status_code, code, f"Invalid {field} format")
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise AppError(status_code, code, f"Invalid {field} format")


def clean_single_line(value: Any) -> Any:
    if isinstance(value, str):
        return " ".join(_CONTROL_CHARS.sub("", value).split())
    return value


def clean_multiline(value: Any) -> Any:
    if not isinstance(value, str):
        return value
    text = value.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_CHARS.sub("", text)
    lines = [line.rstrip() for line in text.split("\n")]
    text = "\n".join(lines).strip()
    return re.sub(r"\n{3,}", "\n\n", text)


def pydantic_error_details(errors: list[dict[str, Any]]) -> list[dict[str, str]]:
    """Convert Pydantic errors into field-level details for the API error shape."""
    details: list[dict[str, str]] = []
    for err in errors:
        loc = [part for part in err.get("loc", ()) if part not in ("body", "query", "path")]
        field = ".".join(str(part) for part in loc) or "body"
        message = str(err.get("msg", "Invalid value"))
        message = message.removeprefix("Value error, ")
        if err.get("type") == "missing":
            message = "This field is required"
        details.append({"field": field, "message": message})
    return details


def validate_model(model: type[T], data: dict[str, Any]) -> T:
    """Validate data and raise the standard 422 error on failure."""
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        raise validation_error(pydantic_error_details(exc.errors()))
