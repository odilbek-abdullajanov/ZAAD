"""Public customer (web) endpoints — auth talab qilinmaydi.

Mijoz QR skan qilib bu endpoint'lardan foydalanadi:
  /api/customer/r/{restaurant_id}/info
  /api/customer/r/{restaurant_id}/menu
  /api/customer/r/{restaurant_id}/t/{table_id}/context
  /api/customer/r/{restaurant_id}/room/{room_id}/context
  POST /api/customer/r/{restaurant_id}/orders
  GET  /api/customer/r/{restaurant_id}/orders/{order_id}
  POST /api/customer/r/{restaurant_id}/call-waiter
  POST /api/customer/r/{restaurant_id}/request-bill
"""
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import get_db
from backend.services.payment_service import get_order_payment_link
from shared.enums import (
    NotificationType,
    OrderStatus,
    PaymentMethod,
    RestaurantStatus,
    ServiceType,
    TableStatus,
)
from shared.models import (
    MenuCategory,
    MenuItem,
    Order,
    Promo,
    Reservation,
    Restaurant,
    RestaurantImage,
    Review,
    Room,
    Table,
    TableSession,
)
from shared.schemas.customer import (
    CallWaiterIn,
    MenuCategoryPublic,
    MenuItemPublic,
    MenuPublicOut,
    OrderCreateCustomer,
    OrderPublicOut,
    PlaceContextOut,
    RequestBillIn,
    RestaurantPublicOut,
)
from shared.schemas.promo import (
    LoyaltyBalance,
    PromoValidateIn,
    PromoValidateOut,
)
from shared.schemas.restaurant_image import RestaurantImageOut
from shared.schemas.review import (
    RatingSummary,
    ReviewCreateCustomer,
    ReviewPublicOut,
)
from shared.schemas.reservation import (
    ReservationCreateCustomer,
    ReservationOut,
    ReservationReceiptSubmit,
)
from shared.services.loyalty_service import (
    POINT_VALUE_SOM,
    find_bot_user,
    redeem_points,
)
from shared.services.notification_service import create_notification, publish_ws_event
from shared.services.review_service import (
    recalculate_menu_item_rating,
    restaurant_rating_summary,
)

router = APIRouter(prefix="/api/customer", tags=["customer"])


# ===== Helpers =====


@router.get("/default-restaurant")
async def default_restaurant(db: AsyncSession = Depends(get_db)) -> dict:
    resto = await db.scalar(
        select(Restaurant).where(Restaurant.status == RestaurantStatus.ACTIVE).order_by(Restaurant.created_at)
    )
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Hech qanday restoran topilmadi")
    return {
        "id": str(resto.id),
        "name": resto.name,
        "bot_username": resto.bot_username,
    }


async def _get_active_restaurant(db: AsyncSession, restaurant_id: str | UUID) -> Restaurant:
    resto = None
    if isinstance(restaurant_id, UUID):
        resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    else:
        try:
            r_uuid = UUID(str(restaurant_id))
            resto = await db.scalar(select(Restaurant).where(Restaurant.id == r_uuid))
        except (ValueError, TypeError, AttributeError):
            pass

        if resto is None:
            # Search by name (case-insensitive) or bot_username
            normalized = str(restaurant_id).lower().replace("_", " ").replace("-", " ").strip()
            resto = await db.scalar(
                select(Restaurant).where(
                    func.lower(Restaurant.name) == normalized
                )
            )
            if not resto:
                clean_bot = str(restaurant_id).lower().lstrip("@").strip()
                resto = await db.scalar(
                    select(Restaurant).where(
                        func.lower(Restaurant.bot_username) == clean_bot
                    )
                )
            if not resto and "demo" in str(restaurant_id).lower():
                resto = await db.scalar(select(Restaurant).where(Restaurant.name.ilike("%demo%")))

    if resto is None or resto.status != RestaurantStatus.ACTIVE:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    return resto


async def _get_table(db: AsyncSession, restaurant_id: UUID, table_id: str | UUID) -> Table:
    table = None
    if isinstance(table_id, UUID):
        table = await db.scalar(
            select(Table).where(Table.id == table_id, Table.restaurant_id == restaurant_id)
        )
    else:
        try:
            t_uuid = UUID(str(table_id))
            table = await db.scalar(
                select(Table).where(Table.id == t_uuid, Table.restaurant_id == restaurant_id)
            )
        except (ValueError, TypeError, AttributeError):
            pass

        if table is None:
            try:
                t_num = int(str(table_id))
                table = await db.scalar(
                    select(Table).where(Table.number == t_num, Table.restaurant_id == restaurant_id)
                )
            except (ValueError, TypeError):
                pass

    if table is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Stol topilmadi")
    return table


async def _get_room(db: AsyncSession, restaurant_id: UUID, room_id: str | UUID) -> Room:
    room = None
    if isinstance(room_id, UUID):
        room = await db.scalar(
            select(Room).where(Room.id == room_id, Room.restaurant_id == restaurant_id)
        )
    else:
        try:
            r_uuid = UUID(str(room_id))
            room = await db.scalar(
                select(Room).where(Room.id == r_uuid, Room.restaurant_id == restaurant_id)
            )
        except (ValueError, TypeError, AttributeError):
            pass

        if room is None:
            room = await db.scalar(
                select(Room).where(
                    func.lower(Room.name) == str(room_id).lower().strip(),
                    Room.restaurant_id == restaurant_id,
                )
            )

    if room is None or not room.is_active:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Xona topilmadi")
    return room


async def _find_active_session(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    table_id: UUID | None = None,
    room_id: UUID | None = None,
) -> TableSession | None:
    now = datetime.now(timezone.utc)
    q = select(TableSession).where(
        TableSession.restaurant_id == restaurant_id,
        TableSession.is_active.is_(True),
        TableSession.expires_at > now,
    )
    if table_id is not None:
        q = q.where(TableSession.table_id == table_id)
    if room_id is not None:
        q = q.where(TableSession.room_id == room_id)
    return await db.scalar(q.order_by(TableSession.started_at.desc()))


# ===== Restaurant info =====


def sanitize_public_payment_settings(raw: dict | None) -> dict:
    """Xavfsizlik: Mijozlarga faqat qaysi to'lov tizimlari faolligi qaytariladi.
    Hech qanday secret_key, merchant_id yoki api_key tashqariga chiqmaydi."""
    if not raw or not isinstance(raw, dict):
        return {}
    sanitized: dict[str, Any] = {}
    for provider in ("payme", "click", "uzum", "cash", "card_terminal"):
        cfg = raw.get(provider)
        if isinstance(cfg, dict):
            sanitized[provider] = {
                "is_active": bool(cfg.get("is_active", False)),
                "is_test": bool(cfg.get("is_test", False)),
            }
        elif provider in ("cash", "card_terminal") and cfg:
            sanitized[provider] = {"is_active": True}
    return sanitized


@router.get("/r/{restaurant_id}/info", response_model=RestaurantPublicOut)
async def restaurant_info(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> RestaurantPublicOut:
    resto = await _get_active_restaurant(db, restaurant_id)
    tj = resto.theme_json or {}
    geo_enabled = bool(tj.get("geo_restriction_enabled", False))
    geo_lat = tj.get("geo_latitude")
    geo_lng = tj.get("geo_longitude")
    geo_radius = tj.get("geo_radius_meters", 300)

    return RestaurantPublicOut(
        id=resto.id,
        name=resto.name,
        description=resto.description,
        phone=resto.phone,
        address=resto.address,
        logo_url=resto.logo_url,
        default_language=resto.default_language,
        working_hours_open=resto.working_hours_open,
        working_hours_close=resto.working_hours_close,
        payment_settings=sanitize_public_payment_settings(resto.payment_settings),
        latitude=float(geo_lat) if geo_lat is not None else None,
        longitude=float(geo_lng) if geo_lng is not None else None,
        geofence_radius_meters=int(geo_radius) if geo_radius else 300,
        geo_restriction_enabled=geo_enabled and geo_lat is not None and geo_lng is not None,
    )


@router.get("/r/{restaurant_id}/theme")
async def restaurant_theme(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Restoran customer sahifa ko'rinish sozlamasi (public). Null fieldlar default."""
    resto = await _get_active_restaurant(db, restaurant_id)
    return resto.theme_json or {}


@router.get("/r/{restaurant_id}/gallery", response_model=list[RestaurantImageOut])
async def restaurant_gallery(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[RestaurantImage]:
    resto = await _get_active_restaurant(db, restaurant_id)
    result = await db.scalars(
        select(RestaurantImage)
        .where(RestaurantImage.restaurant_id == resto.id)
        .order_by(RestaurantImage.sort_order, RestaurantImage.created_at)
    )
    return list(result.all())


# ===== Menu =====


@router.get("/r/{restaurant_id}/menu", response_model=MenuPublicOut)
async def restaurant_menu(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> MenuPublicOut:
    resto = await _get_active_restaurant(db, restaurant_id)

    cats = list(
        (
            await db.scalars(
                select(MenuCategory)
                .where(
                    MenuCategory.restaurant_id == resto.id,
                    MenuCategory.is_active.is_(True),
                )
                .order_by(MenuCategory.sort_order, MenuCategory.name_uz)
            )
        ).all()
    )
    items = list(
        (
            await db.scalars(
                select(MenuItem)
                .where(
                    MenuItem.restaurant_id == resto.id,
                    MenuItem.is_available.is_(True),
                )
                .order_by(MenuItem.sort_order, MenuItem.name_uz)
            )
        ).all()
    )

    items_by_cat: dict[UUID, list[MenuItemPublic]] = {}
    for it in items:
        items_by_cat.setdefault(it.category_id, []).append(
            MenuItemPublic.model_validate(it)
        )

    return MenuPublicOut(
        categories=[
            MenuCategoryPublic(
                id=c.id,
                name_uz=c.name_uz,
                name_ru=c.name_ru,
                sort_order=c.sort_order,
                items=items_by_cat.get(c.id, []),
            )
            for c in cats
        ]
    )


# ===== Context =====


@router.get("/r/{restaurant_id}/t/{table_id}/context", response_model=PlaceContextOut)
async def table_context(
    restaurant_id: str,
    table_id: str,
    db: AsyncSession = Depends(get_db),
) -> PlaceContextOut:
    resto = await _get_active_restaurant(db, restaurant_id)
    table = await _get_table(db, resto.id, table_id)
    session = await _find_active_session(db, restaurant_id=resto.id, table_id=table.id)
    reservation: Reservation | None = None
    if session is not None and session.reservation_id is not None:
        reservation = await db.scalar(
            select(Reservation).where(Reservation.id == session.reservation_id)
        )

    masked_name = (reservation.customer_name[:1] + "***") if reservation and reservation.customer_name else None

    return PlaceContextOut(
        place_type="table",
        place_id=table.id,
        place_label=f"#{table.number}",
        status=table.status,
        has_active_session=session is not None,
        session_id=session.id if session else None,
        reservation_id=reservation.id if reservation else None,
        reserved_customer_name=masked_name,
        reserved_customer_phone=None,  # Xavfsizlik: mijoz telefon raqami anonim QR skaneriga berilmaydi
    )


@router.get("/r/{restaurant_id}/room/{room_id}/context", response_model=PlaceContextOut)
async def room_context(
    restaurant_id: str,
    room_id: str,
    db: AsyncSession = Depends(get_db),
) -> PlaceContextOut:
    resto = await _get_active_restaurant(db, restaurant_id)
    room = await _get_room(db, resto.id, room_id)
    session = await _find_active_session(db, restaurant_id=resto.id, room_id=room.id)
    reservation: Reservation | None = None
    if session is not None and session.reservation_id is not None:
        reservation = await db.scalar(
            select(Reservation).where(Reservation.id == session.reservation_id)
        )

    masked_room_res_name = (reservation.customer_name[:1] + "***") if reservation and reservation.customer_name else None

    return PlaceContextOut(
        place_type="room",
        place_id=room.id,
        place_label=room.name,
        status=room.status,
        has_active_session=session is not None,
        session_id=session.id if session else None,
        reservation_id=reservation.id if reservation else None,
        reserved_customer_name=masked_room_res_name,
        reserved_customer_phone=None,  # Xavfsizlik: mijoz telefon raqami anonim QR skaneriga berilmaydi
    )


# ===== Orders =====


def _order_to_public(order: Order, payment_url: str | None = None) -> OrderPublicOut:
    return OrderPublicOut(
        id=order.id,
        order_number=order.order_number,
        status=order.status,
        payment_method=order.payment_method.value if order.payment_method else None,
        is_paid=order.is_paid,
        paid_at=order.paid_at,
        payment_url=payment_url,
        items=order.items,
        total_amount=order.total_amount,
        discount_amount=order.discount_amount,
        promo_code=order.promo_code,
        loyalty_points_earned=order.loyalty_points_earned,
        loyalty_points_redeemed=order.loyalty_points_redeemed,
        prep_minutes=order.prep_minutes,
        note=order.note,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        table_id=order.table_id,
        room_id=order.room_id,
        confirmed_at=order.confirmed_at,
        ready_at=order.ready_at,
        completed_at=order.completed_at,
        cancelled_at=order.cancelled_at,
        created_at=order.created_at,
    )


@router.post(
    "/r/{restaurant_id}/orders",
    response_model=OrderPublicOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_order(
    restaurant_id: str,
    body: OrderCreateCustomer,
    db: AsyncSession = Depends(get_db),
) -> OrderPublicOut:
    resto = await _get_active_restaurant(db, restaurant_id)

    table: Table | None = None
    room: Room | None = None
    if body.table_id is not None:
        table = await _get_table(db, resto.id, body.table_id)
        if table.status == TableStatus.DIRTY:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Stol hozirda tozalanmoqda. Iltimos, ofitsiant stolni tayyorlagach buyurtma bering.",
            )
    if body.room_id is not None:
        room = await _get_room(db, resto.id, body.room_id)
        if room.status == TableStatus.DIRTY:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Xona hozirda tozalanmoqda. Iltimos, ofitsiant xonani tayyorlagach buyurtma bering.",
            )

    # Geolocation tekshiruvi: Agar geofence yoqilgan bo'lsa va bu stol/xona buyurtmasi bo'lsa
    tj = resto.theme_json or {}
    geo_enabled = bool(tj.get("geo_restriction_enabled", False))
    resto_lat = tj.get("geo_latitude")
    resto_lng = tj.get("geo_longitude")
    geo_radius = float(tj.get("geo_radius_meters", 300))

    if geo_enabled and resto_lat is not None and resto_lng is not None and (table is not None or room is not None):
        if body.latitude is None or body.longitude is None:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Restorandagi stoldan buyurtma berish uchun joylashuv (GPS) ma'lumoti talab qilinadi. Iltimos, brauzeringizda geolokatsiyaga ruxsat bering.",
            )
        import math
        def haversine(lon1, lat1, lon2, lat2):
            lon1, lat1, lon2, lat2 = map(math.radians, [lon1, lat1, lon2, lat2])
            dlon = lon2 - lon1
            dlat = lat2 - lat1
            a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
            c = 2 * math.asin(math.sqrt(a))
            return c * 6371000  # masofa metrda

        dist = haversine(body.longitude, body.latitude, float(resto_lng), float(resto_lat))
        if dist > geo_radius:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                f"Siz restorandan juda uzoqdasiz (~{int(dist)} metr). Stoldan buyurtma berish faqat restoran hududida (maksimal {int(geo_radius)} metr) mumkin.",
            )

    # Menyu itemlarni DB'dan olib narxni ishonchli aniqlaymiz (mijoz client side narx yubormaydi)
    item_ids = [it.menu_item_id for it in body.items]
    db_items = list(
        (
            await db.scalars(
                select(MenuItem).where(
                    MenuItem.id.in_(item_ids),
                    MenuItem.restaurant_id == resto.id,
                    MenuItem.is_available.is_(True),
                )
            )
        ).all()
    )
    item_map: dict[UUID, MenuItem] = {it.id: it for it in db_items}

    missing = [i for i in item_ids if i not in item_map]
    if missing:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Bu taom(lar) mavjud emas yoki o'chirilgan: {missing}",
        )

    items_payload: list[dict] = []
    total = Decimal("0")
    max_prep = 0
    for it in body.items:
        m = item_map[it.menu_item_id]
        price = m.price
        total += price * it.qty
        items_payload.append(
            {
                "menu_item_id": str(m.id),
                "name_uz": m.name_uz,
                "name_ru": m.name_ru,
                "price": str(price),
                "qty": it.qty,
            }
        )
        if m.prep_minutes:
            max_prep = max(max_prep, m.prep_minutes)

    # Aktiv session topish (agar bron bo'lsa avtomatik bog'lanadi)
    session = await _find_active_session(
        db,
        restaurant_id=resto.id,
        table_id=body.table_id,
        room_id=body.room_id,
    )

    today_count = await db.scalar(
        select(func.count(Order.id)).where(Order.restaurant_id == resto.id)
    )
    order_number = (today_count or 0) + 1

    # Promo kod (ixtiyoriy)
    discount = Decimal("0")
    promo_applied: Promo | None = None
    if body.promo_code:
        promo_applied = await _validate_promo(
            db,
            restaurant_id=resto.id,
            code=body.promo_code,
            subtotal=total,
        )
        discount = _calculate_discount(promo_applied, total)

    # To'lov usuli (cash, card, click, payme, uzum)
    pm_enum: PaymentMethod = PaymentMethod.CASH
    if body.payment_method:
        try:
            pm_enum = PaymentMethod(body.payment_method.lower())
        except Exception:
            pm_enum = PaymentMethod.CASH

    order = Order(
        restaurant_id=resto.id,
        table_id=table.id if table else body.table_id,
        room_id=room.id if room else body.room_id,
        order_number=order_number,
        customer_telegram_id=None,
        customer_name=body.customer_name,
        customer_phone=body.customer_phone,
        service_type=ServiceType.WAITER,
        status=OrderStatus.PENDING,
        payment_method=pm_enum,
        is_paid=False,
        items=items_payload,
        total_amount=total,
        discount_amount=discount,
        promo_code=promo_applied.code if promo_applied else None,
        prep_minutes=max_prep or None,
        note=body.note,
        table_session_id=session.id if session else None,
        reservation_id=session.reservation_id if session else None,
    )
    db.add(order)
    if promo_applied is not None:
        promo_applied.current_uses += 1

    # Stol/xona statusini yangilash (agar AVAILABLE bo'lsa, OCCUPIED qilamiz)
    if table is not None and table.status == TableStatus.AVAILABLE:
        table.status = TableStatus.OCCUPIED
    if room is not None and room.status == TableStatus.AVAILABLE:
        room.status = TableStatus.OCCUPIED

    await db.flush()
    await db.refresh(order)

    # Loyalty ballarni ishlatish (ixtiyoriy) — order yaratilgandan keyin (order.id kerak)
    if body.redeem_points and body.redeem_points > 0:
        bu = await find_bot_user(
            db,
            restaurant_id=resto.id,
            telegram_id=None,
            phone=body.customer_phone,
        )
        if bu is not None and bu.loyalty_points > 0:
            extra_discount = await redeem_points(
                db, bot_user=bu, points=body.redeem_points, order=order
            )
            order.discount_amount = (order.discount_amount or Decimal("0")) + extra_discount

    # Admin'ga notification + WS event
    place_label = (
        f"#{table.number}" if table is not None else (room.name if room else "—")
    )
    is_table_order = table is not None or room is not None
    formatted_total = f"{int(total):,}".replace(",", " ")
    notif_title = f"{place_label}-stoldan yangi buyurtma #{order.order_number}" if is_table_order else f"Yangi buyurtma #{order.order_number}"
    notif_body = f"{place_label} · {body.customer_name} · {formatted_total} so'm · Tasdiqlash kutilmoqda" if is_table_order else f"{place_label} · {body.customer_name} · {formatted_total} so'm"

    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.NEW_ORDER,
        title=notif_title,
        body=notif_body,
        related_table_id=order.table_id,
        related_order_id=order.id,
        waiter_id=table.waiter_id if table else (room.waiter_id if room else None),
    )
    await publish_ws_event(
        restaurant_id=resto.id,
        event_type="order_created",
        payload={
            "order_id": str(order.id),
            "order_number": order.order_number,
            "table_id": str(order.table_id) if order.table_id else None,
            "room_id": str(order.room_id) if order.room_id else None,
        },
    )
    if table is not None and table.status == TableStatus.OCCUPIED:
        await publish_ws_event(
            restaurant_id=resto.id,
            event_type="table_status_changed",
            payload={"table_id": str(table.id), "status": table.status.value},
        )
    if room is not None and room.status == TableStatus.OCCUPIED:
        await publish_ws_event(
            restaurant_id=resto.id,
            event_type="room_status_changed",
            payload={"room_id": str(room.id), "status": room.status.value},
        )

    await db.commit()
    await db.refresh(order)

    # To'lov havolasi (Payme / Click / Uzum)
    pay_url = None
    if pm_enum in (PaymentMethod.PAYME, PaymentMethod.CLICK, PaymentMethod.UZUM):
        pay_info = get_order_payment_link(
            payment_method=pm_enum.value,
            payment_settings=resto.payment_settings,
            order_id=order.id,
            amount=order.total_amount - order.discount_amount,
        )
        pay_url = pay_info.get("pay_url")

    return _order_to_public(order, payment_url=pay_url)


@router.get(
    "/r/{restaurant_id}/orders/{order_id}", response_model=OrderPublicOut
)
async def get_order(
    restaurant_id: str,
    order_id: str,
    db: AsyncSession = Depends(get_db),
) -> OrderPublicOut:
    resto = await _get_active_restaurant(db, restaurant_id)
    try:
        o_uuid = UUID(order_id)
        order = await db.scalar(
            select(Order).where(
                Order.id == o_uuid, Order.restaurant_id == resto.id
            )
        )
    except (ValueError, TypeError):
        order = None

    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    pay_url = None
    if not order.is_paid and order.payment_method in (
        PaymentMethod.PAYME,
        PaymentMethod.CLICK,
        PaymentMethod.UZUM,
    ):
        pay_info = get_order_payment_link(
            payment_method=order.payment_method.value,
            payment_settings=resto.payment_settings,
            order_id=order.id,
            amount=order.total_amount - order.discount_amount,
        )
        pay_url = pay_info.get("pay_url")

    return _order_to_public(order, payment_url=pay_url)


# ===== Service requests =====


@router.post(
    "/r/{restaurant_id}/call-waiter", status_code=status.HTTP_204_NO_CONTENT
)
async def call_waiter(
    restaurant_id: str,
    body: CallWaiterIn,
    db: AsyncSession = Depends(get_db),
) -> None:
    resto = await _get_active_restaurant(db, restaurant_id)

    if body.table_id is None and body.room_id is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "table_id yoki room_id majburiy"
        )

    place_label = "—"
    waiter_id = None
    if body.table_id is not None:
        table = await _get_table(db, resto.id, body.table_id)
        if table.status == TableStatus.DIRTY:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Stol hozirda tozalanmoqda.")
        place_label = f"#{table.number}"
        waiter_id = table.waiter_id
    elif body.room_id is not None:
        room = await _get_room(db, resto.id, body.room_id)
        if room.status == TableStatus.DIRTY:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Xona hozirda tozalanmoqda.")
        place_label = room.name
        waiter_id = room.waiter_id

    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.CALL_WAITER,
        title=f"Ofitsiant chaqirilmoqda: {place_label}",
        body=body.note,
        related_table_id=body.table_id,
        waiter_id=waiter_id,
    )
    await db.commit()


@router.post(
    "/r/{restaurant_id}/orders/{order_id}/bring", response_model=OrderPublicOut
)
async def request_bring_order(
    restaurant_id: str,
    order_id: str,
    db: AsyncSession = Depends(get_db),
) -> OrderPublicOut:
    from sqlalchemy.orm.attributes import flag_modified
    from shared.services.notification_service import create_notification

    resto = await _get_active_restaurant(db, restaurant_id)
    try:
        o_uuid = UUID(order_id)
        order = await db.scalar(
            select(Order).where(
                Order.id == o_uuid, Order.restaurant_id == resto.id
            )
        )
    except (ValueError, TypeError):
        order = None

    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    # 3. Read waiter bring out fee from theme_json
    theme_json = resto.theme_json or {}
    fee = theme_json.get("waiter_bring_out_fee")

    # 4. Check and apply fee if > 0 and not already applied
    if fee is not None and int(fee) > 0:
        fee_val = int(fee)
        already_applied = any(item.get("is_bring_out_fee") for item in order.items)
        if not already_applied:
            fee_item = {
                "menu_item_id": "waiter_bring_out_fee",
                "name_uz": "Ofitsiant yetkazib berishi",
                "name_ru": "Доставка официантом",
                "price": str(fee_val),
                "qty": 1,
                "is_bring_out_fee": True,
            }
            order.items = list(order.items) + [fee_item]
            order.total_amount += Decimal(str(fee_val))
            flag_modified(order, "items")
            await db.flush()

    # 5. Broadcast waiter notification
    place_label = "—"
    waiter_id = None
    if order.table_id:
        table = await db.scalar(select(Table).where(Table.id == order.table_id))
        if table:
            place_label = f"#{table.number}"
            waiter_id = table.waiter_id
    elif order.room_id:
        room = await db.scalar(select(Room).where(Room.id == order.room_id))
        if room:
            place_label = room.name
            waiter_id = room.waiter_id

    fee_text = f" (Xizmat haqi: {fee} so'm)" if fee and int(fee) > 0 else ""
    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.CALL_WAITER,
        title=f"Ofitsiant olib kelsin: {place_label}{fee_text}",
        body=f"Buyurtma #{order.order_number} tayyor, stolga yetkazilishi so'ralmoqda.",
        related_table_id=order.table_id,
        related_order_id=order.id,
        waiter_id=waiter_id,
    )
    await db.commit()
    await db.refresh(order)

    return _order_to_public(order)


# ===== Reviews =====


@router.get("/r/{restaurant_id}/rating", response_model=RatingSummary)
async def get_restaurant_rating(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> RatingSummary:
    resto = await _get_active_restaurant(db, restaurant_id)
    avg, count = await restaurant_rating_summary(db, restaurant_id=resto.id)
    return RatingSummary(avg=round(avg, 2), count=count)


@router.get("/r/{restaurant_id}/reviews", response_model=list[ReviewPublicOut])
async def list_public_reviews(
    restaurant_id: str,
    menu_item_id: str | None = None,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
) -> list[Review]:
    resto = await _get_active_restaurant(db, restaurant_id)
    q = (
        select(Review)
        .where(
            Review.restaurant_id == resto.id,
            Review.is_hidden.is_(False),
        )
        .order_by(Review.created_at.desc())
        .limit(min(limit, 50))
    )
    if menu_item_id is not None:
        try:
            m_uuid = UUID(menu_item_id)
            q = q.where(Review.menu_item_id == m_uuid)
        except (ValueError, TypeError):
            pass
    return list((await db.scalars(q)).all())


@router.post(
    "/r/{restaurant_id}/reviews",
    response_model=ReviewPublicOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_review(
    restaurant_id: str,
    body: ReviewCreateCustomer,
    db: AsyncSession = Depends(get_db),
) -> Review:
    resto = await _get_active_restaurant(db, restaurant_id)

    # Buyurtma shu restoraniki ekanini va completed bo'lganini tekshirish
    order = await db.scalar(
        select(Order).where(
            Order.id == body.order_id,
            Order.restaurant_id == resto.id,
        )
    )
    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")
    if order.status != OrderStatus.COMPLETED:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Otziv faqat yakunlangan buyurtma uchun yozish mumkin",
        )

    # Bu buyurtmaga shu turdagi otziv allaqachon mavjudmi?
    existing_q = select(Review).where(
        Review.order_id == body.order_id,
        Review.restaurant_id == resto.id,
    )
    if body.menu_item_id is None:
        existing_q = existing_q.where(Review.menu_item_id.is_(None))
    else:
        existing_q = existing_q.where(Review.menu_item_id == body.menu_item_id)
    existing = await db.scalar(existing_q)
    if existing is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Bu buyurtma uchun allaqachon otziv qoldirilgan"
        )

    # menu_item shu restoraniki ekanini tekshirish
    if body.menu_item_id is not None:
        mi = await db.scalar(
            select(MenuItem).where(
                MenuItem.id == body.menu_item_id,
                MenuItem.restaurant_id == resto.id,
            )
        )
        if mi is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Taom topilmadi")

    review = Review(
        restaurant_id=resto.id,
        order_id=body.order_id,
        menu_item_id=body.menu_item_id,
        customer_telegram_id=None,
        customer_name=body.customer_name or order.customer_name,
        rating=body.rating,
        comment=body.comment,
    )
    db.add(review)
    await db.flush()

    if body.menu_item_id is not None:
        await recalculate_menu_item_rating(db, menu_item_id=body.menu_item_id)

    await db.commit()
    await db.refresh(review)

    await publish_ws_event(
        restaurant_id=resto.id,
        event_type="review_created",
        payload={
            "review_id": str(review.id),
            "rating": review.rating,
            "menu_item_id": str(review.menu_item_id) if review.menu_item_id else None,
        },
    )

    return review


@router.post(
    "/r/{restaurant_id}/request-bill", status_code=status.HTTP_204_NO_CONTENT
)
async def request_bill(
    restaurant_id: str,
    body: RequestBillIn,
    db: AsyncSession = Depends(get_db),
) -> None:
    resto = await _get_active_restaurant(db, restaurant_id)

    if body.table_id is None and body.room_id is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "table_id yoki room_id majburiy"
        )

    place_label = "—"
    waiter_id = None
    if body.table_id is not None:
        table = await _get_table(db, resto.id, body.table_id)
        if table.status in (TableStatus.AVAILABLE, TableStatus.DIRTY):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Bu stolda to'lanmagan faol buyurtma mavjud emas.")
        place_label = f"#{table.number}"
        waiter_id = table.waiter_id
    elif body.room_id is not None:
        room = await _get_room(db, resto.id, body.room_id)
        if room.status in (TableStatus.AVAILABLE, TableStatus.DIRTY):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Bu xonada to'lanmagan faol buyurtma mavjud emas.")
        place_label = room.name
        waiter_id = room.waiter_id

    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.REQUEST_BILL,
        title=f"Hisob so'ralmoqda: {place_label}",
        body=body.note,
        related_table_id=body.table_id,
        waiter_id=waiter_id,
    )
    await db.commit()


# ============================================================
# Promo + Loyalty (Bosqich 10)
# ============================================================


def _calculate_discount(promo: "Promo", subtotal: Decimal) -> Decimal:
    from shared.enums import PromoDiscountType

    if promo.discount_type == PromoDiscountType.PERCENT:
        pct = Decimal(promo.discount_value) / Decimal("100")
        discount = (subtotal * pct).quantize(Decimal("0.01"))
    else:
        discount = Decimal(promo.discount_value)
    if discount > subtotal:
        discount = subtotal
    return discount


async def _validate_promo(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    code: str,
    subtotal: Decimal,
) -> Promo:
    code_norm = code.strip().upper()
    promo = await db.scalar(
        select(Promo).where(
            Promo.restaurant_id == restaurant_id,
            func.upper(Promo.code) == code_norm,
        )
    )
    if promo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Promo kod topilmadi")
    if not promo.is_active:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Promo kod faol emas")
    now = datetime.now(timezone.utc)
    if promo.valid_from and now < promo.valid_from:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Promo kod hali boshlanmagan")
    if promo.valid_until and now > promo.valid_until:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Promo kod muddati o'tgan")
    if promo.max_uses is not None and promo.current_uses >= promo.max_uses:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Promo kod limiti tugagan")
    if subtotal < Decimal(promo.min_order_amount or 0):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Eng kam buyurtma summasi: {promo.min_order_amount}",
        )
    return promo


@router.post(
    "/r/{restaurant_id}/promo/validate", response_model=PromoValidateOut
)
async def validate_promo_code(
    restaurant_id: UUID,
    body: PromoValidateIn,
    db: AsyncSession = Depends(get_db),
) -> PromoValidateOut:
    await _get_active_restaurant(db, restaurant_id)
    try:
        promo = await _validate_promo(
            db, restaurant_id=restaurant_id, code=body.code, subtotal=body.subtotal
        )
    except HTTPException as e:
        return PromoValidateOut(valid=False, reason=str(e.detail))

    discount = _calculate_discount(promo, body.subtotal)
    return PromoValidateOut(
        valid=True, discount_amount=discount, code=promo.code
    )


@router.get(
    "/r/{restaurant_id}/loyalty/balance", response_model=LoyaltyBalance
)
async def loyalty_balance(
    restaurant_id: UUID,
    phone: str,
    db: AsyncSession = Depends(get_db),
) -> LoyaltyBalance:
    await _get_active_restaurant(db, restaurant_id)
    bu = await find_bot_user(
        db, restaurant_id=restaurant_id, telegram_id=None, phone=phone
    )
    if bu is None:
        return LoyaltyBalance(points=0, point_value_som=POINT_VALUE_SOM)
    return LoyaltyBalance(
        bot_user_id=bu.id,
        points=bu.loyalty_points,
        point_value_som=POINT_VALUE_SOM,
    )


# ============================================================
# Reservations & Pre-orders for Customer / WebApp
# ============================================================


def _mask_card(card: str | None) -> str | None:
    if not card:
        return None
    digits = "".join(filter(str.isdigit, card))
    if len(digits) >= 16:
        return f"{digits[:4]} •••• •••• {digits[-4:]}"
    elif len(digits) >= 8:
        return f"{digits[:4]} •••• {digits[-4:]}"
    return card


def _mask_holder(holder: str | None) -> str | None:
    if not holder:
        return None
    parts = holder.strip().split()
    if len(parts) >= 2:
        return f"{parts[0][0].upper()}. {parts[1][0].upper()}."
    elif len(parts) == 1:
        return f"{parts[0][0].upper()}."
    return holder


@router.get("/r/{restaurant_id}/booking-options")
async def get_booking_options(
    restaurant_id: str,
    db: AsyncSession = Depends(get_db),
) -> dict:
    resto = await _get_active_restaurant(db, restaurant_id)

    rooms = list(
        (
            await db.scalars(
                select(Room)
                .where(Room.restaurant_id == resto.id, Room.is_active.is_(True))
                .order_by(Room.name)
            )
        ).all()
    )

    tables = list(
        (
            await db.scalars(
                select(Table)
                .where(Table.restaurant_id == resto.id)
                .order_by(Table.number)
            )
        ).all()
    )

    card_masked = _mask_card(resto.card_number)
    holder_masked = _mask_holder(resto.card_holder)

    return {
        "restaurant_id": str(resto.id),
        "restaurant_name": resto.name,
        "phone": resto.phone,
        "address": resto.address,
        "working_hours_open": resto.working_hours_open or "10:00",
        "working_hours_close": resto.working_hours_close or "23:00",
        "card_info": {
            "has_card": bool(resto.card_number),
            "card_number_masked": card_masked,
            "card_holder_masked": holder_masked,
        },
        "rooms": [
            {
                "id": str(r.id),
                "name": r.name,
                "capacity": r.capacity,
                "price_per_hour": str(r.price_per_hour or 0),
                "description": r.description,
            }
            for r in rooms
        ],
        "tables": [
            {
                "id": str(t.id),
                "number": t.number,
                "capacity": t.capacity,
                "status": t.status.value if hasattr(t.status, "value") else str(t.status),
            }
            for t in tables
        ],
    }


@router.post(
    "/r/{restaurant_id}/reservations",
    response_model=ReservationOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_customer_reservation(
    restaurant_id: str,
    body: ReservationCreateCustomer,
    db: AsyncSession = Depends(get_db),
) -> Reservation:
    resto = await _get_active_restaurant(db, restaurant_id)

    # Validations
    if body.table_id:
        table = await db.scalar(
            select(Table).where(
                Table.id == body.table_id, Table.restaurant_id == resto.id
            )
        )
        if not table:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Stol topilmadi")

    if body.room_id:
        room = await db.scalar(
            select(Room).where(
                Room.id == body.room_id, Room.restaurant_id == resto.id
            )
        )
        if not room:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Xona topilmadi")

    telegram_id = body.customer_telegram_id or 0
    res = Reservation(
        restaurant_id=resto.id,
        customer_telegram_id=telegram_id,
        customer_name=body.customer_name,
        customer_phone=body.customer_phone,
        people_count=body.people_count,
        reserved_for=body.reserved_for,
        duration_minutes=body.duration_minutes,
        table_id=body.table_id,
        room_id=body.room_id,
        note=body.note,
        language=body.language,
        pre_order_items=body.pre_order_items,
        pre_order_total=body.pre_order_total or Decimal("0"),
        preparation_timing=getattr(body, "preparation_timing", "ready_on_arrival") or "ready_on_arrival",
        wishlist=body.wishlist,
        reminder_minutes_before=body.reminder_minutes_before,
    )
    db.add(res)
    await db.commit()
    await db.refresh(res)

    # Bildirishnoma yaratish
    place_label = "Stol"
    if res.room_id:
        r_obj = await db.scalar(select(Room).where(Room.id == res.room_id))
        place_label = f"Xona: {r_obj.name}" if r_obj else "Xona"
    elif res.table_id:
        t_obj = await db.scalar(select(Table).where(Table.id == res.table_id))
        place_label = f"Stol #{t_obj.number}" if t_obj else "Stol"

    pre_info = ""
    if res.pre_order_items:
        timing_txt = "🍽️ Borganida tayyor" if res.preparation_timing == "ready_on_arrival" else "⏳ Kelgach tayyorlansin"
        pre_info = f" | {len(res.pre_order_items)} xil taom ({timing_txt})"

    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.RESERVATION_REQUEST,
        title=f"Yangi bron: {res.customer_name} ({res.people_count} kishi)",
        body=f"{place_label} | {res.reserved_for.strftime('%d.%m %H:%M')}{pre_info} | Tel: {res.customer_phone}",
        related_reservation_id=res.id,
        related_table_id=res.table_id,
    )
    await db.commit()

    await publish_ws_event(
        restaurant_id=resto.id,
        event_type="reservation_created",
        payload={
            "reservation_id": str(res.id),
            "customer_name": res.customer_name,
            "people_count": res.people_count,
            "reserved_for": res.reserved_for.isoformat(),
            "preparation_timing": res.preparation_timing,
            "reminder_minutes_before": res.reminder_minutes_before,
        },
    )

    return res


@router.get("/r/{restaurant_id}/my-bookings", response_model=list[ReservationOut])
async def list_my_bookings(
    restaurant_id: str,
    phone: str | None = None,
    telegram_id: int | None = None,
    db: AsyncSession = Depends(get_db),
) -> list[Reservation]:
    resto = await _get_active_restaurant(db, restaurant_id)

    if not phone and not telegram_id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "phone yoki telegram_id kiritilishi shart"
        )

    q = select(Reservation).where(Reservation.restaurant_id == resto.id)
    if telegram_id and telegram_id > 0:
        q = q.where(Reservation.customer_telegram_id == telegram_id)
    elif phone:
        # Match ending digits of phone
        norm_phone = "".join(filter(str.isdigit, phone))
        if len(norm_phone) >= 7:
            q = q.where(Reservation.customer_phone.ilike(f"%{norm_phone[-7:]}%"))
        else:
            q = q.where(Reservation.customer_phone == phone)

    q = q.order_by(Reservation.reserved_for.desc()).limit(30)
    return list((await db.scalars(q)).all())


@router.post(
    "/r/{restaurant_id}/reservations/{reservation_id}/receipt",
    response_model=ReservationOut,
)
async def submit_reservation_receipt(
    restaurant_id: str,
    reservation_id: UUID,
    body: ReservationReceiptSubmit,
    db: AsyncSession = Depends(get_db),
) -> Reservation:
    resto = await _get_active_restaurant(db, restaurant_id)
    res = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id, Reservation.restaurant_id == resto.id
        )
    )
    if not res:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Bron topilmadi")

    res.receipt_url = body.receipt_url
    res.receipt_submitted_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(res)

    await create_notification(
        db,
        restaurant_id=resto.id,
        type_=NotificationType.RESERVATION_REQUEST,
        title=f"To'lov cheki yuklandi: {res.customer_name}",
        body=f"Bron #{str(res.id)[:8]} uchun to'lov cheki yuborildi. Tekshirib tasdiqlang.",
        related_reservation_id=res.id,
    )
    await db.commit()

    return res

