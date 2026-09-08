import asyncio
import logging
import socket
import ssl
from uuid import UUID

import certifi
from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.client.session.aiohttp import AiohttpSession
from aiogram.fsm.storage.redis import RedisStorage

from bot_runner.handlers import ai_chat, lead, loyalty, reservation, start, receipt
from bot_runner.middlewares import (
    DbSessionMiddleware,
    I18nMiddleware,
    RestaurantCtxMiddleware,
)
from shared.config import settings
from shared.db import SessionLocal
from shared.models import Restaurant

logger = logging.getLogger("bot_runner.runner")


def make_session() -> AiohttpSession:
    """Docker Desktop muhitida IPv6 marshrutlash uzilgan bo'lishi mumkin.

    IPv4'ni majburiy qilamiz va certifi CA bundle'ni ishlatamiz.
    """
    session = AiohttpSession()
    session._connector_init = {
        "ssl": ssl.create_default_context(cafile=certifi.where()),
        "family": socket.AF_INET,
        "limit": 100,
        "ttl_dns_cache": 3600,
    }
    return session


class BotInstance:
    def __init__(
        self,
        bot: Bot,
        task: asyncio.Task,
        restaurant_id: UUID,
        dispatcher: Dispatcher,
        storage: RedisStorage,
    ) -> None:
        self.bot = bot
        self.task = task
        self.restaurant_id = restaurant_id
        self.dispatcher = dispatcher
        self.storage = storage


class MultiBotRunner:
    """Bir nechta Telegram botni bir jarayonda polling qiladi.

    Har bir bot uchun alohida Bot instance, lekin Dispatcher umumiy
    (handler'lar token'dan qat'iy nazar bir xil).
    """

    def __init__(self) -> None:
        self._bots: dict[str, BotInstance] = {}
        self._waiter_bots: dict[UUID, BotInstance] = {}
        self._restaurant_ctx = RestaurantCtxMiddleware()
        self._lock = asyncio.Lock()

        # Ofitsiant bot maydonlari (global platform-wide fallback uchun)
        self._waiter_bot: Bot | None = None
        self._waiter_task: asyncio.Task | None = None
        self._waiter_storage: RedisStorage | None = None
        self._waiter_dispatcher: Dispatcher | None = None

        # Platform (landing) bot maydonlari
        self._platform_bot: Bot | None = None
        self._platform_task: asyncio.Task | None = None
        self._platform_storage: RedisStorage | None = None
        self._platform_dispatcher: Dispatcher | None = None

    def _build_waiter_dispatcher(self) -> tuple[Dispatcher, RedisStorage]:
        from bot_runner.handlers import waiter
        storage = RedisStorage.from_url(settings.redis_url)
        dp = Dispatcher(storage=storage)
        dp.update.middleware(DbSessionMiddleware())
        dp.update.middleware(self._restaurant_ctx)
        dp.update.middleware(I18nMiddleware())
        dp.include_router(waiter.build_router())
        return dp, storage

    def _build_dispatcher(self) -> tuple[Dispatcher, RedisStorage]:
        """Har bot uchun alohida dispatcher va alohida router'lar — Aiogram'da
        bir Router faqat bitta Dispatcher'ga biriktirilishi mumkin."""
        storage = RedisStorage.from_url(settings.redis_url)
        dp = Dispatcher(storage=storage)
        dp.update.middleware(DbSessionMiddleware())
        dp.update.middleware(self._restaurant_ctx)
        dp.update.middleware(I18nMiddleware())
        dp.include_router(start.build_router())
        dp.include_router(lead.build_router())
        dp.include_router(loyalty.build_router())
        dp.include_router(reservation.build_router())
        dp.include_router(receipt.build_router())  # Added receipt handler
        dp.include_router(ai_chat.build_router())  # AI fallback — eng oxirida
        return dp, storage

    async def add_bot(self, token: str, restaurant_id: UUID) -> None:
        async with self._lock:
            if not token or token.startswith("pending_bot_") or "REPLACE_ME" in token or len(token) < 15:
                return

            if token in self._bots:
                logger.info("Bot allaqachon ishlamoqda: restaurant=%s", restaurant_id)
                return

            bot = Bot(
                token=token,
                session=make_session(),
                default=DefaultBotProperties(parse_mode="HTML"),
            )

            try:
                me = await bot.get_me()
            except Exception as e:
                logger.error("Token validatsiya xatosi (restaurant=%s): %s", restaurant_id, e)
                await bot.session.close()
                return

            # Har bot uchun alohida dispatcher
            dispatcher, storage = self._build_dispatcher()

            logger.info(
                "Bot ishga tushyapti: @%s (restaurant=%s)", me.username, restaurant_id
            )
            task = asyncio.create_task(
                self._run_polling(bot, dispatcher),
                name=f"bot-{restaurant_id}",
            )
            self._bots[token] = BotInstance(
                bot=bot,
                task=task,
                restaurant_id=restaurant_id,
                dispatcher=dispatcher,
                storage=storage,
            )

            # Oshxona egasiga bot ishga tushgani haqida xabar berish
            asyncio.create_task(
                self._notify_owner_bot_started(bot, restaurant_id, me.username),
                name=f"notify-owner-{restaurant_id}",
            )

    async def _notify_owner_bot_started(
        self, bot: Bot, restaurant_id: UUID, bot_username: str | None
    ) -> None:
        try:
            await asyncio.sleep(1.0)
            async with SessionLocal() as session:
                resto = await session.get(Restaurant, restaurant_id)
                if resto and resto.owner_telegram_id:
                    uname_str = f" (@{bot_username})" if bot_username else ""
                    msg = (
                        f"🎉 <b>Tabriklaymiz!</b>\n\n"
                        f"<b>{resto.name}</b> Telegram boti{uname_str} muvaffaqiyatli ishga tushirildi! ✅\n\n"
                        f"Endi buyurtmalar va bildirishnomalar ushbu bot orqali sizga yetkaziladi."
                    )
                    await bot.send_message(
                        chat_id=resto.owner_telegram_id,
                        text=msg,
                    )
                    logger.info(
                        "Ownerga bot ishga tushgani haqida xabar yuborildi: resto=%s owner_id=%s",
                        resto.name,
                        resto.owner_telegram_id,
                    )
        except Exception as e:
            logger.info(
                "Ownerga xush kelibsiz xabari yuborilmadi (bot hali /start qilinmagan bo'lishi mumkin): %s",
                e,
            )

    async def _run_polling(self, bot: Bot, dispatcher: Dispatcher) -> None:
        try:
            await dispatcher.start_polling(
                bot,
                handle_signals=False,
                close_bot_session=True,
                drop_pending_updates=True,
            )
        except asyncio.CancelledError:
            logger.info("Polling bekor qilindi: bot_id=%s", bot.id)
            raise
        except Exception as e:
            logger.exception("Polling xatosi (bot_id=%s): %s", bot.id, e)

    async def remove_bot(self, restaurant_id: UUID) -> None:
        async with self._lock:
            token_to_remove: str | None = None
            for token, inst in self._bots.items():
                if inst.restaurant_id == restaurant_id:
                    token_to_remove = token
                    break
            if not token_to_remove:
                logger.info("Bot topilmadi: restaurant=%s", restaurant_id)
                return

            inst = self._bots.pop(token_to_remove)
            self._restaurant_ctx.invalidate(token_to_remove)

            inst.task.cancel()
            try:
                await inst.task
            except (asyncio.CancelledError, Exception):
                pass
            await inst.bot.session.close()
            try:
                await inst.storage.close()
            except Exception as e:
                logger.warning("Storage close xatosi: %s", e)
            logger.info("Bot to'xtatildi: restaurant=%s", restaurant_id)

    async def start_waiter_bot(self, token: str) -> None:
        async with self._lock:
            if self._waiter_bot is not None:
                logger.info("Ofitsiant bot allaqachon ishlamoqda")
                return

            # Dynamic import of waiter handlers to avoid circular/early imports
            from bot_runner.handlers import waiter

            storage = RedisStorage.from_url(settings.redis_url)
            dp = Dispatcher(storage=storage)
            dp.update.middleware(DbSessionMiddleware())
            dp.update.middleware(I18nMiddleware())
            dp.include_router(waiter.build_router())

            bot = Bot(
                token=token,
                session=make_session(),
                default=DefaultBotProperties(parse_mode="HTML"),
            )

            try:
                me = await bot.get_me()
            except Exception as e:
                logger.error("Ofitsiant bot token validatsiya xatosi: %s", e)
                await bot.session.close()
                await storage.close()
                return

            logger.info("Ofitsiant bot ishga tushdi: @%s", me.username)
            task = asyncio.create_task(
                self._run_polling(bot, dp),
                name="waiter-bot",
            )
            self._waiter_bot = bot
            self._waiter_task = task
            self._waiter_storage = storage
            self._waiter_dispatcher = dp

    async def reload_bot(self, token: str, restaurant_id: UUID) -> None:
        await self.remove_bot(restaurant_id)
        await self.add_bot(token, restaurant_id)

    def list_bots(self) -> list[UUID]:
        return [inst.restaurant_id for inst in self._bots.values()]

    def get_bot_by_restaurant(self, restaurant_id: UUID) -> Bot | None:
        for inst in self._bots.values():
            if inst.restaurant_id == restaurant_id:
                return inst.bot
        return None

    # Custom Waiter Bot Management
    async def add_waiter_bot(self, token: str, restaurant_id: UUID) -> None:
        async with self._lock:
            if not token or token.startswith("pending_bot_") or "REPLACE_ME" in token or len(token) < 15:
                return

            if restaurant_id in self._waiter_bots:
                inst = self._waiter_bots[restaurant_id]
                if inst.bot.token == token:
                    logger.info("Custom ofitsiant bot allaqachon ishlamoqda: restaurant=%s", restaurant_id)
                    return
                await self._remove_waiter_bot_unlocked(restaurant_id)

            bot = Bot(
                token=token,
                session=make_session(),
                default=DefaultBotProperties(parse_mode="HTML"),
            )

            try:
                me = await bot.get_me()
            except Exception as e:
                logger.error("Custom ofitsiant bot token xatosi (restaurant=%s): %s", restaurant_id, e)
                await bot.session.close()
                return

            dp, storage = self._build_waiter_dispatcher()
            logger.info("Custom ofitsiant bot ishga tushyapti: @%s (restaurant=%s)", me.username, restaurant_id)
            task = asyncio.create_task(
                self._run_polling(bot, dp),
                name=f"waiter-bot-{restaurant_id}",
            )
            self._waiter_bots[restaurant_id] = BotInstance(
                bot=bot,
                task=task,
                restaurant_id=restaurant_id,
                dispatcher=dp,
                storage=storage,
            )

    async def remove_waiter_bot(self, restaurant_id: UUID) -> None:
        async with self._lock:
            await self._remove_waiter_bot_unlocked(restaurant_id)

    async def _remove_waiter_bot_unlocked(self, restaurant_id: UUID) -> None:
        if restaurant_id not in self._waiter_bots:
            return
        inst = self._waiter_bots.pop(restaurant_id)
        inst.task.cancel()
        try:
            await inst.task
        except (asyncio.CancelledError, Exception):
            pass
        await inst.bot.session.close()
        try:
            await inst.storage.close()
        except Exception as e:
            logger.warning("Custom ofitsiant bot storage close xatosi: %s", e)
        logger.info("Custom ofitsiant bot to'xtatildi: restaurant=%s", restaurant_id)

    async def reload_waiter_bot(self, token: str, restaurant_id: UUID) -> None:
        await self.add_waiter_bot(token, restaurant_id)

    def list_waiter_bots(self) -> list[UUID]:
        return list(self._waiter_bots.keys())

    def get_waiter_bot_by_restaurant(self, restaurant_id: UUID) -> Bot | None:
        if restaurant_id in self._waiter_bots:
            return self._waiter_bots[restaurant_id].bot
        return self._waiter_bot

    # ===== Platform (Landing) Bot =====

    def _build_platform_dispatcher(self) -> tuple[Dispatcher, RedisStorage]:
        from bot_runner.handlers import platform_start
        storage = RedisStorage.from_url(settings.redis_url)
        dp = Dispatcher(storage=storage)
        dp.update.middleware(DbSessionMiddleware())
        dp.update.middleware(I18nMiddleware())
        dp.include_router(platform_start.build_router())
        return dp, storage

    async def start_platform_bot(self, token: str) -> None:
        async with self._lock:
            if self._platform_bot is not None:
                logger.info("Platform bot allaqachon ishlamoqda")
                return

            storage = RedisStorage.from_url(settings.redis_url)
            dp = Dispatcher(storage=storage)
            dp.update.middleware(DbSessionMiddleware())

            from bot_runner.handlers import platform_start
            dp.include_router(platform_start.build_router())

            bot = Bot(
                token=token,
                session=make_session(),
                default=DefaultBotProperties(parse_mode="HTML"),
            )

            try:
                me = await bot.get_me()
            except Exception as e:
                logger.error("Platform bot token validatsiya xatosi: %s", e)
                await bot.session.close()
                await storage.close()
                return

            logger.info("Platform bot ishga tushdi: @%s", me.username)
            task = asyncio.create_task(
                self._run_polling(bot, dp),
                name="platform-bot",
            )
            self._platform_bot = bot
            self._platform_task = task
            self._platform_storage = storage
            self._platform_dispatcher = dp

    async def shutdown(self) -> None:
        async with self._lock:
            # Shutdown restaurant bots
            for inst in list(self._bots.values()):
                inst.task.cancel()
            for inst in list(self._bots.values()):
                try:
                    await inst.task
                except (asyncio.CancelledError, Exception):
                    pass
                await inst.bot.session.close()
                try:
                    await inst.storage.close()
                except Exception:
                    pass
            self._bots.clear()

            # Shutdown custom waiter bots
            for inst in list(self._waiter_bots.values()):
                inst.task.cancel()
            for inst in list(self._waiter_bots.values()):
                try:
                    await inst.task
                except (asyncio.CancelledError, Exception):
                    pass
                await inst.bot.session.close()
                try:
                    await inst.storage.close()
                except Exception:
                    pass
            self._waiter_bots.clear()

            # Shutdown platform bot
            if self._platform_task is not None:
                self._platform_task.cancel()
                try:
                    await self._platform_task
                except (asyncio.CancelledError, Exception):
                    pass
                if self._platform_bot is not None:
                    await self._platform_bot.session.close()
                if self._platform_storage is not None:
                    await self._platform_storage.close()
                self._platform_bot = None
                self._platform_task = None
                self._platform_storage = None
                self._platform_dispatcher = None

            # Shutdown waiter bot (global fallback)
            if self._waiter_task is not None:
                self._waiter_task.cancel()
                try:
                    await self._waiter_task
                except (asyncio.CancelledError, Exception):
                    pass
                if self._waiter_bot is not None:
                    await self._waiter_bot.session.close()
                if self._waiter_storage is not None:
                    await self._waiter_storage.close()
                self._waiter_bot = None
                self._waiter_task = None
                self._waiter_storage = None
                self._waiter_dispatcher = None
