"""Public customer (web) endpoints uchun schemas. Auth talab qilinmaydi."""
from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import Language, OrderStatus, TableStatus


# ===== Restaurant info =====


class RestaurantPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    phone: str | None
    address: str | None
    logo_url: str | None
    default_language: Language
    working_hours_open: str
    working_hours_close: str
    payment_settings: dict | None = None
    latitude: float | None = None
    longitude: float | None = None
    geofence_radius_meters: int | None = 300
    geo_restriction_enabled: bool = False


# ===== Menu =====


class MenuItemPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    category_id: UUID
    name_uz: str
    name_ru: str
    description_uz: str | None
    description_ru: str | None
    price: Decimal
    image_url: str | None
    is_daily_special: bool
    prep_minutes: int | None
    rating_avg: Decimal
    rating_count: int


class MenuCategoryPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name_uz: str
    name_ru: str
    sort_order: int
    items: list[MenuItemPublic] = []


class MenuPublicOut(BaseModel):
    categories: list[MenuCategoryPublic]


# ===== Context (table / room) =====


class PlaceContextOut(BaseModel):
    """QR skan qilingach mijoz uchun joy haqida ma'lumot."""

    place_type: str  # "table" | "room"
    place_id: UUID
    place_label: str  # stol № yoki xona nomi
    status: TableStatus
    has_active_session: bool
    session_id: UUID | None = None
    reservation_id: UUID | None = None
    reserved_customer_name: str | None = None
    reserved_customer_phone: str | None = None


# ===== Orders =====


class OrderItemIn(BaseModel):
    menu_item_id: UUID
    qty: int = Field(..., ge=1, le=99)


class OrderCreateCustomer(BaseModel):
    table_id: UUID | None = None
    room_id: UUID | None = None
    items: list[OrderItemIn] = Field(..., min_length=1)
    customer_name: str = Field(..., min_length=1, max_length=200)
    customer_phone: str = Field(..., min_length=4, max_length=30)
    payment_method: str | None = "cash"
    note: str | None = Field(None, max_length=500)
    promo_code: str | None = Field(None, max_length=40)
    redeem_points: int | None = Field(None, ge=1)
    latitude: float | None = None
    longitude: float | None = None


class OrderPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_number: int
    status: OrderStatus
    payment_method: str | None = None
    is_paid: bool = False
    paid_at: datetime | None = None
    payment_url: str | None = None
    items: list[dict[str, Any]]
    total_amount: Decimal
    discount_amount: Decimal = Decimal("0")
    promo_code: str | None = None
    loyalty_points_earned: int = 0
    loyalty_points_redeemed: int = 0
    prep_minutes: int | None
    note: str | None
    customer_name: str | None
    customer_phone: str | None
    table_id: UUID | None
    room_id: UUID | None
    confirmed_at: datetime | None
    ready_at: datetime | None
    completed_at: datetime | None
    cancelled_at: datetime | None
    created_at: datetime


# ===== Service requests =====


class CallWaiterIn(BaseModel):
    table_id: UUID | None = None
    room_id: UUID | None = None
    note: str | None = Field(None, max_length=200)


class RequestBillIn(BaseModel):
    table_id: UUID | None = None
    room_id: UUID | None = None
    note: str | None = Field(None, max_length=200)
