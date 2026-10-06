from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import AdminRole, Language, RestaurantStatus


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=3, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_hours: int


class AdminMe(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    username: str
    full_name: str | None
    role: AdminRole
    restaurant_id: UUID | None


class RestaurantCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: str | None = None
    tariff: str = "starter"
    bot_token: str | None = Field(default=None, max_length=200)
    waiter_bot_token: str | None = None
    phone: str | None = Field(None, max_length=30)
    address: str | None = None
    default_language: Language = Language.UZ
    admin_username: str = Field(..., min_length=3, max_length=100)
    admin_password: str = Field(..., min_length=6, max_length=200)
    admin_full_name: str | None = None
    kitchen_username: str | None = None
    kitchen_password: str | None = None


class RestaurantUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=200)
    description: str | None = None
    tariff: str | None = None
    phone: str | None = Field(None, max_length=30)
    address: str | None = None
    default_language: Language | None = None
    status: RestaurantStatus | None = None
    waiter_bot_token: str | None = None
    payment_settings: dict | None = None


class RestaurantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None = None
    tariff: str = "starter"
    bot_token: str | None = None
    bot_username: str | None = None
    phone: str | None = None
    address: str | None = None
    logo_url: str | None = None
    default_language: Language = Language.UZ
    status: RestaurantStatus = RestaurantStatus.ACTIVE
    working_hours_open: str | None = None
    working_hours_close: str | None = None
    reservation_advance_min_hours: int | None = None
    waiter_bot_token: str | None = None
    waiter_bot_username: str | None = None
    payment_settings: dict | None = None
    kitchen_credentials: dict | None = None
    owner_telegram_id: int | None = None
    card_number: str | None = None
    card_holder: str | None = None
    operating_mode: str = "full_ecosystem"
    delivery_settings: dict | None = None


from shared.schemas.inventory import (
    InventoryItemCreate,
    InventoryItemOut,
    InventoryItemUpdate,
    InventoryStatsOut,
    InventorySupplierCreate,
    InventorySupplierOut,
    InventorySupplierUpdate,
    InventoryTransactionCreate,
    InventoryTransactionOut,
    MenuItemIngredientCreate,
    MenuItemIngredientOut,
    RecipeOut,
)


