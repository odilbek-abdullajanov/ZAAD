from google import genai
from google.genai import types
import json

client = genai.Client(api_key='AQ.Ab8RN6JIKh6C9MS4e8AkcXzbWsaiOgLeLm9_1ShWubRSc6uXrw')
prompt = """
Sen professional restoran menyusi tahlilchisisan. Quyidagi menyu matnidan taomlar, narxlar va kategoriyalarni aniqlab, faqat to'liq va to'g'ri JSON formatida qaytar:
{
  "categories": [
    {
      "name_uz": "Kategoriya nomi",
      "name_ru": "Название категории",
      "items": [
        {
          "name_uz": "Taom nomi",
          "name_ru": "Название блюда",
          "description_uz": "Taom haqida qisqacha",
          "price": 35000,
          "prep_minutes": 20
        }
      ]
    }
  ]
}

Menyu matni:
Taomlar:
1. Maxsus To'y Oshi - 38,000 so'm (qo'y go'shti, qazi va bedana tuxumi bilan)
2. Qozon Kabob - 55,000 so'm (qizargan kartoshka va barra go'sht)
3. Chuchvara Sho'rva - 28,000 so'm

Ichimliklar:
1. Ko'k choy (choynak) - 6,000 so'm
2. Limonli qora choy - 12,000 so'm
3. Mors uy sharoitida tayyorlangan - 15,000 so'm
"""

response = client.models.generate_content(
    model='gemini-3-flash-preview',
    contents=prompt,
    config=types.GenerateContentConfig(
        response_mime_type='application/json'
    )
)
data = json.loads(response.text)
print("SUCCESS! Categories count:", len(data["categories"]))
for cat in data["categories"]:
    print(f"Cat: {cat['name_uz']} ({len(cat['items'])} taom)")
    for it in cat["items"]:
        print(f"  - {it['name_uz']} | {it['price']} so'm | {it.get('description_uz')}")
