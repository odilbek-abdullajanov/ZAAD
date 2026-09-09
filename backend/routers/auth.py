from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import get_current_admin, get_db
from backend.services.auth_service import (
    create_access_token,
    verify_password,
)
from shared.config import settings
from shared.models import AdminUser
from shared.schemas import AdminMe, LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    username = body.username.strip()
    # 1. Avval aniq (exact) mos keluvchi username bo'yicha qidiramiz
    admin = await db.scalar(
        select(AdminUser).where(AdminUser.username == username)
    )
    if admin and verify_password(body.password, admin.password_hash):
        pass
    else:
        # 2. Agar aniq topilmasa yoki paroli to'g'ri kelmasa, barcha case-insensitive foydalanuvchilarni tekshiramiz
        candidates = (await db.scalars(
            select(AdminUser).where(func.lower(AdminUser.username) == func.lower(username))
        )).all()
        admin = None
        for cand in candidates:
            if verify_password(body.password, cand.password_hash):
                admin = cand
                break
        if not admin:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Login yoki parol noto'g'ri",
            )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Foydalanuvchi faol emas",
        )

    role_str = admin.role.value if hasattr(admin.role, "value") else str(admin.role)
    token = create_access_token(
        admin_id=admin.id,
        username=admin.username,
        role=role_str,
        restaurant_id=admin.restaurant_id,
    )
    return TokenResponse(access_token=token, expires_in_hours=settings.jwt_expire_hours)


@router.get("/me", response_model=AdminMe)
async def me(admin: AdminUser = Depends(get_current_admin)) -> AdminUser:
    return admin
