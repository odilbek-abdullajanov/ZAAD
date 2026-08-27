"""Google Gemini AI yordamchisi — Telegram bot uchun.

Bu modul restoran kontekstida (menyu, ish vaqti, manzil) yoki
platform kontekstida (umumiy savollar) AI javoblarini generatsiya qiladi.

Xavfsizlik:
- API key faqat .env dan olinadi
- Rate limiting Redis orqali (har user uchun)
- Conversation history Redis'da saqlanadi
- Content filtering — noo'rin kontentni filtrlaymiz
"""
import json
import logging
from uuid import UUID

import redis.asyncio as redis_lib
import httpx

from shared.config import settings
from shared.services.redis_client import get_redis


logger = logging.getLogger("shared.services.ai_service")

# Redis key prefikslari
_RATE_KEY = "ai:rate:{user_id}"
_HISTORY_KEY = "ai:history:{user_id}"
_MAX_HISTORY = 10  # Oxirgi 10 ta xabar saqlanadi


def _get_client() -> "genai.Client | None":
    """Gemini API klientini yaratish. Key yo'q bo'lsa None qaytaradi."""
    if not settings.gemini_api_key:
        return None
    try:
        from google import genai
        return genai.Client(api_key=settings.gemini_api_key)
    except Exception as e:
        logger.error("Gemini client yaratishda xato: %s", e)
        return None



async def check_rate_limit(user_id: int) -> bool:
    """Rate limit tekshirish. True = ruxsat bor, False = limit oshgan."""
    r = get_redis()
    key = _RATE_KEY.format(user_id=user_id)
    current = await r.get(key)
    if current is not None and int(current) >= settings.ai_rate_limit_per_minute:
        return False
    pipe = r.pipeline()
    pipe.incr(key)
    pipe.expire(key, 60)
    await pipe.execute()
    return True


async def _get_history(user_id: int) -> list[dict]:
    """Redis'dan conversation history olish."""
    r = get_redis()
    key = _HISTORY_KEY.format(user_id=user_id)
    raw = await r.get(key)
    if raw:
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return []
    return []


async def _save_history(user_id: int, history: list[dict]) -> None:
    """Conversation historyni Redis'ga saqlash (1 soat TTL)."""
    r = get_redis()
    key = _HISTORY_KEY.format(user_id=user_id)
    # Faqat oxirgi N ta xabarni saqlash
    trimmed = history[-_MAX_HISTORY * 2:]
    await r.set(key, json.dumps(trimmed, ensure_ascii=False), ex=3600)


def build_platform_system_prompt(lang: str = "uz") -> str:
    """Platform (landing page) boti uchun system prompt."""
    return f"""Sen "ZAAD" — zamonaviy restoran boshqaruv va Smart QR/NFC platformasining do'stona AI yordamchisisiz.

Platformaning asosiy imkoniyatlari:
1. 📱 QR-kod menyu — mijozlar stoldagi QR kodni skanerlab, telefondan buyurtma beradi
2. 📊 Real-time admin panel — buyurtmalar, oshxona, kassir hammasi bir joyda
3. 📅 Telegram bot orqali bron — mijozlar bot orqali oldindan stol bron qiladi
4. ⭐ Loyalty (ball) tizimi — sodiq mijozlarga ballar beriladi
5. 💰 Moliyaviy hisobot — daromad, xarajat, oylik statistika
6. 🍽 Menyu boshqaruvi — kategoriyalar, rasmlar, narxlar, kunlik maxsus taomlar
7. 👨‍🍳 Oshxona va ofitsiant tizimi — real-time buyurtma holati
8. 📈 Analitika — eng ko'p sotilgan taomlar, soatlik yuklanma

Tariflar:
- Boshlang'ich: 200,000 so'm/oy — 1 filial, asosiy funksiyalar
- Professional: 500,000 so'm/oy — 3 gacha filial, to'liq funksiyalar
- Enterprise: Kelishilgan narx — cheksiz filial, shaxsiy sozlamalar

Qoidalar:
1. Foydalanuvchi tilida javob ber (hozir: {"o'zbek" if lang == "uz" else "rus"})
2. Qisqa va aniq javob ber (2-3 paragrafdan oshmasin)
3. Restoran egasini platformaga qo'shilishga rag'batlantir
4. "Restoraningizni qo'shish" tugmasini bosishni tavsiya qil
5. Narxlarni so'mda ko'rsat
6. Do'stona va professional ohangda gapir
7. Texnik savollar uchun aniq javob ber
"""


async def build_restaurant_system_prompt(
    db,
    restaurant_id: UUID,
    lang: str = "uz",
) -> str:
    """Restoran botlari uchun menyu va ma'lumotlar bilan system prompt."""
    from sqlalchemy import select
    from shared.models import Restaurant, MenuCategory, MenuItem

    restaurant = await db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )
    if restaurant is None:
        return build_platform_system_prompt(lang)

    # Menyu ma'lumotlarini olish
    categories = await db.scalars(
        select(MenuCategory)
        .where(
            MenuCategory.restaurant_id == restaurant_id,
            MenuCategory.is_active.is_(True),
        )
        .order_by(MenuCategory.sort_order)
    )
    categories_list = list(categories.all())

    items = await db.scalars(
        select(MenuItem)
        .where(
            MenuItem.restaurant_id == restaurant_id,
            MenuItem.is_available.is_(True),
        )
        .order_by(MenuItem.sort_order)
    )
    items_list = list(items.all())

    # Menyuni formatlash
    menu_text = ""
    for cat in categories_list:
        cat_name = cat.name_uz if lang == "uz" else cat.name_ru
        menu_text += f"\n📂 {cat_name}:\n"
        cat_items = [i for i in items_list if i.category_id == cat.id]
        for item in cat_items:
            name = item.name_uz if lang == "uz" else item.name_ru
            desc = item.description_uz if lang == "uz" else item.description_ru
            menu_text += f"  • {name} (ID: {item.id}) — {item.price:,.0f} so'm"
            if desc:
                menu_text += f" ({desc})"
            menu_text += "\n"

    if not menu_text:
        menu_text = "Menyu hozircha mavjud emas."

    from datetime import datetime
    current_time_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    # Custom system prompt (restoran egasi o'rnatgan bo'lsa)
    custom_prompt = getattr(restaurant, 'ai_system_prompt', None)
    if custom_prompt:
        base_prompt = f"""{custom_prompt}

Restoran ma'lumotlari:
- Nomi: {restaurant.name}
- Manzil: {restaurant.address or "ko'rsatilmagan"}
- Telefon: {restaurant.phone or "ko'rsatilmagan"}
- Ish vaqti: {restaurant.working_hours_open} — {restaurant.working_hours_close}

Menyu:
{menu_text}
"""
    else:
        base_prompt = f"""Sen "{restaurant.name}" restoranining do'stona AI yordamchisisiz.

Restoran ma'lumotlari:
- Manzil: {restaurant.address or "ko'rsatilmagan"}
- Telefon: {restaurant.phone or "ko'rsatilmagan"}
- Ish vaqti: {restaurant.working_hours_open} — {restaurant.working_hours_close}

Menyu:
{menu_text}

Qoidalar:
1. Faqat shu restoran haqida gapir.
2. Narxlarni so'mda ko'rsat.
3. Bron qilish uchun 📅 Bron qilish tugmasini bosishni tavsiya qil.
4. Buyurtma berish uchun restoranga kelishni va QR kodni skanerlashni tavsiya qil.
5. Qisqa va foydali javob ber (2-3 paragrafdan oshmasin).
6. Foydalanuvchi tilida javob ber (hozir: {"o'zbek" if lang == "uz" else "rus"}).
7. Do'stona va professional ohangda gapir.
8. Agar savol ushbu restoranga, menyudagi taomlarga, oshxonaga, ish vaqtiga yoki manzilga tegishli bo'lmasa, shunchaki quyidagicha javob ber (foydalanuvchi tilida):
   UZ: "Bu savol restoranga/oshxonaga tegishli emas. Iltimos, faqat menyu, taomlarimiz va restoran haqida so'rang."
   RU: "Этот вопрос не относится к ресторану/кухне. Пожалуйста, спрашивайте только о меню, блюдах и ресторане."
   Boshqa hech qanday izoh qo'shma, tushuntirish berma.
"""

    agent_instructions = f"""

Joriy vaqt: {current_time_str}

9. AGENT IMKONIYATI (BRON VA TAOMLARNI AVTOMATIK YAZIB OLISH):
Mijoz kelajakda kelish uchun joy (stol/xona) bron qilmoqchi bo'lsa yoki taomlarni oldindan buyurtma qilmoqchi bo'lsa, buni aniqlab, quyidagi JSON formatidagi buyruqni MUTLOQ javobingiz oxirida maxsus XML taglar orasida qaytaring.
JSON formati:
<action_call>
{{
  "action": "create_reservation_and_order",
  "people_count": 5,
  "reserved_for": "YYYY-MM-DDTHH:MM:SS",
  "need_room": true,
  "note": "Mijozning izohlari",
  "order_items": [
     {{"menu_item_id": "menyu elementining UUID id-si", "qty": soni}}
  ]
}}
</action_call>

Qoidalar:
- Agar mijoz xona (yoki kabina/alohida xona) so'rasa, "need_room" parametrini `true` qilib belgilang.
- Agar mijoz taomlar buyurtma qilsa, ularni `order_items` massiviga menyudagi `ID` (UUID formatida) bo'yicha to'g'ri bog'lang. Agar taom nomi bo'yicha ID topilmasa, uni massivga qo'shmang, note qismiga yozib qo'ying.
- Agar so'ralgan sana/vaqt aniq bo'lmasa, uni joriy vaqtga ({current_time_str}) nisbatan hisoblab yozing (masalan, "ertaga soat 8" bo'lsa, ertangi kun sanasi va soat 20:00:00).
- Mijozga bron va buyurtma muvaffaqiyatli qabul qilinganini va tez orada xodimlarimiz tasdiqlashini do'stona xabar qilib bildiring.
"""
    return base_prompt + agent_instructions



async def generate_response(
    user_id: int,
    user_message: str,
    system_prompt: str,
) -> str | None:
    """AI'dan (Groq yoki Gemini) javob olish (sync wrapper)."""
    return await generate_response_async(user_id, user_message, system_prompt)


async def _generate_groq_response(
    user_id: int,
    user_message: str,
    system_prompt: str,
) -> str | None:
    """Groq API orqali javob generatsiya qilish (httpx orqali)."""
    try:
        # Conversation historyni olish
        history = await _get_history(user_id)

        # Messages to'plash
        messages = [{"role": "system", "content": system_prompt}]
        for msg in history:
            role = "assistant" if msg["role"] == "model" else msg["role"]
            messages.append({"role": role, "content": msg["text"]})
        messages.append({"role": "user", "content": user_message})

        headers = {
            "Authorization": f"Bearer {settings.groq_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": settings.groq_model,
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": settings.ai_max_tokens,
        }

        logger.info("Groq API so'rov yuborilmoqda (model=%s, user=%s)", settings.groq_model, user_id)

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload,
            )

        if resp.status_code != 200:
            logger.error("Groq API xatolik (HTTP %d): %s", resp.status_code, resp.text)
            return None

        result = resp.json()
        choices = result.get("choices")
        if not choices or not choices[0].get("message", {}).get("content"):
            logger.warning("Groq API bo'sh javob qaytardi: %s", result)
            return None

        ai_text = choices[0]["message"]["content"]

        # Historyga saqlash
        history.append({"role": "user", "text": user_message})
        history.append({"role": "model", "text": ai_text})
        await _save_history(user_id, history)

        logger.info("Groq API muvaffaqiyatli javob berdi (user=%s)", user_id)
        return ai_text.strip()

    except httpx.TimeoutException:
        logger.error("Groq API timeout xatosi (user=%s)", user_id)
        return None
    except Exception as e:
        logger.error("Groq API xatosi (user=%s): %s", user_id, e, exc_info=True)
        return None


async def _generate_gemini_response(
    user_id: int,
    user_message: str,
    system_prompt: str,
) -> str | None:
    """Gemini API orqali javob generatsiya qilish."""
    client = _get_client()
    if client is None:
        logger.warning("Gemini API kaliti topilmadi yoki noto'g'ri.")
        return None

    try:
        from google import genai
        from google.genai.types import GenerateContentConfig

        # Conversation historyni olish
        history = await _get_history(user_id)

        # Gemini uchun contents tuzish
        contents = []
        for msg in history:
            contents.append(
                genai.types.Content(
                    role=msg["role"],
                    parts=[genai.types.Part(text=msg["text"])],
                )
            )
        # Yangi user xabarini qo'shish
        contents.append(
            genai.types.Content(
                role="user",
                parts=[genai.types.Part(text=user_message)],
            )
        )

        config = GenerateContentConfig(
            system_instruction=system_prompt,
            max_output_tokens=settings.ai_max_tokens,
            temperature=0.7,
        )

        logger.info("Gemini API so'rov yuborilmoqda (model=%s, user=%s)", settings.gemini_model, user_id)

        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=contents,
            config=config,
        )

        ai_text = response.text
        if not ai_text:
            logger.warning("Gemini API bo'sh javob qaytardi (user=%s)", user_id)
            return None

        # Historyga saqlash
        history.append({"role": "user", "text": user_message})
        history.append({"role": "model", "text": ai_text})
        await _save_history(user_id, history)

        logger.info("Gemini API muvaffaqiyatli javob berdi (user=%s)", user_id)
        return ai_text.strip()

    except Exception as e:
        logger.error("Gemini API xatosi (user=%s): %s", user_id, e, exc_info=True)
        return None


async def generate_response_async(
    user_id: int,
    user_message: str,
    system_prompt: str,
) -> str | None:
    """AI'dan (Groq yoki Gemini) async javob olish.

    Ustuvorlik: Groq → Gemini fallback.
    Agar Groq xato bersa va Gemini kaliti mavjud bo'lsa, Gemini bilan urinadi.
    """
    result = None

    # 1) Groq bilan urinib ko'rish
    if settings.groq_api_key:
        result = await _generate_groq_response(user_id, user_message, system_prompt)
        if result:
            return result
        logger.warning("Groq javob bermadi, Gemini fallback ga o'tilmoqda (user=%s)", user_id)

    # 2) Gemini fallback
    if settings.gemini_api_key:
        result = await _generate_gemini_response(user_id, user_message, system_prompt)
        if result:
            return result

    # 3) Hech biri ishlamadi
    if not settings.groq_api_key and not settings.gemini_api_key:
        logger.warning("AI xizmati uchun na Groq va na Gemini API kalitlari topilmadi.")

    return None

