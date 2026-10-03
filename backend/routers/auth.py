import time
from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException, Request, status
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

_failed_attempts: dict[str, list[float]] = defaultdict(list)
_MAX_FAILED_ATTEMPTS = 5
_BLOCK_WINDOW_SECONDS = 60


def _check_rate_limit(key: str) -> None:
    now = time.time()
    attempts = [t for t in _failed_attempts[key] if now - t < _BLOCK_WINDOW_SECONDS]
    _failed_attempts[key] = attempts
    if len(attempts) >= _MAX_FAILED_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Juda ko'p muvaffaqiyatsiz urinishlar. Iltimos, 1 daqiqadan so'ng qayta urinib ko'ring.",
        )


def _record_failure(key: str) -> None:
    now = time.time()
    _failed_attempts[key].append(now)


def _clear_failures(key: str) -> None:
    _failed_attempts.pop(key, None)


@router.post("/login", response_model=TokenResponse)
async def login(
    request: Request,
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    username = body.username.strip()
    client_ip = request.client.host if request.client else "unknown"
    rate_key_ip = f"ip:{client_ip}"
    rate_key_user = f"user:{username.lower()}"

    _check_rate_limit(rate_key_ip)
    _check_rate_limit(rate_key_user)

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
            _record_failure(rate_key_ip)
            _record_failure(rate_key_user)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Login yoki parol noto'g'ri",
            )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Foydalanuvchi faol emas",
        )

    _clear_failures(rate_key_ip)
    _clear_failures(rate_key_user)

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
