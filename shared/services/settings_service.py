"""PlatformSetting — singleton bilan ishlash uchun helper."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.models import PlatformSetting


async def get_or_create(db: AsyncSession) -> PlatformSetting:
    """Singleton — agar yo'q bo'lsa, default yozuv yaratiladi."""
    setting = await db.scalar(select(PlatformSetting).limit(1))
    if setting is not None:
        return setting

    setting = PlatformSetting()
    db.add(setting)
    await db.flush()
    await db.refresh(setting)
    return setting
