import asyncio
import os
import sys
import json
from decimal import Decimal

sys.path.insert(0, os.path.abspath("."))

from shared.schemas.admin import (
    AIMenuItemInput,
    AIMenuCategoryInput,
    AIMenuCommitRequest,
    AIMenuCommitResponse,
)
from shared.schemas.customer import RequestBillIn, CallWaiterIn
from shared.services.ai_menu_importer import parse_menu_with_gemini

async def test_schemas():
    # 1. Test RequestBillIn note field
    req = RequestBillIn(note="Plastik karta orqali")
    assert req.note == "Plastik karta orqali", "RequestBillIn note failed"
    print("PASS: RequestBillIn note validation")

    # 2. Test CallWaiterIn
    call = CallWaiterIn(note="💧 Suv / Salfetka")
    assert call.note == "💧 Suv / Salfetka", "CallWaiterIn note failed"
    print("PASS: CallWaiterIn note validation")

    # 3. Test AI Menu Importer Schemas
    item = AIMenuItemInput(name_uz="Shashlik", name_ru="Шашлык", price=Decimal("18000"), prep_minutes=15)
    cat = AIMenuCategoryInput(name_uz="Go'shtli taomlar", name_ru="Мясные блюда", items=[item])
    commit_req = AIMenuCommitRequest(categories=[cat])
    assert len(commit_req.categories) == 1
    assert commit_req.categories[0].items[0].price == Decimal("18000")
    print("PASS: AI Menu Importer schemas validation")

    # 4. Test live Gemini AI Menu Importer parsing
    menu_sample = """
    Salatlar:
    1. Achchiq-chuchuk - 15000 so'm (pomidor, piyoz)
    2. Bahor salati - 18000 so'm
    """
    res = await parse_menu_with_gemini(text_content=menu_sample)
    assert "categories" in res, "Missing categories in AI result"
    assert len(res["categories"]) > 0, "No categories parsed"
    cat_res = res["categories"][0]
    assert len(cat_res["items"]) >= 1, "No items in category"
    print(f"PASS: Live Gemini Vision AI parsing! Detected {len(res['categories'])} categories, sample item: {cat_res['items'][0]['name_uz']} ({cat_res['items'][0]['price']} so'm)")

if __name__ == "__main__":
    asyncio.run(test_schemas())
    print("\nALL PHASE 1 AUTOMATED TESTS PASSED SUCCESSFULLY! 100% OK.")
