from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import ExpenseCategory


# ===== Expenses =====


class ExpenseCreate(BaseModel):
    category: ExpenseCategory
    title: str = Field(..., min_length=1, max_length=200)
    description: str | None = None
    amount: Decimal = Field(..., gt=0)
    expense_date: date


class ExpenseUpdate(BaseModel):
    category: ExpenseCategory | None = None
    title: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = None
    amount: Decimal | None = Field(None, gt=0)
    expense_date: date | None = None


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    category: ExpenseCategory
    title: str
    description: str | None
    amount: Decimal
    expense_date: date
    created_at: datetime


# ===== Analytics =====


class DailyStat(BaseModel):
    day: date
    revenue: Decimal
    orders_count: int


class TopMenuItem(BaseModel):
    menu_item_id: UUID
    name_uz: str
    name_ru: str
    qty_sold: int
    revenue: Decimal


class HourlyStat(BaseModel):
    hour: int  # 0..23
    orders_count: int


class WeekdayStat(BaseModel):
    weekday: int  # 0=Monday..6=Sunday
    orders_count: int


class ExpenseByCategory(BaseModel):
    category: ExpenseCategory
    total: Decimal


class AnalyticsReport(BaseModel):
    period_from: date
    period_to: date
    revenue_total: Decimal
    orders_total: int
    avg_order_value: Decimal
    expenses_total: Decimal
    profit: Decimal
    profit_margin_pct: float
    daily: list[DailyStat]
    top_items: list[TopMenuItem]
    hourly: list[HourlyStat]
    weekday: list[WeekdayStat]
    expenses_by_category: list[ExpenseByCategory]
