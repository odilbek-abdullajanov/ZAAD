import asyncio
import logging
from datetime import datetime, date, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select, func, and_
from shared.db import SessionLocal
from shared.enums import OrderStatus, ReservationStatus, RestaurantStatus
from shared.models import Restaurant, Order, Reservation, Room, Table
from bot_runner.runner import MultiBotRunner

logger = logging.getLogger("bot_runner.scheduler")

# Check intervals (every 60 seconds)
SCHEDULER_INTERVAL_SEC = 60


async def generate_and_send_daily_report(resto: Restaurant, bot_inst) -> None:
    if not resto.owner_telegram_id:
        return

    today_start = datetime.combine(date.today(), datetime.min.time(), timezone.utc)
    today_end = datetime.combine(date.today(), datetime.max.time(), timezone.utc)

    async with SessionLocal() as db:
        # Completed orders & revenue
        orders_q = select(
            func.count(Order.id),
            func.coalesce(func.sum(Order.total_amount), 0),
        ).where(
            Order.restaurant_id == resto.id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= today_start,
        )
        res = await db.execute(orders_q)
        order_count, revenue = res.one()

        # Reservations
        resv_count = (
            await db.scalar(
                select(func.count(Reservation.id)).where(
                    Reservation.restaurant_id == resto.id,
                    Reservation.reserved_for >= today_start,
                    Reservation.reserved_for <= today_end,
                )
            )
            or 0
        )

    avg_check = (revenue / order_count) if order_count > 0 else Decimal("0")

    msg = (
        f"📊 <b>KUNLIK HISOBOT: {resto.name}</b>\n"
        f"📅 Sana: <b>{date.today().strftime('%d.%m.%Y')}</b>\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"💰 <b>Kunlik jami tushum:</b> {revenue:,.0f} so'm\n"
        f"🧾 <b>Yopilgan cheklar:</b> {order_count} ta\n"
        f"📈 <b>O'rtacha chek:</b> {avg_check:,.0f} so'm\n"
        f"📅 <b>Kunlik bronlar:</b> {resv_count} ta\n"
        f"━━━━━━━━━━━━━━━━━━━━\n"
        f"✨ <i>ZAAD avtomatik boshqaruv tizimi</i>"
    )

    try:
        await bot_inst.bot.send_message(
            chat_id=resto.owner_telegram_id,
            text=msg,
            parse_mode="HTML",
        )
        logger.info("Kunlik hisobot yuborildi: resto=%s owner=%s", resto.name, resto.owner_telegram_id)
    except Exception as e:
        logger.warning("Kunlik hisobot yuborishda xatolik resto=%s: %s", resto.id, e)


async def check_and_send_reservation_reminders(runner: MultiBotRunner) -> None:
    """Mijoz tanlagan vaqt bo'yicha (masalan 1 soat oldin) eslatma yuboradi."""
    now = datetime.now(timezone.utc)
    # Range: next 15 mins to next 24 hours
    range_end = now + timedelta(hours=24)

    async with SessionLocal() as db:
        q = (
            select(Reservation, Restaurant)
            .join(Restaurant, Restaurant.id == Reservation.restaurant_id)
            .where(
                Reservation.status.in_([ReservationStatus.PENDING, ReservationStatus.CONFIRMED]),
                Reservation.reserved_for >= now,
                Reservation.reserved_for <= range_end,
                Reservation.customer_telegram_id > 0,
            )
        )
        rows = (await db.execute(q)).all()

        for resv, resto in rows:
            bot_inst = runner.get_bot(resto.id)
            if not bot_inst:
                continue

            reminder_min = getattr(resv, "reminder_minutes_before", 60) or 60
            expected_reminder_time = resv.reserved_for - timedelta(minutes=reminder_min)

            # Agar joriy vaqt eslatma vaqtiga yetib kelgan bo'lsa (+- 2 daqiqa oraliq)
            diff_sec = abs((now - expected_reminder_time).total_seconds())
            if diff_sec <= 90:  # within 1.5 minutes
                place_str = "Stol"
                if resv.room_id:
                    room = await db.scalar(select(Room).where(Room.id == resv.room_id))
                    place_str = f"VIP Xona: {room.name}" if room else "VIP Xona"
                elif resv.table_id:
                    table = await db.scalar(select(Table).where(Table.id == resv.table_id))
                    place_str = f"Stol #{table.number}" if table else "Stol"

                dish_info = ""
                if resv.pre_order_items:
                    dish_info = f"\n🍲 <i>Tanlangan taomlar: {len(resv.pre_order_items)} ta (Kelishingizga tayyorlab qo'yiladi)</i>"

                reminder_msg = (
                    f"⏰ <b>ESLATMA: Bron vaqtingiz yaqinlashmoqda!</b>\n\n"
                    f"Hurmatli <b>{resv.customer_name}</b>, sizning <b>{resto.name}</b> restoranidagi broningizga <b>{reminder_min} daqiqa</b> qoldi.\n\n"
                    f"📍 Joy: <b>{place_str}</b>\n"
                    f"👥 Mehmonlar: <b>{resv.people_count} kishi</b>\n"
                    f"🕒 Vaqt: <b>{resv.reserved_for.strftime('%H:%M')}</b>"
                    f"{dish_info}\n"
                    f"📞 Aloqa: {resto.phone or '+998 90 123 45 67'}\n\n"
                    f"Sizni kutamiz! 😊"
                )

                try:
                    await bot_inst.bot.send_message(
                        chat_id=resv.customer_telegram_id,
                        text=reminder_msg,
                        parse_mode="HTML",
                    )
                    logger.info(
                        "Mijozga eslatma yuborildi: resv=%s telegram_id=%s",
                        resv.id,
                        resv.customer_telegram_id,
                    )
                except Exception as e:
                    logger.debug("Mijozga eslatma yuborilmadi resv=%s: %s", resv.id, e)


async def scheduler_loop(runner: MultiBotRunner) -> None:
    """Avtomatik hisobotlar va eslatmalar tsikli."""
    last_daily_report_date = None

    while True:
        try:
            await asyncio.sleep(SCHEDULER_INTERVAL_SEC)
            now_local = datetime.now()  # server local time

            # 1. Hisobotlar (Har kuni soat 23:00 da)
            if now_local.hour == 23 and now_local.minute >= 0 and last_daily_report_date != now_local.date():
                async with SessionLocal() as db:
                    restos = list(
                        (
                            await db.scalars(
                                select(Restaurant).where(
                                    Restaurant.status == RestaurantStatus.ACTIVE,
                                    Restaurant.owner_telegram_id.isnot(None),
                                )
                            )
                        ).all()
                    )

                is_end_of_week = now_local.weekday() == 6  # Yakshanba
                is_end_of_month = (now_local + timedelta(days=1)).day == 1  # Oyning oxirgi kuni
                is_end_of_year = now_local.month == 12 and now_local.day == 31  # Yilning oxirgi kuni

                for resto in restos:
                    bot_inst = runner.get_bot(resto.id)
                    if bot_inst:
                        # Kunlik hisobot
                        await generate_and_send_daily_report(resto, bot_inst)
                        
                        # Bu yerda kelajakda haftalik/oylik/yillik hisobotlarni alohida 
                        # funksiyalar orqali yuborish mumkin:
                        # if is_end_of_week: await generate_and_send_weekly_report(resto, bot_inst)
                        # if is_end_of_month: await generate_and_send_monthly_report(resto, bot_inst)
                        # if is_end_of_year: await generate_and_send_yearly_report(resto, bot_inst)

                last_daily_report_date = now_local.date()

            # 2. Mijozlar bron eslatmalari
            await check_and_send_reservation_reminders(runner)

        except asyncio.CancelledError:
            raise
        except Exception as e:
            logger.warning("Scheduler tsiklida xatolik: %s", e)
