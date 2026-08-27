from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.models.lead import LeadSource, LeadStatus


class LeadCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    phone: str = Field(..., min_length=4, max_length=30)
    restaurant_name: str | None = Field(None, max_length=200)
    message: str | None = Field(None, max_length=2000)


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    phone: str
    restaurant_name: str | None
    message: str | None
    source: LeadSource
    status: LeadStatus
    telegram_user_id: int | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class LeadUpdate(BaseModel):
    status: LeadStatus | None = None
    notes: str | None = Field(None, max_length=2000)


# Landing public — restoranlar ro'yxati
class RestaurantPublicCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    logo_url: str | None
    address: str | None
    phone: str | None
    rating_avg: float
    rating_count: int
    first_url: str  # Mijoz kirish uchun URL — birinchi stol yoki xona
