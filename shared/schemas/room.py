from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from shared.enums import TableStatus


class RoomCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = None
    capacity: int = Field(6, ge=1, le=100)
    image_url: str | None = None
    is_active: bool = True
    waiter_id: UUID | None = None


class RoomUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    capacity: int | None = Field(None, ge=1, le=100)
    image_url: str | None = None
    is_active: bool | None = None
    status: TableStatus | None = None
    waiter_id: UUID | None = None


class RoomOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    name: str
    description: str | None
    capacity: int
    image_url: str | None
    is_active: bool
    status: TableStatus
    waiter_id: UUID | None = None
