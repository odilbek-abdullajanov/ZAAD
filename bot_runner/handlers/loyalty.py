"""Bot loyalty handler — foydalanuvchi balansini ko'rsatadi."""
from uuid import UUID

from aiogram import F, Router
from aiogram.types import Message
from sqlalchemy.ext.asyncio import AsyncSession

from bot_runner.i18n import t
from shared.enums import Language
from shared.models import BotUser
from shared.services.loyalty_service import POINT_VALUE_SOM, recent_ledger


def _is_loyalty_button(text: str | None) -> bool:
    if not text:
        return False
    return text in {t("btn_loyalty", Language.UZ), t("btn_loyalty", Language.RU)}


def _format_reason(reason: str, lang: Language) -> str:
    table = {
        "order_earn": ("🛒 Buyurtma", "🛒 Заказ"),
        "redeem": ("💸 Ishlatildi", "💸 Списано"),
        "admin_adjust": ("⚙️ Tuzatish", "⚙️ Корректировка"),
        "refund": ("↩️ Qaytarish", "↩️ Возврат"),
    }
    uz, ru = table.get(reason, (reason, reason))
    return uz if lang == Language.UZ else ru


def build_router() -> Router:
    router = Router(name="loyalty")

    @router.message(F.text.func(_is_loyalty_button))
    async def show_balance(
        message: Message,
        db: AsyncSession,
        restaurant_id: UUID,
        bot_user: BotUser | None,
        lang: Language,
    ) -> None:
        if bot_user is None:
            return
        points = bot_user.loyalty_points
        text = t(
            "loyalty_balance",
            lang,
            points=points,
            value=int(POINT_VALUE_SOM),
        )

        entries = await recent_ledger(db, bot_user.id, limit=5)
        if not entries:
            text += t("loyalty_no_history", lang)
        else:
            text += t("loyalty_history_title", lang)
            for e in entries:
                sign = "+" if e.points_delta > 0 else ""
                text += (
                    f"\n• {_format_reason(e.reason.value, lang)}: "
                    f"<b>{sign}{e.points_delta}</b>"
                )

        await message.answer(text)

    return router
