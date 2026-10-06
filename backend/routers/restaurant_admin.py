import json
import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from shared.config import settings
from shared.services.ai_menu_importer import parse_menu_with_gemini

from backend.deps import (
    get_admin_restaurant_id,
    get_current_admin,
    get_db,
    require_restaurant_admin,
)
from backend.services.bot_control import publish_user_notification
from backend.services.upload_service import delete_image, save_image
from shared.services.loyalty_service import award_for_order
from shared.services.notification_service import create_notification, publish_ws_event
from shared.services.reservation_service import (
    ReservationError,
    approve_reservation,
    create_walk_in_session,
    end_session,
    reject_reservation,
)
from shared.enums import (
    AdminRole,
    NotificationType,
    OrderStatus,
    ReservationStatus,
    RestaurantStatus,
    TableStatus,
)
from shared.models import (
    AdminUser,
    Expense,
    MenuCategory,
    MenuItem,
    Notification,
    Order,
    Promo,
    Reservation,
    Restaurant,
    RestaurantImage,
    Review,
    Room,
    Table,
    TableSession,
    Waiter,
)
from shared.schemas import RestaurantOut
from shared.schemas.admin import (
    AIMenuCommitRequest,
    AIMenuCommitResponse,
    DashboardStats,
    MenuCategoryCreate,
    MenuCategoryOut,
    MenuCategoryUpdate,
    MenuItemCreate,
    MenuItemOut,
    MenuItemUpdate,
    OrderOut,
    OrderUpdate,
    RestaurantSelfUpdate,
    TableCreate,
    TableOut,
    TableUpdate,
    WaiterOut,
    WaiterConfigOut,
)
from shared.schemas.notification import NotificationCounts, NotificationOut
from shared.schemas.reservation import (
    ReservationApprove,
    ReservationApproveResponse,
    ReservationCreateAdmin,
    ReservationOut,
    ReservationReject,
)
from shared.schemas.analytics import (
    AnalyticsReport,
    ExpenseCreate,
    ExpenseOut,
    ExpenseUpdate,
)
from shared.schemas.theme import RestaurantTheme, ThemeTemplate
from shared.services.analytics_service import build_report
from shared.schemas.restaurant_image import (
    RestaurantImageCreate,
    RestaurantImageOut,
    RestaurantImageUpdate,
    UploadImageResponse,
)
from shared.schemas.review import (
    RatingSummary,
    ReviewAdminOut,
    ReviewUpdate,
)
from shared.services.review_service import (
    recalculate_menu_item_rating,
    restaurant_rating_summary,
)
from shared.schemas.promo import PromoCreate, PromoOut, PromoUpdate
from shared.schemas.room import RoomCreate, RoomOut, RoomUpdate
from shared.schemas.table_session import (
    TableSessionCreateResponse,
    TableSessionCreateWalkIn,
    TableSessionOut,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/admin",
    tags=["restaurant_admin"],
    dependencies=[Depends(require_restaurant_admin)],
)


# ===== Dashboard =====


@router.get("/dashboard", response_model=DashboardStats)
async def dashboard(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> DashboardStats:
    today_start = datetime.combine(date.today(), datetime.min.time(), timezone.utc)

    base = select(Order).where(Order.restaurant_id == restaurant_id)
    today_q = base.where(Order.created_at >= today_start)

    today_orders = await db.scalar(
        select(func.count()).select_from(today_q.subquery())
    )
    today_revenue = await db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0)).where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= today_start,
        )
    )

    async def count_by(status_: OrderStatus, only_today: bool = False) -> int:
        q = select(func.count(Order.id)).where(
            Order.restaurant_id == restaurant_id, Order.status == status_
        )
        if only_today:
            q = q.where(Order.created_at >= today_start)
        return (await db.scalar(q)) or 0

    pending = await count_by(OrderStatus.PENDING)
    cooking = await count_by(OrderStatus.COOKING)
    ready = await count_by(OrderStatus.READY)
    completed_today = await count_by(OrderStatus.COMPLETED, only_today=True)

    total_menu_items = await db.scalar(
        select(func.count(MenuItem.id)).where(MenuItem.restaurant_id == restaurant_id)
    )

    available_tables = await db.scalar(
        select(func.count(Table.id)).where(
            Table.restaurant_id == restaurant_id, Table.status == TableStatus.AVAILABLE
        )
    )
    occupied_tables = await db.scalar(
        select(func.count(Table.id)).where(
            Table.restaurant_id == restaurant_id, Table.status == TableStatus.OCCUPIED
        )
    )

    return DashboardStats(
        today_orders=today_orders or 0,
        today_revenue=today_revenue or 0,
        pending_orders=pending,
        cooking_orders=cooking,
        ready_orders=ready,
        completed_orders_today=completed_today,
        total_menu_items=total_menu_items or 0,
        available_tables=available_tables or 0,
        occupied_tables=occupied_tables or 0,
    )


# ===== Orders =====


def _order_to_out(
    order: Order,
    table_number: int | None,
    room_name: str | None = None,
) -> OrderOut:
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
        prep_minutes=order.prep_minutes,
        note=order.note,
        confirmed_at=order.confirmed_at,
        ready_at=order.ready_at,
        completed_at=order.completed_at,
        cancelled_at=order.cancelled_at,
        created_at=order.created_at,
        updated_at=order.updated_at,
    )


@router.get("/orders", response_model=list[OrderOut])
async def list_orders(
    status_: OrderStatus | None = Query(None, alias="status"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[OrderOut]:
    q = select(Order).where(Order.restaurant_id == restaurant_id)
    if status_ is not None:
        q = q.where(Order.status == status_)
    q = q.order_by(Order.created_at.desc()).limit(limit).offset(offset)
    orders = list((await db.scalars(q)).all())

    table_ids = {o.table_id for o in orders if o.table_id is not None}
    table_map: dict[UUID, int] = {}
    if table_ids:
        result = await db.scalars(select(Table).where(Table.id.in_(table_ids)))
        table_map = {t.id: t.number for t in result}

    room_ids = {o.room_id for o in orders if o.room_id is not None}
    room_map: dict[UUID, str] = {}
    if room_ids:
        result = await db.scalars(select(Room).where(Room.id.in_(room_ids)))
        room_map = {r.id: r.name for r in result}

    return [
        _order_to_out(
            o,
            table_map.get(o.table_id) if o.table_id else None,
            room_map.get(o.room_id) if o.room_id else None,
        )
        for o in orders
    ]


@router.get("/orders/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> OrderOut:
    order = await db.scalar(
        select(Order).where(
            Order.id == order_id, Order.restaurant_id == restaurant_id
        )
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    table_number = None
    if order.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == order.table_id))
        if table:
            table_number = table.number
    room_name = None
    if order.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == order.room_id))
        if room:
            room_name = room.name
    return _order_to_out(order, table_number, room_name)


_STATUS_MESSAGES: dict[OrderStatus, tuple[str, str]] = {
    OrderStatus.CONFIRMED: (
        "✅ Buyurtmangiz <b>#{n}</b> tasdiqlandi.",
        "✅ Ваш заказ <b>#{n}</b> подтверждён.",
    ),
    OrderStatus.COOKING: (
        "👨‍🍳 Buyurtmangiz <b>#{n}</b> tayyorlanmoqda.{prep}",
        "👨‍🍳 Заказ <b>#{n}</b> готовится.{prep}",
    ),
    OrderStatus.READY: (
        "🍽 Buyurtmangiz <b>#{n}</b> tayyor!",
        "🍽 Ваш заказ <b>#{n}</b> готов!",
    ),
    OrderStatus.COMPLETED: (
        "✅ Buyurtmangiz <b>#{n}</b> yakunlandi. Yoqimli ishtaha!",
        "✅ Заказ <b>#{n}</b> завершён. Приятного аппетита!",
    ),
    OrderStatus.CANCELLED: (
        "❌ Buyurtmangiz <b>#{n}</b> bekor qilindi.",
        "❌ Ваш заказ <b>#{n}</b> отменён.",
    ),
}


@router.patch("/orders/{order_id}", response_model=OrderOut)
async def update_order(
    order_id: UUID,
    body: OrderUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> OrderOut:
    order = await db.scalar(
        select(Order).where(
            Order.id == order_id, Order.restaurant_id == restaurant_id
        )
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    data = body.model_dump(exclude_unset=True)
    new_status: OrderStatus | None = data.get("status")
    now = datetime.now(timezone.utc)

    if "prep_minutes" in data:
        order.prep_minutes = data["prep_minutes"]
    if "payment_method" in data:
        order.payment_method = data["payment_method"]

    if new_status is not None and new_status != order.status:
        order.status = new_status
        if new_status == OrderStatus.CONFIRMED and order.confirmed_at is None:
            order.confirmed_at = now
        elif new_status == OrderStatus.READY and order.ready_at is None:
            order.ready_at = now
        elif new_status == OrderStatus.COMPLETED and order.completed_at is None:
            order.completed_at = now
            if order.table_id is not None:
                other_active = await db.scalar(
                    select(func.count(Order.id)).where(
                        Order.table_id == order.table_id,
                        Order.id != order.id,
                        Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                    )
                )
                if not other_active:
                    table = await db.scalar(select(Table).where(Table.id == order.table_id))
                    if table is not None and table.status == TableStatus.OCCUPIED:
                        table.status = TableStatus.DIRTY
                        place_label = f"#{table.number}"
                        await create_notification(
                            db,
                            restaurant_id=restaurant_id,
                            type_=NotificationType.CALL_WAITER,
                            title=f"🧹 {place_label}-stoldagi mijoz ketdi. Stolni tozalashingiz mumkin!",
                            body=f"{place_label}-stol yakunlandi. Iltimos, yangi mehmonlar uchun stolni tozalab tayyorlang.",
                            related_table_id=table.id,
                            waiter_id=table.waiter_id,
                        )
                        await publish_ws_event(
                            restaurant_id=restaurant_id,
                            event_type="table_status_changed",
                            payload={"table_id": str(table.id), "status": TableStatus.DIRTY.value},
                        )
            if order.room_id is not None:
                other_active_room = await db.scalar(
                    select(func.count(Order.id)).where(
                        Order.room_id == order.room_id,
                        Order.id != order.id,
                        Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                    )
                )
                if not other_active_room:
                    room = await db.scalar(select(Room).where(Room.id == order.room_id))
                    if room is not None and room.status == TableStatus.OCCUPIED:
                        room.status = TableStatus.DIRTY
                        place_label = room.name
                        await create_notification(
                            db,
                            restaurant_id=restaurant_id,
                            type_=NotificationType.CALL_WAITER,
                            title=f"🧹 {place_label} dagi mijoz ketdi. Xonani tozalashingiz mumkin!",
                            body=f"{place_label} yakunlandi. Iltimos, yangi mehmonlar uchun tozalab tayyorlang.",
                            waiter_id=room.waiter_id,
                        )
                        await publish_ws_event(
                            restaurant_id=restaurant_id,
                            event_type="room_status_changed",
                            payload={"room_id": str(room.id), "status": TableStatus.DIRTY.value},
                        )
        elif new_status == OrderStatus.CANCELLED and order.cancelled_at is None:
            order.cancelled_at = now
            # Agar soxta yoki bekor qilingan buyurtma bo'lsa, stolni qayta bo'shatamiz
            if order.table_id is not None:
                other_active = await db.scalar(
                    select(func.count(Order.id)).where(
                        Order.table_id == order.table_id,
                        Order.id != order.id,
                        Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                    )
                )
                if not other_active:
                    table = await db.scalar(select(Table).where(Table.id == order.table_id))
                    if table is not None and table.status == TableStatus.OCCUPIED:
                        table.status = TableStatus.AVAILABLE
                        await publish_ws_event(
                            restaurant_id=restaurant_id,
                            event_type="table_status_changed",
                            payload={"table_id": str(table.id), "status": TableStatus.AVAILABLE.value},
                        )
            if order.room_id is not None:
                other_active_room = await db.scalar(
                    select(func.count(Order.id)).where(
                        Order.room_id == order.room_id,
                        Order.id != order.id,
                        Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                    )
                )
                if not other_active_room:
                    room = await db.scalar(select(Room).where(Room.id == order.room_id))
                    if room is not None and room.status == TableStatus.OCCUPIED:
                        room.status = TableStatus.AVAILABLE
                        await publish_ws_event(
                            restaurant_id=restaurant_id,
                            event_type="room_status_changed",
                            payload={"room_id": str(room.id), "status": TableStatus.AVAILABLE.value},
                        )
            try:
                async with db.begin_nested():
                    await award_for_order(db, order)
            except Exception as _loyalty_err:
                logger.warning(f"Loyalty error: {_loyalty_err}")
            try:
                async with db.begin_nested():
                    from shared.services.inventory_service import deduct_inventory_for_order
                    await deduct_inventory_for_order(db, order)
            except Exception as _inv_err:
                logger.warning(f"Ombordan yechishda xatolik: {_inv_err}")
        elif new_status == OrderStatus.CANCELLED and order.cancelled_at is None:
            order.cancelled_at = now
            if order.table_id is not None:
                table = await db.scalar(select(Table).where(Table.id == order.table_id))
                if table is not None and table.status == TableStatus.OCCUPIED:
                    table.status = TableStatus.AVAILABLE
            if order.room_id is not None:
                room = await db.scalar(select(Room).where(Room.id == order.room_id))
                if room is not None and room.status == TableStatus.OCCUPIED:
                    room.status = TableStatus.AVAILABLE

    await db.commit()
    await db.refresh(order)

    if new_status is not None:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="order_status",
            payload={"order_id": str(order.id), "status": new_status.value},
        )

    if (
        new_status is not None
        and new_status in _STATUS_MESSAGES
        and order.customer_telegram_id is not None
    ):
        uz, ru = _STATUS_MESSAGES[new_status]
        prep_uz = (
            f"\n⏱ Tayyorlash: ~{order.prep_minutes} daq."
            if order.prep_minutes and new_status == OrderStatus.COOKING
            else ""
        )
        prep_ru = (
            f"\n⏱ Готовится: ~{order.prep_minutes} мин."
            if order.prep_minutes and new_status == OrderStatus.COOKING
            else ""
        )
        await publish_user_notification(
            restaurant_id=restaurant_id,
            telegram_user_id=order.customer_telegram_id,
            text_uz=uz.format(n=order.order_number, prep=prep_uz),
            text_ru=ru.format(n=order.order_number, prep=prep_ru),
        )

    table_number = None
    if order.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == order.table_id))
        if table:
            table_number = table.number
    room_name = None
    if order.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == order.room_id))
        if room:
            room_name = room.name
    return _order_to_out(order, table_number, room_name)


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
async def update_order_status_alias(
    order_id: UUID,
    body: OrderUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> OrderOut:
    return await update_order(order_id, body, db, restaurant_id)


# ===== Menu categories =====


@router.get("/menu/categories", response_model=list[MenuCategoryOut])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[MenuCategory]:
    result = await db.scalars(
        select(MenuCategory)
        .where(MenuCategory.restaurant_id == restaurant_id)
        .order_by(MenuCategory.sort_order, MenuCategory.name_uz)
    )
    return list(result.all())


@router.post(
    "/menu/categories",
    response_model=MenuCategoryOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_category(
    body: MenuCategoryCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> MenuCategory:
    data = body.model_dump()
    if not data.get("name_ru"):
        data["name_ru"] = data["name_uz"]
    cat = MenuCategory(restaurant_id=restaurant_id, **data)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return cat


@router.patch("/menu/categories/{category_id}", response_model=MenuCategoryOut)
async def update_category(
    category_id: UUID,
    body: MenuCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> MenuCategory:
    cat = await db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )
    if not cat:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Kategoriya topilmadi")
    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(cat, f, v)
    await db.commit()
    await db.refresh(cat)
    return cat


@router.delete("/menu/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    cat = await db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )
    if not cat:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Kategoriya topilmadi")
    await db.delete(cat)
    await db.commit()


# ===== Menu items =====


@router.get("/menu/items", response_model=list[MenuItemOut])
async def list_items(
    category_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[MenuItem]:
    q = select(MenuItem).where(MenuItem.restaurant_id == restaurant_id)
    if category_id is not None:
        q = q.where(MenuItem.category_id == category_id)
    q = q.order_by(MenuItem.sort_order, MenuItem.name_uz)
    return list((await db.scalars(q)).all())


@router.post(
    "/menu/items",
    response_model=MenuItemOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_item(
    body: MenuItemCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> MenuItem:
    cat = await db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == body.category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )
    if not cat:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Kategoriya bu restoranga tegishli emas"
        )
    data = body.model_dump()
    if not data.get("name_ru"):
        data["name_ru"] = data["name_uz"]
    if not data.get("description_ru") and data.get("description_uz"):
        data["description_ru"] = data["description_uz"]
    item = MenuItem(restaurant_id=restaurant_id, **data)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/menu/items/{item_id}", response_model=MenuItemOut)
async def update_item(
    item_id: UUID,
    body: MenuItemUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> MenuItem:
    item = await db.scalar(
        select(MenuItem).where(
            MenuItem.id == item_id, MenuItem.restaurant_id == restaurant_id
        )
    )
    if not item:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Taom topilmadi")

    data = body.model_dump(exclude_unset=True)
    if "category_id" in data:
        cat = await db.scalar(
            select(MenuCategory).where(
                MenuCategory.id == data["category_id"],
                MenuCategory.restaurant_id == restaurant_id,
            )
        )
        if not cat:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Kategoriya bu restoranga tegishli emas",
            )

    for f, v in data.items():
        setattr(item, f, v)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/menu/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    item = await db.scalar(
        select(MenuItem).where(
            MenuItem.id == item_id, MenuItem.restaurant_id == restaurant_id
        )
    )
    if not item:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Taom topilmadi")
    await db.delete(item)
    await db.commit()


# ===== AI Menu Importer =====


@router.post("/menu/ai-parse")
async def ai_parse_menu(
    file: UploadFile | None = File(None),
    text: str | None = Form(None),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
):
    """Qog'oz menyu rasmi, PDF yoki matndan Gemini Vision orqali taomlarni ajratib olish."""
    file_bytes = None
    mime_type = None
    if file:
        file_bytes = await file.read()
        mime_type = file.content_type or "image/jpeg"
        if len(file_bytes) > 20 * 1024 * 1024:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Fayl hajmi 20MB dan oshmasligi kerak"
            )

    if not file_bytes and not (text and text.strip()):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Iltimos, menyu rasmi/faylini yuklang yoki matn kiriting",
        )

    try:
        result = await parse_menu_with_gemini(
            file_bytes=file_bytes,
            mime_type=mime_type,
            text_content=text,
        )
        return {
            "success": True,
            "categories": result.get("categories", []),
        }
    except Exception as e:
        logger.error("AI menu parse error: %s", e)
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR, f"AI tahlilda xatolik: {e}"
        )


@router.post("/menu/ai-commit", response_model=AIMenuCommitResponse)
async def ai_commit_menu(
    body: AIMenuCommitRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> AIMenuCommitResponse:
    """AI tomonidan topilgan taom va kategoriyalarni bazaga saqlash."""
    categories_created = 0
    items_created = 0

    try:
        for cat_data in body.categories:
            cat_name_uz = cat_data.name_uz.strip()
            cat_name_ru = (cat_data.name_ru or cat_name_uz).strip()

            cat = await db.scalar(
                select(MenuCategory).where(
                    MenuCategory.restaurant_id == restaurant_id,
                    func.lower(MenuCategory.name_uz) == cat_name_uz.lower(),
                )
            )
            if not cat:
                cat = MenuCategory(
                    restaurant_id=restaurant_id,
                    name_uz=cat_name_uz,
                    name_ru=cat_name_ru,
                    sort_order=categories_created,
                    is_active=True,
                )
                db.add(cat)
                await db.flush()
                categories_created += 1

            for item_data in cat_data.items:
                item_name_uz = item_data.name_uz.strip()
                item_name_ru = (item_data.name_ru or item_name_uz).strip()
                item = MenuItem(
                    restaurant_id=restaurant_id,
                    category_id=cat.id,
                    name_uz=item_name_uz,
                    name_ru=item_name_ru,
                    description_uz=item_data.description_uz or "",
                    description_ru=item_data.description_ru or item_data.description_uz or "",
                    price=Decimal(str(item_data.price)),
                    prep_minutes=item_data.prep_minutes or 15,
                    is_available=True,
                    is_daily_special=False,
                    rating_avg=Decimal("0.00"),
                    rating_count=0,
                    sort_order=items_created,
                )
                db.add(item)
                items_created += 1

        await db.commit()
        return AIMenuCommitResponse(
            success=True,
            categories_created=categories_created,
            items_created=items_created,
            message=f"{categories_created} ta yangi kategoriya va {items_created} ta taom muvaffaqiyatli saqlandi!",
        )
    except Exception as e:
        await db.rollback()
        logger.error("AI menu commit failed: %s", e, exc_info=True)
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Taomlarni saqlashda xatolik: {e}",
        )


# ===== Tables =====


@router.get("/tables", response_model=list[TableOut])
async def list_tables(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Table]:
    result = await db.scalars(
        select(Table)
        .where(Table.restaurant_id == restaurant_id)
        .order_by(Table.number)
    )
    return list(result.all())


@router.post("/tables", response_model=TableOut, status_code=status.HTTP_201_CREATED)
async def create_table(
    body: TableCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Table:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    # Boshlang'ich (Starter) tarifi uchun maksimum 10 ta stol limiti
    if getattr(resto, "tariff", "starter") == "starter" or not resto.tariff:
        table_count = await db.scalar(
            select(func.count()).select_from(Table).where(Table.restaurant_id == restaurant_id)
        )
        if table_count is not None and table_count >= 10:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Boshlang'ich (Starter) tarifida eng ko'pi bilan 10 ta stol qo'shish mumkin. Cheksiz stollar va xonalar uchun Pro tarifiga o'ting.",
            )

    existing = await db.scalar(
        select(Table).where(
            Table.restaurant_id == restaurant_id, Table.number == body.number
        )
    )
    if existing:
        raise HTTPException(
            status.HTTP_409_CONFLICT, f"Bu raqamli stol allaqachon mavjud: {body.number}"
        )
    
    if body.waiter_id is not None:
        waiter = await db.scalar(
            select(Waiter).where(
                Waiter.id == body.waiter_id, Waiter.restaurant_id == restaurant_id
            )
        )
        if not waiter:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Ofitsiant topilmadi")

    table = Table(
        restaurant_id=restaurant_id,
        number=body.number,
        capacity=body.capacity,
        status=TableStatus.AVAILABLE,
        waiter_id=body.waiter_id,
    )
    db.add(table)
    await db.commit()
    await db.refresh(table)
    return table


@router.patch("/tables/{table_id}", response_model=TableOut)
async def update_table(
    table_id: UUID,
    body: TableUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Table:
    table = await db.scalar(
        select(Table).where(
            Table.id == table_id, Table.restaurant_id == restaurant_id
        )
    )
    if not table:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Stol topilmadi")

    if body.waiter_id is not None:
        waiter = await db.scalar(
            select(Waiter).where(
                Waiter.id == body.waiter_id, Waiter.restaurant_id == restaurant_id
            )
        )
        if not waiter:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Ofitsiant topilmadi")

    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(table, f, v)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Stol raqami band")
    await db.refresh(table)
    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="table_status_changed",
        payload={"table_id": str(table.id), "status": table.status.value},
    )
    return table


@router.delete("/tables/{table_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_table(
    table_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    table = await db.scalar(
        select(Table).where(
            Table.id == table_id, Table.restaurant_id == restaurant_id
        )
    )
    if not table:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Stol topilmadi")
    await db.delete(table)
    await db.commit()


# ===== Restaurant self =====


@router.get("/restaurant", response_model=RestaurantOut)
async def get_self_restaurant(
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin),
) -> Restaurant:
    if admin.role not in (AdminRole.SUPER_ADMIN, AdminRole.RESTAURANT_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Faqat restoran bosh admini bu ma'lumotlarni ko'rishi mumkin",
        )
    resto = None
    if admin.restaurant_id:
        resto = await db.scalar(select(Restaurant).where(Restaurant.id == admin.restaurant_id))
    else:
        resto = await db.scalar(
            select(Restaurant)
            .where(Restaurant.status == RestaurantStatus.ACTIVE)
            .order_by(Restaurant.created_at)
        )
    if not resto:
        resto = await db.scalar(select(Restaurant).order_by(Restaurant.created_at))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    return resto


@router.patch("/restaurant", response_model=RestaurantOut)
async def update_self_restaurant(
    body: RestaurantSelfUpdate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin),
) -> Restaurant:
    if admin.role not in (AdminRole.SUPER_ADMIN, AdminRole.RESTAURANT_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Faqat restoran bosh admini bu ma'lumotlarni o'zgartirishi mumkin",
        )
    resto = None
    if admin.restaurant_id:
        resto = await db.scalar(select(Restaurant).where(Restaurant.id == admin.restaurant_id))
    else:
        resto = await db.scalar(
            select(Restaurant)
            .where(Restaurant.status == RestaurantStatus.ACTIVE)
            .order_by(Restaurant.created_at)
        )
    if not resto:
        resto = await db.scalar(select(Restaurant).order_by(Restaurant.created_at))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    restaurant_id = resto.id

    from backend.services.bot_control import validate_bot_token, publish_bot_command, BotTokenError
    from shared.enums import BotCommand

    # Bot token o'zgarganini tekshirish
    old_bot_token = resto.bot_token
    new_bot_token = body.bot_token

    old_waiter_token = resto.waiter_bot_token
    new_waiter_token = body.waiter_bot_token

    bot_token_changed = new_bot_token is not None and new_bot_token != old_bot_token
    waiter_token_changed = new_waiter_token is not None and new_waiter_token != old_waiter_token

    # Agar tokenlar o'zgargan bo'lsa, ularni tekshiramiz
    if bot_token_changed:
        if new_bot_token.strip() == "":
            resto.bot_token = None
            resto.bot_username = None
        else:
            try:
                bot_info = await validate_bot_token(new_bot_token)
                resto.bot_token = new_bot_token
                resto.bot_username = bot_info["username"]
            except BotTokenError as e:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))

    if waiter_token_changed:
        if new_waiter_token.strip() == "":
            resto.waiter_bot_token = None
            resto.waiter_bot_username = None
        else:
            try:
                bot_info = await validate_bot_token(new_waiter_token)
                resto.waiter_bot_token = new_waiter_token
                resto.waiter_bot_username = bot_info["username"]
            except BotTokenError as e:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))

    # Qolgan maydonlarni yangilash
    exclude = {"bot_token", "waiter_bot_token"}
    for f, v in body.model_dump(exclude_unset=True, exclude=exclude).items():
        setattr(resto, f, v)

    await db.commit()
    await db.refresh(resto)

    # Redis'ga buyruqlarni yuboramiz (botlarni yangilash uchun)
    if bot_token_changed:
        if old_bot_token:
            await publish_bot_command(BotCommand.REMOVE_BOT, restaurant_id=restaurant_id)
        if resto.bot_token:
            await publish_bot_command(BotCommand.ADD_BOT, restaurant_id=restaurant_id)

    if waiter_token_changed:
        if old_waiter_token:
            await publish_bot_command(BotCommand.REMOVE_WAITER_BOT, restaurant_id=restaurant_id)
        if resto.waiter_bot_token:
            await publish_bot_command(BotCommand.ADD_WAITER_BOT, restaurant_id=restaurant_id)

    return resto


# ===== Waiters =====


@router.get("/waiters", response_model=list[WaiterOut])
async def list_waiters(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Waiter]:
    result = await db.scalars(
        select(Waiter).where(Waiter.restaurant_id == restaurant_id).order_by(Waiter.created_at.desc())
    )
    return list(result.all())


@router.delete("/waiters/{waiter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_waiter(
    waiter_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    waiter = await db.scalar(
        select(Waiter).where(
            Waiter.id == waiter_id, Waiter.restaurant_id == restaurant_id
        )
    )
    if not waiter:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ofitsiant topilmadi")
    await db.delete(waiter)
    await db.commit()


@router.get("/waiters/config", response_model=WaiterConfigOut)
async def get_waiters_config(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> dict:
    import random
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    if not resto.waiter_join_code:
        for _ in range(10):
            code = "".join(random.choices("0123456789", k=6))
            dup = await db.scalar(select(Restaurant).where(Restaurant.waiter_join_code == code))
            if not dup:
                resto.waiter_join_code = code
                await db.commit()
                break

    return {
        "bot_username": resto.waiter_bot_username or settings.waiter_bot_username,
        "restaurant_id": restaurant_id,
        "join_code": resto.waiter_join_code,
    }


@router.post("/waiters/config/regenerate", response_model=WaiterConfigOut)
async def regenerate_waiters_config_code(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> dict:
    import random
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    for _ in range(10):
        code = "".join(random.choices("0123456789", k=6))
        dup = await db.scalar(select(Restaurant).where(Restaurant.waiter_join_code == code))
        if not dup:
            resto.waiter_join_code = code
            await db.commit()
            break

    return {
        "bot_username": resto.waiter_bot_username or settings.waiter_bot_username,
        "restaurant_id": restaurant_id,
        "join_code": resto.waiter_join_code,
    }


# ===== Reservations =====


def _reservation_to_out(
    reservation: Reservation,
    table_number: int | None,
    room_name: str | None = None,
) -> ReservationOut:
    return ReservationOut(
        id=reservation.id,
        restaurant_id=reservation.restaurant_id,
        table_id=reservation.table_id,
        table_number=table_number,
        room_id=reservation.room_id,
        room_name=room_name,
        bot_user_id=reservation.bot_user_id,
        customer_telegram_id=reservation.customer_telegram_id,
        customer_name=reservation.customer_name,
        customer_phone=reservation.customer_phone,
        people_count=reservation.people_count,
        reserved_for=reservation.reserved_for,
        duration_minutes=reservation.duration_minutes,
        note=reservation.note,
        pre_order_items=reservation.pre_order_items,
        pre_order_total=reservation.pre_order_total or Decimal("0"),
        status=reservation.status,
        confirmed_at=reservation.confirmed_at,
        cancelled_at=reservation.cancelled_at,
        completed_at=reservation.completed_at,
        rejection_reason=reservation.rejection_reason,
        language=reservation.language,
        created_at=reservation.created_at,
        updated_at=reservation.updated_at,
    )


@router.get("/reservations", response_model=list[ReservationOut])
async def list_reservations(
    status_: ReservationStatus | None = Query(None, alias="status"),
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[ReservationOut]:
    q = select(Reservation).where(Reservation.restaurant_id == restaurant_id)
    if status_ is not None:
        q = q.where(Reservation.status == status_)
    if date_from is not None:
        q = q.where(Reservation.reserved_for >= date_from)
    if date_to is not None:
        q = q.where(Reservation.reserved_for <= date_to)
    q = q.order_by(Reservation.reserved_for.desc()).limit(limit).offset(offset)
    reservations = list((await db.scalars(q)).all())

    table_ids = {r.table_id for r in reservations if r.table_id is not None}
    table_map: dict[UUID, int] = {}
    if table_ids:
        result = await db.scalars(select(Table).where(Table.id.in_(table_ids)))
        table_map = {t.id: t.number for t in result}

    room_ids = {r.room_id for r in reservations if r.room_id is not None}
    room_map: dict[UUID, str] = {}
    if room_ids:
        result = await db.scalars(select(Room).where(Room.id.in_(room_ids)))
        room_map = {ro.id: ro.name for ro in result}

    return [
        _reservation_to_out(
            r,
            table_map.get(r.table_id) if r.table_id else None,
            room_map.get(r.room_id) if r.room_id else None,
        )
        for r in reservations
    ]


@router.get("/reservations/{reservation_id}", response_model=ReservationOut)
async def get_reservation(
    reservation_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationOut:
    reservation = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.restaurant_id == restaurant_id,
        )
    )
    if not reservation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Bron topilmadi")
    table_number = None
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table:
            table_number = table.number
    room_name = None
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room:
            room_name = room.name
    return _reservation_to_out(reservation, table_number, room_name)


@router.post(
    "/reservations",
    response_model=ReservationOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_reservation_admin(
    body: ReservationCreateAdmin,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationOut:
    reservation = Reservation(
        restaurant_id=restaurant_id,
        customer_telegram_id=0,
        customer_name=body.customer_name,
        customer_phone=body.customer_phone,
        people_count=body.people_count,
        reserved_for=body.reserved_for,
        duration_minutes=body.duration_minutes,
        table_id=body.table_id,
        room_id=body.room_id,
        note=body.note,
        status=ReservationStatus.PENDING,
    )
    db.add(reservation)
    await db.commit()
    await db.refresh(reservation)
    table_number = None
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table:
            table_number = table.number
    room_name = None
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room:
            room_name = room.name
    return _reservation_to_out(reservation, table_number, room_name)


@router.post(
    "/reservations/{reservation_id}/approve",
    response_model=ReservationApproveResponse,
)
async def approve_reservation_endpoint(
    reservation_id: UUID,
    body: ReservationApprove,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationApproveResponse:
    try:
        reservation, session, pin_plain = await approve_reservation(
            db,
            reservation_id=reservation_id,
            table_id=body.table_id,
            room_id=body.room_id,
            restaurant_id=restaurant_id,
            custom_pin=body.custom_pin,
        )
    except ReservationError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))
    await db.commit()
    await db.refresh(reservation)
    await db.refresh(session)
    table_number = None
    room_name = None
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table:
            table_number = table.number
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room:
            room_name = room.name
    return ReservationApproveResponse(
        reservation=_reservation_to_out(reservation, table_number, room_name),
        pin=pin_plain,
        table_session_id=session.id,
    )


@router.post("/reservations/{reservation_id}/reject", response_model=ReservationOut)
async def reject_reservation_endpoint(
    reservation_id: UUID,
    body: ReservationReject,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationOut:
    try:
        reservation = await reject_reservation(
            db,
            reservation_id=reservation_id,
            restaurant_id=restaurant_id,
            reason=body.reason,
        )
    except ReservationError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))
    await db.commit()
    await db.refresh(reservation)
    return _reservation_to_out(reservation, None)


@router.post("/reservations/{reservation_id}/complete", response_model=ReservationOut)
async def complete_reservation_endpoint(
    reservation_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationOut:
    reservation = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.restaurant_id == restaurant_id,
        )
    )
    if not reservation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Bron topilmadi")

    now = datetime.now(timezone.utc)
    reservation.status = ReservationStatus.COMPLETED
    reservation.completed_at = now

    # Free table / room
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table and table.status == TableStatus.RESERVED:
            table.status = TableStatus.AVAILABLE
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room and room.status == TableStatus.RESERVED:
            room.status = TableStatus.AVAILABLE

    # Close active session if any
    session = await db.scalar(
        select(TableSession).where(
            TableSession.reservation_id == reservation_id,
            TableSession.is_active.is_(True),
        )
    )
    if session:
        session.is_active = False
        session.ended_at = now

    await db.commit()
    await db.refresh(reservation)

    table_number = None
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table:
            table_number = table.number
    room_name = None
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room:
            room_name = room.name

    return _reservation_to_out(reservation, table_number, room_name)


@router.post("/reservations/{reservation_id}/cancel", response_model=ReservationOut)
async def cancel_reservation_endpoint(
    reservation_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReservationOut:
    reservation = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.restaurant_id == restaurant_id,
        )
    )
    if not reservation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Bron topilmadi")

    now = datetime.now(timezone.utc)
    reservation.status = ReservationStatus.CANCELLED
    reservation.cancelled_at = now

    # Free table / room
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table and table.status == TableStatus.RESERVED:
            table.status = TableStatus.AVAILABLE
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room and room.status == TableStatus.RESERVED:
            room.status = TableStatus.AVAILABLE

    # Close active session if any
    session = await db.scalar(
        select(TableSession).where(
            TableSession.reservation_id == reservation_id,
            TableSession.is_active.is_(True),
        )
    )
    if session:
        session.is_active = False
        session.ended_at = now

    await db.commit()
    await db.refresh(reservation)

    table_number = None
    if reservation.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == reservation.table_id))
        if table:
            table_number = table.number
    room_name = None
    if reservation.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == reservation.room_id))
        if room:
            room_name = room.name

    return _reservation_to_out(reservation, table_number, room_name)


# ===== Table sessions =====


def _session_to_out(session: TableSession, table_number: int | None) -> TableSessionOut:
    return TableSessionOut(
        id=session.id,
        restaurant_id=session.restaurant_id,
        table_id=session.table_id,
        table_number=table_number,
        reservation_id=session.reservation_id,
        started_at=session.started_at,
        expires_at=session.expires_at,
        ended_at=session.ended_at,
        members=session.members,
        is_active=session.is_active,
        created_at=session.created_at,
    )


@router.get("/table-sessions", response_model=list[TableSessionOut])
async def list_table_sessions(
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[TableSessionOut]:
    q = select(TableSession).where(TableSession.restaurant_id == restaurant_id)
    if active_only:
        q = q.where(TableSession.is_active.is_(True))
    q = q.order_by(TableSession.created_at.desc())
    sessions = list((await db.scalars(q)).all())
    table_ids = {s.table_id for s in sessions}
    table_map: dict[UUID, int] = {}
    if table_ids:
        result = await db.scalars(select(Table).where(Table.id.in_(table_ids)))
        table_map = {t.id: t.number for t in result}
    return [_session_to_out(s, table_map.get(s.table_id)) for s in sessions]


@router.post(
    "/table-sessions",
    response_model=TableSessionCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_table_session_endpoint(
    body: TableSessionCreateWalkIn,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> TableSessionCreateResponse:
    try:
        session, pin_plain = await create_walk_in_session(
            db,
            restaurant_id=restaurant_id,
            table_id=body.table_id,
            duration_minutes=body.duration_minutes,
        )
    except ReservationError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))
    await db.commit()
    await db.refresh(session)
    table = await db.scalar(select(Table).where(Table.id == session.table_id))
    return TableSessionCreateResponse(
        session=_session_to_out(session, table.number if table else None),
        pin=pin_plain,
    )


@router.delete("/table-sessions/{session_id}", response_model=TableSessionOut)
async def end_table_session_endpoint(
    session_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> TableSessionOut:
    try:
        session = await end_session(
            db, session_id=session_id, restaurant_id=restaurant_id
        )
    except ReservationError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(e))
    await db.commit()
    await db.refresh(session)
    table = await db.scalar(select(Table).where(Table.id == session.table_id))
    return _session_to_out(session, table.number if table else None)


# ===== Notifications =====


@router.get("/notifications", response_model=list[NotificationOut])
async def list_notifications(
    unread_only: bool = False,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Notification]:
    q = select(Notification).where(Notification.restaurant_id == restaurant_id)
    if unread_only:
        q = q.where(Notification.is_read.is_(False))
    q = q.order_by(Notification.created_at.desc()).limit(limit).offset(offset)
    return list((await db.scalars(q)).all())


@router.get("/notifications/counts", response_model=NotificationCounts)
async def notification_counts(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> NotificationCounts:
    unread = await db.scalar(
        select(func.count(Notification.id)).where(
            Notification.restaurant_id == restaurant_id,
            Notification.is_read.is_(False),
        )
    )
    total = await db.scalar(
        select(func.count(Notification.id)).where(
            Notification.restaurant_id == restaurant_id
        )
    )
    return NotificationCounts(unread=unread or 0, total=total or 0)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationOut)
@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Notification:
    notif = await db.scalar(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.restaurant_id == restaurant_id,
        )
    )
    if not notif:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification topilmadi")
    if not notif.is_read:
        notif.is_read = True
        notif.read_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(notif)
    return notif


@router.post("/notifications/mark-all-read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_notifications_read(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    now = datetime.now(timezone.utc)
    result = await db.scalars(
        select(Notification).where(
            Notification.restaurant_id == restaurant_id,
            Notification.is_read.is_(False),
        )
    )
    for n in result.all():
        n.is_read = True
        n.read_at = now
    await db.commit()


# ===== Rooms =====


@router.get("/rooms", response_model=list[RoomOut])
async def list_rooms(
    only_active: bool = False,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Room]:
    q = select(Room).where(Room.restaurant_id == restaurant_id)
    if only_active:
        q = q.where(Room.is_active.is_(True))
    q = q.order_by(Room.name)
    return list((await db.scalars(q)).all())


@router.post("/rooms", response_model=RoomOut, status_code=status.HTTP_201_CREATED)
async def create_room(
    body: RoomCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Room:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    if getattr(resto, "tariff", "starter") == "starter" or not resto.tariff:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Alohida xonalar (Rooms) va xonalarni boshqarish faqat Pro Restoran va Tarmoq tariflarida mavjud. Iltimos, Pro tarifiga o'ting.",
        )

    if body.waiter_id is not None:
        waiter = await db.scalar(
            select(Waiter).where(
                Waiter.id == body.waiter_id, Waiter.restaurant_id == restaurant_id
            )
        )
        if not waiter:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Ofitsiant topilmadi")

    room = Room(restaurant_id=restaurant_id, **body.model_dump())
    db.add(room)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Bu nomli xona allaqachon bor")
    await db.refresh(room)
    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="room_created",
        payload={"room_id": str(room.id)},
    )
    return room


@router.patch("/rooms/{room_id}", response_model=RoomOut)
async def update_room(
    room_id: UUID,
    body: RoomUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Room:
    room = await db.scalar(
        select(Room).where(Room.id == room_id, Room.restaurant_id == restaurant_id)
    )
    if not room:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Xona topilmadi")

    if body.waiter_id is not None:
        waiter = await db.scalar(
            select(Waiter).where(
                Waiter.id == body.waiter_id, Waiter.restaurant_id == restaurant_id
            )
        )
        if not waiter:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Ofitsiant topilmadi")

    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(room, f, v)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Bu nomli xona allaqachon bor")
    await db.refresh(room)
    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="room_status_changed",
        payload={"room_id": str(room.id), "status": room.status.value},
    )
    return room


@router.delete("/rooms/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_room(
    room_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    room = await db.scalar(
        select(Room).where(Room.id == room_id, Room.restaurant_id == restaurant_id)
    )
    if not room:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Xona topilmadi")
    await db.delete(room)
    await db.commit()
    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="room_deleted",
        payload={"room_id": str(room_id)},
    )


# ===== Image upload =====


@router.post("/upload/image", response_model=UploadImageResponse)
async def upload_image(
    file: UploadFile = File(...),
    _: UUID = Depends(get_admin_restaurant_id),
) -> UploadImageResponse:
    """Rasm yuklash. URL qaytaradi. Saqlash o'rni lokal /uploads/."""
    url = await save_image(file)
    return UploadImageResponse(url=url)


# ===== Restaurant gallery =====


@router.get("/gallery", response_model=list[RestaurantImageOut])
async def list_gallery(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[RestaurantImage]:
    result = await db.scalars(
        select(RestaurantImage)
        .where(RestaurantImage.restaurant_id == restaurant_id)
        .order_by(RestaurantImage.sort_order, RestaurantImage.created_at)
    )
    return list(result.all())


@router.post(
    "/gallery",
    response_model=RestaurantImageOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_gallery_image(
    body: RestaurantImageCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> RestaurantImage:
    img = RestaurantImage(restaurant_id=restaurant_id, **body.model_dump())
    db.add(img)
    await db.commit()
    await db.refresh(img)
    return img


@router.patch("/gallery/{image_id}", response_model=RestaurantImageOut)
async def update_gallery_image(
    image_id: UUID,
    body: RestaurantImageUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> RestaurantImage:
    img = await db.scalar(
        select(RestaurantImage).where(
            RestaurantImage.id == image_id,
            RestaurantImage.restaurant_id == restaurant_id,
        )
    )
    if not img:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Rasm topilmadi")
    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(img, f, v)
    await db.commit()
    await db.refresh(img)
    return img


@router.delete("/gallery/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_gallery_image(
    image_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    img = await db.scalar(
        select(RestaurantImage).where(
            RestaurantImage.id == image_id,
            RestaurantImage.restaurant_id == restaurant_id,
        )
    )
    if not img:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Rasm topilmadi")
    url = img.url
    await db.delete(img)
    await db.commit()
    # Fayl tizimidan ham o'chiramiz
    delete_image(url)


# ===== Reviews =====


@router.get("/reviews/summary", response_model=RatingSummary)
async def admin_rating_summary(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> RatingSummary:
    avg, count = await restaurant_rating_summary(db, restaurant_id=restaurant_id)
    return RatingSummary(avg=round(avg, 2), count=count)


def _review_to_admin_out(
    review: Review, menu_item_name: str | None
) -> ReviewAdminOut:
    return ReviewAdminOut(
        id=review.id,
        order_id=review.order_id,
        menu_item_id=review.menu_item_id,
        menu_item_name=menu_item_name,
        customer_name=review.customer_name,
        customer_telegram_id=review.customer_telegram_id,
        rating=review.rating,
        comment=review.comment,
        is_hidden=review.is_hidden,
        created_at=review.created_at,
    )


@router.get("/reviews", response_model=list[ReviewAdminOut])
async def list_reviews_admin(
    include_hidden: bool = True,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[ReviewAdminOut]:
    q = select(Review).where(Review.restaurant_id == restaurant_id)
    if not include_hidden:
        q = q.where(Review.is_hidden.is_(False))
    q = q.order_by(Review.created_at.desc()).limit(limit).offset(offset)
    reviews = list((await db.scalars(q)).all())

    menu_item_ids = {r.menu_item_id for r in reviews if r.menu_item_id is not None}
    name_map: dict[UUID, str] = {}
    if menu_item_ids:
        result = await db.scalars(
            select(MenuItem).where(MenuItem.id.in_(menu_item_ids))
        )
        # MenuItem'da bilingual nom — uz default
        name_map = {mi.id: mi.name_uz for mi in result}

    return [
        _review_to_admin_out(
            r, name_map.get(r.menu_item_id) if r.menu_item_id else None
        )
        for r in reviews
    ]


@router.patch("/reviews/{review_id}", response_model=ReviewAdminOut)
async def update_review_admin(
    review_id: UUID,
    body: ReviewUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> ReviewAdminOut:
    review = await db.scalar(
        select(Review).where(
            Review.id == review_id, Review.restaurant_id == restaurant_id
        )
    )
    if review is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Otziv topilmadi")

    data = body.model_dump(exclude_unset=True)
    for f, v in data.items():
        setattr(review, f, v)
    # is_hidden o'zgargan bo'lsa, taom reytingini qayta hisoblaymiz
    if "is_hidden" in data and review.menu_item_id is not None:
        await recalculate_menu_item_rating(db, menu_item_id=review.menu_item_id)
    await db.commit()
    await db.refresh(review)

    menu_item_name = None
    if review.menu_item_id is not None:
        mi = await db.scalar(
            select(MenuItem).where(MenuItem.id == review.menu_item_id)
        )
        if mi:
            menu_item_name = mi.name_uz

    return _review_to_admin_out(review, menu_item_name)


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review_admin(
    review_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    review = await db.scalar(
        select(Review).where(
            Review.id == review_id, Review.restaurant_id == restaurant_id
        )
    )
    if review is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Otziv topilmadi")
    menu_item_id = review.menu_item_id
    await db.delete(review)
    if menu_item_id is not None:
        await recalculate_menu_item_rating(db, menu_item_id=menu_item_id)
    await db.commit()


# ===== Expenses =====


@router.get("/expenses", response_model=list[ExpenseOut])
async def list_expenses(
    date_from: date | None = None,
    date_to: date | None = None,
    limit: int = Query(200, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Expense]:
    q = select(Expense).where(Expense.restaurant_id == restaurant_id)
    if date_from is not None:
        q = q.where(Expense.expense_date >= date_from)
    if date_to is not None:
        q = q.where(Expense.expense_date <= date_to)
    q = q.order_by(Expense.expense_date.desc()).limit(limit).offset(offset)
    return list((await db.scalars(q)).all())


@router.post(
    "/expenses", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED
)
async def create_expense(
    body: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Expense:
    exp = Expense(restaurant_id=restaurant_id, **body.model_dump())
    db.add(exp)
    await db.commit()
    await db.refresh(exp)
    return exp


@router.patch("/expenses/{expense_id}", response_model=ExpenseOut)
async def update_expense(
    expense_id: UUID,
    body: ExpenseUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Expense:
    exp = await db.scalar(
        select(Expense).where(
            Expense.id == expense_id, Expense.restaurant_id == restaurant_id
        )
    )
    if not exp:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Xarajat topilmadi")
    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(exp, f, v)
    await db.commit()
    await db.refresh(exp)
    return exp


@router.delete("/expenses/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_expense(
    expense_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    exp = await db.scalar(
        select(Expense).where(
            Expense.id == expense_id, Expense.restaurant_id == restaurant_id
        )
    )
    if not exp:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Xarajat topilmadi")
    await db.delete(exp)
    await db.commit()


# ===== Analytics =====


@router.get("/analytics/report", response_model=AnalyticsReport)
async def analytics_report(
    date_from: date,
    date_to: date,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> AnalyticsReport:
    if date_to < date_from:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "date_to date_from'dan oldin bo'lmasligi kerak"
        )
    if (date_to - date_from).days > 366:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Davr 1 yildan ko'p bo'lmasligi kerak"
        )
    return await build_report(
        db, restaurant_id=restaurant_id, d_from=date_from, d_to=date_to
    )


# ===== Theme (restoran ko'rinishi) =====


@router.get("/theme")
async def get_theme(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> dict:
    resto = await db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    return resto.theme_json or {}


@router.patch("/theme")
async def update_theme(
    body: RestaurantTheme,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> dict:
    resto = await db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    # exclude_unset=True — faqat yuborilgan maydonlar saqlanadi (null bo'lsa ham)
    data = body.model_dump(exclude_unset=True)
    if data:
        merged = dict(resto.theme_json or {})
        merged.update(data)
        resto.theme_json = merged
        flag_modified(resto, 'theme_json')
    await db.commit()
    return resto.theme_json or {}


@router.delete("/theme", status_code=status.HTTP_204_NO_CONTENT)
async def reset_theme(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    """Theme'ni default'ga qaytarish."""
    resto = await db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    resto.theme_json = None
    flag_modified(resto, 'theme_json')
    await db.commit()


@router.get("/templates", response_model=list[ThemeTemplate])
async def list_templates() -> list[ThemeTemplate]:
    """Tayyor dizayn shablonlarini qaytaradi."""
    import json
    from pathlib import Path

    path = Path(__file__).parent.parent / "data" / "templates.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    return [ThemeTemplate(**t) for t in raw]


# ============================================================
# Promo CRUD (Bosqich 10)
# ============================================================

@router.get("/promos", response_model=list[PromoOut])
async def list_promos(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Promo]:
    rows = await db.execute(
        select(Promo)
        .where(Promo.restaurant_id == restaurant_id)
        .order_by(Promo.created_at.desc())
    )
    return list(rows.scalars().all())


@router.post("/promos", response_model=PromoOut, status_code=status.HTTP_201_CREATED)
async def create_promo(
    body: PromoCreate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Promo:
    promo = Promo(
        restaurant_id=restaurant_id,
        code=body.code.strip().upper(),
        discount_type=body.discount_type,
        discount_value=body.discount_value,
        min_order_amount=body.min_order_amount,
        max_uses=body.max_uses,
        valid_from=body.valid_from,
        valid_until=body.valid_until,
        is_active=body.is_active,
    )
    db.add(promo)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Bu kod allaqachon mavjud")
    await db.refresh(promo)
    return promo


@router.patch("/promos/{promo_id}", response_model=PromoOut)
async def update_promo(
    promo_id: UUID,
    body: PromoUpdate,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Promo:
    promo = await db.scalar(
        select(Promo).where(
            Promo.id == promo_id, Promo.restaurant_id == restaurant_id
        )
    )
    if not promo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Promo topilmadi")
    data = body.model_dump(exclude_unset=True)
    if "code" in data and data["code"]:
        data["code"] = data["code"].strip().upper()
    for k, v in data.items():
        setattr(promo, k, v)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Bu kod allaqachon mavjud")
    await db.refresh(promo)
    return promo


@router.delete("/promos/{promo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_promo(
    promo_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> None:
    promo = await db.scalar(
        select(Promo).where(
            Promo.id == promo_id, Promo.restaurant_id == restaurant_id
        )
    )
    if not promo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Promo topilmadi")
    await db.delete(promo)
    await db.commit()


# ============================================================
# KDS (Kitchen Display) — Bosqich 10
# ============================================================

_KDS_ACTIVE_STATUSES = (
    OrderStatus.CONFIRMED,
    OrderStatus.COOKING,
    OrderStatus.READY,
)

# Oshpaz oqimi: confirmed -> cooking -> ready -> completed
_KDS_NEXT_STATUS = {
    OrderStatus.CONFIRMED: OrderStatus.COOKING,
    OrderStatus.COOKING: OrderStatus.READY,
    OrderStatus.READY: OrderStatus.COMPLETED,
}


@router.get("/kitchen/orders", response_model=list[OrderOut])
async def kitchen_orders(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[Order]:
    rows = await db.execute(
        select(Order)
        .where(
            Order.restaurant_id == restaurant_id,
            Order.status.in_(_KDS_ACTIVE_STATUSES),
        )
        .order_by(Order.created_at.asc())
    )
    return list(rows.scalars().all())


@router.post("/kitchen/orders/{order_id}/advance", response_model=OrderOut)
async def kitchen_advance(
    order_id: UUID,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> Order:
    """Buyurtmani keyingi statusga o'tkazadi (confirmed→cooking→ready→completed)."""
    order = await db.scalar(
        select(Order).where(
            Order.id == order_id, Order.restaurant_id == restaurant_id
        )
    )
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Buyurtma topilmadi")

    next_status = _KDS_NEXT_STATUS.get(order.status)
    if next_status is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Bu statusda oldinga siljitish mumkin emas: {order.status.value}",
        )

    now = datetime.now(timezone.utc)
    order.status = next_status
    if next_status == OrderStatus.COOKING and order.confirmed_at is None:
        order.confirmed_at = now
    elif next_status == OrderStatus.READY and order.ready_at is None:
        order.ready_at = now
    elif next_status == OrderStatus.COMPLETED:
        if order.completed_at is None:
            order.completed_at = now
        if order.table_id is not None:
            table = await db.scalar(select(Table).where(Table.id == order.table_id))
            if table is not None and table.status == TableStatus.OCCUPIED:
                table.status = TableStatus.AVAILABLE
        if order.room_id is not None:
            room = await db.scalar(select(Room).where(Room.id == order.room_id))
            if room is not None and room.status == TableStatus.OCCUPIED:
                room.status = TableStatus.AVAILABLE
        await award_for_order(db, order)
        try:
            from shared.services.inventory_service import deduct_inventory_for_order
            await deduct_inventory_for_order(db, order)
        except Exception as _inv_err:
            logger.warning(f"Ombordan yechishda xatolik: {_inv_err}")

    await db.commit()
    await db.refresh(order)

    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="order_status",
        payload={"order_id": str(order.id), "status": next_status.value},
    )
    if next_status in _STATUS_MESSAGES and order.customer_telegram_id is not None:
        uz, ru = _STATUS_MESSAGES[next_status]
        prep_uz = (
            f"\n⏱ Tayyorlash: ~{order.prep_minutes} daq."
            if order.prep_minutes and next_status == OrderStatus.COOKING
            else ""
        )
        prep_ru = (
            f"\n⏱ Готовится: ~{order.prep_minutes} мин."
            if order.prep_minutes and next_status == OrderStatus.COOKING
            else ""
        )
        await publish_user_notification(
            restaurant_id=restaurant_id,
            telegram_user_id=order.customer_telegram_id,
            text_uz=uz.format(n=order.order_number, prep=prep_uz),
            text_ru=ru.format(n=order.order_number, prep=prep_ru),
        )
    return order


# ===== Admin AI Chat =====
from pydantic import BaseModel

class AdminChatRequest(BaseModel):
    message: str

class AdminChatResponse(BaseModel):
    response: str
    action_executed: dict | None = None

@router.post("/ai/chat", response_model=AdminChatResponse)
async def admin_ai_chat(
    body: AdminChatRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> AdminChatResponse:
    from shared.services.ai_service import generate_response_async
    
    # 1. Restoran ma'lumotlarini olish
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
        
    # 2. Asosiy statistikalarni olish
    today_start = datetime.combine(date.today(), datetime.min.time(), timezone.utc)
    today_orders_count = await db.scalar(
        select(func.count(Order.id)).where(
            Order.restaurant_id == restaurant_id,
            Order.created_at >= today_start
        )
    )
    today_revenue = await db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0)).where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= today_start,
        )
    )
    
    # 3. Oxirgi sharhlardan namuna
    reviews_cursor = await db.execute(
        select(Review)
        .where(Review.restaurant_id == restaurant_id)
        .order_by(Review.created_at.desc())
        .limit(5)
    )
    reviews_list = reviews_cursor.scalars().all()
    reviews_text = ""
    for r in reviews_list:
        comment = r.comment or "izohsiz"
        reviews_text += f"- ⭐ {r.rating}/5: \"{comment}\"\n"
    if not reviews_text:
        reviews_text = "Sharhlar hozircha yo'q."

    # 4. Kategoriya, menyu va bron ma'lumotlarini yig'ish
    categories_list = list((await db.scalars(
        select(MenuCategory).where(MenuCategory.restaurant_id == restaurant_id)
    )).all())
    
    items_list = list((await db.scalars(
        select(MenuItem).where(MenuItem.restaurant_id == restaurant_id)
    )).all())

    reservations_list = list((await db.scalars(
        select(Reservation)
        .where(Reservation.restaurant_id == restaurant_id)
        .order_by(Reservation.reserved_for.desc())
        .limit(15)
    )).all())

    tables_list = list((await db.scalars(
        select(Table).where(Table.restaurant_id == restaurant_id)
    )).all())

    rooms_list = list((await db.scalars(
        select(Room).where(Room.restaurant_id == restaurant_id, Room.is_active.is_(True))
    )).all())

    cat_text = "\n".join([f"- {c.name_uz} (ID: {c.id})" for c in categories_list])
    items_text = "\n".join([
        f"- {it.name_uz} ({it.price:,.0f} so'm) [ID: {it.id}] - Kategoriya: "
        f"{next((c.name_uz for c in categories_list if c.id == it.category_id), 'Noma`lum')}"
        for it in items_list
    ])
    res_text = "\n".join([
        f"- {r.customer_name} ({r.people_count} kishi) - {r.reserved_for.strftime('%Y-%m-%d %H:%M')} [ID: {r.id}] - Holati: {r.status.value}"
        for r in reservations_list
    ])
    tables_text = ", ".join([f"Stol #{t.number} (ID: {t.id})" for t in tables_list])
    rooms_text = ", ".join([f"Xona: {r.name} (ID: {r.id})" for r in rooms_list])

    # Joriy vaqt (Local)
    uzb_now = datetime.now() + timedelta(hours=5)
    current_time_str = uzb_now.strftime("%Y-%m-%d %H:%M:%S")

    # 5. System prompt tuzish
    system_prompt = f"""Sen "{resto.name}" restoranining shaxsiy AI boshqaruvchi agentisan.
Senda restoranni boshqarish bo'yicha to'liq vakolatlar bor.
Restoran egasi (admin) senga turli buyruqlar beradi (masalan: taom qo'shish, bronlarni boshqarish yoki sahifa dizaynini o'zgartirish).

Joriy vaqt: {current_time_str}

Kategoriyalar ro'yxati:
{cat_text or "Kategoriyalar yo'q"}

Mavjud taomlar (Menyu):
{items_text or "Taomlar yo'q"}

Oxirgi bronlar (Reservations):
{res_text or "Bronlar yo'q"}

Mavjud stollar:
{tables_text or "Stollar yo'q"}

Mavjud xonalar:
{rooms_text or "Xonalar yo'q"}

Joriy dizayn sozlamalari (Theme JSON):
{json.dumps(resto.theme_json or {}, indent=2)}

Qoidalar va Boshqaruv vositalari (Actions):
Agar foydalanuvchi restoranda biror amalni bajarishni so'rasa, javobing oxirida maxsus XML action_call blokini chiqazishing shart.
Action_call formati (Faqat bitta action yozish mumkin):

1. Menyuga taom qo'shish:
<action_call>
{{
  "action": "add_menu_item",
  "name_uz": "Taom nomi UZ",
  "name_ru": "Taom nomi RU",
  "description_uz": "Tavsifi UZ",
  "description_ru": "Tavsifi RU",
  "price": 30000,
  "category_name": "Kategoriya nomi (agar kategoriya bo'lsa o'shanga qo'shadi, yo'q bo'lsa yangi kategoriya ochadi)",
  "prep_minutes": 15
}}
</action_call>

2. Taomni o'chirish:
<action_call>
{{
  "action": "delete_menu_item",
  "menu_item_id": "Taomning UUID id-si"
}}
</action_call>

3. Bron holatini o'zgartirish (Tasdiqlash/Rad etish/Yakunlash):
<action_call>
{{
  "action": "update_reservation_status",
  "reservation_id": "Bronning UUID id-si",
  "status": "confirmed" yoki "cancelled" yoki "completed",
  "reason": "Rad etish sababi (faqat cancelled bo'lsa)",
  "table_id": "Stol UUID id-si (tasdiqlayotganda stol biriktirish ixtiyoriy)",
  "room_id": "Xona UUID id-si (tasdiqlayotganda xona biriktirish ixtiyoriy)"
}}
</action_call>

4. Restoran sahifasi dizaynini (Theme) yangilash:
Foydalanuvchi yorqinroq ranglar, gradientlar, dumaloq burchaklar va h.k. so'rasa, yangi dizaynni hisoblab chiqib, quyidagicha yozing:
<action_call>
{{
  "action": "update_theme",
  "theme_data": {{
    "primary_color": "#HEX",
    "accent_color": "#HEX",
    "gradient_from": "#HEX",
    "gradient_to": "#HEX",
    "gradient_angle": 135,
    "background_type": "solid" yoki "gradient" yoki "mesh",
    "background_color": "#HEX",
    "header_style": "classic" yoki "modern" yoki "minimal",
    "hero_style": "full" yoki "minimal" yoki "split",
    "category_style": "tab" yoki "scroll" yoki "sidebar",
    "card_style": "expanded" yoki "compact" yoki "glass",
    "cart_style": "bottom_bar" yoki "side_panel" yoki "floating",
    "font_family": "Inter" yoki "Roboto" yoki "Outfit" yoki "Montserrat" yoki "Playfair Display",
    "border_radius": "none" yoki "sm" yoki "md" yoki "lg" yoki "xl" yoki "full",
    "card_shadow": "none" yoki "sm" yoki "md" yoki "lg" yoki "xl"
  }}
}}
</action_call>

Javobingda:
- Avval foydalanuvchiga nima qilganingni chiroyli va do'stona tushuntir.
- Keyin action_call blokini qo'sh.
- Bajarilgan ish bo'yicha hisobot ber.
"""

    # 6. AI javobini olish
    admin_user_id = restaurant_id.int & 0xFFFFFFFFFFFFFFFF
    
    ai_text = await generate_response_async(
        user_id=admin_user_id,
        user_message=body.message,
        system_prompt=system_prompt
    )
    
    if not ai_text:
        ai_text = "Kechirasiz, hozirgi vaqtda maslahat bera olmayman. Iltimos, keyinroq qayta urinib ko'ring."
        
    action_executed = None
    if ai_text:
        import re
        import json
        from uuid import UUID
        from decimal import Decimal
        from sqlalchemy.orm.attributes import flag_modified


        action_match = re.search(r"<action_call>(.*?)</action_call>", ai_text, re.DOTALL)
        if action_match:
            action_data_str = action_match.group(1).strip()
            ai_text = ai_text.replace(action_match.group(0), "").strip()

            try:
                action_data = json.loads(action_data_str)
                action_name = action_data.get("action")

                if action_name == "add_menu_item":
                    cat_name = action_data.get("category_name", "Boshqa").strip()
                    cat = await db.scalar(
                        select(MenuCategory).where(
                            MenuCategory.restaurant_id == restaurant_id,
                            func.lower(MenuCategory.name_uz) == cat_name.lower()
                        )
                    )
                    if not cat:
                        cat = MenuCategory(
                            restaurant_id=restaurant_id,
                            name_uz=cat_name,
                            name_ru=cat_name,
                            sort_order=0,
                            is_active=True
                        )
                        db.add(cat)
                        await db.flush()
                        await db.refresh(cat)

                    new_item = MenuItem(
                        restaurant_id=restaurant_id,
                        category_id=cat.id,
                        name_uz=action_data.get("name_uz"),
                        name_ru=action_data.get("name_ru") or action_data.get("name_uz"),
                        description_uz=action_data.get("description_uz"),
                        description_ru=action_data.get("description_ru") or action_data.get("description_uz"),
                        price=Decimal(str(action_data.get("price", 0))),
                        prep_minutes=action_data.get("prep_minutes"),
                        is_available=True,
                        sort_order=0
                    )
                    db.add(new_item)
                    await db.commit()
                    action_executed = {
                        "action": "add_menu_item",
                        "payload": action_data,
                        "result": "success"
                    }

                elif action_name == "delete_menu_item":
                    item_id_str = action_data.get("menu_item_id")
                    item = await db.scalar(
                        select(MenuItem).where(
                            MenuItem.id == UUID(item_id_str),
                            MenuItem.restaurant_id == restaurant_id
                        )
                    )
                    if item:
                        await db.delete(item)
                        await db.commit()
                        action_executed = {
                            "action": "delete_menu_item",
                            "payload": action_data,
                            "result": "success"
                        }

                elif action_name == "update_reservation_status":
                    res_id_str = action_data.get("reservation_id")
                    res_id = UUID(res_id_str)
                    status_val = action_data.get("status")

                    if status_val == "confirmed":
                        t_id = action_data.get("table_id")
                        r_id = action_data.get("room_id")
                        table_id = UUID(t_id) if t_id else None
                        room_id = UUID(r_id) if r_id else None

                        if not table_id and not room_id:
                            first_table = await db.scalar(
                                select(Table).where(
                                    Table.restaurant_id == restaurant_id,
                                    Table.status == TableStatus.AVAILABLE
                                ).limit(1)
                            )
                            if first_table:
                                table_id = first_table.id

                        await approve_reservation(
                            db,
                            reservation_id=res_id,
                            restaurant_id=restaurant_id,
                            table_id=table_id,
                            room_id=room_id
                        )
                        await db.commit()
                        action_executed = {
                            "action": "update_reservation_status",
                            "payload": action_data,
                            "result": "success"
                        }
                    elif status_val == "cancelled":
                        reason = action_data.get("reason", "AI Agent: Bekor qilindi")
                        await reject_reservation(
                            db,
                            reservation_id=res_id,
                            restaurant_id=restaurant_id,
                            reason=reason
                        )
                        await db.commit()
                        action_executed = {
                            "action": "update_reservation_status",
                            "payload": action_data,
                            "result": "success"
                        }
                    elif status_val == "completed":
                        resv = await db.scalar(
                            select(Reservation).where(
                                Reservation.id == res_id,
                                Reservation.restaurant_id == restaurant_id
                            )
                        )
                        if resv:
                            resv.status = ReservationStatus.COMPLETED
                            resv.completed_at = datetime.utcnow()
                            await db.commit()
                            action_executed = {
                                "action": "update_reservation_status",
                                "payload": action_data,
                                "result": "success"
                            }

                elif action_name == "update_theme":
                    theme_data = action_data.get("theme_data", {})
                    merged = dict(resto.theme_json or {})
                    merged.update(theme_data)
                    resto.theme_json = merged
                    flag_modified(resto, 'theme_json')
                    await db.commit()
                    action_executed = {
                        "action": "update_theme",
                        "payload": action_data,
                        "result": "success"
                    }

            except Exception as e:
                logger.error("Admin Agent action execution failed: %s", e)
                await db.rollback()
                action_executed = {
                    "action": action_data.get("action") if 'action_data' in locals() else "unknown",
                    "payload": action_data if 'action_data' in locals() else {},
                    "result": f"failed: {str(e)}"
                }

    return AdminChatResponse(response=ai_text, action_executed=action_executed)

