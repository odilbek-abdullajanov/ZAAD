"""Bot reservation FSM.

User flow:
1. "Bron qilish" tugmasi -> sana tanlash
2. Vaqt sloti tanlash (30 daq qadam)
3. Kishi soni (matn)
4. Ism (matn, BotUser'dan auto-fill)
5. Telefon (contact button yoki matn)
6. Izoh (matn yoki skip)
7. Tasdiqlash -> backend service'ga yuborish
"""
from datetime import date as date_cls
from datetime import datetime, time, timedelta, timezone
from uuid import UUID

from aiogram import F, Router
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Contact, Message
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.services.reservation_service import (
    ReservationError,
    create_reservation_from_bot,
)
from bot_runner.i18n import t
from bot_runner.keyboards import (
    main_menu_kb,
    phone_request_kb,
    reservation_confirm_kb,
    reservation_date_kb,
    reservation_time_kb,
    skip_kb,
)
from bot_runner.states import ReservationFSM
from shared.enums import Language
from shared.models.bot_user import BotUser
from shared.models.restaurant import Restaurant


def _is_reserve_button(text: str | None) -> bool:
    if not text:
        return False
    return text in {
        t("btn_reserve", Language.UZ),
        t("btn_reserve", Language.RU),
    }


def _is_skip(text: str | None) -> bool:
    if not text:
        return False
    return text in {t("btn_skip", Language.UZ), t("btn_skip", Language.RU)}


def _build_time_slots(open_hhmm: str, close_hhmm: str, step_min: int = 30) -> list[str]:
    o_h, o_m = (int(x) for x in open_hhmm.split(":"))
    c_h, c_m = (int(x) for x in close_hhmm.split(":"))
    cur = datetime(2000, 1, 1, o_h, o_m)
    end = datetime(2000, 1, 1, c_h, c_m)
    if end <= cur:
        end += timedelta(days=1)
    out = []
    while cur < end:
        out.append(cur.strftime("%H:%M"))
        cur += timedelta(minutes=step_min)
    return out


def build_router() -> Router:
    """Yangi Router instance qaytaradi. Har bot uchun alohida chaqirish kerak."""
    router = Router(name="reservation")

    @router.message(F.text.func(_is_reserve_button))
    async def start_reservation(message: Message, state: FSMContext, lang: Language) -> None:
        await state.clear()
        await state.set_state(ReservationFSM.choosing_date)
        await message.answer(
            t("reservation_intro", lang), reply_markup=reservation_date_kb(lang)
        )

    @router.callback_query(F.data.startswith("resv_date:"), ReservationFSM.choosing_date)
    async def on_date_chosen(
        call: CallbackQuery,
        state: FSMContext,
        restaurant: Restaurant,
        lang: Language,
    ) -> None:
        if call.data is None or call.message is None:
            await call.answer()
            return
        iso = call.data.split(":", 1)[1]
        try:
            date_cls.fromisoformat(iso)
        except ValueError:
            await call.answer()
            return

        slots = _build_time_slots(restaurant.working_hours_open, restaurant.working_hours_close)
        await state.update_data(chosen_date=iso)
        await state.set_state(ReservationFSM.choosing_time)
        await call.message.edit_text(
            t(
                "reservation_choose_time",
                lang,
                open=restaurant.working_hours_open,
                close=restaurant.working_hours_close,
                advance=restaurant.reservation_advance_min_hours,
            ),
            reply_markup=reservation_time_kb(lang, slots, iso),
        )
        await call.answer()

    @router.callback_query(F.data.startswith("resv_time:"), ReservationFSM.choosing_time)
    async def on_time_chosen(
        call: CallbackQuery,
        state: FSMContext,
        restaurant: Restaurant,
        lang: Language,
    ) -> None:
        if call.data is None or call.message is None:
            await call.answer()
            return
        parts = call.data.split(":", 2)
        if len(parts) < 3:
            await call.answer()
            return
        iso_date, hhmm = parts[1], parts[2]
        try:
            chosen_date = date_cls.fromisoformat(iso_date)
            h, m = (int(x) for x in hhmm.split(":"))
            reserved_for = datetime.combine(chosen_date, time(h, m), tzinfo=timezone.utc)
        except ValueError:
            await call.answer()
            return

        now = datetime.now(timezone.utc)
        if reserved_for - now < timedelta(hours=restaurant.reservation_advance_min_hours):
            await call.message.answer(
                t(
                    "reservation_too_soon",
                    lang,
                    hours=restaurant.reservation_advance_min_hours,
                )
            )
            return

        await state.update_data(reserved_for=reserved_for.isoformat())
        await state.set_state(ReservationFSM.asking_people)
        await call.message.edit_text(t("reservation_ask_people", lang))
        await call.answer()

    @router.message(ReservationFSM.asking_people)
    async def on_people(message: Message, state: FSMContext, lang: Language) -> None:
        txt = (message.text or "").strip()
        try:
            people = int(txt)
        except ValueError:
            await message.answer(t("reservation_invalid_people", lang))
            return
        if not (1 <= people <= 50):
            await message.answer(t("reservation_invalid_people", lang))
            return

        await state.update_data(people=people)
        await state.set_state(ReservationFSM.asking_name)
        await message.answer(t("reservation_ask_name", lang))

    @router.message(ReservationFSM.asking_name)
    async def on_name(message: Message, state: FSMContext, lang: Language) -> None:
        name = (message.text or "").strip()
        if not name:
            return
        await state.update_data(name=name)
        await state.set_state(ReservationFSM.asking_phone)
        await message.answer(
            t("reservation_ask_phone", lang), reply_markup=phone_request_kb(lang)
        )

    @router.message(ReservationFSM.asking_phone, F.contact)
    async def on_phone_contact(
        message: Message, state: FSMContext, lang: Language
    ) -> None:
        contact: Contact = message.contact  # type: ignore
        await state.update_data(phone=contact.phone_number)
        await state.set_state(ReservationFSM.asking_note)
        await message.answer(t("reservation_ask_note", lang), reply_markup=skip_kb(lang))

    @router.message(ReservationFSM.asking_phone)
    async def on_phone_text(message: Message, state: FSMContext, lang: Language) -> None:
        txt = (message.text or "").strip()
        if not txt:
            return
        if _is_skip(txt):
            await state.update_data(phone="")
        else:
            await state.update_data(phone=txt)
        await state.set_state(ReservationFSM.asking_note)
        await message.answer(t("reservation_ask_note", lang), reply_markup=skip_kb(lang))

    @router.message(ReservationFSM.asking_note)
    async def on_note(message: Message, state: FSMContext, lang: Language) -> None:
        txt = (message.text or "").strip()
        note = None if _is_skip(txt) else txt or None
        data = await state.get_data()
        await state.update_data(note=note)
        await state.set_state(ReservationFSM.confirming)

        reserved_for = datetime.fromisoformat(data["reserved_for"])
        note_line = (
            f"Izoh: {note}\n"
            if note and lang == Language.UZ
            else (f"Комментарий: {note}\n" if note else "")
        )
        await message.answer(
            t(
                "reservation_summary",
                lang,
                when=reserved_for.strftime("%Y-%m-%d %H:%M"),
                people=data["people"],
                name=data["name"],
                phone=data.get("phone") or "—",
                note_line=note_line,
            ),
            reply_markup=reservation_confirm_kb(lang),
        )

    @router.callback_query(F.data == "resv:confirm", ReservationFSM.confirming)
    async def confirm_reservation(
        call: CallbackQuery,
        state: FSMContext,
        db: AsyncSession,
        restaurant: Restaurant,
        restaurant_id: UUID,
        lang: Language,
    ) -> None:
        if call.message is None or call.from_user is None:
            await call.answer()
            return
        data = await state.get_data()

        bot_user = await db.scalar(
            select(BotUser).where(
                BotUser.restaurant_id == restaurant_id,
                BotUser.telegram_id == call.from_user.id,
            )
        )

        try:
            await create_reservation_from_bot(
                db,
                restaurant=restaurant,
                bot_user_id=bot_user.id if bot_user else None,
                customer_telegram_id=call.from_user.id,
                customer_name=data["name"],
                customer_phone=data.get("phone") or "",
                people_count=int(data["people"]),
                reserved_for=datetime.fromisoformat(data["reserved_for"]),
                note=data.get("note"),
                language=lang,
            )
            await db.commit()
        except ReservationError as e:
            await db.rollback()
            await call.message.answer(f"❌ {e}")
            await state.clear()
            await call.answer()
            return

        if bot_user is not None and data.get("phone") and not bot_user.phone:
            bot_user.phone = data["phone"]
            await db.commit()

        await call.message.answer(
            t("reservation_sent", lang), reply_markup=main_menu_kb(lang)
        )
        await state.clear()
        await call.answer()

    @router.callback_query(F.data == "resv:cancel")
    async def cancel_reservation(
        call: CallbackQuery, state: FSMContext, lang: Language
    ) -> None:
        await state.clear()
        if call.message is not None:
            await call.message.answer(
                t("reservation_cancelled", lang), reply_markup=main_menu_kb(lang)
            )
        await call.answer()

    return router
