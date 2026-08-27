"""AI fallback handler — restoran botlarida boshqa handler ushlamagan
text xabarlarni Gemini AI orqali javoblaydi.

Bu handler eng oxirgi router sifatida registratsiya qilinadi —
/start, bron, lead, loyalty va boshqa handlerlar ustuvor.
"""
import logging
from uuid import UUID

from aiogram import F, Router
from aiogram.fsm.context import FSMContext
from aiogram.types import Message
from sqlalchemy.ext.asyncio import AsyncSession

from bot_runner.i18n import t
from bot_runner.keyboards import main_menu_kb
from bot_runner.states import AiChatFSM
from shared.config import settings
from shared.enums import Language
from shared.models import Restaurant
from shared.services.ai_service import (
    build_restaurant_system_prompt,
    check_rate_limit,
    generate_response_async,
)


logger = logging.getLogger("bot_runner.handlers.ai_chat")


def build_router() -> Router:
    """AI chat router — AiChatFSM.chatting rejimida ishlaydi."""
    router = Router(name="ai_chat")

    def _is_exit_button(text: str | None) -> bool:
        if not text:
            return False
        return text in {
            t("btn_ai_exit", Language.UZ),
            t("btn_ai_exit", Language.RU),
            "/cancel",
        }

    @router.message(AiChatFSM.chatting, F.text.func(_is_exit_button))
    async def exit_ai_chat(message: Message, state: FSMContext, lang: Language) -> None:
        await state.clear()
        await message.answer(
            t("ai_chat_exited", lang), reply_markup=main_menu_kb(lang)
        )

    @router.message(AiChatFSM.chatting, F.text)
    async def ai_chat_handler(
        message: Message,
        db: AsyncSession,
        restaurant: Restaurant,
        restaurant_id: UUID,
        lang: Language,
    ) -> None:
        """Faqat AI chatting holatidagi xabarlarga javob beradi."""
        user = message.from_user
        if user is None or not message.text:
            return

        # AI o'chirilgan bo'lsa skip (Groq yoki Gemini birortasi yoqilgan bo'lishi shart)
        if not settings.gemini_api_key and not settings.groq_api_key:
            await message.answer(t("ai_error", lang))
            return

        # Rate limit tekshirish
        allowed = await check_rate_limit(user.id)
        if not allowed:
            await message.answer(t("ai_rate_limited", lang))
            return

        # "Typing..." ko'rsatish
        await message.bot.send_chat_action(chat_id=message.chat.id, action="typing")

        # System prompt tuzish (restoran konteksti bilan)
        system_prompt = await build_restaurant_system_prompt(
            db, restaurant_id, lang.value
        )

        # AI javob generatsiya qilish
        ai_text = await generate_response_async(
            user_id=user.id,
            user_message=message.text,
            system_prompt=system_prompt,
        )

        if ai_text:
            import re
            import json
            from datetime import datetime, timedelta
            from shared.models import Reservation, Order, MenuItem, Room, BotUser
            from shared.enums import ReservationStatus, OrderStatus, ServiceType, NotificationType
            from shared.services.notification_service import create_notification, publish_ws_event
            from sqlalchemy import select, func

            # XML action_call bor-yo'qligini tekshirish
            action_match = re.search(r"<action_call>(.*?)</action_call>", ai_text, re.DOTALL)
            display_text = ai_text

            if action_match:
                action_data_str = action_match.group(1).strip()
                display_text = ai_text.replace(action_match.group(0), "").strip()

                try:
                    action_data = json.loads(action_data_str)
                    if action_data.get("action") == "create_reservation_and_order":
                        # Parametrlarni olish
                        reserved_for_str = action_data.get("reserved_for")
                        people_count = int(action_data.get("people_count", 1))
                        need_room = bool(action_data.get("need_room", False))
                        note = action_data.get("note", "")
                        order_items = action_data.get("order_items", [])

                        # Sanani parse qilish
                        try:
                            if "+" not in reserved_for_str and "Z" not in reserved_for_str:
                                reserved_for = datetime.fromisoformat(reserved_for_str)
                            else:
                                reserved_for = datetime.fromisoformat(reserved_for_str)
                        except Exception:
                            # Fallback: ertaga kechki 20:00 ga
                            reserved_for = datetime.now() + timedelta(days=1)
                            reserved_for = reserved_for.replace(hour=20, minute=0, second=0, microsecond=0)

                        # Bot user va uning ma'lumotlari
                        bot_user = await db.scalar(
                            select(BotUser).where(
                                BotUser.restaurant_id == restaurant_id,
                                BotUser.telegram_id == user.id,
                            )
                        )
                        phone = (bot_user.phone if bot_user else None) or ""
                        name = (bot_user.first_name if bot_user else None) or user.full_name or "Mijoz"

                        # Agar mijoz xona so'ragan bo'lsa, xonani aniqlash
                        room_id = None
                        if need_room:
                            room = await db.scalar(
                                select(Room).where(
                                    Room.restaurant_id == restaurant_id,
                                    Room.is_active.is_(True),
                                ).limit(1)
                            )
                            if room:
                                room_id = room.id

                        # 1. Reservation yaratish
                        resv = Reservation(
                            restaurant_id=restaurant_id,
                            bot_user_id=bot_user.id if bot_user else None,
                            customer_telegram_id=user.id,
                            customer_name=name,
                            customer_phone=phone,
                            people_count=people_count,
                            reserved_for=reserved_for,
                            duration_minutes=120,
                            note=note,
                            status=ReservationStatus.PENDING,
                        )
                        db.add(resv)
                        await db.flush()
                        await db.refresh(resv)

                        # 2. Agar taom buyurtmalari bo'lsa, Order yaratish
                        order_id = None
                        if order_items:
                            from decimal import Decimal
                            # Faqat to'g'ri UUID id larini yig'amiz
                            valid_items = []
                            for it in order_items:
                                try:
                                    m_id = UUID(it["menu_item_id"])
                                    valid_items.append((m_id, int(it.get("qty", 1))))
                                except Exception:
                                    continue

                            if valid_items:
                                item_ids = [x[0] for x in valid_items]
                                db_items = await db.scalars(
                                    select(MenuItem).where(
                                        MenuItem.id.in_(item_ids),
                                        MenuItem.restaurant_id == restaurant_id,
                                    )
                                )
                                item_map = {it.id: it for it in db_items}

                                items_payload = []
                                total = Decimal("0")
                                max_prep = 0

                                for m_id, qty in valid_items:
                                    if m_id in item_map:
                                        m = item_map[m_id]
                                        price = m.price
                                        total += price * qty
                                        items_payload.append({
                                            "menu_item_id": str(m.id),
                                            "name_uz": m.name_uz,
                                            "name_ru": m.name_ru,
                                            "price": str(price),
                                            "qty": qty,
                                        })
                                        if m.prep_minutes:
                                            max_prep = max(max_prep, m.prep_minutes)

                                if items_payload:
                                    today_count = await db.scalar(
                                        select(func.count(Order.id)).where(Order.restaurant_id == restaurant_id)
                                    )
                                    order_number = (today_count or 0) + 1

                                    order = Order(
                                        restaurant_id=restaurant_id,
                                        room_id=room_id,
                                        order_number=order_number,
                                        customer_telegram_id=user.id,
                                        customer_name=name,
                                        customer_phone=phone,
                                        service_type=ServiceType.RESERVATION,
                                        status=OrderStatus.PENDING,
                                        items=items_payload,
                                        total_amount=total,
                                        discount_amount=Decimal("0"),
                                        prep_minutes=max_prep or None,
                                        note=note,
                                        reservation_id=resv.id,
                                    )
                                    db.add(order)
                                    await db.flush()
                                    await db.refresh(order)
                                    order_id = order.id

                        # DB Commit qilish
                        await db.commit()

                        # 3. WebSocket va Notification yuborish
                        await create_notification(
                            db,
                            restaurant_id=restaurant_id,
                            type_=NotificationType.RESERVATION_REQUEST,
                            title=f"AI Agent: Yangi bron va buyurtma",
                            body=f"{name} ({people_count} kishi) - {reserved_for.strftime('%Y-%m-%d %H:%M')}. Taomlar soni: {len(order_items)}",
                            related_reservation_id=resv.id,
                            related_order_id=order_id,
                        )
                        await publish_ws_event(
                            restaurant_id=restaurant_id,
                            event_type="reservation_created",
                            payload={"reservation_id": str(resv.id)},
                        )
                        if order_id:
                            await publish_ws_event(
                                restaurant_id=restaurant_id,
                                event_type="order_created",
                                payload={"order_id": str(order_id)},
                            )

                except Exception as e:
                    logger.error("AI Agent action error: %s", e)
                    await db.rollback()

            cleaned = _clean_for_telegram(display_text)
            await message.answer(cleaned)
        else:
            await message.answer(t("ai_error", lang))

    return router



def _clean_for_telegram(text: str) -> str:
    """Gemini javobini Telegram uchun tozalash.

    Gemini markdown qaytarishi mumkin (**bold**, *italic*) —
    bu Telegram HTML parse_mode bilan mos kelmaydi.
    """
    # Markdown bold → oddiy matn (Telegram HTML mode da ishlaydi)
    import re

    # **bold** → <b>bold</b>
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    # *italic* → <i>italic</i>
    text = re.sub(r"\*(.+?)\*", r"<i>\1</i>", text)
    # `code` → <code>code</code>
    text = re.sub(r"`(.+?)`", r"<code>\1</code>", text)
    # ### heading → <b>heading</b>
    text = re.sub(r"^#{1,3}\s*(.+)$", r"<b>\1</b>", text, flags=re.MULTILINE)

    return text.strip()
