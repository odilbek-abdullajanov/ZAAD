from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class TableSessionCreateWalkIn(BaseModel):
    table_id: UUID
    duration_minutes: int = Field(120, ge=30, le=480)


class TableSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    restaurant_id: UUID
    table_id: UUID
    table_number: int | None = None
    reservation_id: UUID | None
    started_at: datetime
    expires_at: datetime
    ended_at: datetime | None
    members: list[dict[str, Any]]
    is_active: bool
    created_at: datetime


class TableSessionCreateResponse(BaseModel):
    session: TableSessionOut
    pin: str


class PinVerifyRequest(BaseModel):
    pin: str = Field(..., pattern=r"^\d{4}$")
