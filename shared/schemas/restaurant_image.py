from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class RestaurantImageCreate(BaseModel):
    url: str = Field(..., min_length=1, max_length=500)
    caption: str | None = Field(None, max_length=200)
    sort_order: int = 0
    image_type: str = Field("other", max_length=20)


class RestaurantImageUpdate(BaseModel):
    caption: str | None = Field(None, max_length=200)
    sort_order: int | None = None
    image_type: str | None = Field(None, max_length=20)


class RestaurantImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    url: str
    caption: str | None
    sort_order: int
    image_type: str
    created_at: datetime


class UploadImageResponse(BaseModel):
    url: str
