from datetime import date, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import (
    Language,
    OrderStatus,
    PaymentMethod,
    ServiceType,
    TableStatus,
)


# ===== Dashboard =====


class DashboardStats(BaseModel):
    today_orders: int
    today_revenue: Decimal
    pending_orders: int
    cooking_orders: int
    ready_orders: int
    completed_orders_today: int
    total_menu_items: int
    available_tables: int
    occupied_tables: int


# ===== Orders =====


class OrderItem(BaseModel):
    menu_item_id: str
    name_uz: str
    name_ru: str
    price: str
    qty: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_number: int
    restaurant_id: UUID
    table_id: UUID | None
    table_number: int | None = None
    room_id: UUID | None = None
    room_name: str | None = None
    customer_telegram_id: int | None
    customer_name: str | None
    customer_phone: str | None
    service_type: ServiceType
    status: OrderStatus
    payment_method: PaymentMethod | None
    items: list[dict[str, Any]]
    total_amount: Decimal
    discount_amount: Decimal = Decimal("0")
    promo_code: str | None = None
    loyalty_points_earned: int = 0
    loyalty_points_redeemed: int = 0
    prep_minutes: int | None
    note: str | None
    confirmed_at: datetime | None
    ready_at: datetime | None
    completed_at: datetime | None
    cancelled_at: datetime | None = None
    is_paid: bool = False
    paid_at: datetime | None = None
    service_fee_amount: Decimal = Decimal("0")
    service_fee_percent: Decimal = Decimal("0")
    payment_metadata: dict[str, Any] | None = None
    delivery_metadata: dict[str, Any] | None = None
    created_at: datetime
    updated_at: datetime


class OrderUpdate(BaseModel):
    status: OrderStatus | None = None
    prep_minutes: int | None = Field(None, ge=1, le=240)
    payment_method: PaymentMethod | None = None


# ===== Menu categories =====


class MenuCategoryCreate(BaseModel):
    name_uz: str = Field(..., min_length=1, max_length=150)
    name_ru: str | None = Field(None, max_length=150)
    sort_order: int = 0
    is_active: bool = True


class MenuCategoryUpdate(BaseModel):
    name_uz: str | None = Field(None, min_length=1, max_length=150)
    name_ru: str | None = Field(None, min_length=1, max_length=150)
    sort_order: int | None = None
    is_active: bool | None = None


class MenuCategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name_uz: str
    name_ru: str
    sort_order: int
    is_active: bool


# ===== Menu items =====


class MenuItemCreate(BaseModel):
    category_id: UUID
    name_uz: str = Field(..., min_length=1, max_length=200)
    name_ru: str | None = Field(None, max_length=200)
    description_uz: str | None = None
    description_ru: str | None = None
    price: Decimal = Field(..., ge=0)
    image_url: str | None = None
    is_available: bool = True
    is_daily_special: bool = False
    sort_order: int = 0
    prep_minutes: int | None = Field(None, ge=1, le=240)
    mxik_code: str | None = Field(None, max_length=30)
    package_code: str | None = Field("796", max_length=30)
    vat_percent: Decimal | None = Field(Decimal("0"), ge=0, le=100)


class MenuItemUpdate(BaseModel):
    category_id: UUID | None = None
    name_uz: str | None = Field(None, min_length=1, max_length=200)
    name_ru: str | None = Field(None, min_length=1, max_length=200)
    description_uz: str | None = None
    description_ru: str | None = None
    price: Decimal | None = Field(None, ge=0)
    image_url: str | None = None
    is_available: bool | None = None
    is_daily_special: bool | None = None
    sort_order: int | None = None
    prep_minutes: int | None = Field(None, ge=1, le=240)
    mxik_code: str | None = Field(None, max_length=30)
    package_code: str | None = Field(None, max_length=30)
    vat_percent: Decimal | None = Field(None, ge=0, le=100)


class MenuItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    category_id: UUID
    name_uz: str
    name_ru: str
    description_uz: str | None
    description_ru: str | None
    price: Decimal
    image_url: str | None
    is_available: bool
    is_daily_special: bool
    sort_order: int
    prep_minutes: int | None
    rating_avg: Decimal
    rating_count: int
    mxik_code: str | None = None
    package_code: str | None = "796"
    vat_percent: Decimal | None = Decimal("0")


# ===== AI Menu Importer Schemas =====


class AIMenuItemInput(BaseModel):
    name_uz: str = Field(..., min_length=1, max_length=200)
    name_ru: str | None = Field(None, max_length=200)
    description_uz: str | None = None
    description_ru: str | None = None
    price: Decimal = Field(..., ge=0)
    prep_minutes: int | None = Field(15, ge=1, le=240)


class AIMenuCategoryInput(BaseModel):
    name_uz: str = Field(..., min_length=1, max_length=150)
    name_ru: str | None = Field(None, max_length=150)
    items: list[AIMenuItemInput] = Field(default_factory=list)


class AIMenuCommitRequest(BaseModel):
    categories: list[AIMenuCategoryInput]


class AIMenuCommitResponse(BaseModel):
    success: bool
    categories_created: int
    items_created: int
    message: str


# ===== Tables =====


class TableCreate(BaseModel):
    number: int = Field(..., ge=1)
    capacity: int = Field(4, ge=1, le=20)
    waiter_id: UUID | None = None


class TableUpdate(BaseModel):
    number: int | None = Field(None, ge=1)
    capacity: int | None = Field(None, ge=1, le=20)
    status: TableStatus | None = None
    waiter_id: UUID | None = None


class TableOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    number: int
    capacity: int
    status: TableStatus
    qr_url: str | None
    waiter_id: UUID | None = None


# ===== Restaurant (admin self) =====


class RestaurantSelfUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=200)
    description: str | None = None
    phone: str | None = Field(None, max_length=30)
    address: str | None = None
    default_language: Language | None = None
    logo_url: str | None = None
    working_hours_open: str | None = Field(None, pattern=r"^\d{2}:\d{2}$")
    working_hours_close: str | None = Field(None, pattern=r"^\d{2}:\d{2}$")
    reservation_advance_min_hours: int | None = Field(None, ge=0, le=72)
    bot_token: str | None = None
    owner_telegram_id: int | None = None
    card_number: str | None = None
    card_holder: str | None = None
    waiter_bot_token: str | None = None
    payment_settings: dict | None = None
    delivery_settings: dict | None = None
    operating_mode: str | None = None
    theme_json: dict | None = None



# ===== Waiters =====


class WaiterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    telegram_id: int
    username: str | None = None
    full_name: str | None = None
    phone: str | None = None
    is_active: bool
    language: Language
    created_at: datetime
    updated_at: datetime


class WaiterConfigOut(BaseModel):
    bot_username: str | None = None
    restaurant_id: UUID
    join_code: str | None = None

