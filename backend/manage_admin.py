"""Admin boshqaruvi CLI yordamchisi.

Serverda ishlatish:
    docker compose -f docker-compose.prod.yml exec backend python -m backend.manage_admin list
    docker compose -f docker-compose.prod.yml exec backend python -m backend.manage_admin set-super <username> <password>
"""

import asyncio
import sys
import bcrypt
from sqlalchemy import select
from shared.db import SessionLocal
from shared.models import AdminUser
from shared.enums import AdminRole


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


async def list_admins() -> None:
    async with SessionLocal() as db:
        users = (await db.scalars(select(AdminUser).order_by(AdminUser.created_at))).all()
        print("\n" + "=" * 60)
        print(f"{'ID':<38} | {'Username':<15} | {'Role':<18} | {'Active'}")
        print("=" * 60)
        for u in users:
            role_str = u.role.value if hasattr(u.role, "value") else str(u.role)
            print(f"{str(u.id):<38} | {u.username:<15} | {role_str:<18} | {u.is_active}")
        print("=" * 60 + "\n")


async def set_superadmin(username: str, password: str) -> None:
    username = username.strip()
    password = password.strip()
    if not username or not password:
        print("Xato: username va password bo'sh bo'lishi mumkin emas!")
        return

    async with SessionLocal() as db:
        user = await db.scalar(select(AdminUser).where(AdminUser.username == username))
        pw_hash = hash_password(password)

        if user:
            user.password_hash = pw_hash
            user.role = AdminRole.SUPER_ADMIN
            user.is_active = True
            print(f"Mavjud foydalanuvchi '{username}' SUPER_ADMIN roliga o'tkazildi va paroli yangilandi!")
        else:
            existing_super = await db.scalar(select(AdminUser).where(AdminUser.role == AdminRole.SUPER_ADMIN))
            if existing_super:
                old_name = existing_super.username
                existing_super.username = username
                existing_super.password_hash = pw_hash
                existing_super.is_active = True
                print(f"Super admin '{old_name}' username='{username}' ga va yangi parolga o'zgartirildi!")
            else:
                new_user = AdminUser(
                    username=username,
                    password_hash=pw_hash,
                    full_name="Super Administrator",
                    role=AdminRole.SUPER_ADMIN,
                    is_active=True,
                )
                db.add(new_user)
                print(f"Yangi super admin yaratildi: username='{username}'")

        await db.commit()
        print(f"Tayyor! Endi https://super.zaad.uz ga '{username}' va kiritilgan parol bilan kira olasiz.\n")


def main() -> None:
    args = sys.argv[1:]
    if not args or args[0] == "list":
        asyncio.run(list_admins())
    elif args[0] == "set-super":
        if len(args) < 3:
            print("Foydalanish: python -m backend.manage_admin set-super <username> <password>")
            sys.exit(1)
        asyncio.run(set_superadmin(args[1], args[2]))
    else:
        print("Noma'lum buyruq. Mumkin bo'lgan buyruqlar: list, set-super")
        sys.exit(1)


if __name__ == "__main__":
    main()
