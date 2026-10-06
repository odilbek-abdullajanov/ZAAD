import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from backend.deps import (
    get_admin_restaurant_id,
    get_current_admin,
    get_db,
    require_restaurant_admin,
)
from shared.enums import (
    AdminRole,
    NotificationType,
    OrderStatus,
    PaymentMethod,
    ServiceType,
    TableStatus,
)
from shared.models import (
    AdminUser,
    CashierShift,
    MenuItem,
    Order,
    Restaurant,
    Room,
    Table,
    TableSession,
)
from shared.schemas.admin import OrderOut
from shared.schemas.pos import (
    POSAddItemsRequest,
    POSOrderCreate,
    POSOrderPayRequest,
    POSSettings,
    POSShiftCloseRequest,
    POSShiftOpenRequest,
    POSShiftOut,
    POSTableInfo,
)
from shared.services.loyalty_service import award_for_order
from shared.services.notification_service import create_notification, publish_ws_event
from backend.services.fiscal_service import fiscalize_order, MXIK_CATALOG

logger = logging.getLogger("pos_router")

router = APIRouter(
    prefix="/api/admin",
    tags=["POS & Cashier"],
    dependencies=[Depends(require_restaurant_admin)],
)


# ============================================================================
# Helpers
# ============================================================================


def _order_to_out(order: Order, table_number: int | None = None, room_name: str | None = None) -> OrderOut:
    return OrderOut(
        id=order.id,
        order_number=order.order_number,
        restaurant_id=order.restaurant_id,
        table_id=order.table_id,
        table_number=table_number,
        room_id=order.room_id,
        room_name=room_name,
        customer_telegram_id=order.customer_telegram_id,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        service_type=order.service_type,
        status=order.status,
        payment_method=order.payment_method,
        items=order.items,
        total_amount=order.total_amount,
        discount_amount=order.discount_amount or Decimal("0"),
        promo_code=order.promo_code,
        loyalty_points_earned=order.loyalty_points_earned or 0,
        loyalty_points_redeemed=order.loyalty_points_redeemed or 0,
        prep_minutes=order.prep_minutes,
        note=order.note,
        confirmed_at=order.confirmed_at,
        ready_at=order.ready_at,
        completed_at=order.completed_at,
        cancelled_at=order.cancelled_at,
        is_paid=order.is_paid,
        paid_at=order.paid_at,
        service_fee_amount=order.service_fee_amount or Decimal("0"),
        service_fee_percent=order.service_fee_percent or Decimal("0"),
        payment_metadata=order.payment_metadata,
        created_at=order.created_at,
        updated_at=order.updated_at,
    )


async def _get_active_shift(db: AsyncSession, restaurant_id: UUID) -> CashierShift | None:
    return await db.scalar(
        select(CashierShift).where(
            CashierShift.restaurant_id == restaurant_id,
            CashierShift.status == "open",
        ).order_by(CashierShift.opened_at.desc()).limit(1)
    )


# ============================================================================
# 1. Orders: Create, Add Items, Pay & Cancel
# ============================================================================


@router.post("/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
async def create_order_admin(
    body: POSOrderCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    current_admin: AdminUser = Depends(get_current_admin),
) -> OrderOut:
    """Yangi buyurtma yaratish (Kassa yoki Ofitsiant terminali orqali)."""
    table: Table | None = None
    room: Room | None = None

    if body.table_id:
        table = await db.scalar(
            select(Table).where(Table.id == body.table_id, Table.restaurant_id == restaurant_id)
        )
        if not table:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Stol topilmadi")

    if body.room_id:
        room = await db.scalar(
            select(Room).where(Room.id == body.room_id, Room.restaurant_id == restaurant_id)
        )
        if not room:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Xona topilmadi")

    # Taomlarni olish va hisoblash
    item_ids = [it.menu_item_id for it in body.items]
    db_items = list(
        (
            await db.scalars(
                select(MenuItem).where(
                    MenuItem.id.in_(item_ids),
                    MenuItem.restaurant_id == restaurant_id,
                )
            )
        ).all()
    )
    item_map = {it.id: it for it in db_items}

    items_payload: list[dict[str, Any]] = []
    subtotal = Decimal("0")
    max_prep = 0

    for it in body.items:
        m = item_map.get(it.menu_item_id)
        if not m:
            continue
        price = m.price
        subtotal += price * it.qty
        items_payload.append(
            {
                "menu_item_id": str(m.id),
                "name_uz": m.name_uz,
                "name_ru": m.name_ru or m.name_uz,
                "price": str(price),
                "qty": it.qty,
                "note": it.note,
            }
        )
        if m.prep_minutes:
            max_prep = max(max_prep, m.prep_minutes)

    if not items_payload:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Taomlar tanlanmagan")

    # Restoranning xizmat haqi sozlamasi
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    resto_settings = (resto.payment_settings if resto else None) or {}
    default_service_pct = Decimal(str(resto_settings.get("service_fee_percent", 10.0)))

    service_pct = body.service_fee_percent if body.service_fee_percent is not None else default_service_pct
    discount = body.discount_amount or Decimal("0")
    if discount > subtotal:
        discount = subtotal

    taxable_sum = subtotal - discount
    service_amount = (taxable_sum * (service_pct / Decimal("100"))).quantize(Decimal("1"))
    total_amount = taxable_sum + service_amount

    # Buyurtma raqamini aniqlash
    today_count = await db.scalar(
        select(func.count(Order.id)).where(Order.restaurant_id == restaurant_id)
    )
    order_number = (today_count or 0) + 1

    now = datetime.now(timezone.utc)
    active_shift = await _get_active_shift(db, restaurant_id)

    order = Order(
        restaurant_id=restaurant_id,
        table_id=table.id if table else None,
        room_id=room.id if room else None,
        order_number=order_number,
        customer_name=body.customer_name or ("Mijoz" if not body.pay_now else "Tezkor Savdo"),
        customer_phone=body.customer_phone,
        service_type=body.service_type,
        status=OrderStatus.COMPLETED if body.pay_now else OrderStatus.CONFIRMED,
        payment_method=body.payment_method,
        is_paid=body.pay_now,
        paid_at=now if body.pay_now else None,
        payment_metadata=body.payment_metadata,
        items=items_payload,
        total_amount=total_amount,
        discount_amount=discount,
        service_fee_percent=service_pct,
        service_fee_amount=service_amount,
        promo_code=body.promo_code,
        prep_minutes=max_prep or None,
        note=body.note,
        confirmed_at=now,
        completed_at=now if body.pay_now else None,
        cashier_shift_id=active_shift.id if active_shift and body.pay_now else None,
    )
    db.add(order)

    # Stol yoki xona holatini yangilash
    if not body.pay_now:
        if table and table.status == TableStatus.AVAILABLE:
            table.status = TableStatus.OCCUPIED
        if room and room.status == TableStatus.AVAILABLE:
            room.status = TableStatus.OCCUPIED
    else:
        # Darhol to'langan bo'lsa smena hisobini oshiramiz
        if active_shift:
            active_shift.total_orders_count = (active_shift.total_orders_count or 0) + 1
            active_shift.total_discount_amount = (active_shift.total_discount_amount or Decimal("0")) + discount
            pm = body.payment_method or PaymentMethod.CASH
            if pm == PaymentMethod.CASH:
                active_shift.total_cash_sales = (active_shift.total_cash_sales or Decimal("0")) + total_amount
            elif pm == PaymentMethod.CARD:
                active_shift.total_card_sales = (active_shift.total_card_sales or Decimal("0")) + total_amount
            else:
                active_shift.total_other_sales = (active_shift.total_other_sales or Decimal("0")) + total_amount

    await db.commit()
    await db.refresh(order)

    # WebSocket orqali barcha terminallarga xabar berish
    try:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="order_created",
            payload={"order_id": str(order.id), "status": order.status.value},
        )
        if table:
            await publish_ws_event(
                restaurant_id=restaurant_id,
                event_type="table_status_changed",
                payload={"table_id": str(table.id), "status": table.status.value},
            )
    except Exception as _ws_err:
        logger.warning(f"create_order_admin WS error: {_ws_err}")

    return _order_to_out(order, table.number if table else None, room.name if room else None)


@router.post("/orders/{order_id}/items", response_model=OrderOut)
async def add_items_to_order(
    order_id: UUID,
    body: POSAddItemsRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> OrderOut:
    """Mavjud buyurtmaga qo'shimcha taomlar qo'shish."""
    order = await db.scalar(
        select(Order).where(Order.id == order_id, Order.restaurant_id == restaurant_id)
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    if order.status in (OrderStatus.COMPLETED, OrderStatus.CANCELLED):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Yakunlangan yoki bekor qilingan buyurtmaga taom qo'shib bo'lmaydi"
        )

    item_ids = [it.menu_item_id for it in body.items]
    db_items = list(
        (
            await db.scalars(
                select(MenuItem).where(
                    MenuItem.id.in_(item_ids),
                    MenuItem.restaurant_id == restaurant_id,
                )
            )
        ).all()
    )
    item_map = {it.id: it for it in db_items}

    current_items = list(order.items or [])
    new_subtotal = Decimal("0")

    # Avvalgi subtotalni hisoblash
    for it in current_items:
        new_subtotal += Decimal(str(it.get("price", 0))) * int(it.get("qty", 1))

    for it in body.items:
        m = item_map.get(it.menu_item_id)
        if not m:
            continue
        price = m.price
        new_subtotal += price * it.qty

        # Agar taom allaqachon ro'yxatda bo'lsa va note bir xil bo'lsa, sonini oshirish
        existing = next(
            (x for x in current_items if x.get("menu_item_id") == str(m.id) and x.get("note") == it.note),
            None,
        )
        if existing:
            existing["qty"] = int(existing.get("qty", 1)) + it.qty
        else:
            current_items.append(
                {
                    "menu_item_id": str(m.id),
                    "name_uz": m.name_uz,
                    "name_ru": m.name_ru or m.name_uz,
                    "price": str(price),
                    "qty": it.qty,
                    "note": it.note,
                }
            )

    order.items = current_items
    flag_modified(order, "items")

    service_pct = order.service_fee_percent or Decimal("10.0")
    discount = order.discount_amount or Decimal("0")
    if discount > new_subtotal:
        discount = new_subtotal

    taxable_sum = new_subtotal - discount
    service_amount = (taxable_sum * (service_pct / Decimal("100"))).quantize(Decimal("1"))
    order.service_fee_amount = service_amount
    order.total_amount = taxable_sum + service_amount

    await db.commit()
    await db.refresh(order)

    try:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="order_updated",
            payload={"order_id": str(order.id), "total_amount": str(order.total_amount)},
        )
    except Exception as _ws_err:
        logger.warning(f"add_items_to_order WS error: {_ws_err}")

    table_number = None
    if order.table_id:
        t = await db.scalar(select(Table).where(Table.id == order.table_id))
        table_number = t.number if t else None

    room_name = None
    if order.room_id:
        r = await db.scalar(select(Room).where(Room.id == order.room_id))
        room_name = r.name if r else None

    return _order_to_out(order, table_number, room_name)


@router.post("/orders/{order_id}/pay", response_model=OrderOut)
async def pay_order(
    order_id: UUID,
    body: POSOrderPayRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    current_admin: AdminUser = Depends(get_current_admin),
) -> OrderOut:
    """Buyurtmani to'lov qilib yopish (Kassa)."""
    try:
        order = await db.scalar(
            select(Order).where(Order.id == order_id, Order.restaurant_id == restaurant_id)
        )
        if not order:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

        now = datetime.now(timezone.utc)

        # Agar chegirma yoki xizmat haqi o'zgartirilgan bo'lsa
        subtotal = Decimal("0")
        for it in order.items or []:
            p = it.get("price")
            price_val = Decimal(str(p)) if p is not None else Decimal("0")
            q = it.get("qty") or it.get("quantity") or 1
            try:
                qty_val = int(q)
            except (ValueError, TypeError):
                qty_val = 1
            subtotal += price_val * qty_val

        if body.discount_amount is not None:
            order.discount_amount = body.discount_amount
        if body.service_fee_percent is not None:
            order.service_fee_percent = body.service_fee_percent

        discount = order.discount_amount or Decimal("0")
        if discount > subtotal:
            discount = subtotal
        service_pct = order.service_fee_percent if order.service_fee_percent is not None else Decimal("10.0")
        taxable_sum = max(Decimal("0"), subtotal - discount)
        service_amount = (taxable_sum * (service_pct / Decimal("100"))).quantize(Decimal("1"))

        order.service_fee_amount = service_amount
        order.total_amount = taxable_sum + service_amount

        # To'lov holati
        order.is_paid = True
        order.paid_at = now
        order.status = OrderStatus.COMPLETED
        order.completed_at = now
        order.payment_method = body.payment_method

        # Qo'shimcha to'lov metama'lumotlari
        meta = dict(order.payment_metadata or {})
        meta["cashier_id"] = str(current_admin.id)
        meta["cashier_name"] = current_admin.full_name or current_admin.username
        if body.cash_received is not None:
            meta["cash_received"] = str(body.cash_received)
        if body.change_returned is not None:
            meta["change_returned"] = str(body.change_returned)
        if body.split_details:
            meta["split_details"] = body.split_details
        if body.note:
            meta["cashier_note"] = body.note
        order.payment_metadata = meta
        flag_modified(order, "payment_metadata")

        # Fiskalizatsiya (Soliq DSQ / OFD)
        if body.fiscalize is not False:
            try:
                resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
                if resto:
                    await fiscalize_order(
                        db=db,
                        restaurant=resto,
                        order=order,
                        cashier_name=current_admin.full_name or current_admin.username,
                    )
            except Exception as _fisc_err:
                logger.warning(f"Fiscal receipt generation error: {_fisc_err}")

        # Smenaga qo'shish
        active_shift = await _get_active_shift(db, restaurant_id)
        if active_shift:
            order.cashier_shift_id = active_shift.id
            active_shift.total_orders_count = (active_shift.total_orders_count or 0) + 1
            active_shift.total_discount_amount = (active_shift.total_discount_amount or Decimal("0")) + discount
            pm = body.payment_method or PaymentMethod.CASH
            if pm == PaymentMethod.CASH:
                active_shift.total_cash_sales = (active_shift.total_cash_sales or Decimal("0")) + order.total_amount
            elif pm == PaymentMethod.CARD:
                active_shift.total_card_sales = (active_shift.total_card_sales or Decimal("0")) + order.total_amount
            else:
                active_shift.total_other_sales = (active_shift.total_other_sales or Decimal("0")) + order.total_amount

        # Stol yoki xonani tozalash holatiga o'tkazish (mijoz ketdi, ofitsiant tozalashi kerak)
        if order.table_id:
            other_active = await db.scalar(
                select(func.count(Order.id)).where(
                    Order.table_id == order.table_id,
                    Order.id != order.id,
                    Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                )
            )
            if not other_active:
                table = await db.scalar(select(Table).where(Table.id == order.table_id))
                if table and table.status == TableStatus.OCCUPIED:
                    table.status = TableStatus.DIRTY

                    # Faol sessiyani yakunlaymiz
                    active_sess = await db.scalar(
                        select(TableSession).where(
                            TableSession.table_id == table.id,
                            TableSession.is_active.is_(True),
                        )
                    )
                    if active_sess:
                        active_sess.is_active = False
                        active_sess.ended_at = datetime.now(timezone.utc)

                    place_label = f"#{table.number}"
                    await create_notification(
                        db,
                        restaurant_id=restaurant_id,
                        type_=NotificationType.CALL_WAITER,
                        title=f"🧹 {place_label}-stoldagi mijoz ketdi. Stolni tozalashingiz mumkin!",
                        body=f"{place_label}-stol to'landi va bo'shadi. Iltimos, yangi mehmonlar uchun stolni tozalab tayyorlang.",
                        related_table_id=table.id,
                        waiter_id=table.waiter_id,
                    )
                    await publish_ws_event(
                        restaurant_id=restaurant_id,
                        event_type="table_status_changed",
                        payload={"table_id": str(table.id), "status": TableStatus.DIRTY.value},
                    )

        if order.room_id:
            other_active_room = await db.scalar(
                select(func.count(Order.id)).where(
                    Order.room_id == order.room_id,
                    Order.id != order.id,
                    Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                )
            )
            if not other_active_room:
                room = await db.scalar(select(Room).where(Room.id == order.room_id))
                if room and room.status == TableStatus.OCCUPIED:
                    room.status = TableStatus.DIRTY

                    active_sess = await db.scalar(
                        select(TableSession).where(
                            TableSession.room_id == room.id,
                            TableSession.is_active.is_(True),
                        )
                    )
                    if active_sess:
                        active_sess.is_active = False
                        active_sess.ended_at = datetime.now(timezone.utc)

                    place_label = room.name
                    await create_notification(
                        db,
                        restaurant_id=restaurant_id,
                        type_=NotificationType.CALL_WAITER,
                        title=f"🧹 {place_label} dagi mijoz ketdi. Xonani tozalashingiz mumkin!",
                        body=f"{place_label} to'landi va bo'shadi. Iltimos, yangi mehmonlar uchun tozalab tayyorlang.",
                        waiter_id=room.waiter_id,
                    )
                    await publish_ws_event(
                        restaurant_id=restaurant_id,
                        event_type="room_status_changed",
                        payload={"room_id": str(room.id), "status": TableStatus.DIRTY.value},
                    )

        # 1. Asosiy to'lov va stol holatini DB ga yozamiz
        await db.flush()

        # 2. Loyalty ballarini xavfsiz (savepoint orqali) berish
        try:
            async with db.begin_nested():
                await award_for_order(db, order)
        except Exception as _loyalty_err:
            logger.warning(f"POS loyalty error (savepoint rolled back): {_loyalty_err}")

        # 3. Ombordan masalliqlarni xavfsiz (savepoint orqali) yechish
        try:
            async with db.begin_nested():
                from shared.services.inventory_service import deduct_inventory_for_order
                await deduct_inventory_for_order(db, order)
        except Exception as _inv_err:
            logger.warning(f"POS ombordan yechishda xatolik (savepoint rolled back): {_inv_err}")

        await db.commit()
        await db.refresh(order)

        # WS xabarnoma (xatolik bo'lsa tranzaksiyani buzmaydi)
        try:
            await publish_ws_event(
                restaurant_id=restaurant_id,
                event_type="order_updated",
                payload={"order_id": str(order.id), "status": order.status.value, "is_paid": True},
            )
            if order.table_id:
                await publish_ws_event(
                    restaurant_id=restaurant_id,
                    event_type="table_status_changed",
                    payload={"table_id": str(order.table_id), "status": "available"},
                )
        except Exception as _ws_err:
            logger.warning(f"POS WS error: {_ws_err}")

        table_number = None
        if order.table_id:
            t = await db.scalar(select(Table).where(Table.id == order.table_id))
            table_number = t.number if t else None

        room_name = None
        if order.room_id:
            r = await db.scalar(select(Room).where(Room.id == order.room_id))
            room_name = r.name if r else None

        return _order_to_out(order, table_number, room_name)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in pay_order for order {order_id}: {e}", exc_info=True)
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"To'lovni amalga oshirishda xatolik yuz berdi: {str(e)}",
        )


# ============================================================================
# 2. POS Tables with Active Orders & Sessions
# ============================================================================


@router.get("/pos/tables", response_model=list[POSTableInfo])
async def list_pos_tables(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[POSTableInfo]:
    """Barcha stollarni ularning aktiv buyurtmalari va holatlari bilan qaytaradi."""
    tables = list(
        (
            await db.scalars(
                select(Table)
                .where(Table.restaurant_id == restaurant_id)
                .order_by(Table.number.asc())
            )
        ).all()
    )

    # Aktiv buyurtmalarni olish
    active_statuses = [
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        OrderStatus.COOKING,
        OrderStatus.READY,
    ]
    active_orders = list(
        (
            await db.scalars(
                select(Order).where(
                    Order.restaurant_id == restaurant_id,
                    Order.table_id.isnot(None),
                    or_(
                        Order.status.in_(active_statuses),
                        Order.is_paid.is_(False),
                    ),
                ).order_by(Order.created_at.desc())
            )
        ).all()
    )

    # Stol bo'yicha guruhlash
    table_orders_map: dict[UUID, Order] = {}
    for o in active_orders:
        if o.table_id and o.table_id not in table_orders_map:
            table_orders_map[o.table_id] = o

    # Xonalar nomi
    rooms_list = list(
        (await db.scalars(select(Room).where(Room.restaurant_id == restaurant_id))).all()
    )
    room_map = {r.id: r.name for r in rooms_list}

    res: list[POSTableInfo] = []
    for t in tables:
        order = table_orders_map.get(t.id)
        room_id = getattr(t, "room_id", None)
        room_name = room_map.get(room_id) if room_id else None

        items_count = sum(int(it.get("qty", 1)) for it in (order.items or [])) if order else 0

        res.append(
            POSTableInfo(
                table_id=t.id,
                number=t.number,
                capacity=t.capacity,
                status=t.status.value,
                room_id=room_id,
                room_name=room_name,
                active_order_id=order.id if order else None,
                active_order_number=order.order_number if order else None,
                active_order_total=order.total_amount if order else Decimal("0"),
                active_order_items_count=items_count,
                active_order_created_at=order.created_at if order else None,
                active_order_status=order.status.value if order else None,
                waiter_name=None,
            )
        )

    return res


@router.get("/pos/orders/active", response_model=list[OrderOut])
async def list_pos_active_orders(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[OrderOut]:
    """Barcha aktiv / to'lanmagan buyurtmalar."""
    active_statuses = [
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        OrderStatus.COOKING,
        OrderStatus.READY,
    ]
    orders = list(
        (
            await db.scalars(
                select(Order)
                .where(
                    Order.restaurant_id == restaurant_id,
                    or_(
                        Order.status.in_(active_statuses),
                        Order.is_paid.is_(False),
                    ),
                )
                .order_by(Order.created_at.desc())
            )
        ).all()
    )

    # Tables & rooms mapping
    tables_list = list(
        (await db.scalars(select(Table).where(Table.restaurant_id == restaurant_id))).all()
    )
    t_map = {t.id: t.number for t in tables_list}

    rooms_list = list(
        (await db.scalars(select(Room).where(Room.restaurant_id == restaurant_id))).all()
    )
    r_map = {r.id: r.name for r in rooms_list}

    return [_order_to_out(o, t_map.get(o.table_id), r_map.get(o.room_id)) for o in orders]


# ============================================================================
# 3. Cashier Shifts (Smena) Management (X va Z hisobotlar)
# ============================================================================


@router.get("/pos/shift/current", response_model=POSShiftOut | None)
async def get_current_shift(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> POSShiftOut | None:
    """Aktiv ochiq smenani joriy hisoblangan statistikalari bilan qaytaradi."""
    shift = await _get_active_shift(db, restaurant_id)
    if not shift:
        return None

    current_cash = shift.opening_cash + shift.total_cash_sales
    return POSShiftOut(
        id=shift.id,
        restaurant_id=shift.restaurant_id,
        cashier_id=shift.cashier_id,
        cashier_name=shift.cashier_name,
        opened_at=shift.opened_at,
        closed_at=shift.closed_at,
        opening_cash=shift.opening_cash,
        closing_cash_actual=shift.closing_cash_actual,
        closing_cash_expected=current_cash,
        total_orders_count=shift.total_orders_count,
        total_cash_sales=shift.total_cash_sales,
        total_card_sales=shift.total_card_sales,
        total_other_sales=shift.total_other_sales,
        total_discount_amount=shift.total_discount_amount,
        status=shift.status,
        note=shift.note,
        current_cash_in_drawer=current_cash,
        discrepancy=None,
    )


@router.post("/pos/shift/open", response_model=POSShiftOut, status_code=status.HTTP_201_CREATED)
async def open_shift(
    body: POSShiftOpenRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    current_admin: AdminUser = Depends(get_current_admin),
) -> POSShiftOut:
    """Yangi kassa smenasini ochish."""
    existing = await _get_active_shift(db, restaurant_id)
    if existing:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Aktiv smena allaqachon mavjud! Avval uni yoping."
        )

    cashier_name = current_admin.full_name or current_admin.username
    shift = CashierShift(
        restaurant_id=restaurant_id,
        cashier_id=current_admin.id,
        cashier_name=cashier_name,
        opening_cash=body.opening_cash,
        status="open",
        note=body.note,
    )
    db.add(shift)
    await db.commit()
    await db.refresh(shift)

    return POSShiftOut(
        id=shift.id,
        restaurant_id=shift.restaurant_id,
        cashier_id=shift.cashier_id,
        cashier_name=shift.cashier_name,
        opened_at=shift.opened_at,
        closed_at=None,
        opening_cash=shift.opening_cash,
        closing_cash_actual=None,
        closing_cash_expected=shift.opening_cash,
        total_orders_count=0,
        total_cash_sales=Decimal("0"),
        total_card_sales=Decimal("0"),
        total_other_sales=Decimal("0"),
        total_discount_amount=Decimal("0"),
        status="open",
        note=shift.note,
        current_cash_in_drawer=shift.opening_cash,
        discrepancy=None,
    )


@router.post("/pos/shift/close", response_model=POSShiftOut)
async def close_shift(
    body: POSShiftCloseRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> POSShiftOut:
    """Smenani yopish va Z-hisobot tuzish."""
    shift = await _get_active_shift(db, restaurant_id)
    if not shift:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Ochiq smena topilmadi")

    expected_cash = shift.opening_cash + shift.total_cash_sales
    actual_cash = body.closing_cash_actual
    discrepancy = actual_cash - expected_cash

    now = datetime.now(timezone.utc)
    shift.status = "closed"
    shift.closed_at = now
    shift.closing_cash_expected = expected_cash
    shift.closing_cash_actual = actual_cash
    if body.note:
        shift.note = (shift.note + " | " + body.note) if shift.note else body.note

    await db.commit()
    await db.refresh(shift)

    return POSShiftOut(
        id=shift.id,
        restaurant_id=shift.restaurant_id,
        cashier_id=shift.cashier_id,
        cashier_name=shift.cashier_name,
        opened_at=shift.opened_at,
        closed_at=shift.closed_at,
        opening_cash=shift.opening_cash,
        closing_cash_actual=shift.closing_cash_actual,
        closing_cash_expected=expected_cash,
        total_orders_count=shift.total_orders_count,
        total_cash_sales=shift.total_cash_sales,
        total_card_sales=shift.total_card_sales,
        total_other_sales=shift.total_other_sales,
        total_discount_amount=shift.total_discount_amount,
        status="closed",
        note=shift.note,
        current_cash_in_drawer=actual_cash,
        discrepancy=discrepancy,
    )


@router.get("/pos/shifts", response_model=list[POSShiftOut])
async def list_past_shifts(
    limit: int = Query(30, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[POSShiftOut]:
    """O'tgan smenalar tarixi (Z-hisobotlar arxivi)."""
    shifts = list(
        (
            await db.scalars(
                select(CashierShift)
                .where(CashierShift.restaurant_id == restaurant_id)
                .order_by(CashierShift.opened_at.desc())
                .limit(limit)
            )
        ).all()
    )

    out: list[POSShiftOut] = []
    for s in shifts:
        expected = (s.opening_cash + s.total_cash_sales) if s.closing_cash_expected is None else s.closing_cash_expected
        discrepancy = (s.closing_cash_actual - expected) if s.closing_cash_actual is not None else None
        out.append(
            POSShiftOut(
                id=s.id,
                restaurant_id=s.restaurant_id,
                cashier_id=s.cashier_id,
                cashier_name=s.cashier_name,
                opened_at=s.opened_at,
                closed_at=s.closed_at,
                opening_cash=s.opening_cash,
                closing_cash_actual=s.closing_cash_actual,
                closing_cash_expected=expected,
                total_orders_count=s.total_orders_count,
                total_cash_sales=s.total_cash_sales,
                total_card_sales=s.total_card_sales,
                total_other_sales=s.total_other_sales,
                total_discount_amount=s.total_discount_amount,
                status=s.status,
                note=s.note,
                current_cash_in_drawer=s.closing_cash_actual or expected,
                discrepancy=discrepancy,
            )
        )
    return out


# ============================================================================
# 4. POS Settings & Receipt Configuration
# ============================================================================


@router.get("/pos/settings", response_model=POSSettings)
async def get_pos_settings(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> POSSettings:
    """Kassa va chek sozlamalarini olish."""
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    settings_dict = ((resto.payment_settings if resto else None) or {}).get("pos", {})
    return POSSettings(**settings_dict) if settings_dict else POSSettings()


@router.patch("/pos/settings", response_model=POSSettings)
async def update_pos_settings(
    body: POSSettings,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> POSSettings:
    """Kassa va chek sozlamalarini yangilash."""
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    current_settings = dict(resto.payment_settings or {})
    current_settings["pos"] = body.model_dump()
    # Shuningdek asosiy service_fee_percent'ni ham sinxronizatsiya qilamiz
    current_settings["service_fee_percent"] = float(body.service_fee_percent)

    resto.payment_settings = current_settings
    flag_modified(resto, "payment_settings")
    await db.commit()

    return body


# ============================================================================
# 5. Fiscalization (DSQ / OFD) Endpoints
# ============================================================================


@router.post("/orders/{order_id}/fiscalize", response_model=OrderOut)
async def fiscalize_existing_order(
    order_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    current_admin: AdminUser = Depends(get_current_admin),
) -> OrderOut:
    """Buyurtma uchun DSQ/OFD fiskal chekini shakllantirish yoki qayta ro'yxatga olish."""
    order = await db.scalar(
        select(Order).where(Order.id == order_id, Order.restaurant_id == restaurant_id)
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    await fiscalize_order(
        db=db,
        restaurant=resto,
        order=order,
        cashier_name=current_admin.full_name or current_admin.username,
    )
    await db.commit()
    await db.refresh(order)

    table_number = None
    if order.table_id:
        t = await db.scalar(select(Table).where(Table.id == order.table_id))
        table_number = t.number if t else None

    room_name = None
    if order.room_id:
        r = await db.scalar(select(Room).where(Room.id == order.room_id))
        room_name = r.name if r else None

    return _order_to_out(order, table_number, room_name)


@router.get("/fiscal/catalog")
async def get_fiscal_catalog() -> dict[str, Any]:
    """O'zbekiston umumiy ovqatlanish MXIK kodlari katalogini qaytaradi."""
    return {
        "catalog": MXIK_CATALOG,
        "default_catering_mxik": "10802001001000000",
        "default_package_code": "796",
    }
