"""Loyalty points logic — har 1000 so'mga 1 ball.

Public helperlar:
- POINTS_PER_THOUSAND — sozlanadigan konstant
- find_bot_user_by_phone — telefon raqami orqali bot_user topish (web buyurtmalar uchun)
- award_for_order — buyurtma yakunlanganda ball berish (idempotent)
- redeem_points — buyurtma yaratishda ballarni naqd pulga aylantirish (1 ball = 100 so'm)
- adjust_points — admin qo'l bilan o'zgartirish
"""
from __future__ import annotations

import logging
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from shared.enums import LoyaltyReason
from shared.models.bot_user import BotUser
from shared.models.loyalty_ledger import LoyaltyLedger
from shared.models.order import Order

logger = logging.getLogger(__name__)

POINTS_PER_THOUSAND = 1
POINT_VALUE_SOM = Decimal("100")


def _normalize_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    digits = "".join(ch for ch in phone if ch.isdigit())
    return digits or None


async def find_bot_user(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    telegram_id: int | None = None,
    phone: str | None = None,
) -> BotUser | None:
    if telegram_id is not None:
        row = await db.execute(
            select(BotUser).where(
                BotUser.restaurant_id == restaurant_id,
                BotUser.telegram_id == telegram_id,
            )
        )
        bu = row.scalar_one_or_none()
        if bu:
            return bu

    norm = _normalize_phone(phone)
    if not norm:
        return None

    row = await db.execute(
        select(BotUser).where(BotUser.restaurant_id == restaurant_id)
    )
    candidates = row.scalars().all()
    for bu in candidates:
        if _normalize_phone(bu.phone) == norm:
            return bu
    return None


async def get_balance(db: AsyncSession, bot_user_id: UUID) -> int:
    row = await db.execute(
        select(BotUser.loyalty_points).where(BotUser.id == bot_user_id)
    )
    return row.scalar_one_or_none() or 0


async def award_for_order(db: AsyncSession, order: Order) -> int:
    """Buyurtma COMPLETED bo'lganda ball berish. Idempotent —
    agar `order.loyalty_points_earned > 0` bo'lsa, qayta bermaydi."""
    try:
        async with db.begin_nested():
            earned = getattr(order, "loyalty_points_earned", None) or 0
            if earned > 0:
                return 0

            bu = await find_bot_user(
                db,
                restaurant_id=order.restaurant_id,
                telegram_id=order.customer_telegram_id,
                phone=order.customer_phone,
            )
            if bu is None:
                return 0

            tot = getattr(order, "total_amount", 0) or 0
            disc = getattr(order, "discount_amount", 0) or 0
            net_amount = Decimal(str(tot)) - Decimal(str(disc))
            if net_amount <= 0:
                return 0

            points = int(net_amount // Decimal("1000")) * POINTS_PER_THOUSAND
            if points <= 0:
                return 0

            db.add(
                LoyaltyLedger(
                    restaurant_id=order.restaurant_id,
                    bot_user_id=bu.id,
                    order_id=order.id,
                    points_delta=points,
                    reason=LoyaltyReason.ORDER_EARN,
                    note=f"Buyurtma #{order.order_number}",
                )
            )
            curr_points = bu.loyalty_points or 0
            await db.execute(
                update(BotUser)
                .where(BotUser.id == bu.id)
                .values(loyalty_points=curr_points + points)
            )
            order.loyalty_points_earned = points
            return points
    except Exception as e:
        logger.warning(f"Loyalty ball berishda xatolik: {e}")
        return 0


async def redeem_points(
    db: AsyncSession,
    *,
    bot_user: BotUser,
    points: int,
    order: Order,
) -> Decimal:
    """Ballarni naqd pulga aylantirish — 1 ball = POINT_VALUE_SOM so'm.
    Buyurtma yaratishda chaqiriladi. Ledger yozadi va balansdan ayiradi."""
    if points <= 0:
        return Decimal("0")
    available = bot_user.loyalty_points
    used = min(points, available)
    if used <= 0:
        return Decimal("0")

    db.add(
        LoyaltyLedger(
            restaurant_id=order.restaurant_id,
            bot_user_id=bot_user.id,
            order_id=order.id,
            points_delta=-used,
            reason=LoyaltyReason.REDEEM,
            note=f"Buyurtma #{order.order_number}",
        )
    )
    await db.execute(
        update(BotUser)
        .where(BotUser.id == bot_user.id)
        .values(loyalty_points=BotUser.loyalty_points - used)
    )
    order.loyalty_points_redeemed = used
    return Decimal(used) * POINT_VALUE_SOM


async def adjust_points(
    db: AsyncSession,
    *,
    bot_user_id: UUID,
    restaurant_id: UUID,
    delta: int,
    note: str | None = None,
) -> None:
    db.add(
        LoyaltyLedger(
            restaurant_id=restaurant_id,
            bot_user_id=bot_user_id,
            order_id=None,
            points_delta=delta,
            reason=LoyaltyReason.ADMIN_ADJUST,
            note=note,
        )
    )
    await db.execute(
        update(BotUser)
        .where(BotUser.id == bot_user_id)
        .values(loyalty_points=BotUser.loyalty_points + delta)
    )


async def recent_ledger(
    db: AsyncSession, bot_user_id: UUID, limit: int = 10
) -> list[LoyaltyLedger]:
    row = await db.execute(
        select(LoyaltyLedger)
        .where(LoyaltyLedger.bot_user_id == bot_user_id)
        .order_by(LoyaltyLedger.created_at.desc())
        .limit(limit)
    )
    return list(row.scalars().all())
