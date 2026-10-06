import asyncio
import json
import logging
from uuid import UUID

import redis.asyncio as redis_lib
from sqlalchemy import select

from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup
from bot_runner.runner import MultiBotRunner
from shared.config import settings
from shared.db import SessionLocal
from shared.enums import BotCommand, Language
from shared.models import BotUser, Waiter, Restaurant

logger = logging.getLogger("bot_runner.ipc")

USER_NOTIFY_CHANNEL = "user_notifications"
RESERVATION_RESPONSES_CHANNEL = "reservation_responses"
WAITER_NOTIFY_CHANNEL = "waiter_notifications"


async def listen_commands(runner: MultiBotRunner) -> None:
    r = redis_lib.from_url(settings.redis_url, decode_responses=True)
    pubsub = r.pubsub()
    await pubsub.subscribe(
        settings.bot_ipc_channel,
        USER_NOTIFY_CHANNEL,
        RESERVATION_RESPONSES_CHANNEL,
        WAITER_NOTIFY_CHANNEL,
    )
    logger.info(
        "Redis kanallarga ulandik: %s, %s, %s, %s",
        settings.bot_ipc_channel,
        USER_NOTIFY_CHANNEL,
        RESERVATION_RESPONSES_CHANNEL,
        WAITER_NOTIFY_CHANNEL,
    )

    try:
        async for message in pubsub.listen():
            if message.get("type") != "message":
                continue
            channel = message.get("channel")
            data = message.get("data")
            if not data:
                continue
            try:
                payload = json.loads(data)
            except json.JSONDecodeError:
                logger.warning("Noto'g'ri JSON: %s", data)
                continue

            if channel == settings.bot_ipc_channel:
                asyncio.create_task(_dispatch_command(runner, payload))
            elif channel == USER_NOTIFY_CHANNEL:
                asyncio.create_task(_dispatch_notification(runner, payload))
            elif channel == RESERVATION_RESPONSES_CHANNEL:
                asyncio.create_task(_dispatch_reservation_response(runner, payload))
            elif channel == WAITER_NOTIFY_CHANNEL:
                asyncio.create_task(_dispatch_waiter_notification(runner, payload))
    finally:
        await pubsub.unsubscribe(
            settings.bot_ipc_channel,
            USER_NOTIFY_CHANNEL,
            RESERVATION_RESPONSES_CHANNEL,
            WAITER_NOTIFY_CHANNEL,
        )
        await pubsub.aclose()
        await r.aclose()


async def _dispatch_command(runner: MultiBotRunner, payload: dict) -> None:
    action = payload.get("action")
    rid_raw = payload.get("restaurant_id")
    if not action or not rid_raw:
        return
    try:
        restaurant_id = UUID(rid_raw)
    except (ValueError, TypeError):
        logger.warning("Noto'g'ri restaurant_id: %s", rid_raw)
        return

    try:
        if action == BotCommand.ADD_BOT.value:
            token = payload.get("bot_token")
            if not token:
                return
            await runner.add_bot(token, restaurant_id)
        elif action == BotCommand.REMOVE_BOT.value:
            await runner.remove_bot(restaurant_id)
        elif action == BotCommand.RELOAD_BOT.value:
            token = payload.get("bot_token")
            if not token:
                return
            await runner.reload_bot(token, restaurant_id)
        elif action == BotCommand.ADD_WAITER_BOT.value:
            token = payload.get("bot_token")
            if not token:
                return
            await runner.add_waiter_bot(token, restaurant_id)
        elif action == BotCommand.REMOVE_WAITER_BOT.value:
            await runner.remove_waiter_bot(restaurant_id)
        elif action == BotCommand.RELOAD_WAITER_BOT.value:
            token = payload.get("bot_token")
            if not token:
                return
            await runner.reload_waiter_bot(token, restaurant_id)
        else:
            logger.warning("Noma'lum komanda: %s", action)
    except Exception as e:
        logger.exception("Komandani bajarishda xato (%s): %s", action, e)


async def _dispatch_notification(runner: MultiBotRunner, payload: dict) -> None:
    rid_raw = payload.get("restaurant_id")
    tg_id = payload.get("telegram_user_id")
    text_uz = payload.get("text_uz")
    text_ru = payload.get("text_ru")
    if not rid_raw or not tg_id or not text_uz:
        return

    try:
        restaurant_id = UUID(rid_raw)
    except (ValueError, TypeError):
        return

    bot = runner.get_bot_by_restaurant(restaurant_id)
    if bot is None:
        logger.info("Bot topilmadi (restaurant=%s) — xabar yuborilmadi", restaurant_id)
        return

    lang = Language.UZ
    async with SessionLocal() as db:
        bot_user = await db.scalar(
            select(BotUser).where(
                BotUser.restaurant_id == restaurant_id,
                BotUser.telegram_id == int(tg_id),
            )
        )
        if bot_user is not None:
            lang = bot_user.language

    text = text_ru if lang == Language.RU and text_ru else text_uz
    try:
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as e:
        logger.warning("send_message xato (tg=%s): %s", tg_id, e)


async def _dispatch_reservation_response(runner: MultiBotRunner, payload: dict) -> None:
    """Admin approve/reject qilganda backend reservation_service'dan keladi.

    payload: {action, restaurant_id, telegram_id, language, reservation_id, ...}
    """
    from bot_runner.i18n import t as translate  # lokal import — i18n ga bog'liqlikni kechiktirish

    action = payload.get("action")
    rid_raw = payload.get("restaurant_id")
    tg_id = payload.get("telegram_id")
    lang_code = payload.get("language", "uz")
    if not action or not rid_raw or not tg_id:
        return
    try:
        restaurant_id = UUID(rid_raw)
        lang = Language(lang_code)
    except (ValueError, TypeError):
        return

    bot = runner.get_bot_by_restaurant(restaurant_id)
    if bot is None:
        logger.info("Bot topilmadi (restaurant=%s)", restaurant_id)
        return

    try:
        if action == "approved":
            text = translate(
                "reservation_approved",
                lang,
                when=payload.get("reserved_for", ""),
                place=payload.get("place_label") or payload.get("table_number", "?"),
            )
        elif action == "rejected":
            text = translate(
                "reservation_rejected",
                lang,
                reason=payload.get("reason", ""),
            )
        elif action == "reminder":
            text = translate(
                "reservation_reminder",
                lang,
                when=payload.get("reserved_for", ""),
            )
        else:
            return
        await bot.send_message(chat_id=int(tg_id), text=text, parse_mode="HTML")
    except Exception as e:
        logger.warning("send_message xato (tg=%s): %s", tg_id, e)


async def _dispatch_waiter_notification(runner: MultiBotRunner, payload: dict) -> None:
    rid_raw = payload.get("restaurant_id")
    title = payload.get("title")
    body = payload.get("body")
    waiter_id_raw = payload.get("waiter_id")
    if not rid_raw or not title:
        return

    try:
        restaurant_id = UUID(rid_raw)
    except (ValueError, TypeError):
        return

    waiter_id = None
    if waiter_id_raw:
        try:
            waiter_id = UUID(waiter_id_raw)
        except (ValueError, TypeError):
            pass

    bot = runner.get_waiter_bot_by_restaurant(restaurant_id)
    if bot is None:
        logger.info("Ofitsiant boti (custom yoki global) ishga tushmagan — xabar yuborilmadi")
        return

    async with SessionLocal() as db:
        # Fetch active waiters for this restaurant
        q = select(Waiter).where(
            Waiter.restaurant_id == restaurant_id,
            Waiter.is_active.is_(True),
        )
        if waiter_id:
            # Try to query the assigned waiter specifically
            assigned_result = await db.scalars(q.where(Waiter.id == waiter_id))
            waiters = list(assigned_result.all())
            if not waiters:
                # Fallback to all active waiters if assigned waiter is not found or inactive
                all_result = await db.scalars(q)
                waiters = list(all_result.all())
        else:
            result = await db.scalars(q)
            waiters = list(result.all())

        if not waiters:
            logger.info("Restoran uchun faol ofitsiantlar topilmadi (restaurant=%s)", restaurant_id)
            return

        # Fetch restaurant name
        resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
        resto_name = resto.name if resto else "Restoran"

    reply_markup = None
    table_id_str = payload.get("related_table_id")
    order_id_str = payload.get("related_order_id")

    if table_id_str and "tozalash" in title.lower():
        reply_markup = InlineKeyboardMarkup(
            inline_keyboard=[[
                InlineKeyboardButton(
                    text="✅ Stol tozalandi (Tayyor)",
                    callback_data=f"clean_table:{table_id_str}",
                )
            ]]
        )
    elif order_id_str and ("yangi buyurtma" in title.lower() or "tasdiqlash" in body.lower()):
        reply_markup = InlineKeyboardMarkup(
            inline_keyboard=[[
                InlineKeyboardButton(
                    text="✅ Qabul qilish (Oshxonaga)",
                    callback_data=f"confirm_order:{order_id_str}",
                ),
                InlineKeyboardButton(
                    text="❌ Bekor qilish",
                    callback_data=f"cancel_order:{order_id_str}",
                ),
            ]]
        )

    for waiter in waiters:
        try:
            await bot.send_message(
                chat_id=waiter.telegram_id,
                text=text,
                parse_mode="HTML",
                reply_markup=reply_markup,
            )
        except Exception as e:
            logger.warning("Ofitsiantga xabar yuborishda xato (tg=%s): %s", waiter.telegram_id, e)

