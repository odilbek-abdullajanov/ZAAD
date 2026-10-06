from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import OrderStatus, PaymentMethod, ServiceType


class POSOrderItemCreate(BaseModel):
    menu_item_id: UUID
    qty: int = Field(..., ge=1, le=100)
    note: str | None = None


class POSOrderCreate(BaseModel):
    items: list[POSOrderItemCreate] = Field(..., min_length=1)
    table_id: UUID | None = None
    room_id: UUID | None = None
    service_type: ServiceType = ServiceType.WAITER
    customer_name: str | None = None
    customer_phone: str | None = None
    note: str | None = None
    promo_code: str | None = None
    discount_amount: Decimal = Field(Decimal("0"), ge=0)
    service_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    pay_now: bool = False
    payment_method: PaymentMethod | None = None
    payment_metadata: dict[str, Any] | None = None


class POSAddItemsRequest(BaseModel):
    items: list[POSOrderItemCreate] = Field(..., min_length=1)


class POSOrderPayRequest(BaseModel):
    payment_method: PaymentMethod = PaymentMethod.CASH
    discount_amount: Decimal | None = Field(None, ge=0)
    service_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    cash_received: Decimal | None = Field(None, ge=0)
    change_returned: Decimal | None = Field(None, ge=0)
    split_details: dict[str, Any] | None = None
    note: str | None = None
    fiscalize: bool | None = True


class POSShiftOpenRequest(BaseModel):
    opening_cash: Decimal = Field(Decimal("0"), ge=0)
    note: str | None = None


class POSShiftCloseRequest(BaseModel):
    closing_cash_actual: Decimal = Field(..., ge=0)
    note: str | None = None


class POSShiftOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    cashier_id: UUID | None = None
    cashier_name: str
    opened_at: datetime
    closed_at: datetime | None = None
    opening_cash: Decimal
    closing_cash_actual: Decimal | None = None
    closing_cash_expected: Decimal | None = None
    total_orders_count: int
    total_cash_sales: Decimal
    total_card_sales: Decimal
    total_other_sales: Decimal
    total_discount_amount: Decimal
    status: str
    note: str | None = None
    current_cash_in_drawer: Decimal = Decimal("0")
    discrepancy: Decimal | None = None


class POSSettings(BaseModel):
    service_fee_percent: Decimal = Decimal("10.0")
    tax_percent: Decimal = Decimal("0.0")
    receipt_header: str | None = "Xush kelibsiz!"
    receipt_footer: str | None = "Xaridingiz uchun rahmat!"
    receipt_printer_width: int = 80
    auto_print_receipt: bool = True
    auto_print_kitchen: bool = False


class POSTableInfo(BaseModel):
    table_id: UUID
    number: int
    capacity: int
    status: str
    room_id: UUID | None = None
    room_name: str | None = None
    active_order_id: UUID | None = None
    active_order_number: int | None = None
    active_order_total: Decimal = Decimal("0")
    active_order_items_count: int = 0
    active_order_created_at: datetime | None = None
    active_order_status: str | None = None
    waiter_name: str | None = None
