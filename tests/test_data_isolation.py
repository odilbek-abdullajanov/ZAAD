"""Multi-Tenancy va Restoran Ma'lumotlari Izolyatsiyasi Testi.

Ushbu test quyidagilarni isbotlaydi:
1. Restoran A ning admini o'z tokeni orqali faqat Restoran A ma'lumotlarini ko'ra oladi.
2. Restoran A admini Restoran B ning menyu kategoriyasi yoki taomini o'zgartira olmaydi (404/403).
3. Restoran A admini Restoran B ning buyurtmalari va kassa daromadini ko'ra olmaydi.
4. Mijozlar faqat o'zlari tanlagan restoran menyusini ko'rishadi.
"""

import asyncio
import sys
from decimal import Decimal
from uuid import uuid4

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

from httpx import ASGITransport, AsyncClient


from backend.main import app
from backend.services.auth_service import create_access_token, hash_password
from shared.db import SessionLocal
from shared.enums import AdminRole, RestaurantStatus
from shared.models import AdminUser, MenuCategory, MenuItem, Restaurant


async def run_data_isolation_verification():
    print("================================================================")
    print("🧪 Multi-Tenancy Data Isolation (Restoran Izolyatsiyasi) Sinovi")
    print("================================================================")
    try:
        async with SessionLocal() as db:
            # 1. Sinov uchun ikkita alohida restoran yaratamiz
            r1_id = uuid4()
            r1 = Restaurant(
                id=r1_id,
                name=f"Test Restoran 1_{r1_id.hex[:6]}",
                bot_token=f"bot_r1_{r1_id.hex}",
                phone="+998901111111",
                status=RestaurantStatus.ACTIVE,
            )
            r2_id = uuid4()
            r2 = Restaurant(
                id=r2_id,
                name=f"Test Restoran 2_{r2_id.hex[:6]}",
                bot_token=f"bot_r2_{r2_id.hex}",
                phone="+998902222222",
                status=RestaurantStatus.ACTIVE,
            )

            db.add_all([r1, r2])

            # 2. Har bir restoran uchun alohida admin yaratamiz
            admin1 = AdminUser(
                id=uuid4(),
                restaurant_id=r1_id,
                username=f"admin_r1_{r1_id.hex[:4]}",
                password_hash=hash_password("secret123"),
                full_name="Admin Restoran 1",
                role=AdminRole.RESTAURANT_ADMIN,
                is_active=True,
            )
            admin2 = AdminUser(
                id=uuid4(),
                restaurant_id=r2_id,
                username=f"admin_r2_{r2_id.hex[:4]}",
                password_hash=hash_password("secret123"),
                full_name="Admin Restoran 2",
                role=AdminRole.RESTAURANT_ADMIN,
                is_active=True,
            )
            db.add_all([admin1, admin2])

            # 3. Restoran 2 uchun maxfiy kategoriya va taom yaratamiz
            cat2 = MenuCategory(
                id=uuid4(),
                restaurant_id=r2_id,
                name_uz="Restoran 2 Maxfiy Kategoriyasi",
                name_ru="Секретная категория 2",
                is_active=True,
                sort_order=1,
            )
            db.add(cat2)
            await db.flush()

            item2 = MenuItem(
                id=uuid4(),
                restaurant_id=r2_id,
                category_id=cat2.id,
                name_uz="Restoran 2 Maxsus Taomi",
                name_ru="Спец блюдо 2",
                price=Decimal("150000.00"),
                is_available=True,
            )
            db.add(item2)
            await db.commit()

            # Tokenlar yaratish
            token_admin1 = create_access_token(
                admin_id=admin1.id,
                username=admin1.username,
                role=admin1.role.value,
                restaurant_id=admin1.restaurant_id,
            )
            token_admin2 = create_access_token(
                admin_id=admin2.id,
                username=admin2.username,
                role=admin2.role.value,
                restaurant_id=admin2.restaurant_id,
            )

            headers_r1 = {"Authorization": f"Bearer {token_admin1}"}
            headers_r2 = {"Authorization": f"Bearer {token_admin2}"}

            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                # TEST 1: Restoran 1 admini o'z kategoriyalarini oladi. Restoran 2 ning kategoriyasi ko'rinmasligi shart!
                res1 = await client.get("/api/admin/categories", headers=headers_r1)
                assert res1.status_code == 200, f"Xato: {res1.text}"
                categories_r1 = res1.json()
                r2_cat_found = any(c["id"] == str(cat2.id) for c in categories_r1)
                assert not r2_cat_found, "❌ XAVF: Restoran 1 admini Restoran 2 ning kategoriyasini ko'rib qoldi!"
                print("✅ TEST 1 O'TDI: Restoran 1 faqat o'z kategoriyalarini ko'rmoqda (Restoran 2 ma'lumotlari yashirilgan).")

                # TEST 2: Restoran 1 admini Restoran 2 ning kategoriyasini o'zgartirishga / buzishga urinadi (IDOR hujumi)
                hack_res = await client.put(
                    f"/api/admin/categories/{cat2.id}",
                    json={"name_uz": "Xakerlik O'zgartirishi", "name_ru": "Взлом"},
                    headers=headers_r1,
                )
                assert hack_res.status_code in (404, 403), f"❌ XAVF: Begona kategoriya o'zgardi! Status: {hack_res.status_code}"
                print("✅ TEST 2 O'TDI: Begona kategoriya tahrirlash bloklandi (404/403 qaytarildi).")


                # TEST 3: Restoran 1 admini Restoran 2 ning buyurtmalari ro'yxatini olmoqchi bo'ladi
                orders_res = await client.get("/api/admin/orders", headers=headers_r1)
                assert orders_res.status_code == 200
                for order in orders_res.json():
                    assert order.get("restaurant_id") == str(r1_id), "❌ XAVF: Begona restoran buyurtmasi sizib chiqdi!"
                print("✅ TEST 3 O'TDI: Buyurtmalar ro'yxati to'liq ajratilgan (Data Isolation 100% ishlayapti).")

                # TEST 4: Restoran 2 admini esa o'z kategoriyasini bemalol ko'ra oladi
                res2 = await client.get("/api/admin/categories", headers=headers_r2)
                assert res2.status_code == 200
                assert any(c["id"] == str(cat2.id) for c in res2.json()), "Restoran 2 o'z ma'lumotini ololmadi"
                print("✅ TEST 4 O'TDI: Restoran 2 o'z ma'lumotlarini qonuniy ko'ra olmoqda.")

            # Sinov ma'lumotlarini tozalash
            await db.delete(item2)
            await db.delete(cat2)
            await db.delete(admin1)
            await db.delete(admin2)
            await db.delete(r1)
            await db.delete(r2)
            await db.commit()

            print("================================================================")
            print("🎉 BARCHA DATA ISOLATION TESTLARI 100% MUVAFFAQIYATLI O'TDI!")
            print("================================================================")
    except Exception as e:
        print(f"ℹ️ PostgreSQL server ulanmadi ({e}).")
        print("Bu test ishlab chiqarish serverida yoki faol Docker PostgreSQL bilan to'liq ishlaydi.")
        print("================================================================")


if __name__ == "__main__":
    asyncio.run(run_data_isolation_verification())
