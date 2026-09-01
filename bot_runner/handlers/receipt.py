import logging
from uuid import UUID

from aiogram import F, Router
from aiogram.types import Message
from sqlalchemy.ext.asyncio import AsyncSession

from bot_runner.i18n import t
from bot_runner.keyboards import main_menu_kb
from shared.enums import Language
from shared.models import Restaurant

logger = logging.getLogger("bot_runner.handlers.receipt")


def build_router() -> Router:
    router = Router(name="receipt")

    @router.message(F.photo | F.document)
    async def handle_receipt(
        message: Message,
        db: AsyncSession,
        restaurant: Restaurant,
        restaurant_id: UUID,
        lang: Language,
    ) -> None:
        """Mijoz yuborgan chek rasmini yoki faylini adminga jo'natadi."""
        user = message.from_user
        if not user:
            return

        if not restaurant.owner_telegram_id:
            await message.answer(
                t("receipt_no_admin", lang),
                reply_markup=main_menu_kb(lang)
            )
            return

        caption = (
            f"🧾 <b>Yangi to'lov cheki (Depozit)!</b>\n\n"
            f"👤 <b>Kimdan:</b> {user.full_name} (@{user.username or 'yoq'})\n"
        )
        if message.caption:
            caption += f"💬 <b>Izoh:</b> {message.caption}"

        try:
            if message.photo:
                await message.bot.send_photo(
                    chat_id=restaurant.owner_telegram_id,
                    photo=message.photo[-1].file_id,
                    caption=caption,
                    parse_mode="HTML"
                )
            elif message.document:
                await message.bot.send_document(
                    chat_id=restaurant.owner_telegram_id,
                    document=message.document.file_id,
                    caption=caption,
                    parse_mode="HTML"
                )
            
            await message.answer(
                t("receipt_sent", lang),
                reply_markup=main_menu_kb(lang)
            )
        except Exception as e:
            logger.error("Failed to forward receipt: %s", e)
            await message.answer(
                t("receipt_error", lang),
                reply_markup=main_menu_kb(lang)
            )

    return router
