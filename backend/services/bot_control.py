import json
import logging
from uuid import UUID

import httpx
import redis.asyncio as redis_lib

from shared.config import settings
from shared.enums import BotCommand

logger = logging.getLogger(__name__)

TELEGRAM_API = "https://api.telegram.org"
USER_NOTIFY_CHANNEL = "user_notifications"


class BotTokenError(Exception):
    pass


async def validate_bot_token(token: str) -> dict[str, str | int]:
    url = f"{TELEGRAM_API}/bot{token}/getMe"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
    except httpx.HTTPError as e:
        raise BotTokenError(f"Telegram API bilan bog'lanish xatosi: {e}") from e

    if resp.status_code != 200:
        raise BotTokenError(f"Token rad etildi (HTTP {resp.status_code})")

    data = resp.json()
    if not data.get("ok"):
        raise BotTokenError(f"Telegram: {data.get('description', 'noma\'lum xato')}")

    result = data["result"]
    return {
        "id": result["id"],
        "username": result.get("username", ""),
        "first_name": result.get("first_name", ""),
    }


_redis_client: redis_lib.Redis | None = None


def get_redis() -> redis_lib.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis_lib.from_url(settings.redis_url, decode_responses=True)
    return _redis_client


async def publish_bot_command(
    command: BotCommand,
    *,
    restaurant_id: UUID,
    bot_token: str | None = None,
) -> None:
    payload = {
        "action": command.value,
        "restaurant_id": str(restaurant_id),
    }
    if bot_token is not None:
        payload["bot_token"] = bot_token

    try:
        r = get_redis()
        subscribers = await r.publish(
            settings.bot_ipc_channel, json.dumps(payload)
        )
        logger.info(
            "IPC published: command=%s restaurant_id=%s channel=%s subscribers=%d",
            command.value,
            restaurant_id,
            settings.bot_ipc_channel,
            subscribers,
        )
    except Exception as e:
        logger.exception(
            "publish_bot_command xatosi: command=%s restaurant_id=%s err=%s",
            command.value,
            restaurant_id,
            e,
        )
        raise


async def publish_user_notification(
    *,
    restaurant_id: UUID,
    telegram_user_id: int,
    text_uz: str,
    text_ru: str,
) -> None:
    """Bot_runner uni ushlab to'g'ri tildagi xabarni Telegram'ga yuboradi."""
    payload = {
        "restaurant_id": str(restaurant_id),
        "telegram_user_id": telegram_user_id,
        "text_uz": text_uz,
        "text_ru": text_ru,
    }
    r = get_redis()
    await r.publish(USER_NOTIFY_CHANNEL, json.dumps(payload))
