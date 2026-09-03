from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import Language, ReservationStatus


# ===== Bot tomonidan kelgan so'rov (bot_runner shared/services orqali ishlatadi) =====


class ReservationCreateBot(BaseModel):
    restaurant_id: UUID
    customer_telegram_id: int
    customer_name: str = Field(..., min_length=1, max_length=200)
    customer_phone: str = Field(..., min_length=4, max_length=30)
    people_count: int = Field(..., ge=1, le=50)
    reserved_for: datetime
    duration_minutes: int = Field(120, ge=30, le=480)
    note: str | None = None
    language: Language = Language.UZ
    table_id: UUID | None = None
    room_id: UUID | None = None
    pre_order_items: list[dict[str, Any]] | None = None
    pre_order_total: Decimal = Decimal("0")
    preparation_timing: str = "ready_on_arrival"
    wishlist: list[str] | None = None
    reminder_minutes_before: int = 60


# ===== Customer: WebApp orqali bron yaratish =====


class ReservationCreateCustomer(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=200)
    customer_phone: str = Field(..., min_length=4, max_length=30)
    customer_telegram_id: int | None = None
    people_count: int = Field(..., ge=1, le=50)
    reserved_for: datetime
    duration_minutes: int = Field(120, ge=30, le=480)
    table_id: UUID | None = None
    room_id: UUID | None = None
    note: str | None = None
    language: Language = Language.UZ
    pre_order_items: list[dict[str, Any]] | None = None
    pre_order_total: Decimal = Decimal("0")
    preparation_timing: str = "ready_on_arrival"
    wishlist: list[str] | None = None
    reminder_minutes_before: int = Field(60, ge=0, le=1440)


class ReservationReceiptSubmit(BaseModel):
    receipt_url: str = Field(..., min_length=5, max_length=500)


# ===== Admin: qo'lda yaratish =====


class ReservationCreateAdmin(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=200)
    customer_phone: str = Field(..., min_length=4, max_length=30)
    people_count: int = Field(..., ge=1, le=50)
    reserved_for: datetime
    duration_minutes: int = Field(120, ge=30, le=480)
    table_id: UUID | None = None
    room_id: UUID | None = None
    note: str | None = None
    pre_order_items: list[dict[str, Any]] | None = None
    pre_order_total: Decimal = Decimal("0")
    preparation_timing: str = "ready_on_arrival"
    wishlist: list[str] | None = None
    reminder_minutes_before: int = 60


# ===== Admin actions =====


class ReservationApprove(BaseModel):
    table_id: UUID | None = None
    room_id: UUID | None = None
    custom_pin: str | None = Field(None, pattern=r"^\d{4}$")


class ReservationReject(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


# ===== Output =====


class ReservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    table_id: UUID | None
    table_number: int | None = None
    room_id: UUID | None = None
    room_name: str | None = None
    bot_user_id: UUID | None = None
    customer_telegram_id: int
    customer_name: str
    customer_phone: str
    people_count: int
    reserved_for: datetime
    duration_minutes: int
    note: str | None = None
    pre_order_items: list[dict[str, Any]] | None = None
    pre_order_total: Decimal = Decimal("0")
    preparation_timing: str = "ready_on_arrival"
    wishlist: list[str] | None = None
    reminder_minutes_before: int = 60
    receipt_url: str | None = None
    receipt_submitted_at: datetime | None = None
    status: ReservationStatus
    confirmed_at: datetime | None = None
    cancelled_at: datetime | None = None
    completed_at: datetime | None = None
    rejection_reason: str | None = None
    language: Language
    created_at: datetime
    updated_at: datetime


class ReservationApproveResponse(BaseModel):
    reservation: ReservationOut
    pin: str  # admin'ga bir martagina ko'rsatiladi
    table_session_id: UUID
