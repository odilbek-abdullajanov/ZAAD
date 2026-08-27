from collections.abc import Awaitable, Callable
from typing import Any
from uuid import UUID

from aiogram import BaseMiddleware
from aiogram.types import TelegramObject
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.db import SessionLocal
from shared.enums import Language
from shared.models import BotUser, Restaurant


class DbSessionMiddleware(BaseMiddleware):
    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        async with SessionLocal() as session:
            data["db"] = session
            return await handler(event, data)


class RestaurantCtxMiddleware(BaseMiddleware):
    """Bot tokeni → restaurant_id, restaurant'ni handler'ga inject qiladi.

    Bot tokeni `bot.token`'dan olinadi (har bir bot uchun alohida instance).
    Bo'lmasa DB'dan qidiramiz va keshlaymiz.
    """

    def __init__(self) -> None:
        self._cache: dict[str, UUID] = {}

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        bot = data.get("bot")
        if bot is None:
            return await handler(event, data)

        token: str = bot.token
        db: AsyncSession = data["db"]

        restaurant_id = self._cache.get(token)
        if restaurant_id is None:
            resto = await db.scalar(
                select(Restaurant).where(Restaurant.bot_token == token)
            )
            if resto is None:
                return
            restaurant_id = resto.id
            self._cache[token] = restaurant_id
            data["restaurant"] = resto
        else:
            data["restaurant"] = await db.scalar(
                select(Restaurant).where(Restaurant.id == restaurant_id)
            )

        data["restaurant_id"] = restaurant_id
        return await handler(event, data)

    def invalidate(self, token: str) -> None:
        self._cache.pop(token, None)


class I18nMiddleware(BaseMiddleware):
    """Foydalanuvchi tilini aniqlaydi. Default — restoran tili.

    BotUser yo'q bo'lsa Telegram'dan language_code'ni ko'radi (ru → RU, qolgani UZ).
    """

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        restaurant_id: UUID | None = data.get("restaurant_id")
        db: AsyncSession = data["db"]
        restaurant: Restaurant | None = data.get("restaurant")

        user = None
        for attr in ("message", "callback_query", "edited_message", "my_chat_member"):
            sub = getattr(event, attr, None)
            if sub is not None:
                user = getattr(sub, "from_user", None)
                if user is not None:
                    break
        if user is None:
            user = getattr(event, "from_user", None)

        lang = restaurant.default_language if restaurant else Language.UZ
        bot_user: BotUser | None = None

        if user is not None and restaurant_id is not None:
            bot_user = await db.scalar(
                select(BotUser).where(
                    BotUser.restaurant_id == restaurant_id,
                    BotUser.telegram_id == user.id,
                )
            )
            if bot_user:
                lang = bot_user.language
            elif user.language_code and user.language_code.startswith("ru"):
                lang = Language.RU

        data["bot_user"] = bot_user
        data["lang"] = lang
        return await handler(event, data)
