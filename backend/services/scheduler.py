"""Background scheduler: bron eslatmalari, sessiya expire'lari, dirty stol tozalash.

3 ta job:
1. reservation_reminder — 30 daq qolganda mijozga Telegram orqali eslatma
2. session_expire — expired session'larni yopadi va stolni DIRTY qiladi
3. cleanup_old_notifications — 30 kunlik o'qilgan notification'larni o'chiradi
"""
import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from uuid import UUID

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select

from shared.db import SessionLocal
from shared.enums import ReservationStatus, TableStatus
from shared.models.notification import Notification
from shared.models.reservation import Reservation
from shared.models.table import Table
from shared.models.table_session import TableSession
from shared.services.notification_service import publish_ws_event
from shared.services.redis_client import get_redis

logger = logging.getLogger(__name__)

RESERVATION_RESPONSES_CHANNEL = "reservation_responses"

_scheduler: AsyncIOScheduler | None = None


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def reservation_reminder_job() -> None:
    """Bron vaqtigacha 30 daq qolgan PENDING/CONFIRMED bronlarga eslatma."""
    now = _now()
    window_start = now + timedelta(minutes=25)
    window_end = now + timedelta(minutes=35)
    async with SessionLocal() as db:
        rows = await db.scalars(
            select(Reservation).where(
                Reservation.status == ReservationStatus.CONFIRMED,
                Reservation.reserved_for >= window_start,
                Reservation.reserved_for < window_end,
            )
        )
        reservations = list(rows.all())
        if not reservations:
            return
        logger.info("reservation_reminder: %d reservations", len(reservations))
        r = get_redis()
        for res in reservations:
            payload = {
                "action": "reminder",
                "restaurant_id": str(res.restaurant_id),
                "telegram_id": res.customer_telegram_id,
                "language": res.language.value,
                "reservation_id": str(res.id),
                "reserved_for": res.reserved_for.isoformat(),
            }
            await r.publish(RESERVATION_RESPONSES_CHANNEL, json.dumps(payload, default=str))


async def session_expire_job() -> None:
    """expires_at < now bo'lgan aktiv sessiyalarni yopadi, stol DIRTY."""
    now = _now()
    async with SessionLocal() as db:
        rows = await db.scalars(
            select(TableSession).where(
                TableSession.is_active.is_(True),
                TableSession.expires_at < now,
            )
        )
        sessions = list(rows.all())
        if not sessions:
            return
        logger.info("session_expire: closing %d sessions", len(sessions))
        for session in sessions:
            session.is_active = False
            session.ended_at = now
            table = await db.scalar(select(Table).where(Table.id == session.table_id))
            if table and table.status in (TableStatus.OCCUPIED, TableStatus.RESERVED):
                table.status = TableStatus.DIRTY
                await publish_ws_event(
                    restaurant_id=session.restaurant_id,
                    event_type="table_status_changed",
                    payload={
                        "table_id": str(table.id),
                        "status": TableStatus.DIRTY.value,
                    },
                )
            if session.reservation_id is not None:
                res = await db.scalar(
                    select(Reservation).where(Reservation.id == session.reservation_id)
                )
                if res and res.status == ReservationStatus.CONFIRMED:
                    res.status = ReservationStatus.COMPLETED
                    res.completed_at = now
        await db.commit()


async def cleanup_notifications_job() -> None:
    """30 kundan eski o'qilgan notification'larni o'chiradi."""
    cutoff = _now() - timedelta(days=30)
    async with SessionLocal() as db:
        rows = await db.scalars(
            select(Notification).where(
                Notification.is_read.is_(True),
                Notification.created_at < cutoff,
            )
        )
        notifs = list(rows.all())
        if not notifs:
            return
        logger.info("cleanup_notifications: deleting %d notifications", len(notifs))
        for n in notifs:
            await db.delete(n)
        await db.commit()


def start_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        return
    sched = AsyncIOScheduler(timezone="UTC")
    sched.add_job(
        reservation_reminder_job,
        "interval",
        minutes=5,
        next_run_time=_now() + timedelta(seconds=20),
        id="reservation_reminder",
        coalesce=True,
        max_instances=1,
    )
    sched.add_job(
        session_expire_job,
        "interval",
        minutes=2,
        next_run_time=_now() + timedelta(seconds=30),
        id="session_expire",
        coalesce=True,
        max_instances=1,
    )
    sched.add_job(
        cleanup_notifications_job,
        "cron",
        hour=3,
        minute=15,
        id="cleanup_notifications",
        coalesce=True,
        max_instances=1,
    )
    sched.start()
    _scheduler = sched
    logger.info("APScheduler started with 3 jobs")


async def stop_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("APScheduler stopped")
        await asyncio.sleep(0)
