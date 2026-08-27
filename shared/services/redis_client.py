"""Singleton async redis client — backend va bot_runner ikkalasi ham ishlatadi."""
import redis.asyncio as redis_lib

from shared.config import settings

_redis_client: redis_lib.Redis | None = None


def get_redis() -> redis_lib.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis_lib.from_url(settings.redis_url, decode_responses=True)
    return _redis_client
