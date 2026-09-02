from uuid import UUID

from aiogram import F, Router
from aiogram.filters import CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from bot_runner.i18n import t
from bot_runner.keyboards import language_kb, main_menu_kb, ai_exit_kb
from bot_runner.states import AiChatFSM
from shared.config import settings
from shared.enums import Language
from shared.models import BotUser, MenuCategory, MenuItem, Restaurant


async def _ensure_bot_user(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    tg_user,
    lang: Language,
) -> BotUser:
    bot_user = await db.scalar(
        select(BotUser).where(
            BotUser.restaurant_id == restaurant_id,
            BotUser.telegram_id == tg_user.id,
        )
    )
    if bot_user is None:
        bot_user = BotUser(
            restaurant_id=restaurant_id,
            telegram_id=tg_user.id,
            username=tg_user.username,
            first_name=tg_user.first_name,
            language=lang,
        )
        db.add(bot_user)
        await db.commit()
        await db.refresh(bot_user)
    return bot_user


def _is_lang_button(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        t("btn_language", Language.UZ),
        t("btn_language", Language.RU),
    }


async def _build_menu_overview(
    db: AsyncSession, restaurant: Restaurant, lang: Language
) -> tuple[str, InlineKeyboardMarkup]:
    categories = list(
        (
            await db.scalars(
                select(MenuCategory)
                .where(
                    MenuCategory.restaurant_id == restaurant.id,
                    MenuCategory.is_active.is_(True),
                )
                .order_by(MenuCategory.sort_order)
            )
        ).all()
    )

    items = list(
        (
            await db.scalars(
                select(MenuItem)
                .where(
                    MenuItem.restaurant_id == restaurant.id,
                    MenuItem.is_available.is_(True),
                )
                .order_by(MenuItem.sort_order)
            )
        ).all()
    )

    items_by_cat: dict[UUID, list[MenuItem]] = {}
    for item in items:
        items_by_cat.setdefault(item.category_id, []).append(item)

    lines = [f"🍽 <b>{restaurant.name}</b> — Taomlar Menyusi:\n"]

    found_any = False
    keyboard_buttons: list[list[InlineKeyboardButton]] = []
    cat_row: list[InlineKeyboardButton] = []

    for cat in categories:
        cat_items = items_by_cat.get(cat.id, [])
        if not cat_items:
            continue
        found_any = True
        cat_name = (
            (cat.name_ru if lang == Language.RU and cat.name_ru else cat.name_uz)
            or cat.name_uz
            or "Kategoriya"
        )
        lines.append(f"📁 <b>{cat_name}</b> ({len(cat_items)} ta taom)")
        
        # Add interactive category button
        cat_btn = InlineKeyboardButton(
            text=f"📂 {cat_name}",
            callback_data=f"cat:{str(cat.id)[:18]}"
        )
        cat_row.append(cat_btn)
        if len(cat_row) == 2:
            keyboard_buttons.append(cat_row)
            cat_row = []

    if cat_row:
        keyboard_buttons.append(cat_row)

    if not found_any:
        lines.append("Hozircha menyu taomlari kiritilmagan yoki yuklanmoqda.")

    raw_url = (settings.customer_app_url or "").strip().rstrip("/")
    if not raw_url or "localhost" in raw_url:
        menu_base_url = "https://menu.zaad.uz"
    else:
        menu_base_url = raw_url

    if menu_base_url.startswith("http://") and "localhost" not in menu_base_url:
        menu_base_url = "https://" + menu_base_url[len("http://"):]

    lines.append("\n━━━━━━━━━━━━━━━━━━━━")
    lines.append("🌐 <b>Onlayn menyuni ko'rish:</b>")
    lines.append(f"👉 <code>{menu_base_url}/r/{restaurant.id}</code>")

    # Add WebApp button (Telegram strictly requires HTTPS for WebAppInfo)
    if menu_base_url.startswith("https://"):
        keyboard_buttons.insert(0, [
            InlineKeyboardButton(
                text="🚀 WebApp Menyuni Ochish",
                web_app=WebAppInfo(url=f"{menu_base_url}/r/{restaurant.id}")
            )
        ])
    else:
        keyboard_buttons.insert(0, [
            InlineKeyboardButton(
                text="🌐 Menyuni Ochish",
                url=f"{menu_base_url}/r/{restaurant.id}"
            )
        ])

    return "\n".join(lines), InlineKeyboardMarkup(inline_keyboard=keyboard_buttons)


def build_router() -> Router:
    """Yangi Router instance qaytaradi. Har bot uchun alohida chaqirish kerak —
    Aiogram'da bir Router faqat bitta Dispatcher'ga biriktirilishi mumkin."""
    router = Router(name="start")

    @router.message(CommandStart())
    async def cmd_start(
        message: Message,
        db: AsyncSession,
        restaurant: Restaurant,
        restaurant_id: UUID,
        lang: Language,
        state: FSMContext,
    ) -> None:
        user = message.from_user
        if user is None:
            return
        await state.clear()
        await _ensure_bot_user(db, restaurant_id=restaurant_id, tg_user=user, lang=lang)

        # 1. Menyu va WebApp URL
        menu_text, menu_kb = await _build_menu_overview(db, restaurant, lang)
        raw_url = (settings.customer_app_url or "").strip().rstrip("/")
        base_url = "https://menu.zaad.uz" if (not raw_url or "localhost" in raw_url) else raw_url
        if base_url.startswith("http://") and "localhost" not in base_url:
            base_url = "https://" + base_url[len("http://"):]
        webapp_url = f"{base_url}/r/{restaurant.id}"

        # 2. Salomlashish va Reply Keyboard
        await message.answer(
            t(
                "start_greeting",
                lang,
                name=user.first_name or user.username or "do'st",
                restaurant=restaurant.name,
            ),
            reply_markup=main_menu_kb(lang, webapp_url=webapp_url),
        )

        # 3. To'g'ridan-to'g'ri menyu va kategoriyalar
        await message.answer(menu_text, reply_markup=menu_kb)

    def _is_menu_button(text: str | None) -> bool:
        if not text:
            return False
        return text in {
            t("btn_menu_webapp", Language.UZ),
            t("btn_menu_webapp", Language.RU),
            "🍽 Menyu & Buyurtma 🚀",
            "🍽 Меню & Заказ 🚀",
            "Menyu",
            "Меню",
        }

    @router.message(F.text.func(_is_menu_button))
    async def show_menu_overview(
        message: Message,
        db: AsyncSession,
        restaurant: Restaurant,
        lang: Language,
    ) -> None:
        menu_text, menu_kb = await _build_menu_overview(db, restaurant, lang)
        await message.answer(menu_text, reply_markup=menu_kb)

    # Category items click handler
    @router.callback_query(F.data.startswith("cat:"))
    async def show_category_items(
        call: CallbackQuery,
        db: AsyncSession,
        restaurant: Restaurant,
        lang: Language,
    ) -> None:
        if call.data is None:
            return
        cat_prefix = call.data.split(":", 1)[1]
        
        categories = list(
            (
                await db.scalars(
                    select(MenuCategory)
                    .where(
                        MenuCategory.restaurant_id == restaurant.id,
                        MenuCategory.is_active.is_(True),
                    )
                )
            ).all()
        )
        
        selected_cat = next((c for c in categories if str(c.id).startswith(cat_prefix)), None)
        if selected_cat is None:
            await call.answer("Kategoriya topilmadi", show_alert=True)
            return

        items = list(
            (
                await db.scalars(
                    select(MenuItem)
                    .where(
                        MenuItem.category_id == selected_cat.id,
                        MenuItem.is_available.is_(True),
                    )
                    .order_by(MenuItem.sort_order)
                )
            ).all()
        )

        cat_name = (
            (selected_cat.name_ru if lang == Language.RU and selected_cat.name_ru else selected_cat.name_uz)
            or selected_cat.name_uz
            or "Kategoriya"
        )
        
        lines = [f"📁 <b>{cat_name}</b> bo'limi:\n"]
        for itm in items:
            name = (
                (itm.name_ru if lang == Language.RU and itm.name_ru else itm.name_uz)
                or itm.name_uz
                or "Taom"
            )
            desc = (
                (itm.description_ru if lang == Language.RU and itm.description_ru else itm.description_uz)
                or itm.description_uz
                or ""
            )
            price = f"{int(itm.price):,}".replace(",", " ")
            lines.append(f"• <b>{name}</b> — <b>{price} so'm</b>")
            if desc:
                lines.append(f"  <i>{desc}</i>")
            lines.append("")

        if not items:
            lines.append("Bu bo'limda hozircha taomlar mavjud emas.")

        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [InlineKeyboardButton(text="⬅️ Barcha Bo'limlar", callback_data="menu:back_overview")]
            ]
        )

        if call.message is not None:
            await call.message.edit_text("\n".join(lines), reply_markup=kb)
        await call.answer()

    @router.callback_query(F.data == "menu:back_overview")
    async def back_to_menu_overview(
        call: CallbackQuery,
        db: AsyncSession,
        restaurant: Restaurant,
        lang: Language,
    ) -> None:
        menu_text, menu_kb = await _build_menu_overview(db, restaurant, lang)
        if call.message is not None:
            await call.message.edit_text(menu_text, reply_markup=menu_kb)
        await call.answer()

    @router.message(F.text.func(_is_lang_button))
    async def show_language_menu(message: Message, lang: Language) -> None:
        await message.answer(t("choose_language", lang), reply_markup=language_kb())

    @router.callback_query(F.data.startswith("lang:"))
    async def set_language(
        call: CallbackQuery,
        db: AsyncSession,
        restaurant_id: UUID,
        bot_user: BotUser | None,
    ) -> None:
        if call.data is None:
            return
        code = call.data.split(":", 1)[1]
        try:
            new_lang = Language(code)
        except ValueError:
            await call.answer()
            return

        user = call.from_user
        if bot_user is None:
            bot_user = await db.scalar(
                select(BotUser).where(
                    BotUser.restaurant_id == restaurant_id,
                    BotUser.telegram_id == user.id,
                )
            )
        if bot_user is not None:
            bot_user.language = new_lang
            await db.commit()

        if call.message is not None:
            await call.message.edit_text(t("language_changed", new_lang))
            await call.message.answer(
                t("language_changed", new_lang), reply_markup=main_menu_kb(new_lang)
            )
        await call.answer()

    def _is_ai_button(text: str | None) -> bool:
        if not text:
            return False
        return text in {
            t("btn_ai_helper", Language.UZ),
            t("btn_ai_helper", Language.RU),
        }

    @router.message(F.text.func(_is_ai_button))
    async def start_ai_chat(message: Message, state: FSMContext, lang: Language) -> None:
        await state.clear()
        await state.set_state(AiChatFSM.chatting)
        await message.answer(t("ai_chat_welcome", lang), reply_markup=ai_exit_kb(lang))

    return router
