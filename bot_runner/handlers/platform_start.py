"""Platform (Landing) bot handler'lari.

Landing sahifadagi Telegram tugma bosilganda foydalanuvchi shu botga o'tadi.
Bu bot:
1. /start — salomlashish va asosiy menyu
2. 📩 Restoraningizni qo'shish — lead oqimi (FSM)
3. ❓ Savollar — AI yordamchi
4. Barcha boshqa text — AI fallback javob
"""
import json
import logging
import re
from uuid import UUID

from aiogram import F, Router
from aiogram.filters import CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import (
    CallbackQuery,
    Contact,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
    ReplyKeyboardRemove,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import bcrypt
from aiogram import Bot

from shared.config import settings
from shared.enums import Language, AdminRole, RestaurantStatus, BotCommand
from shared.models import Lead, Restaurant, AdminUser

from shared.services.ai_service import (
    build_platform_system_prompt,
    check_rate_limit,
    generate_response_async,
)
from shared.services.redis_client import get_redis

logger = logging.getLogger("bot_runner.handlers.platform_start")

SUPER_WS_CHANNEL = "super_ws_events"


# ===== i18n (platform bot uchun mahalliy) =====

PLATFORM_MESSAGES: dict[str, dict[Language, str]] = {
    "start_greeting": {
        Language.UZ: (
            "Assalomu alaykum, {name}! 👋\n\n"
            "Men <b>ZAAD</b> platformasining AI yordamchisiman.\n\n"
            "🤖 Men sizga platformamiz haqida barcha savollaringizga javob bera olaman!\n\n"
            "Quyidagi tugmalardan birini tanlang yoki shunchaki savol yozing:"
        ),
        Language.RU: (
            "Здравствуйте, {name}! 👋\n\n"
            "Я AI-помощник платформы <b>ZAAD</b>.\n\n"
            "🤖 Я могу ответить на любые вопросы о нашей платформе!\n\n"
            "Выберите один из пунктов меню или просто задайте вопрос:"
        ),
    },
    "btn_add_restaurant": {
        Language.UZ: "📩 Restoraningizni qo'shish",
        Language.RU: "📩 Подключить ресторан",
    },
    "btn_about": {
        Language.UZ: "ℹ️ Platforma haqida",
        Language.RU: "ℹ️ О платформе",
    },
    "btn_pricing": {
        Language.UZ: "💰 Narxlar",
        Language.RU: "💰 Цены",
    },
    "btn_language": {
        Language.UZ: "🌐 Til",
        Language.RU: "🌐 Язык",
    },
    "about_text": {
        Language.UZ: (
            "ℹ️ <b>ZAAD</b> — zamonaviy restoran boshqaruv platformasi\n\n"
            "🍽 <b>Smart QR & NFC menyu</b> — mijozlar stoldagi QR kodni skanerlab yoki NFC tekkizib buyurtma beradi\n"
            "📊 <b>Real-time panel</b> — buyurtmalar, oshxona, kassir bir joyda\n"
            "📅 <b>Telegram Web App & Bron</b> — mijozlar bot orqali oldindan stol bron qiladi va taom tanlaydi\n"
            "⭐ <b>Loyalty tizimi</b> — sodiq mijozlarga ballar beriladi\n"
            "💰 <b>Moliyaviy hisobot</b> — daromad, xarajat, oylik statistika\n"
            "👨‍🍳 <b>Oshxona tizimi</b> — real-time buyurtma holati\n"
            "📈 <b>Analitika</b> — eng ko'p sotilgan taomlar\n\n"
            "Platforma restoran egalariga barcha jarayonlarni avtomatlashtirishga yordam beradi!"
        ),
        Language.RU: (
            "ℹ️ <b>ZAAD</b> — современная платформа управления рестораном\n\n"
            "🍽 <b>Smart QR & NFC меню</b> — гости сканируют QR на столе или прикладывают телефон и заказывают\n"
            "📊 <b>Панель в реальном времени</b> — заказы, кухня, касса — всё в одном месте\n"
            "📅 <b>Бронирование через Telegram Web App</b> — гости бронируют столы и выбирают блюда\n"
            "⭐ <b>Программа лояльности</b> — баллы для постоянных клиентов\n"
            "💰 <b>Финансовые отчёты</b> — доход, расходы, статистика за месяц\n"
            "👨‍🍳 <b>Кухня и официанты</b> — статус заказа в реальном времени\n"
            "📈 <b>Аналитика</b> — самые продаваемые блюда\n\n"
            "Платформа помогает ресторанам автоматизировать все процессы!"
        ),
    },
    "pricing_text": {
        Language.UZ: (
            "💰 <b>Tariflar</b>\n\n"
            "🟢 <b>Boshlang'ich</b> — 200,000 so'm/oy\n"
            "  • 1 filial\n"
            "  • QR menyu + buyurtma\n"
            "  • Telegram bron boti\n"
            "  • Asosiy statistika\n\n"
            "🔵 <b>Professional</b> — 500,000 so'm/oy\n"
            "  • 3 gacha filial\n"
            "  • Barcha funksiyalar\n"
            "  • Loyalty tizimi\n"
            "  • Kengaytirilgan analitika\n"
            "  • AI yordamchi\n\n"
            "🟣 <b>Enterprise</b> — Kelishilgan narx\n"
            "  • Cheksiz filial\n"
            "  • Shaxsiy sozlamalar\n"
            "  • Maxsus integratsiyalar\n"
            "  • 24/7 qo'llab-quvvatlash\n\n"
            "Boshlash uchun 📩 tugmasini bosing!"
        ),
        Language.RU: (
            "💰 <b>Тарифы</b>\n\n"
            "🟢 <b>Начальный</b> — 200,000 сум/мес\n"
            "  • 1 филиал\n"
            "  • QR-меню + заказы\n"
            "  • Telegram-бот для бронирования\n"
            "  • Базовая статистика\n\n"
            "🔵 <b>Профессиональный</b> — 500,000 сум/мес\n"
            "  • До 3 филиалов\n"
            "  • Все функции\n"
            "  • Программа лояльности\n"
            "  • Расширенная аналитика\n"
            "  • AI-помощник\n\n"
            "🟣 <b>Корпоративный</b> — По договорённости\n"
            "  • Безлимит филиалов\n"
            "  • Индивидуальные настройки\n"
            "  • Специальные интеграции\n"
            "  • Поддержка 24/7\n\n"
            "Для подключения нажмите 📩!"
        ),
    },
    "lead_intro": {
        Language.UZ: (
            "👋 <b>Ajoyib!</b> Restoraningizni platformamizga ulash va login/parol yaratish uchun quyidagi ma'lumotlarni kiriting.\n\n"
            "Foydalanuvchi ismingiz (Ism Familiya):"
        ),
        Language.RU: (
            "👋 <b>Отлично!</b> Чтобы подключить ваш ресторан и создать логин/пароль, введите следующие данные.\n\n"
            "Ваше имя (Имя Фамилия):"
        ),
    },
    "lead_ask_phone": {
        Language.UZ: "📱 Telefon raqamingizni yuboring:",
        Language.RU: "📱 Отправьте ваш номер телефона:",
    },
    "lead_ask_restaurant": {
        Language.UZ: "🏪 Restoraningiz nomi qanday?",
        Language.RU: "🏪 Как называется ваш ресторан?",
    },
    "lead_ask_token": {
        Language.UZ: (
            "🤖 Restoran Telegram boti tokenini kiriting (@BotFather orqali yaratilgan token):\n\n"
            "Misol: <code>123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ</code>"
        ),
        Language.RU: (
            "🤖 Введите токен Telegram-бота вашего ресторана (токен, созданный через @BotFather):\n\n"
            "Пример: <code>123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ</code>"
        ),
    },
    "lead_invalid_token": {
        Language.UZ: "❌ Noto'g'ri yoki faol bo'lmagan bot token. Iltimos, tekshirib qaytadan kiriting:",
        Language.RU: "❌ Неверный или неактивный токен бота. Пожалуйста, проверьте и введите снова:",
    },
    "lead_ask_username": {
        Language.UZ: "👤 Admin paneli uchun login (username) kiriting (kamida 3 ta belgi, faqat harf va sonlar):",
        Language.RU: "👤 Введите логин (username) для админ-панели (минимум 3 символа, только буквы и цифры):",
    },
    "lead_invalid_username": {
        Language.UZ: "❌ Bu login allaqachon band yoki noto'g'ri kiritildi. Iltimos, boshqa login yozing:",
        Language.RU: "❌ Этот логин уже занят или введен неверно. Пожалуйста, введите другой логин:",
    },
    "lead_ask_password": {
        Language.UZ: "🔑 Admin paneli uchun parol (password) kiriting (kamida 6 ta belgi):",
        Language.RU: "🔑 Введите пароль (password) для админ-панели (минимум 6 символов):",
    },
    "lead_invalid_password": {
        Language.UZ: "❌ Parol juda qisqa. Kamida 6 ta belgi bo'lishi kerak. Qaytadan kiriting:",
        Language.RU: "❌ Пароль слишком короткий. Должно быть не менее 6 символов. Введите снова:",
    },
    "lead_summary": {
        Language.UZ: (
            "📋 <b>Restoran va Admin tafsilotlari:</b>\n\n"
            "👤 Admin: <b>{name}</b>\n"
            "📱 Telefon: <b>{phone}</b>\n"
            "🏪 Restoran: <b>{restaurant}</b>\n"
            "🤖 Bot: <b>@{bot_username}</b>\n"
            "💻 Admin Login: <code>{username}</code>\n"
            "🔑 Admin Parol: <code>{password}</code>\n\n"
            "Platformaga qo'shishni tasdiqlaysizmi?"
        ),
        Language.RU: (
            "📋 <b>Данные ресторана и админа:</b>\n\n"
            "👤 Админ: <b>{name}</b>\n"
            "📱 Телефон: <b>{phone}</b>\n"
            "🏪 Ресторан: <b>{restaurant}</b>\n"
            "🤖 Бот: <b>@{bot_username}</b>\n"
            "💻 Логин админа: <code>{username}</code>\n"
            "🔑 Пароль админа: <code>{password}</code>\n\n"
            "Подтверждаете добавление на платформу?"
        ),
    },
    "lead_sent": {
        Language.UZ: (
            "🎉 <b>Tabriklaymiz! Restoraningiz muvaffaqiyatli qo'shildi!</b>\n\n"
            "💻 Admin panel: http://localhost:5173\n"
            "👤 Login: <code>{username}</code>\n"
            "🔑 Parol: <code>{password}</code>\n\n"
            "Bot ham ishga tushdi: @{bot_username}\n"
            "Tizimga kirib menyularni, stollarni sozlashni boshlashingiz mumkin. 🚀"
        ),
        Language.RU: (
            "🎉 <b>Поздравляем! Ваш ресторан успешно добавлен!</b>\n\n"
            "💻 Админ-панель: http://localhost:5173\n"
            "👤 Логин: <code>{username}</code>\n"
            "🔑 Пароль: <code>{password}</code>\n\n"
            "Бот также запущен: @{bot_username}\n"
            "Вы можете войти в систему и начать настройку меню и столов. 🚀"
        ),
    },
    "lead_cancelled": {
        Language.UZ: "❌ Platformaga qo'shish bekor qilindi.",
        Language.RU: "❌ Добавление на платформу отменено.",
    },
    "lead_invalid_name": {
        Language.UZ: "❌ Iltimos, haqiqiy ismni kiriting (kamida 2 belgi).",
        Language.RU: "❌ Введите настоящее имя (минимум 2 символа).",
    },
    "btn_send_phone": {
        Language.UZ: "📱 Telefon raqamni yuborish",
        Language.RU: "📱 Отправить номер",
    },
    "btn_skip": {
        Language.UZ: "⏭ O'tkazib yuborish",
        Language.RU: "⏭ Пропустить",
    },
    "btn_confirm": {
        Language.UZ: "✅ Tasdiqlash",
        Language.RU: "✅ Подтвердить",
    },
    "btn_cancel": {
        Language.UZ: "❌ Bekor qilish",
        Language.RU: "❌ Отмена",
    },
    "choose_language": {
        Language.UZ: "Tilni tanlang:",
        Language.RU: "Выберите язык:",
    },
    "language_changed": {
        Language.UZ: "✅ Til o'zbekchaga o'zgartirildi.",
        Language.RU: "✅ Язык изменён на русский.",
    },
    "ai_thinking": {
        Language.UZ: "🤔 O'ylayapman...",
        Language.RU: "🤔 Думаю...",
    },
    "ai_error": {
        Language.UZ: (
            "Kechirasiz, hozir javob bera olmadim. 😔\n"
            "Iltimos, keyinroq urinib ko'ring yoki 📩 tugmasini bosib murojaat qiling."
        ),
        Language.RU: (
            "Извините, не смог ответить. 😔\n"
            "Попробуйте позже или нажмите 📩 чтобы оставить заявку."
        ),
    },
    "ai_rate_limited": {
        Language.UZ: "⏳ Biroz kutib turing, ko'p so'rov yubordingiz. 1 daqiqadan keyin urinib ko'ring.",
        Language.RU: "⏳ Подождите немного, слишком много запросов. Попробуйте через минуту.",
    },
}


def pt(key: str, lang: Language, **kwargs) -> str:
    """Platform bot i18n helper."""
    template = PLATFORM_MESSAGES[key][lang]
    return template.format(**kwargs) if kwargs else template


# ===== FSM States =====

class PlatformLeadFSM(StatesGroup):
    asking_name = State()
    asking_phone = State()
    asking_restaurant = State()
    asking_bot_token = State()
    asking_admin_username = State()
    asking_admin_password = State()
    confirming = State()


# ===== Keyboards =====

def platform_main_menu_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text=pt("btn_add_restaurant", lang))],
            [
                KeyboardButton(text=pt("btn_about", lang)),
                KeyboardButton(text=pt("btn_pricing", lang)),
            ],
            [KeyboardButton(text=pt("btn_language", lang))],
        ],
        resize_keyboard=True,
    )


def language_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="🇺🇿 O'zbek", callback_data="plang:uz"),
                InlineKeyboardButton(text="🇷🇺 Русский", callback_data="plang:ru"),
            ]
        ]
    )


def phone_request_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text=pt("btn_send_phone", lang), request_contact=True)],
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def skip_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=pt("btn_skip", lang))]],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def confirm_kb(lang: Language) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text=pt("btn_confirm", lang), callback_data="plead:confirm"
                ),
                InlineKeyboardButton(
                    text=pt("btn_cancel", lang), callback_data="plead:cancel"
                ),
            ]
        ]
    )


# ===== Helper — til aniqlash (platform bot uchun Redis cache) =====

_LANG_KEY = "platform_bot:lang:{user_id}"


async def _get_user_lang(user_id: int, tg_lang_code: str | None = None) -> Language:
    """Redis'dan foydalanuvchi tilini olish."""
    r = get_redis()
    cached = await r.get(_LANG_KEY.format(user_id=user_id))
    if cached:
        try:
            return Language(cached)
        except ValueError:
            pass
    if tg_lang_code and tg_lang_code.startswith("ru"):
        return Language.RU
    return Language.UZ


async def _set_user_lang(user_id: int, lang: Language) -> None:
    r = get_redis()
    await r.set(_LANG_KEY.format(user_id=user_id), lang.value, ex=86400 * 30)


# ===== Button matchers =====

def _is_add_restaurant_btn(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        pt("btn_add_restaurant", Language.UZ),
        pt("btn_add_restaurant", Language.RU),
    }


def _is_about_btn(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        pt("btn_about", Language.UZ),
        pt("btn_about", Language.RU),
    }


def _is_pricing_btn(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        pt("btn_pricing", Language.UZ),
        pt("btn_pricing", Language.RU),
    }


def _is_language_btn(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        pt("btn_language", Language.UZ),
        pt("btn_language", Language.RU),
    }


def _is_skip_btn(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        pt("btn_skip", Language.UZ),
        pt("btn_skip", Language.RU),
    }


def _clean_for_telegram(text: str) -> str:
    """Gemini javobini Telegram HTML uchun tozalash."""
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)
    text = re.sub(r"`(.+?)`", r"<code>\1</code>", text)
    text = re.sub(r"^#{1,3}\s*(.+)$", r"<b>\1</b>", text, flags=re.MULTILINE)
    return text.strip()


# ===== Build Router =====

def build_router() -> Router:
    """Platform bot router."""
    router = Router(name="platform")

    # ----- /start -----
    @router.message(CommandStart())
    async def cmd_start(message: Message, state: FSMContext) -> None:
        user = message.from_user
        if user is None:
            return
        await state.clear()
        lang = await _get_user_lang(
            user.id, user.language_code
        )
        await message.answer(
            pt("start_greeting", lang, name=user.first_name or "do'st"),
            reply_markup=platform_main_menu_kb(lang),
        )

    # ----- Platforma haqida -----
    @router.message(F.text.func(_is_about_btn))
    async def show_about(message: Message) -> None:
        user = message.from_user
        if user is None:
            return
        lang = await _get_user_lang(user.id)
        await message.answer(pt("about_text", lang))

    # ----- Narxlar -----
    @router.message(F.text.func(_is_pricing_btn))
    async def show_pricing(message: Message) -> None:
        user = message.from_user
        if user is None:
            return
        lang = await _get_user_lang(user.id)
        await message.answer(pt("pricing_text", lang))

    # ----- Til -----
    @router.message(F.text.func(_is_language_btn))
    async def show_language_menu(message: Message) -> None:
        user = message.from_user
        if user is None:
            return
        lang = await _get_user_lang(user.id)
        await message.answer(pt("choose_language", lang), reply_markup=language_kb())

    @router.callback_query(F.data.startswith("plang:"))
    async def set_language(call: CallbackQuery) -> None:
        if call.data is None or call.from_user is None:
            await call.answer()
            return
        code = call.data.split(":", 1)[1]
        try:
            new_lang = Language(code)
        except ValueError:
            await call.answer()
            return
        await _set_user_lang(call.from_user.id, new_lang)
        if call.message is not None:
            await call.message.edit_text(pt("language_changed", new_lang))
            await call.message.answer(
                pt("language_changed", new_lang),
                reply_markup=platform_main_menu_kb(new_lang),
            )
        await call.answer()

    # ===== Lead FSM =====

    @router.message(F.text.func(_is_add_restaurant_btn))
    async def start_lead(message: Message, state: FSMContext) -> None:
        user = message.from_user
        if user is None:
            return
        lang = await _get_user_lang(user.id)
        await state.clear()
        await state.set_state(PlatformLeadFSM.asking_name)
        await state.update_data(lang=lang.value)
        await message.answer(pt("lead_intro", lang))

    @router.message(PlatformLeadFSM.asking_name)
    async def on_name(message: Message, state: FSMContext) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        name = (message.text or "").strip()
        if len(name) < 2:
            await message.answer(pt("lead_invalid_name", lang))
            return
        await state.update_data(name=name)
        await state.set_state(PlatformLeadFSM.asking_phone)
        await message.answer(
            pt("lead_ask_phone", lang), reply_markup=phone_request_kb(lang)
        )

    @router.message(PlatformLeadFSM.asking_phone, F.contact)
    async def on_phone_contact(message: Message, state: FSMContext) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        contact: Contact = message.contact  # type: ignore
        await state.update_data(phone=contact.phone_number)
        await state.set_state(PlatformLeadFSM.asking_restaurant)
        await message.answer(
            pt("lead_ask_restaurant", lang), reply_markup=ReplyKeyboardRemove()
        )

    @router.message(PlatformLeadFSM.asking_phone)
    async def on_phone_text(message: Message, state: FSMContext) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        txt = (message.text or "").strip()
        if len(txt) < 4:
            return
        await state.update_data(phone=txt)
        await state.set_state(PlatformLeadFSM.asking_restaurant)
        await message.answer(
            pt("lead_ask_restaurant", lang), reply_markup=ReplyKeyboardRemove()
        )

    @router.message(PlatformLeadFSM.asking_restaurant)
    async def on_restaurant(message: Message, state: FSMContext) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        resto_name = (message.text or "").strip()
        if not resto_name:
            return
        await state.update_data(restaurant=resto_name)
        await state.set_state(PlatformLeadFSM.asking_bot_token)
        await message.answer(pt("lead_ask_token", lang))

    @router.message(PlatformLeadFSM.asking_bot_token)
    async def on_bot_token(message: Message, state: FSMContext, db: AsyncSession) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        token = (message.text or "").strip()
        
        # Token format check
        if ":" not in token or len(token) < 20:
            await message.answer(pt("lead_invalid_token", lang))
            return
            
        # Check database for uniqueness
        existing = await db.scalar(
            select(Restaurant).where(Restaurant.bot_token == token)
        )
        if existing:
            await message.answer(
                pt("lead_invalid_token", lang) + " (Token allaqachon ishlatilgan)"
            )
            return

        # Request checkMe to telegram API
        bot = Bot(token=token)
        try:
            me = await bot.get_me()
            await bot.session.close()
            bot_username = me.username
        except Exception:
            await bot.session.close()
            await message.answer(pt("lead_invalid_token", lang))
            return

        await state.update_data(bot_token=token, bot_username=bot_username)
        await state.set_state(PlatformLeadFSM.asking_admin_username)
        await message.answer(pt("lead_ask_username", lang))

    @router.message(PlatformLeadFSM.asking_admin_username)
    async def on_admin_username(message: Message, state: FSMContext, db: AsyncSession) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        username = (message.text or "").strip().lower()
        
        # Format check
        if len(username) < 3 or not re.match(r"^[a-z0-9_]+$", username):
            await message.answer(pt("lead_invalid_username", lang))
            return

        # DB uniqueness check
        existing = await db.scalar(
            select(AdminUser).where(AdminUser.username == username)
        )
        if existing:
            await message.answer(pt("lead_invalid_username", lang))
            return

        await state.update_data(admin_username=username)
        await state.set_state(PlatformLeadFSM.asking_admin_password)
        await message.answer(pt("lead_ask_password", lang))

    @router.message(PlatformLeadFSM.asking_admin_password)
    async def on_admin_password(message: Message, state: FSMContext) -> None:
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))
        password = (message.text or "").strip()
        
        if len(password) < 6:
            await message.answer(pt("lead_invalid_password", lang))
            return

        await state.update_data(admin_password=password)
        await state.set_state(PlatformLeadFSM.confirming)
        
        updated_data = await state.get_data()
        await message.answer(
            pt(
                "lead_summary",
                lang,
                name=updated_data["name"],
                phone=updated_data["phone"],
                restaurant=updated_data["restaurant"],
                bot_username=updated_data["bot_username"],
                username=updated_data["admin_username"],
                password=updated_data["admin_password"],
            ),
            reply_markup=confirm_kb(lang),
        )

    @router.callback_query(F.data == "plead:confirm", PlatformLeadFSM.confirming)
    async def confirm_lead(
        call: CallbackQuery,
        state: FSMContext,
        db: AsyncSession,
    ) -> None:
        if call.message is None or call.from_user is None:
            await call.answer()
            return
        data = await state.get_data()
        lang = Language(data.get("lang", "uz"))

        # Create Restaurant
        resto = Restaurant(
            name=data["restaurant"],
            bot_token=data["bot_token"],
            bot_username=data["bot_username"],
            phone=data["phone"],
            default_language=lang,
            status=RestaurantStatus.ACTIVE,
        )
        db.add(resto)
        try:
            await db.flush()
        except Exception as e:
            await db.rollback()
            await call.message.answer(
                pt("ai_error", lang) + f" (DB Error: {e})"
            )
            await state.clear()
            await call.answer()
            return

        # Hash password and create AdminUser
        hashed_pw = bcrypt.hashpw(
            data["admin_password"].encode("utf-8"), bcrypt.gensalt()
        ).decode("utf-8")
        
        admin = AdminUser(
            restaurant_id=resto.id,
            username=data["admin_username"],
            password_hash=hashed_pw,
            full_name=data["name"],
            role=AdminRole.RESTAURANT_ADMIN,
            is_active=True,
        )
        db.add(admin)
        await db.commit()

        # Publish ADD_BOT command to Redis bot runner IPC
        try:
            r = get_redis()
            await r.publish(
                settings.bot_ipc_channel,
                json.dumps(
                    {
                        "action": BotCommand.ADD_BOT.value,
                        "restaurant_id": str(resto.id),
                        "bot_token": data["bot_token"],
                    }
                ),
            )
        except Exception as e:
            logger.warning("bot runner IPC publish error: %s", e)

        # Notify user of success
        await call.message.answer(
            pt(
                "lead_sent",
                lang,
                bot_username=data["bot_username"],
                username=data["admin_username"],
                password=data["admin_password"],
            ),
            reply_markup=platform_main_menu_kb(lang),
        )
        await state.clear()
        await call.answer()

    @router.callback_query(F.data == "plead:cancel")
    async def cancel_lead(call: CallbackQuery, state: FSMContext) -> None:
        if call.from_user is None:
            await call.answer()
            return
        lang = await _get_user_lang(call.from_user.id)
        await state.clear()
        if call.message is not None:
            await call.message.answer(
                pt("lead_cancelled", lang),
                reply_markup=platform_main_menu_kb(lang),
            )
        await call.answer()


    # ===== AI Fallback — barcha boshqa text xabarlar =====

    @router.message(F.text)
    async def ai_fallback(message: Message, state: FSMContext) -> None:
        user = message.from_user
        if user is None or not message.text:
            return

        lang = await _get_user_lang(user.id)

        # AI o'chirilgan bo'lsa (ikkala key ham yo'q)
        if not settings.gemini_api_key and not settings.groq_api_key:
            await message.answer(pt("ai_error", lang))
            return

        # Rate limit
        allowed = await check_rate_limit(user.id)
        if not allowed:
            await message.answer(pt("ai_rate_limited", lang))
            return

        # "Typing..." ko'rsatish
        await message.bot.send_chat_action(chat_id=message.chat.id, action="typing")


        # AI javob
        system_prompt = build_platform_system_prompt(lang.value)
        ai_text = await generate_response_async(
            user_id=user.id,
            user_message=message.text,
            system_prompt=system_prompt,
        )

        if ai_text:
            cleaned = _clean_for_telegram(ai_text)
            await message.answer(cleaned)
        else:
            await message.answer(pt("ai_error", lang))

    return router
