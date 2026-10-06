import logging
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import UUID

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.enums import (
    NotificationType,
    OrderStatus,
    PaymentMethod,
    ServiceType,
)
from shared.models import (
    MenuItem,
    Order,
    Restaurant,
)
from shared.services.notification_service import create_notification, publish_ws_event

logger = logging.getLogger(__name__)


async def ingest_delivery_order(
    db: AsyncSession,
    restaurant_id: UUID,
    provider: str,
    payload: dict[str, Any],
) -> Order:
    """Uzum Tezkor, Yandex Eats yoki ichki kuryer buyurtmasini qabul qilib,

    umumiy Oshxona (KDS) va Kassa (POS) tizimiga yagona tartibda kiritadi.
    """
    resto = await db.get(Restaurant, restaurant_id)
    if not resto:
        raise ValueError("Restoran topilmadi")

    # 1. Bugungi tartib raqamini (order_number) hisoblash
    today_start = datetime.combine(date.today(), datetime.min.time(), timezone.utc)
    max_num = await db.scalar(
        select(func.max(Order.order_number)).where(
            Order.restaurant_id == restaurant_id,
            Order.created_at >= today_start,
        )
    )
    next_order_number = (max_num or 0) + 1

    # 2. Taomlarni ajratib olish va hisoblash
    raw_items = payload.get("items") or []
    processed_items: list[dict[str, Any]] = []
    calculated_total = Decimal("0")

    for raw in raw_items:
        name = str(raw.get("name") or raw.get("title") or "Taom")
        qty = int(raw.get("quantity") or raw.get("qty") or 1)
        raw_price = Decimal(str(raw.get("price") or 0))

        # Menyudan mosini topishga urinish
        matching_item = await db.scalar(
            select(MenuItem).where(
                MenuItem.restaurant_id == restaurant_id,
                func.lower(MenuItem.name_uz) == func.lower(name),
            )
        )

        item_id = str(matching_item.id) if matching_item else "ext_" + str(len(processed_items) + 1)
        unit_price = matching_item.price if matching_item else raw_price
        subtotal = unit_price * qty
        calculated_total += subtotal

        processed_items.append({
            "menu_item_id": item_id,
            "name_uz": matching_item.name_uz if matching_item else name,
            "name_ru": matching_item.name_ru if matching_item else name,
            "price": str(unit_price),
            "qty": qty,
            "mxik_code": matching_item.mxik_code if matching_item else "10802001001000000",
            "vat_percent": str(matching_item.vat_percent or 0) if matching_item else "0",
        })

    # Agar payload o'zida total_amount bergan bo'lsa
    if payload.get("total_amount"):
        calculated_total = Decimal(str(payload["total_amount"]))

    ext_order_id = str(payload.get("order_id") or payload.get("id") or f"DEL-{next_order_number}")
    client_name = str(payload.get("client_name") or payload.get("customer_name") or f"Mijoz ({provider})")
    client_phone = str(payload.get("client_phone") or payload.get("customer_phone") or "")
    delivery_address = str(payload.get("delivery_address") or payload.get("address") or "Yetkazib berish manzili")
    courier_name = str(payload.get("courier_name") or "")
    courier_phone = str(payload.get("courier_phone") or "")
    comment = str(payload.get("comment") or payload.get("note") or "")

    delivery_metadata = {
        "provider": provider,  # "uzum_tezkor", "yandex_eats", "internal"
        "external_id": ext_order_id,
        "delivery_address": delivery_address,
        "courier_name": courier_name,
        "courier_phone": courier_phone,
        "comment": comment,
        "raw_payload": payload,
        "dispatched_at": datetime.now(timezone.utc).isoformat(),
        "delivery_status": "received",
    }

    # 3. Buyurtmani yaratish
    order = Order(
        restaurant_id=restaurant_id,
        order_number=next_order_number,
        service_type=ServiceType.DELIVERY,
        status=OrderStatus.PENDING,
        customer_name=client_name,
        customer_phone=client_phone,
        items=processed_items,
        total_amount=calculated_total,
        is_paid=payload.get("is_paid", False),
        payment_method=PaymentMethod.UZUM if provider == "uzum_tezkor" else PaymentMethod.CARD,
        delivery_metadata=delivery_metadata,
        note=f"[{provider.upper()}] {ext_order_id} - Manzil: {delivery_address}. {comment}",
    )
    db.add(order)
    await db.flush()

    # 4. Oshxona KDS va Kassaga real-vaqt bildirishnoma
    try:
        provider_label = "Uzum Tezkor" if provider == "uzum_tezkor" else ("Yandex Eats" if provider == "yandex_eats" else "Kuryer")
        await create_notification(
            db=db,
            restaurant_id=restaurant_id,
            type_=NotificationType.NEW_ORDER,
            title=f"Yangi Yetkazib Berish ({provider_label}) #{order.order_number}",
            body=f"Manzil: {delivery_address}",
            related_order_id=order.id,
        )
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="new_order",
            payload={
                "order_id": str(order.id),
                "order_number": order.order_number,
                "service_type": "delivery",
                "provider": provider,
                "total_amount": str(order.total_amount),
            },
        )
    except Exception as e:
        logger.warning(f"Delivery websocket/notification xatolik: {e}")

    await db.commit()
    await db.refresh(order)
    logger.info("Delivery order #%s from %s successfully ingested into restaurant %s", order.order_number, provider, restaurant_id)
    return order


async def notify_external_pos_webhook(order: Order, restaurant: Restaurant) -> bool:
    """iiko, R-Keeper yoki tashqi kassa tizimi uchun Webhook yuborish.

    Bu orqali ZAAD stoldagi buyurtmani to'g'ridan-to'g'ri tashqi kassaga uzatadi (SmartMenu plagini).
    """
    settings = restaurant.delivery_settings or {}
    ext_pos = settings.get("external_pos") or {}

    if not ext_pos.get("enabled") or not ext_pos.get("webhook_url"):
        return False

    webhook_url = ext_pos["webhook_url"]
    api_key = ext_pos.get("api_key", "")

    payload = {
        "event": "zaad_table_order",
        "restaurant_id": str(restaurant.id),
        "restaurant_name": restaurant.name,
        "order_id": str(order.id),
        "order_number": order.order_number,
        "table_id": str(order.table_id) if order.table_id else None,
        "items": order.items,
        "total_amount": str(order.total_amount),
        "created_at": order.created_at.isoformat() if order.created_at else datetime.now(timezone.utc).isoformat(),
        "operating_mode": restaurant.operating_mode,
    }

    headers = {
        "Content-Type": "application/json",
        "X-ZAAD-POS-Key": api_key,
    }

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(webhook_url, json=payload, headers=headers)
            if resp.status_code in (200, 201, 202):
                logger.info("Order #%s successfully synced to external POS webhook (%s)", order.order_number, resp.status_code)
                return True
            else:
                logger.warning("External POS webhook returned status %s: %s", resp.status_code, resp.text)
                return False
    except Exception as err:
        logger.warning("Failed to dispatch external POS webhook for order #%s: %s", order.order_number, err)
        return False
