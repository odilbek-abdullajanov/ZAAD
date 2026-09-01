from collections.abc import AsyncIterator
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.services.auth_service import decode_token
from shared.db import SessionLocal
from shared.enums import AdminRole
from shared.models import AdminUser

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session


async def get_current_admin(
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> AdminUser:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization sarlavhasi yo'q",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Yaroqsiz token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    admin_id = UUID(payload["sub"])
    admin = await db.scalar(select(AdminUser).where(AdminUser.id == admin_id))
    if not admin or not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Foydalanuvchi topilmadi yoki faol emas",
        )
    return admin


def require_role(*allowed: AdminRole):
    async def _check(admin: AdminUser = Depends(get_current_admin)) -> AdminUser:
        if admin.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Bu amal uchun rol kerak: {[r.value for r in allowed]}",
            )
        return admin

    return _check


require_super_admin = require_role(AdminRole.SUPER_ADMIN)
require_restaurant_admin = require_role(
    AdminRole.SUPER_ADMIN,
    AdminRole.RESTAURANT_ADMIN,
    AdminRole.CHEF,
    AdminRole.CASHIER,
)


async def get_admin_restaurant_id(
    admin: AdminUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> UUID:
    if admin.restaurant_id is not None:
        return admin.restaurant_id

    if admin.role == AdminRole.SUPER_ADMIN:
        from shared.models import Restaurant
        from shared.enums import RestaurantStatus
        first_resto_id = await db.scalar(
            select(Restaurant.id)
            .where(Restaurant.status == RestaurantStatus.ACTIVE)
            .order_by(Restaurant.created_at)
        )
        if not first_resto_id:
            first_resto_id = await db.scalar(select(Restaurant.id).order_by(Restaurant.created_at))
        if first_resto_id:
            return first_resto_id

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Bu endpoint restoran admin uchun",
    )
