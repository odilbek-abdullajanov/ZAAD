from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import PromoDiscountType


class PromoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    code: str
    discount_type: PromoDiscountType
    discount_value: Decimal
    min_order_amount: Decimal
    max_uses: int | None
    current_uses: int
    valid_from: datetime | None
    valid_until: datetime | None
    is_active: bool
    created_at: datetime


class PromoCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=40)
    discount_type: PromoDiscountType
    discount_value: Decimal = Field(..., gt=0)
    min_order_amount: Decimal = Field(Decimal("0"), ge=0)
    max_uses: int | None = Field(None, ge=1)
    valid_from: datetime | None = None
    valid_until: datetime | None = None
    is_active: bool = True


class PromoUpdate(BaseModel):
    code: str | None = Field(None, min_length=2, max_length=40)
    discount_type: PromoDiscountType | None = None
    discount_value: Decimal | None = Field(None, gt=0)
    min_order_amount: Decimal | None = Field(None, ge=0)
    max_uses: int | None = Field(None, ge=1)
    valid_from: datetime | None = None
    valid_until: datetime | None = None
    is_active: bool | None = None


class PromoValidateIn(BaseModel):
    code: str
    subtotal: Decimal = Field(..., gt=0)


class PromoValidateOut(BaseModel):
    valid: bool
    discount_amount: Decimal = Decimal("0")
    reason: str | None = None
    code: str | None = None


class LoyaltyBalance(BaseModel):
    bot_user_id: UUID | None = None
    points: int = 0
    point_value_som: Decimal


class LoyaltyLedgerEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    points_delta: int
    reason: str
    note: str | None
    created_at: datetime
