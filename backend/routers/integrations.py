import logging
from typing import Any
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import (
    get_admin_restaurant_id,
    get_db,
    require_restaurant_admin,
)
from backend.services.delivery_service import (
    ingest_delivery_order,
)
from shared.models import Order, Restaurant

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/integrations",
    tags=["integrations"],
)


# ===== Schemas =====


class DeliveryWebhookRequest(BaseModel):
    order_id: str | None = None
    customer_name: str | None = None
    customer_phone: str | None = None
    delivery_address: str | None = None
    items: list[dict[str, Any]] = Field(default_factory=list)
    total_amount: float | None = None
    courier_name: str | None = None
    courier_phone: str | None = None
    comment: str | None = None
    is_paid: bool = False


class IntegrationsSettingsOut(BaseModel):
    operating_mode: str  # "full_ecosystem" yoki "standalone_qr"
    delivery_settings: dict[str, Any]
    webhook_base_url: str


class IntegrationsSettingsUpdate(BaseModel):
    operating_mode: str | None = Field(
        None,
        description="'full_ecosystem' (to'liq POS/KDS) yoki 'standalone_qr' (iiko/R-Keeper plagini)",
    )
    delivery_settings: dict[str, Any] | None = None


class CourierAssignRequest(BaseModel):
    courier_name: str = Field(..., min_length=2)
    courier_phone: str = Field(..., min_length=7)
    estimated_minutes: int | None = 30
    delivery_status: str = Field("courier_assigned", description="'courier_assigned', 'picked_up', 'delivered'")


class TestExternalPosRequest(BaseModel):
    webhook_url: str
    api_key: str | None = ""


# ===== 1. Public Provider Webhook (Uzum Tezkor, Yandex Eats, Kuryer) =====


@router.post("/delivery/webhook/{restaurant_id}/{provider}")
async def delivery_provider_webhook(
    restaurant_id: UUID,
    provider: str,
    payload: dict[str, Any],
    db: AsyncSession = Depends(get_db),
):
    """Tashqi yetkazib berish xizmatlaridan (Uzum Tezkor, Yandex Eats) buyurtmalarni qabul qilish.

    Har bir buyurtma darhol umumiy Oshxona (KDS) va Kassa tizimiga tushadi.
    """
    clean_provider = provider.lower().strip()
    if clean_provider not in {"uzum_tezkor", "yandex_eats", "internal", "custom"}:
        clean_provider = "custom"

    try:
        order = await ingest_delivery_order(
            db=db,
            restaurant_id=restaurant_id,
            provider=clean_provider,
            payload=payload,
        )
        return {
            "status": "ok",
            "message": "Buyurtma qabul qilindi",
            "order_id": str(order.id),
            "order_number": order.order_number,
        }
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        logger.error(f"Delivery webhook handling failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Yetkazib berish buyurtmasini qabul qilishda xatolik: {e}",
        )


# ===== 2. Admin Integrations Settings =====


@router.get(
    "/admin/settings",
    response_model=IntegrationsSettingsOut,
    dependencies=[Depends(require_restaurant_admin)],
)
async def get_integrations_settings(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> IntegrationsSettingsOut:
    """Restoranning integratsiyalar (Uzum Tezkor, Yandex Eats, iiko) va ishlash rejimini ko'rish."""
    resto = await db.get(Restaurant, restaurant_id)
    if not resto:
        raise HTTPException(status_code=404, detail="Restoran topilmadi")

    delivery_conf = resto.delivery_settings or {}
    webhook_base = f"https://api.zaad.uz/api/integrations/delivery/webhook/{resto.id}"

    return IntegrationsSettingsOut(
        operating_mode=resto.operating_mode or "full_ecosystem",
        delivery_settings=delivery_conf,
        webhook_base_url=webhook_base,
    )


@router.put(
    "/admin/settings",
    response_model=IntegrationsSettingsOut,
    dependencies=[Depends(require_restaurant_admin)],
)
async def update_integrations_settings(
    body: IntegrationsSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> IntegrationsSettingsOut:
    """Restoranning integratsiyalar va ishlash rejimini yangilash."""
    resto = await db.get(Restaurant, restaurant_id)
    if not resto:
        raise HTTPException(status_code=404, detail="Restoran topilmadi")

    if body.operating_mode is not None:
        if body.operating_mode in {"full_ecosystem", "standalone_qr"}:
            resto.operating_mode = body.operating_mode

    if body.delivery_settings is not None:
        current = dict(resto.delivery_settings or {})
        current.update(body.delivery_settings)
        resto.delivery_settings = current

    await db.commit()
    await db.refresh(resto)

    webhook_base = f"https://api.zaad.uz/api/integrations/delivery/webhook/{resto.id}"
    return IntegrationsSettingsOut(
        operating_mode=resto.operating_mode,
        delivery_settings=resto.delivery_settings or {},
        webhook_base_url=webhook_base,
    )


# ===== 3. Courier Assignment (Buyurtmaga Kuryer Biriktirish) =====


@router.post(
    "/admin/orders/{order_id}/courier",
    dependencies=[Depends(require_restaurant_admin)],
)
async def assign_order_courier(
    order_id: UUID,
    body: CourierAssignRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
):
    """Yetkazib berish buyurtmasiga kuryer biriktirish yoki yetkazish holatini yangilash."""
    order = await db.get(Order, order_id)
    if not order or order.restaurant_id != restaurant_id:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi")

    meta = dict(order.delivery_metadata or {})
    meta["courier_name"] = body.courier_name
    meta["courier_phone"] = body.courier_phone
    meta["estimated_minutes"] = body.estimated_minutes
    meta["delivery_status"] = body.delivery_status

    order.delivery_metadata = meta
    await db.commit()
    return {
        "status": "ok",
        "message": f"Kuryer ({body.courier_name}) muvaffaqiyatli biriktirildi",
        "delivery_metadata": meta,
    }


# ===== 4. External POS (iiko / R-Keeper) Webhook Test Ping =====


@router.post(
    "/admin/test-external-pos",
    dependencies=[Depends(require_restaurant_admin)],
)
async def test_external_pos_ping(
    body: TestExternalPosRequest,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
):
    """iiko / R-Keeper tashqi kassa webhook manziliga test signali yuborish."""
    test_payload = {
        "event": "zaad_test_ping",
        "restaurant_id": str(restaurant_id),
        "message": "ZAAD Smart QR & POS Bridge sinov ulanishi muvaffaqiyatli!",
    }
    headers = {
        "Content-Type": "application/json",
        "X-ZAAD-POS-Key": body.api_key or "",
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(body.webhook_url, json=test_payload, headers=headers)
            return {
                "success": resp.status_code in (200, 201, 202),
                "status_code": resp.status_code,
                "response_body": resp.text[:200],
                "message": "Tashqi kassa tizimi bilan aloqa o'rnatildi!" if resp.status_code < 400 else f"Tashqi server xatolik qaytardi: {resp.status_code}",
            }
    except Exception as err:
        return {
            "success": False,
            "status_code": 0,
            "response_body": str(err),
            "message": f"Serverga ulanishda xatolik: {err}",
        }
