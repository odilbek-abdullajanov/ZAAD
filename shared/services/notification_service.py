"""Notification service — DB ga yozadi + Redis ws_events kanaliga publish qiladi."""
import json
import logging
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from shared.enums import NotificationType
from shared.models.notification import Notification
from shared.services.redis_client import get_redis

logger = logging.getLogger(__name__)

WS_EVENTS_CHANNEL_PREFIX = "ws_events"


def ws_channel(restaurant_id: UUID | str) -> str:
    return f"{WS_EVENTS_CHANNEL_PREFIX}:{restaurant_id}"


async def publish_ws_event(
    *,
    restaurant_id: UUID,
    event_type: str,
    payload: dict[str, Any],
) -> None:
    """Frontend WS uchun event push qiladi (Redis -> WS server bridge)."""
    try:
        msg = {"type": event_type, "payload": payload}
        r = get_redis()
        await r.publish(ws_channel(restaurant_id), json.dumps(msg, default=str))
    except Exception as e:
        logger.warning(f"Failed to publish WS event for restaurant {restaurant_id}: {e}")



async def create_notification(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    type_: NotificationType,
    title: str,
    body: str | None = None,
    related_table_id: UUID | None = None,
    related_order_id: UUID | None = None,
    related_reservation_id: UUID | None = None,
    publish_ws: bool = True,
    waiter_id: UUID | None = None,
) -> Notification:
    """Notification DB ga yozadi va WS event push qiladi."""
    notif = Notification(
        restaurant_id=restaurant_id,
        type=type_,
        title=title,
        body=body,
        related_table_id=related_table_id,
        related_order_id=related_order_id,
        related_reservation_id=related_reservation_id,
    )
    db.add(notif)
    await db.flush()
    await db.refresh(notif)

    if publish_ws:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="notification",
            payload={
                "id": str(notif.id),
                "type": notif.type.value,
                "title": notif.title,
                "body": notif.body,
                "related_table_id": str(notif.related_table_id) if notif.related_table_id else None,
                "related_order_id": str(notif.related_order_id) if notif.related_order_id else None,
                "related_reservation_id": (
                    str(notif.related_reservation_id) if notif.related_reservation_id else None
                ),
                "created_at": notif.created_at.isoformat(),
            },
        )

    if type_ in (NotificationType.CALL_WAITER, NotificationType.REQUEST_BILL):
        r = get_redis()
        waiter_msg = {
            "restaurant_id": str(restaurant_id),
            "type": type_.value,
            "title": title,
            "body": body,
            "related_table_id": str(related_table_id) if related_table_id else None,
            "waiter_id": str(waiter_id) if waiter_id else None,
            "created_at": notif.created_at.isoformat(),
        }
        await r.publish("waiter_notifications", json.dumps(waiter_msg, default=str))

    return notif
