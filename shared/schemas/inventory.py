from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# ===== Inventory Item Schemas =====


class InventoryItemCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    category: str = Field(default="other", max_length=100)
    unit: str = Field(default="kg", max_length=20)
    current_stock: Decimal = Field(default=Decimal("0.000"), ge=0)
    min_stock_alert: Decimal = Field(default=Decimal("5.000"), ge=0)
    unit_cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    sku: str | None = Field(default=None, max_length=50)
    supplier_name: str | None = Field(default=None, max_length=200)
    notes: str | None = None


class InventoryItemUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, max_length=100)
    unit: str | None = Field(default=None, max_length=20)
    current_stock: Decimal | None = Field(default=None, ge=0)
    min_stock_alert: Decimal | None = Field(default=None, ge=0)
    unit_cost: Decimal | None = Field(default=None, ge=0)
    sku: str | None = None
    supplier_name: str | None = None
    notes: str | None = None


class InventoryItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    name: str
    category: str
    unit: str
    current_stock: Decimal
    min_stock_alert: Decimal
    unit_cost: Decimal
    sku: str | None
    supplier_name: str | None
    notes: str | None
    is_low_stock: bool = False
    total_value: Decimal = Decimal("0.00")
    created_at: datetime
    updated_at: datetime


# ===== Inventory Transactions =====


class InventoryTransactionCreate(BaseModel):
    item_id: UUID
    type: str = Field(..., pattern="^(in|out|waste|adjustment)$")
    quantity: Decimal = Field(..., gt=0)
    unit_price: Decimal | None = Field(default=None, ge=0)
    reason: str | None = Field(default=None, max_length=100)
    supplier_name: str | None = Field(default=None, max_length=200)
    notes: str | None = None
    add_to_expenses: bool = False  # Kirim bo'lsa, xarajatlar ro'yxatiga ham kiritish


class InventoryTransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    item_id: UUID
    item_name: str = ""
    unit: str = "kg"
    type: str
    quantity: Decimal
    unit_price: Decimal
    total_price: Decimal
    reason: str | None
    supplier_name: str | None
    performed_by: str | None
    notes: str | None
    created_at: datetime


# ===== Recipes (Texkarta) =====


class MenuItemIngredientCreate(BaseModel):
    menu_item_id: UUID
    inventory_item_id: UUID
    quantity_per_portion: Decimal = Field(..., gt=0)


class MenuItemIngredientOut(BaseModel):
    id: UUID
    menu_item_id: UUID
    inventory_item_id: UUID
    item_name: str
    unit: str
    unit_cost: Decimal
    quantity_per_portion: Decimal
    cost_per_portion: Decimal


class RecipeOut(BaseModel):
    menu_item_id: UUID
    menu_item_name_uz: str
    menu_item_name_ru: str
    menu_item_price: Decimal
    category_name: str
    ingredients: list[MenuItemIngredientOut]
    total_cost: Decimal
    gross_margin: Decimal
    gross_margin_pct: float


# ===== Suppliers =====


class InventorySupplierCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    phone: str | None = Field(default=None, max_length=50)
    company: str | None = Field(default=None, max_length=200)
    products_supplied: str | None = None
    notes: str | None = None


class InventorySupplierUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    phone: str | None = None
    company: str | None = None
    products_supplied: str | None = None
    notes: str | None = None


class InventorySupplierOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    name: str
    phone: str | None
    company: str | None
    products_supplied: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


# ===== Inventory Stats =====


class InventoryStatsOut(BaseModel):
    total_items: int
    low_stock_items: int
    total_inventory_value: Decimal
    monthly_in_amount: Decimal
    monthly_waste_amount: Decimal
