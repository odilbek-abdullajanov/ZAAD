"""Seed skripti — minimal sinov ma'lumotlari.

Ishga tushirish:
    docker compose run --rm backend python -m backend.seed
"""

import asyncio
from decimal import Decimal

import bcrypt
from sqlalchemy import select

from shared.config import settings
from shared.db import SessionLocal
from shared.enums import AdminRole, Language, RestaurantStatus, TableStatus
from shared.models import (
    AdminUser,
    MenuCategory,
    MenuItem,
    Restaurant,
    Table,
)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


async def seed() -> None:
    async with SessionLocal() as db:
        # 1. Super admin boshqaruvi — darhol commit qilinadi
        existing_super = await db.scalar(
            select(AdminUser).where(AdminUser.username == settings.super_admin_username)
        )
        if existing_super:
            existing_super.password_hash = hash_password(settings.super_admin_password)
            existing_super.is_active = True
            existing_super.role = AdminRole.SUPER_ADMIN
            print(f"[update] super admin '{settings.super_admin_username}' paroli .env dagi yangi parolga yangilandi!")
        else:
            # Agar boshqa username bilan super_admin bo'lsa, username va parolini .env dagi qiymatlarga moslaymiz
            any_super = await db.scalar(
                select(AdminUser).where(AdminUser.role == AdminRole.SUPER_ADMIN)
            )
            if any_super:
                print(f"[update] mavjud super admin '{any_super.username}' -> '{settings.super_admin_username}' ga yangilandi")
                any_super.username = settings.super_admin_username
                any_super.password_hash = hash_password(settings.super_admin_password)
                any_super.is_active = True
            else:
                super_admin = AdminUser(
                    username=settings.super_admin_username,
                    password_hash=hash_password(settings.super_admin_password),
                    full_name="Super Administrator",
                    role=AdminRole.SUPER_ADMIN,
                    is_active=True,
                )
                db.add(super_admin)
                print(f"[+] super admin yaratildi: {settings.super_admin_username}")
        await db.commit()

        # 2. Demo Restoran
        try:
            existing_resto = await db.scalar(
                select(Restaurant).where(Restaurant.name == "Demo Restoran")
            )
            if existing_resto:
                existing_demo = await db.scalar(
                    select(AdminUser).where(AdminUser.username == "demo_admin")
                )
                if existing_demo:
                    existing_demo.password_hash = hash_password("demo123")
                    existing_demo.is_active = True
                    print("[update] demo admin 'demo_admin' paroli yangilandi")
                await db.commit()
                print("[skip] 'Demo Restoran' allaqachon mavjud")
                return
        except Exception as e:
            print(f"[warning] Demo resto tekshirishda xato: {e}")

        resto = Restaurant(
            name="Demo Restoran",
            description="Sinov uchun namuna restoran",
            bot_token="0000000000:DEMO_TOKEN_REPLACE_ME",
            phone="+998901234567",
            address="Toshkent shahri, Demo ko'chasi 1",
            default_language=Language.UZ,
            status=RestaurantStatus.ACTIVE,
        )
        db.add(resto)
        await db.flush()

        admin = AdminUser(
            restaurant_id=resto.id,
            username="demo_admin",
            password_hash=hash_password("demo123"),
            full_name="Demo Admin",
            role=AdminRole.RESTAURANT_ADMIN,
        )
        db.add(admin)

        for n in range(1, 6):
            db.add(
                Table(
                    restaurant_id=resto.id,
                    number=n,
                    capacity=4,
                    status=TableStatus.AVAILABLE,
                )
            )

        cat_hot = MenuCategory(
            restaurant_id=resto.id,
            name_uz="Issiq taomlar",
            name_ru="Горячие блюда",
            sort_order=1,
        )
        cat_drinks = MenuCategory(
            restaurant_id=resto.id,
            name_uz="Ichimliklar",
            name_ru="Напитки",
            sort_order=2,
        )
        db.add_all([cat_hot, cat_drinks])
        await db.flush()

        db.add_all(
            [
                MenuItem(
                    restaurant_id=resto.id,
                    category_id=cat_hot.id,
                    name_uz="Osh",
                    name_ru="Плов",
                    description_uz="An'anaviy o'zbek oshi",
                    description_ru="Традиционный узбекский плов",
                    price=Decimal("45000.00"),
                    prep_minutes=20,
                ),
                MenuItem(
                    restaurant_id=resto.id,
                    category_id=cat_hot.id,
                    name_uz="Shashlik",
                    name_ru="Шашлык",
                    description_uz="Mol go'shtidan shashlik",
                    description_ru="Шашлык из говядины",
                    price=Decimal("35000.00"),
                    prep_minutes=15,
                ),
                MenuItem(
                    restaurant_id=resto.id,
                    category_id=cat_hot.id,
                    name_uz="Lag'mon",
                    name_ru="Лагман",
                    description_uz="Qo'lda tortilgan lag'mon",
                    description_ru="Лагман ручной работы",
                    price=Decimal("40000.00"),
                    prep_minutes=18,
                ),
                MenuItem(
                    restaurant_id=resto.id,
                    category_id=cat_drinks.id,
                    name_uz="Choy",
                    name_ru="Чай",
                    price=Decimal("5000.00"),
                    prep_minutes=3,
                ),
                MenuItem(
                    restaurant_id=resto.id,
                    category_id=cat_drinks.id,
                    name_uz="Coca-Cola 0.5L",
                    name_ru="Coca-Cola 0.5L",
                    price=Decimal("12000.00"),
                    prep_minutes=1,
                ),
            ]
        )

        await db.commit()
        print(f"[+] 'Demo Restoran' yaratildi (id={resto.id})")
        print("[+] 5 ta stol, 2 ta kategoriya, 5 ta menu item qo'shildi")
        print("[+] restoran admin: demo_admin / demo123")


if __name__ == "__main__":
    asyncio.run(seed())
