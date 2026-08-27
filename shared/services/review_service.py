"""Review xizmati — otziv yaratish va menu_item rating recalculate."""
from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.models.menu import MenuItem
from shared.models.review import Review


async def recalculate_menu_item_rating(
    db: AsyncSession, *, menu_item_id: UUID
) -> None:
    """MenuItem.rating_avg va rating_count ni qayta hisoblaydi."""
    result = await db.execute(
        select(func.coalesce(func.avg(Review.rating), 0), func.count(Review.id))
        .where(
            Review.menu_item_id == menu_item_id,
            Review.is_hidden.is_(False),
        )
    )
    row = result.one()
    avg = float(row[0] or 0)
    count = int(row[1] or 0)

    item = await db.scalar(select(MenuItem).where(MenuItem.id == menu_item_id))
    if item is not None:
        item.rating_avg = Decimal(f"{avg:.2f}")
        item.rating_count = count


async def restaurant_rating_summary(
    db: AsyncSession, *, restaurant_id: UUID
) -> tuple[float, int]:
    """Restoran umumiy reyting (faqat is_hidden=False)."""
    result = await db.execute(
        select(func.coalesce(func.avg(Review.rating), 0), func.count(Review.id)).where(
            Review.restaurant_id == restaurant_id,
            Review.is_hidden.is_(False),
        )
    )
    row = result.one()
    return float(row[0] or 0), int(row[1] or 0)
