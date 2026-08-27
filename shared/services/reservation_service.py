"""Reservation lifecycle service.

Bot -> create_reservation (status=pending)
Admin -> approve_reservation (PIN generate, table_session, IPC to bot)
Admin -> reject_reservation (IPC to bot)
Bot -> verify_table_pin (active session topish + member qo'shish)
"""
import json
from decimal import Decimal
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from shared.enums import Language, NotificationType, ReservationStatus, TableStatus
from shared.models.reservation import Reservation
from shared.models.restaurant import Restaurant
from shared.models.room import Room
from shared.models.table import Table
from shared.models.table_session import TableSession
from shared.services.notification_service import (
    create_notification,
    publish_ws_event,
)
from shared.services.pin_service import generate_pin, hash_pin, verify_pin
from shared.services.redis_client import get_redis


# Bot ga jo'natiladigan IPC kanal — bot_runner shu yerni eshitadi
RESERVATION_RESPONSES_CHANNEL = "reservation_responses"

# PIN xavfsizligi
MAX_PIN_ATTEMPTS = 3
PIN_LOCKOUT_MINUTES = 5


class ReservationError(Exception):
    pass


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


# ===== Create (bot tomonidan chaqiriladi) =====


async def create_reservation_from_bot(
    db: AsyncSession,
    *,
    restaurant: Restaurant,
    bot_user_id: UUID | None,
    customer_telegram_id: int,
    customer_name: str,
    customer_phone: str,
    people_count: int,
    reserved_for: datetime,
    duration_minutes: int = 120,
    note: str | None = None,
    language: Language = Language.UZ,
    pre_order_items: list[dict] | None = None,
    pre_order_total: Decimal = Decimal("0"),
) -> Reservation:
    """Bot orqali kelgan bron so'rovi. Validatsiya: kamida advance_min_hours oldin."""
    now = _now_utc()
    min_advance = timedelta(hours=restaurant.reservation_advance_min_hours)
    if reserved_for - now < min_advance:
        raise ReservationError(
            f"Bron kamida {restaurant.reservation_advance_min_hours} soat oldin bo'lishi kerak"
        )

    reservation = Reservation(
        restaurant_id=restaurant.id,
        bot_user_id=bot_user_id,
        customer_telegram_id=customer_telegram_id,
        customer_name=customer_name,
        customer_phone=customer_phone,
        people_count=people_count,
        reserved_for=reserved_for,
        duration_minutes=duration_minutes,
        note=note,
        pre_order_items=pre_order_items,
        pre_order_total=pre_order_total,
        status=ReservationStatus.PENDING,
        language=language,
    )
    db.add(reservation)
    await db.flush()
    await db.refresh(reservation)

    pre_order_txt = f" 🍽 Oldindan buyurtma: {len(pre_order_items)} ta taom" if pre_order_items else ""

    # Admin'ga notification + WS push
    await create_notification(
        db,
        restaurant_id=restaurant.id,
        type_=NotificationType.RESERVATION_REQUEST,
        title=f"Yangi bron so'rovi: {customer_name}",
        body=(
            f"{people_count} kishi, {reserved_for.strftime('%Y-%m-%d %H:%M')}, "
            f"Tel: {customer_phone}{pre_order_txt}"
        ),
        related_reservation_id=reservation.id,
    )
    await publish_ws_event(
        restaurant_id=restaurant.id,
        event_type="reservation_created",
        payload={"reservation_id": str(reservation.id)},
    )
    return reservation


# ===== Approve =====


async def approve_reservation(
    db: AsyncSession,
    *,
    reservation_id: UUID,
    restaurant_id: UUID,
    table_id: UUID | None = None,
    room_id: UUID | None = None,
    custom_pin: str | None = None,
) -> tuple[Reservation, TableSession, str]:
    """Bronni tasdiqlaydi. table_id yoki room_id — kamida bittasi kerak.

    Returns: (reservation, session, plain_pin)
    """
    if table_id is None and room_id is None:
        raise ReservationError("table_id yoki room_id kerak")

    reservation = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.restaurant_id == restaurant_id,
        )
    )
    if reservation is None:
        raise ReservationError("Bron topilmadi")
    if reservation.status != ReservationStatus.PENDING:
        raise ReservationError(f"Bron allaqachon {reservation.status.value} holatida")

    table: Table | None = None
    room: Room | None = None
    place_label: str = ""
    if room_id is not None:
        room = await db.scalar(
            select(Room).where(Room.id == room_id, Room.restaurant_id == restaurant_id)
        )
        if room is None:
            raise ReservationError("Xona topilmadi")
        place_label = room.name
    else:
        table = await db.scalar(
            select(Table).where(Table.id == table_id, Table.restaurant_id == restaurant_id)
        )
        if table is None:
            raise ReservationError("Stol topilmadi")
        place_label = f"#{table.number}"

    pin_plain = custom_pin or generate_pin()
    pin_hashed = hash_pin(pin_plain)

    started_at = reservation.reserved_for - timedelta(minutes=30)
    expires_at = reservation.reserved_for + timedelta(minutes=reservation.duration_minutes + 30)

    session = TableSession(
        restaurant_id=restaurant_id,
        table_id=table_id,
        room_id=room_id,
        reservation_id=reservation_id,
        pin_hash=pin_hashed,
        started_at=started_at,
        expires_at=expires_at,
        members=[],
        is_active=True,
    )
    db.add(session)

    reservation.status = ReservationStatus.CONFIRMED
    reservation.confirmed_at = _now_utc()
    reservation.table_id = table_id
    reservation.room_id = room_id
    reservation.pin_hash = pin_hashed

    if table is not None:
        table.status = TableStatus.RESERVED
    if room is not None:
        room.status = TableStatus.RESERVED

    await db.flush()
    await db.refresh(reservation)
    await db.refresh(session)

    await _publish_reservation_response(
        action="approved",
        restaurant_id=restaurant_id,
        telegram_id=reservation.customer_telegram_id,
        language=reservation.language.value,
        reservation_id=str(reservation_id),
        place_label=place_label,
        pin=pin_plain,
        reserved_for=reservation.reserved_for.isoformat(),
    )

    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="reservation_updated",
        payload={
            "reservation_id": str(reservation_id),
            "status": ReservationStatus.CONFIRMED.value,
            "table_id": str(table_id) if table_id else None,
            "room_id": str(room_id) if room_id else None,
        },
    )
    if table is not None:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="table_status_changed",
            payload={"table_id": str(table_id), "status": TableStatus.RESERVED.value},
        )
    if room is not None:
        await publish_ws_event(
            restaurant_id=restaurant_id,
            event_type="room_status_changed",
            payload={"room_id": str(room_id), "status": TableStatus.RESERVED.value},
        )

    return reservation, session, pin_plain


# ===== Reject =====


async def reject_reservation(
    db: AsyncSession,
    *,
    reservation_id: UUID,
    restaurant_id: UUID,
    reason: str,
) -> Reservation:
    reservation = await db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.restaurant_id == restaurant_id,
        )
    )
    if reservation is None:
        raise ReservationError("Bron topilmadi")
    if reservation.status != ReservationStatus.PENDING:
        raise ReservationError(f"Bron allaqachon {reservation.status.value} holatida")

    reservation.status = ReservationStatus.CANCELLED
    reservation.cancelled_at = _now_utc()
    reservation.rejection_reason = reason

    await db.flush()
    await db.refresh(reservation)

    await _publish_reservation_response(
        action="rejected",
        restaurant_id=restaurant_id,
        telegram_id=reservation.customer_telegram_id,
        language=reservation.language.value,
        reservation_id=str(reservation_id),
        reason=reason,
    )
    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="reservation_updated",
        payload={
            "reservation_id": str(reservation_id),
            "status": ReservationStatus.CANCELLED.value,
        },
    )
    return reservation


# ===== Walk-in PIN =====


async def create_walk_in_session(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    table_id: UUID,
    duration_minutes: int = 120,
) -> tuple[TableSession, str]:
    table = await db.scalar(
        select(Table).where(Table.id == table_id, Table.restaurant_id == restaurant_id)
    )
    if table is None:
        raise ReservationError("Stol topilmadi")

    existing = await db.scalar(
        select(TableSession).where(
            TableSession.table_id == table_id,
            TableSession.is_active.is_(True),
        )
    )
    if existing is not None:
        existing.is_active = False
        existing.ended_at = _now_utc()

    pin_plain = generate_pin()
    pin_hashed = hash_pin(pin_plain)
    now = _now_utc()

    session = TableSession(
        restaurant_id=restaurant_id,
        table_id=table_id,
        reservation_id=None,
        pin_hash=pin_hashed,
        started_at=now,
        expires_at=now + timedelta(minutes=duration_minutes),
        members=[],
        is_active=True,
    )
    db.add(session)
    table.status = TableStatus.OCCUPIED

    await db.flush()
    await db.refresh(session)

    await publish_ws_event(
        restaurant_id=restaurant_id,
        event_type="table_status_changed",
        payload={"table_id": str(table_id), "status": TableStatus.OCCUPIED.value},
    )
    return session, pin_plain


# ===== PIN verify =====


async def verify_table_pin(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    table_id: UUID,
    pin: str,
    telegram_id: int,
    user_first_name: str | None = None,
) -> TableSession | None:
    now = _now_utc()
    session = await db.scalar(
        select(TableSession).where(
            TableSession.table_id == table_id,
            TableSession.restaurant_id == restaurant_id,
            TableSession.is_active.is_(True),
            TableSession.expires_at > now,
        )
    )
    if session is None:
        return None

    reservation: Reservation | None = None
    if session.reservation_id is not None:
        reservation = await db.scalar(
            select(Reservation).where(Reservation.id == session.reservation_id)
        )
        if reservation and reservation.pin_locked_until and reservation.pin_locked_until > now:
            return None

    if not verify_pin(pin, session.pin_hash):
        if reservation is not None:
            reservation.pin_attempts += 1
            if reservation.pin_attempts >= MAX_PIN_ATTEMPTS:
                reservation.pin_locked_until = now + timedelta(minutes=PIN_LOCKOUT_MINUTES)
                reservation.pin_attempts = 0
            await db.flush()
        return None

    members: list[dict] = list(session.members or [])
    if not any(m.get("telegram_id") == telegram_id for m in members):
        members.append(
            {
                "telegram_id": telegram_id,
                "name": user_first_name or "",
                "joined_at": now.isoformat(),
            }
        )
        session.members = members
        flag_modified(session, 'members')

    if reservation is not None:
        reservation.pin_attempts = 0
        reservation.pin_locked_until = None

    await db.flush()
    await db.refresh(session)
    return session


async def verify_room_pin(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    pin: str,
    telegram_id: int,
    user_first_name: str | None = None,
) -> TableSession | None:
    """Mijoz kelib biror xonaga tegishli PIN'ni kiritadi.

    Aktiv barcha sessiyalar orasidan PIN mosini topadi (DB scanning kichik —
    bir vaqtda ko'pi bilan ~10 ta aktiv session bo'ladi).
    """
    now = _now_utc()
    rows = await db.scalars(
        select(TableSession).where(
            TableSession.restaurant_id == restaurant_id,
            TableSession.is_active.is_(True),
            TableSession.expires_at > now,
        )
    )
    sessions = list(rows.all())

    matched: TableSession | None = None
    matched_res: Reservation | None = None
    for session in sessions:
        reservation: Reservation | None = None
        if session.reservation_id is not None:
            reservation = await db.scalar(
                select(Reservation).where(Reservation.id == session.reservation_id)
            )
            if reservation and reservation.pin_locked_until and reservation.pin_locked_until > now:
                continue
        if verify_pin(pin, session.pin_hash):
            matched = session
            matched_res = reservation
            break

    if matched is None:
        return None

    members: list[dict] = list(matched.members or [])
    if not any(m.get("telegram_id") == telegram_id for m in members):
        members.append(
            {
                "telegram_id": telegram_id,
                "name": user_first_name or "",
                "joined_at": now.isoformat(),
            }
        )
        matched.members = members
        flag_modified(matched, 'members')

    if matched_res is not None:
        matched_res.pin_attempts = 0
        matched_res.pin_locked_until = None

    await db.flush()
    await db.refresh(matched)
    return matched


# ===== End session =====


async def end_session(
    db: AsyncSession,
    *,
    session_id: UUID,
    restaurant_id: UUID,
) -> TableSession:
    session = await db.scalar(
        select(TableSession).where(
            TableSession.id == session_id,
            TableSession.restaurant_id == restaurant_id,
        )
    )
    if session is None:
        raise ReservationError("Sessiya topilmadi")
    session.is_active = False
    session.ended_at = _now_utc()

    if session.table_id is not None:
        table = await db.scalar(select(Table).where(Table.id == session.table_id))
        if table:
            table.status = TableStatus.DIRTY
            await publish_ws_event(
                restaurant_id=restaurant_id,
                event_type="table_status_changed",
                payload={"table_id": str(table.id), "status": TableStatus.DIRTY.value},
            )

    if session.room_id is not None:
        room = await db.scalar(select(Room).where(Room.id == session.room_id))
        if room:
            room.status = TableStatus.DIRTY
            await publish_ws_event(
                restaurant_id=restaurant_id,
                event_type="room_status_changed",
                payload={"room_id": str(room.id), "status": TableStatus.DIRTY.value},
            )

    await db.flush()
    await db.refresh(session)
    return session


# ===== IPC publish helper =====


async def _publish_reservation_response(
    *,
    action: str,
    restaurant_id: UUID,
    telegram_id: int,
    language: str,
    reservation_id: str,
    **extra,
) -> None:
    payload = {
        "action": action,
        "restaurant_id": str(restaurant_id),
        "telegram_id": telegram_id,
        "language": language,
        "reservation_id": reservation_id,
        **extra,
    }
    r = get_redis()
    await r.publish(RESERVATION_RESPONSES_CHANNEL, json.dumps(payload, default=str))
