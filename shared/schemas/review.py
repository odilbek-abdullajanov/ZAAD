from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ReviewCreateCustomer(BaseModel):
    """Mijoz buyurtma yakunlangach yuboradi.

    `menu_item_id` null bo'lsa — restoran umumiy otzivi.
    """

    order_id: UUID
    menu_item_id: UUID | None = None
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = Field(None, max_length=1000)
    customer_name: str | None = Field(None, max_length=200)


class ReviewPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    menu_item_id: UUID | None
    customer_name: str | None
    rating: int
    comment: str | None
    created_at: datetime


class ReviewAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_id: UUID
    menu_item_id: UUID | None
    menu_item_name: str | None = None
    customer_name: str | None
    customer_telegram_id: int | None
    rating: int
    comment: str | None
    is_hidden: bool
    created_at: datetime


class ReviewUpdate(BaseModel):
    is_hidden: bool | None = None


class RatingSummary(BaseModel):
    avg: float
    count: int
