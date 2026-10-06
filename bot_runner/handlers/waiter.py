import logging
from uuid import UUID

from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.types import CallbackQuery, Message, KeyboardButton, ReplyKeyboardMarkup, ReplyKeyboardRemove
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.context import FSMContext
from datetime import datetime, timezone
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.enums import Language, OrderStatus, TableStatus
from shared.models import Order, Restaurant, Table, Waiter

logger = logging.getLogger("bot_runner.waiter")


class WaiterRegistration(StatesGroup):
    waiting_for_code = State()
    waiting_for_name = State()
    waiting_for_phone = State()


def build_router() -> Router:
    router = Router(name="waiter")

    @router.message(CommandStart())
    async def cmd_start(
        message: Message,
        state: FSMContext,
        db: AsyncSession,
    ) -> None:
        user = message.from_user
        if not user:
            return

        await state.clear()

        # Check if already registered
        waiters = (
            await db.scalars(
                select(Waiter).where(Waiter.telegram_id == user.id)
            )
        ).all()

        if waiters:
            await message.answer(
                "👋 <b>Salom!</b> Siz allaqachon ro'yxatdan o'tgansiz.\n\n"
                "Yangi restoranga ulanish uchun, iltimos, <b>oshxona ulanish kodini</b> (masalan, 123456) kiriting. "
                "Ushbu kodni admin paneldan olishingiz mumkin:"
            )
        else:
            await message.answer(
                "👋 <b>Salom!</b> 'ZAAD' ofitsiantlar botiga xush kelibsiz.\n\n"
                "Ulanish uchun, iltimos, <b>oshxona ulanish kodini</b> (masalan, 123456) kiriting. "
                "Ushbu kodni admin paneldan olishingiz mumkin:"
            )
        
        await state.set_state(WaiterRegistration.waiting_for_code)

    @router.message(WaiterRegistration.waiting_for_code)
    async def process_code(message: Message, state: FSMContext, db: AsyncSession) -> None:
        code = (message.text or "").strip()
        if not code:
            await message.answer("Iltimos, oshxona ulanish kodini matn shaklida kiriting:")
            return

        resto = await db.scalar(select(Restaurant).where(Restaurant.waiter_join_code == code))
        if not resto:
            await message.answer("❌ Noto'g'ri kod kiritildi. Iltimos, kodni tekshirib qaytadan kiriting:")
            return

        await state.update_data(restaurant_id=str(resto.id), restaurant_name=resto.name)
        await message.answer(
            f"✅ Restoran topildi: <b>{resto.name}</b>\n\n"
            f"Endi, iltimos, <b>ism va familiyangizni</b> kiriting:"
        )
        await state.set_state(WaiterRegistration.waiting_for_name)

    @router.message(WaiterRegistration.waiting_for_name)
    async def process_name(message: Message, state: FSMContext) -> None:
        name = (message.text or "").strip()
        if not name or len(name) < 3:
            await message.answer("Iltimos, ism va familiyangizni to'liq kiriting (kamida 3 ta belgi):")
            return

        await state.update_data(full_name=name)

        kb = ReplyKeyboardMarkup(
            keyboard=[[KeyboardButton(text="📱 Telefon raqamni yuborish", request_contact=True)]],
            resize_keyboard=True,
            one_time_keyboard=True
        )
        await message.answer(
            "Rahmat! Endi pastdagi <b>'Telefon raqamni yuborish'</b> tugmasini bosib, telefon raqamingizni tasdiqlang yoki qo'lda yozib yuboring:",
            reply_markup=kb
        )
        await state.set_state(WaiterRegistration.waiting_for_phone)

    @router.message(WaiterRegistration.waiting_for_phone)
    async def process_phone(message: Message, state: FSMContext, db: AsyncSession) -> None:
        user = message.from_user
        if not user:
            return

        if message.contact:
            phone = message.contact.phone_number
        else:
            phone = (message.text or "").strip()

        if not phone or len(phone) < 7:
            await message.answer("Iltimos, telefon raqamingizni to'g'ri kiriting yoki pastdagi tugmani bosing:")
            return

        data = await state.get_data()
        restaurant_id_str = data["restaurant_id"]
        restaurant_name = data["restaurant_name"]
        full_name = data["full_name"]

        try:
            restaurant_id = UUID(restaurant_id_str)
        except (ValueError, TypeError):
            await message.answer("Xatolik yuz berdi. Iltimos, /start buyrug'ini qayta yuboring.", reply_markup=ReplyKeyboardRemove())
            await state.clear()
            return

        # Check if already registered
        waiter = await db.scalar(
            select(Waiter).where(
                Waiter.restaurant_id == restaurant_id,
                Waiter.telegram_id == user.id,
            )
        )

        if not waiter:
            waiter = Waiter(
                restaurant_id=restaurant_id,
                telegram_id=user.id,
                username=user.username,
                full_name=full_name,
                phone=phone,
                is_active=True,
                language=Language.UZ,
            )
            db.add(waiter)
        else:
            waiter.username = user.username
            waiter.full_name = full_name
            waiter.phone = phone
            waiter.is_active = True

        await db.commit()

        await message.answer(
            f"🎉 <b>Tabriklaymiz!</b> Siz muvaffaqiyatli ro'yxatdan o'tdingiz va <b>{restaurant_name}</b> oshxonasiga bog'landingiz.\n\n"
            f"Mijozlar chaqiruvlari Telegram orqali sizga yo'naltiriladi.\n\n"
            f"<b>Buyruqlar:</b>\n"
            f"⚡️ /status — Joriy holat va faollikni ko'rish\n"
            f"🔄 /toggle — Xabarnomalarni yoqish/o'chirish\n"
            f"❌ /unlink — Restorandan uzilish",
            reply_markup=ReplyKeyboardRemove()
        )
        await state.clear()

    @router.message(Command("status"))
    async def cmd_status(message: Message, db: AsyncSession) -> None:
        user = message.from_user
        if not user:
            return

        waiters = (
            await db.scalars(
                select(Waiter).where(Waiter.telegram_id == user.id)
            )
        ).all()

        if not waiters:
            await message.answer(
                "Siz hech qaysi restoranga ofitsiant sifatida bog'lanmagansiz.\n"
                "Ulanish uchun /start buyrug'ini bosing."
            )
            return

        text = "<b>Sizning ulanishlaringiz:</b>\n\n"
        for w in waiters:
            resto = await db.scalar(select(Restaurant).where(Restaurant.id == w.restaurant_id))
            resto_name = resto.name if resto else "Noma'lum"
            status_emoji = "✅ Faol (xabarlar keladi)" if w.is_active else "❌ Nofaol (xabarlar kelmaydi)"
            text += f"📍 <b>{resto_name}</b>\nIsm: {w.full_name}\nTel: {w.phone}\nHolat: {status_emoji}\n\n"

        await message.answer(text)

    @router.message(Command("toggle"))
    async def cmd_toggle(message: Message, db: AsyncSession) -> None:
        user = message.from_user
        if not user:
            return

        waiters = (
            await db.scalars(
                select(Waiter).where(Waiter.telegram_id == user.id)
            )
        ).all()

        if not waiters:
            await message.answer("Siz hech qaysi restoranga bog'lanmagansiz.")
            return

        new_status = not waiters[0].is_active
        for w in waiters:
            w.is_active = new_status

        await db.commit()

        status_str = "YOQILDI ✅" if new_status else "O'CHIRILDI ❌"
        await message.answer(f"Xabarnomalarni olish barcha ulanishlaringiz uchun <b>{status_str}</b>.")

    @router.message(Command("unlink"))
    async def cmd_unlink(message: Message, db: AsyncSession) -> None:
        user = message.from_user
        if not user:
            return

        waiters = (
            await db.scalars(
                select(Waiter).where(Waiter.telegram_id == user.id)
            )
        ).all()

        if not waiters:
            await message.answer("Siz hech qaysi restoranga bog'lanmagansiz.")
            return

        for w in waiters:
            await db.delete(w)

        await db.commit()
        await message.answer("Siz barcha restoranlardan muvaffaqiyatli uzildingiz.")

    @router.callback_query(F.data.startswith("clean_table:"))
    async def cb_clean_table(callback: CallbackQuery, db: AsyncSession) -> None:
        table_id_str = callback.data.split(":", 1)[1]
        try:
            table_id = UUID(table_id_str)
        except (ValueError, TypeError):
            await callback.answer("Noto'g'ri stol ID", show_alert=True)
            return

        table = await db.scalar(select(Table).where(Table.id == table_id))
        if not table:
            await callback.answer("Stol topilmadi", show_alert=True)
            return

        table.status = TableStatus.AVAILABLE
        await db.commit()
        await db.refresh(table)

        from shared.services.notification_service import publish_ws_event
        await publish_ws_event(
            restaurant_id=table.restaurant_id,
            event_type="table_status_changed",
            payload={"table_id": str(table.id), "status": TableStatus.AVAILABLE.value},
        )

        user_name = callback.from_user.full_name or "Ofitsiant"
        await callback.answer(f"#{table.number}-stol tozalandi va bo'shatildi!", show_alert=False)
        try:
            if callback.message:
                await callback.message.edit_text(
                    f"{callback.message.html_text}\n\n✅ <b>#{table.number}-stol tozalandi va qabulga tayyor!</b>\n<i>(Tozaladi: {user_name})</i>",
                    parse_mode="HTML",
                    reply_markup=None,
                )
        except Exception as e:
            logger.warning("Callback message edit xato: %s", e)

    @router.callback_query(F.data.startswith("confirm_order:"))
    async def cb_confirm_order(callback: CallbackQuery, db: AsyncSession) -> None:
        order_id_str = callback.data.split(":", 1)[1]
        try:
            order_id = UUID(order_id_str)
        except (ValueError, TypeError):
            await callback.answer("Noto'g'ri buyurtma ID", show_alert=True)
            return

        order = await db.scalar(select(Order).where(Order.id == order_id))
        if not order:
            await callback.answer("Buyurtma topilmadi", show_alert=True)
            return

        if order.status != OrderStatus.PENDING:
            await callback.answer(f"Buyurtma holati allaqachon: {order.status.value}", show_alert=True)
            return

        now = datetime.now(timezone.utc)
        order.status = OrderStatus.CONFIRMED
        order.confirmed_at = now
        await db.commit()
        await db.refresh(order)

        from shared.services.notification_service import publish_ws_event
        await publish_ws_event(
            restaurant_id=order.restaurant_id,
            event_type="order_status_changed",
            payload={"order_id": str(order.id), "status": OrderStatus.CONFIRMED.value},
        )

        user_name = callback.from_user.full_name or "Ofitsiant"
        await callback.answer("✅ Buyurtma qabul qilindi va oshxonaga jo'natildi!", show_alert=False)
        try:
            if callback.message:
                await callback.message.edit_text(
                    f"{callback.message.html_text}\n\n✅ <b>Buyurtma #{order.order_number} qabul qilindi va oshxonaga jo'natildi!</b>\n<i>(Tasdiqladi: {user_name})</i>",
                    parse_mode="HTML",
                    reply_markup=None,
                )
        except Exception as e:
            logger.warning("Callback confirm edit error: %s", e)

    @router.callback_query(F.data.startswith("cancel_order:"))
    async def cb_cancel_order(callback: CallbackQuery, db: AsyncSession) -> None:
        order_id_str = callback.data.split(":", 1)[1]
        try:
            order_id = UUID(order_id_str)
        except (ValueError, TypeError):
            await callback.answer("Noto'g'ri buyurtma ID", show_alert=True)
            return

        order = await db.scalar(select(Order).where(Order.id == order_id))
        if not order:
            await callback.answer("Buyurtma topilmadi", show_alert=True)
            return

        now = datetime.now(timezone.utc)
        order.status = OrderStatus.CANCELLED
        order.cancelled_at = now

        # Stolda boshqa faol buyurtma bo'lmasa, stolni bo'shatamiz
        from shared.services.notification_service import publish_ws_event
        if order.table_id:
            other_active = await db.scalar(
                select(func.count(Order.id)).where(
                    Order.table_id == order.table_id,
                    Order.id != order.id,
                    Order.status.in_([OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.COOKING, OrderStatus.READY]),
                )
            )
            if not other_active:
                table = await db.scalar(select(Table).where(Table.id == order.table_id))
                if table and table.status == TableStatus.OCCUPIED:
                    table.status = TableStatus.AVAILABLE
                    await publish_ws_event(
                        restaurant_id=order.restaurant_id,
                        event_type="table_status_changed",
                        payload={"table_id": str(table.id), "status": TableStatus.AVAILABLE.value},
                    )

        await db.commit()

        await publish_ws_event(
            restaurant_id=order.restaurant_id,
            event_type="order_status_changed",
            payload={"order_id": str(order.id), "status": OrderStatus.CANCELLED.value},
        )

        user_name = callback.from_user.full_name or "Ofitsiant"
        await callback.answer("❌ Buyurtma bekor qilindi!", show_alert=False)
        try:
            if callback.message:
                await callback.message.edit_text(
                    f"{callback.message.html_text}\n\n❌ <b>Buyurtma #{order.order_number} bekor qilindi! (Mijoz yo'q / soxta)</b>\n<i>(Bekor qildi: {user_name})</i>",
                    parse_mode="HTML",
                    reply_markup=None,
                )
        except Exception as e:
            logger.warning("Callback cancel edit error: %s", e)

    return router
