from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from shared.enums import NotificationType


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    type: NotificationType
    title: str
    body: str | None
    related_table_id: UUID | None
    related_order_id: UUID | None
    related_reservation_id: UUID | None
    is_read: bool
    read_at: datetime | None
    created_at: datetime


class NotificationCounts(BaseModel):
    unread: int
    total: int
