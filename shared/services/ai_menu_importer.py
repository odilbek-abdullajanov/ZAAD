"""AI Menu Importer Service — Google Gemini Vision orqali qog'oz menyu,
PDF yoki matndan taomlar, kategoriyalar va narxlarni avtomatik ajratib oladi.
"""
import json
import logging
from typing import Any

from shared.config import settings

logger = logging.getLogger("shared.services.ai_menu_importer")

# Foydalaniladigan Gemini modellari ketma-ketligi (biri band bo'lsa keyingisiga o'tadi)
MODELS_FALLBACK_CHAIN = [
    "gemini-3-flash-preview",
    "gemini-flash-lite-latest",
    "gemini-3.1-flash-lite-preview",
    "gemini-3.8-flash",
]

PARSE_PROMPT = """
Sen restoran va kafelar menyusini tahlil qiluvchi yuqori malakali sun'iy intellektsan.
Quyida berilgan menyu tasviri (yoki matni)dan barcha taomlar, ichimliklar, salatlar va ularning narxlarini to'liq va aniq ajratib ol.

Qat'iy qoidalar:
1. Har bir taomni tegishli kategoriyasiga joylashtir (masalan: "Taomlar", "Sho'rvalar", "Shashliklar", "Salatlar", "Ichimliklar", "Desertlar").
2. Har bir kategoriya uchun name_uz va name_ru (o'zbekcha va ruscha tarjimalari)ni yoz.
3. Taom narxi (price) faqat butun son yoki o'nlik son bo'lsin (masalan: 35000 yoki 42000, so'm/sum so'zlarini olib tashla).
4. Agar taom tavsifi bo'lsa, description_uz maydoniga qisqacha yoz, bo'lmasa bo'sh qoldirma, taom haqida 1 ta qisqa jozibador jumla qo'sh.
5. prep_minutes maydoniga taxminiy tayyorlanish vaqtini daqiqalarda yoz (masalan: 15, 20, 30).
6. Faqat va faqat to'g'ri JSON formatida javob ber, hech qanday markdown (` ```json `) belgilari qo'shma.

Kutilayotgan JSON tuzilmasi:
{
  "categories": [
    {
      "name_uz": "Kategoriya nomi o'zbekcha",
      "name_ru": "Название категории на русском",
      "items": [
        {
          "name_uz": "Taom nomi o'zbekcha",
          "name_ru": "Название блюда на русском",
          "description_uz": "Mazali va to'yimli taom",
          "price": 35000,
          "prep_minutes": 20
        }
      ]
    }
  ]
}
"""


def _get_genai_client():
    if not settings.gemini_api_key:
        raise ValueError("GEMINI_API_KEY sozlanmagan. Iltimos, .env faylini tekshiring.")
    from google import genai
    return genai.Client(api_key=settings.gemini_api_key)


async def parse_menu_with_gemini(
    *,
    file_bytes: bytes | None = None,
    mime_type: str | None = None,
    text_content: str | None = None,
) -> dict[str, Any]:
    """Gemini Vision yoki Text orqali menyu ma'lumotlarini JSON ga o'tkazish."""
    client = _get_genai_client()
    from google.genai import types

    contents = []
    if file_bytes and mime_type:
        part = types.Part.from_bytes(data=file_bytes, mime_type=mime_type)
        contents.append(part)

    prompt = PARSE_PROMPT
    if text_content and text_content.strip():
        prompt += f"\n\nQo'shimcha menyu matni:\n{text_content.strip()}"

    contents.append(prompt)

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        temperature=0.1,
    )

    last_error = None
    for model_name in MODELS_FALLBACK_CHAIN:
        try:
            logger.info("AI Menu Importer trying model: %s", model_name)
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
            raw_text = response.text.strip()
            # Clean possible markdown wrapping if returned
            if raw_text.startswith("```"):
                lines = raw_text.splitlines()
                if lines[0].startswith("```"):
                    lines = lines[1:]
                if lines and lines[-1].startswith("```"):
                    lines = lines[:-1]
                raw_text = "\n".join(lines).strip()

            parsed = json.loads(raw_text)
            if "categories" in parsed and isinstance(parsed["categories"], list):
                logger.info("AI Menu Importer succeeded with model: %s (%d categories)", model_name, len(parsed["categories"]))
                return parsed
            else:
                logger.warning("Model %s returned unexpected JSON format", model_name)
        except Exception as exc:
            logger.warning("Model %s failed: %s", model_name, exc)
            last_error = exc
            continue

    raise RuntimeError(f"AI Menu Importer barcha modellarda xatolik berdi: {last_error}")
