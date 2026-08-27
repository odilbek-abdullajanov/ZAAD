"""Bot Lead FSM — landing page murojaat oqimi.

Mijoz `/start lead` deep-link orqali keladi yoki main_menu'da "Restoraningizni qo'shish"
tugmasini bosadi. FSM: ism → telefon → restoran nomi → tasdiq.
"""
import json
import logging

from aiogram import F, Router
from aiogram.filters import CommandObject, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Contact, InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, Message, ReplyKeyboardMarkup, ReplyKeyboardRemove
from sqlalchemy.ext.asyncio import AsyncSession

from bot_runner.i18n import t
from bot_runner.states import LeadFSM
from shared.enums import Language
from shared.models import Lead
from shared.models.lead import LeadSource, LeadStatus
from shared.services.redis_client import get_redis

logger = logging.getLogger(__name__)

SUPER_WS_CHANNEL = "super_ws_events"


def _is_lead_button(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        t("btn_lead", Language.UZ),
        t("btn_lead", Language.RU),
    }


def _phone_request_kb(lang: Language) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [
                KeyboardButton(
                    text=t("btn_send_phone", lang), request_contact=True
                )
            ]
        ],
        resize_keyboard=True,
        one_time_keyboard=True,
    )


def _confirm_kb(lang: Language) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text=t("btn_confirm", lang), callback_data="lead:confirm"
                ),
                InlineKeyboardButton(
                    text=t("btn_cancel", lang), callback_data="lead:cancel"
                ),
            ]
        ]
    )


def build_router() -> Router:
    """Yangi Router instance qaytaradi. Har bot uchun alohida chaqirish kerak."""
    router = Router(name="lead")

    @router.message(CommandStart(deep_link=True))
    async def cmd_start_lead(
        message: Message,
        command: CommandObject,
        state: FSMContext,
        lang: Language,
    ) -> None:
        """`/start lead` deep-link orqali kelganda lead oqimini boshlash."""
        if (command.args or "").strip() != "lead":
            return  # Boshqa deep-link — qoldiramiz, boshqa handler oladi
        await state.clear()
        await state.set_state(LeadFSM.asking_name)
        await message.answer(t("lead_intro", lang))

    @router.message(F.text.func(_is_lead_button))
    async def start_lead(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        await state.clear()
        await state.set_state(LeadFSM.asking_name)
        await message.answer(t("lead_intro", lang))

    @router.message(LeadFSM.asking_name)
    async def on_name(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        name = (message.text or "").strip()
        if len(name) < 2:
            await message.answer(t("lead_invalid_name", lang))
            return
        await state.update_data(name=name)
        await state.set_state(LeadFSM.asking_phone)
        await message.answer(
            t("lead_ask_phone", lang), reply_markup=_phone_request_kb(lang)
        )

    @router.message(LeadFSM.asking_phone, F.contact)
    async def on_phone_contact(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        contact: Contact = message.contact  # type: ignore
        await state.update_data(phone=contact.phone_number)
        await state.set_state(LeadFSM.asking_restaurant)
        await message.answer(
            t("lead_ask_restaurant", lang), reply_markup=ReplyKeyboardRemove()
        )

    @router.message(LeadFSM.asking_phone)
    async def on_phone_text(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        txt = (message.text or "").strip()
        if len(txt) < 4:
            return
        await state.update_data(phone=txt)
        await state.set_state(LeadFSM.asking_restaurant)
        await message.answer(
            t("lead_ask_restaurant", lang), reply_markup=ReplyKeyboardRemove()
        )

    @router.message(LeadFSM.asking_restaurant)
    async def on_restaurant(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        resto_name = (message.text or "").strip()
        if not resto_name:
            return
        await state.update_data(restaurant=resto_name)
        await state.set_state(LeadFSM.confirming)
        data = await state.get_data()
        await message.answer(
            t(
                "lead_summary",
                lang,
                name=data["name"],
                phone=data["phone"],
                restaurant=resto_name,
            ),
            reply_markup=_confirm_kb(lang),
        )

    @router.callback_query(F.data == "lead:confirm", LeadFSM.confirming)
    async def confirm_lead(
        call: CallbackQuery,
        state: FSMContext,
        db: AsyncSession,
        lang: Language,
    ) -> None:
        if call.message is None or call.from_user is None:
            await call.answer()
            return
        data = await state.get_data()

        lead = Lead(
            name=data["name"],
            phone=data["phone"],
            restaurant_name=data.get("restaurant"),
            source=LeadSource.TELEGRAM_BOT.value,
            status=LeadStatus.NEW.value,
            telegram_user_id=call.from_user.id,
        )
        db.add(lead)
        await db.commit()
        await db.refresh(lead)

        # Super admin'ga real-time WS event
        try:
            r = get_redis()
            await r.publish(
                SUPER_WS_CHANNEL,
                json.dumps(
                    {
                        "type": "lead_created",
                        "payload": {
                            "lead_id": str(lead.id),
                            "name": lead.name,
                            "phone": lead.phone,
                            "restaurant_name": lead.restaurant_name,
                            "source": lead.source,
                            "created_at": lead.created_at.isoformat(),
                        },
                    }
                ),
            )
        except Exception as e:
            logger.warning("super WS lead publish xato: %s", e)

        # Telegram notify (PlatformSetting.lead_bot_token orqali)
        try:
            from shared.services.lead_notify import notify_super_admin_lead

            await notify_super_admin_lead(db, lead)
        except Exception as e:
            logger.warning("Telegram notify lead xato: %s", e)

        await call.message.answer(t("lead_sent", lang))
        await state.clear()
        await call.answer()

    @router.callback_query(F.data == "lead:cancel")
    async def cancel_lead(
        call: CallbackQuery, state: FSMContext, lang: Language
    ) -> None:
        await state.clear()
        if call.message is not None:
            await call.message.answer(t("lead_cancelled", lang))
        await call.answer()

    return router
