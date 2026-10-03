import base64
import hashlib
import time
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Form, HTTPException, Header, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import get_db
from backend.services.payment_service import get_order_payment_link
from shared.services.notification_service import publish_ws_event
from shared.enums import OrderStatus, PaymentMethod
from shared.models.order import Order
from shared.models.restaurant import Restaurant

router = APIRouter(tags=["Payments"])


def _verify_payme_auth(request: Request, resto: Restaurant | None) -> bool:
    """Payme Authorization sarlavhasini tekshirish."""
    if not resto:
        return False
    payme_cfg = (resto.payment_settings or {}).get("payme", {})
    secret_key = (payme_cfg.get("secret_key") or "").strip()
    if not secret_key:
        return True
    auth_header = request.headers.get("Authorization") or ""
    if not auth_header.startswith("Basic "):
        return False
    try:
        raw = base64.b64decode(auth_header.split(" ", 1)[1]).decode("utf-8")
        parts = raw.split(":", 1)
        if len(parts) == 2 and parts[1] == secret_key:
            return True
    except Exception:
        return False
    return False


# ============================================================================
# 1. Mijoz uchun to'lov havolasini olish / qayta ochish
# ============================================================================


@router.get("/api/customer/r/{restaurant_id}/orders/{order_id}/pay-link")
async def get_customer_pay_link(
    restaurant_id: UUID,
    order_id: UUID,
    method: str | None = None,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Mijoz uchun tanlangan to'lov turiga mos to'lov havolasini qaytaradi."""
    order = await db.scalar(
        select(Order).where(
            Order.id == order_id, Order.restaurant_id == restaurant_id
        )
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    payment_settings = (resto.payment_settings if resto else None) or {}

    selected_method = method or (order.payment_method.value if order.payment_method else "payme")
    amount = order.total_amount - order.discount_amount

    pay_info = get_order_payment_link(
        payment_method=selected_method,
        payment_settings=payment_settings,
        order_id=order.id,
        amount=amount,
    )

    return {
        "order_id": str(order.id),
        "order_number": order.order_number,
        "is_paid": order.is_paid,
        "total_amount": float(amount),
        **pay_info,
    }


# ============================================================================
# 2. Payme JSON-RPC 2.0 Webhook Gateway
# ============================================================================


@router.post("/api/payments/payme")
async def payme_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Payme Merchant API JSON-RPC 2.0 Webhook."""
    try:
        body = await request.json()
    except Exception:
        return {"error": {"code": -32700, "message": "Parse error"}}

    method = body.get("method")
    params = body.get("params", {})
    req_id = body.get("id")

    # 1. CheckPerformTransaction
    if method == "CheckPerformTransaction":
        account = params.get("account", {})
        order_id_str = account.get("order_id")
        amount = params.get("amount", 0)  # tiyinda

        if not order_id_str:
            return {"id": req_id, "error": {"code": -31050, "message": {"uz": "Buyurtma ID topilmadi", "ru": "Order ID not found"}}}

        try:
            order_uuid = UUID(order_id_str)
        except ValueError:
            return {"id": req_id, "error": {"code": -31050, "message": {"uz": "Noto'g'ri buyurtma ID", "ru": "Invalid order ID"}}}

        order = await db.scalar(select(Order).where(Order.id == order_uuid))
        if not order:
            return {"id": req_id, "error": {"code": -31050, "message": {"uz": "Buyurtma topilmadi", "ru": "Order not found"}}}

        resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
        if not _verify_payme_auth(request, resto):
            return {"id": req_id, "error": {"code": -32504, "message": {"uz": "Ruxsat etilmagan so'rov", "ru": "Insufficient privilege"}}}

        expected_tiyin = int((order.total_amount - order.discount_amount) * 100)
        if amount != expected_tiyin:
            return {"id": req_id, "error": {"code": -31001, "message": {"uz": "Noto'g'ri to'lov summasi", "ru": "Incorrect amount"}}}

        return {"id": req_id, "result": {"allow": True}}

    # 2. CreateTransaction
    elif method == "CreateTransaction":
        trans_id = params.get("id")
        account = params.get("account", {})
        order_id_str = account.get("order_id")

        try:
            order_uuid = UUID(order_id_str)
        except Exception:
            return {"id": req_id, "error": {"code": -31050, "message": "Invalid order"}}

        order = await db.scalar(select(Order).where(Order.id == order_uuid))
        if not order:
            return {"id": req_id, "error": {"code": -31050, "message": "Order not found"}}

        resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
        if not _verify_payme_auth(request, resto):
            return {"id": req_id, "error": {"code": -32504, "message": "Insufficient privilege"}}

        meta = order.payment_metadata or {}
        meta["payme_trans_id"] = trans_id
        meta["payme_create_time"] = int(time.time() * 1000)
        meta["payme_state"] = 1  # In progress
        order.payment_metadata = meta
        order.payment_transaction_id = trans_id
        order.payment_method = PaymentMethod.PAYME
        await db.commit()

        return {
            "id": req_id,
            "result": {
                "create_time": meta["payme_create_time"],
                "transaction": str(order.id),
                "state": 1,
            },
        }

    # 3. PerformTransaction
    elif method == "PerformTransaction":
        trans_id = params.get("id")
        order = await db.scalar(select(Order).where(Order.payment_transaction_id == trans_id))
        if not order:
            return {"id": req_id, "error": {"code": -31003, "message": "Transaction not found"}}

        resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
        if not _verify_payme_auth(request, resto):
            return {"id": req_id, "error": {"code": -32504, "message": "Insufficient privilege"}}

        meta = order.payment_metadata or {}
        perform_time = int(time.time() * 1000)
        meta["payme_perform_time"] = perform_time
        meta["payme_state"] = 2  # Completed

        order.is_paid = True
        order.paid_at = datetime.now(timezone.utc)
        order.status = OrderStatus.CONFIRMED
        order.confirmed_at = order.confirmed_at or datetime.now(timezone.utc)
        order.payment_metadata = meta
        await db.commit()

        # Notify kitchen & admin via WebSocket
        await publish_ws_event(
            restaurant_id=order.restaurant_id,
            event_type="order_paid",
            payload={
                "order_id": str(order.id),
                "order_number": order.order_number,
                "amount": float(order.total_amount - order.discount_amount),
                "payment_method": "payme",
            },
        )

        return {
            "id": req_id,
            "result": {
                "transaction": str(order.id),
                "perform_time": perform_time,
                "state": 2,
            },
        }

    # 4. CheckTransaction
    elif method == "CheckTransaction":
        trans_id = params.get("id")
        order = await db.scalar(select(Order).where(Order.payment_transaction_id == trans_id))
        if not order:
            return {"id": req_id, "error": {"code": -31003, "message": "Transaction not found"}}

        resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
        if not _verify_payme_auth(request, resto):
            return {"id": req_id, "error": {"code": -32504, "message": "Insufficient privilege"}}

        meta = order.payment_metadata or {}
        return {
            "id": req_id,
            "result": {
                "create_time": meta.get("payme_create_time", int(time.time() * 1000)),
                "perform_time": meta.get("payme_perform_time", 0),
                "cancel_time": meta.get("payme_cancel_time", 0),
                "transaction": str(order.id),
                "state": meta.get("payme_state", 1),
                "reason": meta.get("payme_reason", None),
            },
        }

    # 5. CancelTransaction
    elif method == "CancelTransaction":
        trans_id = params.get("id")
        reason = params.get("reason")
        order = await db.scalar(select(Order).where(Order.payment_transaction_id == trans_id))
        if not order:
            return {"id": req_id, "error": {"code": -31003, "message": "Transaction not found"}}

        resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
        if not _verify_payme_auth(request, resto):
            return {"id": req_id, "error": {"code": -32504, "message": "Insufficient privilege"}}

        meta = order.payment_metadata or {}
        cancel_time = int(time.time() * 1000)
        meta["payme_cancel_time"] = cancel_time
        meta["payme_state"] = -1  # Cancelled
        meta["payme_reason"] = reason

        order.is_paid = False
        order.payment_metadata = meta
        await db.commit()

        return {
            "id": req_id,
            "result": {
                "transaction": str(order.id),
                "cancel_time": cancel_time,
                "state": -1,
            },
        }

    return {"id": req_id, "error": {"code": -32601, "message": "Method not found"}}


# ============================================================================
# 3. Click Shop API Webhooks (Prepare & Complete)
# ============================================================================


@router.post("/api/payments/click/prepare")
async def click_prepare(
    click_trans_id: str = Form(...),
    service_id: str = Form(...),
    click_paydoc_id: str = Form(""),
    merchant_trans_id: str = Form(...),  # order_id
    amount: float = Form(...),
    action: int = Form(0),
    error: int = Form(0),
    error_note: str = Form(""),
    sign_time: str = Form(""),
    sign_string: str = Form(""),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Click Prepare so'rovi."""
    try:
        order_uuid = UUID(merchant_trans_id)
    except Exception:
        return {"error": -5, "error_note": "User/Order does not exist"}

    order = await db.scalar(select(Order).where(Order.id == order_uuid))
    if not order:
        return {"error": -5, "error_note": "Order not found"}

    resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
    click_cfg = (resto.payment_settings or {}).get("click", {}) if resto else {}
    secret_key = (click_cfg.get("secret_key") or "").strip()
    if secret_key:
        calc1 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{amount}{action}{sign_time}".encode()).hexdigest()
        calc2 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{int(amount) if float(amount).is_integer() else amount}{action}{sign_time}".encode()).hexdigest()
        calc3 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{amount:.2f}{action}{sign_time}".encode()).hexdigest()
        if sign_string.lower() not in (calc1.lower(), calc2.lower(), calc3.lower()):
            return {"error": -1, "error_note": "SIGN CHECK FAILED!"}

    expected_amount = float(order.total_amount - order.discount_amount)
    if abs(amount - expected_amount) > 0.01:
        return {"error": -2, "error_note": "Incorrect amount"}

    meta = order.payment_metadata or {}
    meta["click_trans_id"] = click_trans_id
    meta["click_prepare_id"] = str(order.id)
    order.payment_metadata = meta
    order.payment_transaction_id = click_trans_id
    order.payment_method = PaymentMethod.CLICK
    await db.commit()

    return {
        "click_trans_id": click_trans_id,
        "merchant_trans_id": merchant_trans_id,
        "merchant_prepare_id": str(order.id),
        "error": 0,
        "error_note": "Success",
    }


@router.post("/api/payments/click/complete")
async def click_complete(
    click_trans_id: str = Form(...),
    service_id: str = Form(...),
    click_paydoc_id: str = Form(""),
    merchant_trans_id: str = Form(...),  # order_id
    merchant_prepare_id: str = Form(...),
    amount: float = Form(...),
    action: int = Form(1),
    error: int = Form(0),
    error_note: str = Form(""),
    sign_time: str = Form(""),
    sign_string: str = Form(""),
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Click Complete so'rovi (To'lov yakunlanishi)."""
    try:
        order_uuid = UUID(merchant_trans_id)
    except Exception:
        return {"error": -5, "error_note": "Order not found"}

    order = await db.scalar(select(Order).where(Order.id == order_uuid))
    if not order:
        return {"error": -5, "error_note": "Order not found"}

    if error < 0:
        return {"error": error, "error_note": error_note}

    resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
    click_cfg = (resto.payment_settings or {}).get("click", {}) if resto else {}
    secret_key = (click_cfg.get("secret_key") or "").strip()
    if secret_key:
        calc1 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{merchant_prepare_id}{amount}{action}{sign_time}".encode()).hexdigest()
        calc2 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{merchant_prepare_id}{int(amount) if float(amount).is_integer() else amount}{action}{sign_time}".encode()).hexdigest()
        calc3 = hashlib.md5(f"{click_trans_id}{service_id}{secret_key}{merchant_trans_id}{merchant_prepare_id}{amount:.2f}{action}{sign_time}".encode()).hexdigest()
        if sign_string.lower() not in (calc1.lower(), calc2.lower(), calc3.lower()):
            return {"error": -1, "error_note": "SIGN CHECK FAILED!"}

    order.is_paid = True
    order.paid_at = datetime.now(timezone.utc)
    order.status = OrderStatus.CONFIRMED
    order.confirmed_at = order.confirmed_at or datetime.now(timezone.utc)

    meta = order.payment_metadata or {}
    meta["click_paydoc_id"] = click_paydoc_id
    meta["click_complete_time"] = int(time.time())
    order.payment_metadata = meta
    await db.commit()

    # WebSocket orqali oshxona va adminga xabar
    await publish_ws_event(
        restaurant_id=order.restaurant_id,
        event_type="order_paid",
        payload={
            "order_id": str(order.id),
            "order_number": order.order_number,
            "amount": float(order.total_amount - order.discount_amount),
            "payment_method": "click",
        },
    )

    return {
        "click_trans_id": click_trans_id,
        "merchant_trans_id": merchant_trans_id,
        "merchant_confirm_id": str(order.id),
        "error": 0,
        "error_note": "Success",
    }


# ============================================================================
# 4. Uzum Pay Callback Webhook
# ============================================================================


@router.post("/api/payments/uzum/callback")
async def uzum_callback(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Uzum Pay Webhook Callback."""
    try:
        data = await request.json()
    except Exception:
        return {"status": "error", "message": "Invalid JSON"}

    order_id_str = data.get("order_id") or data.get("transaction_param")
    if not order_id_str:
        return {"status": "error", "message": "Missing order_id"}

    try:
        order_uuid = UUID(order_id_str)
    except Exception:
        return {"status": "error", "message": "Invalid order_id"}

    order = await db.scalar(select(Order).where(Order.id == order_uuid))
    if not order:
        return {"status": "error", "message": "Order not found"}

    resto = await db.scalar(select(Restaurant).where(Restaurant.id == order.restaurant_id))
    uzum_cfg = (resto.payment_settings or {}).get("uzum", {}) if resto else {}
    api_key = (uzum_cfg.get("api_key") or "").strip()
    if api_key:
        auth_h = request.headers.get("Authorization") or request.headers.get("X-API-KEY") or ""
        token = auth_h.replace("Bearer ", "").strip()
        if token != api_key:
            return {"status": "error", "message": "Unauthorized"}

    order.is_paid = True
    order.paid_at = datetime.now(timezone.utc)
    order.status = OrderStatus.CONFIRMED
    order.payment_method = PaymentMethod.UZUM
    order.payment_transaction_id = str(data.get("payment_id", data.get("trans_id", "")))

    meta = order.payment_metadata or {}
    meta["uzum_callback"] = data
    order.payment_metadata = meta
    await db.commit()

    await publish_ws_event(
        restaurant_id=order.restaurant_id,
        event_type="order_paid",
        payload={
            "order_id": str(order.id),
            "order_number": order.order_number,
            "amount": float(order.total_amount - order.discount_amount),
            "payment_method": "uzum",
        },
    )

    return {"status": "success", "order_id": str(order.id)}
