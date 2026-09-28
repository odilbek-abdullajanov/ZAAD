from datetime import date, datetime, timezone
import re
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from backend.deps import get_db, require_super_admin
from backend.services.auth_service import hash_password
from backend.services.bot_control import (
    BotTokenError,
    publish_bot_command,
    validate_bot_token,
)
from shared.enums import AdminRole, BotCommand, OrderStatus, RestaurantStatus
from shared.models import AdminUser, AuditLog, BotUser, Lead, Order, PlatformSetting, Restaurant
from shared.config import settings
from shared.schemas import RestaurantCreate, RestaurantOut, RestaurantUpdate
from shared.schemas.lead import LeadOut, LeadUpdate
from shared.schemas.platform import (
    AdminUserOut,
    AuditLogOut,
    BroadcastIn,
    BroadcastResult,
    LandingContentAdmin,
    LandingContentUpdate,
    LandingSocialLink,
    LandingTariff,
    LandingTextEntry,
    PlatformSettingOut,
    PlatformSettingUpdate,
)
from shared.services.landing_content_service import (
    get_default_social_links,
    get_default_tariffs,
    get_default_texts,
    get_sections,
    get_social_links,
    get_tariffs,
    replace_overrides,
    reset_overrides,
    set_social_links,
    set_tariffs,
)
from shared.services.settings_service import get_or_create as get_or_create_setting
from backend.services.bot_control import publish_user_notification


router = APIRouter(
    prefix="/api/super",
    tags=["super_admin"],
    dependencies=[Depends(require_super_admin)],
)


# ===== Platform stats =====


class PlatformStats(BaseModel):
    total_restaurants: int
    active_restaurants: int
    inactive_restaurants: int
    total_orders: int
    today_orders: int
    today_revenue: str
    total_admins: int


@router.get("/stats", response_model=PlatformStats)
async def platform_stats(db: AsyncSession = Depends(get_db)) -> PlatformStats:
    today_start = datetime.combine(date.today(), datetime.min.time(), timezone.utc)

    total_restaurants = (await db.scalar(select(func.count(Restaurant.id)))) or 0
    active_restaurants = (
        await db.scalar(
            select(func.count(Restaurant.id)).where(
                Restaurant.status == RestaurantStatus.ACTIVE
            )
        )
    ) or 0
    total_orders = (await db.scalar(select(func.count(Order.id)))) or 0
    today_orders = (
        await db.scalar(
            select(func.count(Order.id)).where(Order.created_at >= today_start)
        )
    ) or 0
    today_revenue = await db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0)).where(
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= today_start,
        )
    )
    total_admins = (await db.scalar(select(func.count(AdminUser.id)))) or 0

    return PlatformStats(
        total_restaurants=total_restaurants,
        active_restaurants=active_restaurants,
        inactive_restaurants=total_restaurants - active_restaurants,
        total_orders=total_orders,
        today_orders=today_orders,
        today_revenue=str(today_revenue or 0),
        total_admins=total_admins,
    )


class RestaurantStats(BaseModel):
    restaurant_id: UUID
    total_orders: int
    total_revenue: str


@router.get("/restaurants/{restaurant_id}/stats", response_model=RestaurantStats)
async def restaurant_stats(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> RestaurantStats:
    total_orders = (
        await db.scalar(
            select(func.count(Order.id)).where(Order.restaurant_id == restaurant_id)
        )
    ) or 0
    total_revenue = await db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0)).where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
        )
    )
    return RestaurantStats(
        restaurant_id=restaurant_id,
        total_orders=total_orders,
        total_revenue=str(total_revenue or 0),
    )


CYRILLIC_TO_LATIN = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
    'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': '',
    'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q',
    'ғ': 'g', 'ҳ': 'h'
}


def _generate_clean_slug(name: str) -> str:
    text = name.lower()
    for cyr, lat in CYRILLIC_TO_LATIN.items():
        text = text.replace(cyr, lat)
    slug = re.sub(r'[^a-zA-Z0-9]+', '_', text).strip('_')
    return slug[:14] if slug else "resto"


def _get_admin_base_url() -> str:
    if settings.environment == "production" or "zaad.uz" in settings.app_url or "zaad.uz" in settings.customer_app_url:
        return "https://admin.zaad.uz"
    return settings.app_url.rstrip("/")


async def ensure_kitchen_credentials(resto: Restaurant, db: AsyncSession) -> dict:
    """Restoran uchun oshpaz (CHEF) foydalanuvchisi va parolini ta'minlaydi."""
    creds = dict(resto.kitchen_credentials or {})
    admin_url = _get_admin_base_url()

    existing_chef = await db.scalar(
        select(AdminUser).where(
            AdminUser.restaurant_id == resto.id,
            AdminUser.role == AdminRole.CHEF,
        ).order_by(AdminUser.created_at.asc())
    )

    needs_save = False

    if existing_chef:
        username = existing_chef.username
        if creds.get("username") == username and creds.get("password"):
            password = creds["password"]
        else:
            password = f"chef{secrets.randbelow(9000) + 1000}"
            existing_chef.password_hash = hash_password(password)
            existing_chef.is_active = True
            creds["username"] = username
            creds["password"] = password
            creds["role"] = "chef"
            needs_save = True
    else:
        base_slug = _generate_clean_slug(resto.name)
        resto_hex = str(resto.id).replace("-", "")[:4]
        candidate_username = f"chef_{base_slug}_{resto_hex}"
        counter = 1
        while await db.scalar(select(AdminUser).where(AdminUser.username == candidate_username)):
            candidate_username = f"chef_{base_slug}_{resto_hex}_{secrets.randbelow(9000) + 1000}"
            counter += 1
            if counter > 10:
                candidate_username = f"chef_{secrets.token_hex(4)}"
                break

        password = f"chef{secrets.randbelow(9000) + 1000}"
        chef_user = AdminUser(
            restaurant_id=resto.id,
            username=candidate_username,
            password_hash=hash_password(password),
            full_name=f"{resto.name} Oshxona",
            role=AdminRole.CHEF,
            is_active=True,
        )
        db.add(chef_user)
        creds["username"] = candidate_username
        creds["password"] = password
        creds["role"] = "chef"
        needs_save = True

    creds["kitchen_url"] = f"{admin_url}/standalone/kitchen"
    creds["login_url"] = f"{admin_url}/login"

    if needs_save or resto.kitchen_credentials != creds:
        resto.kitchen_credentials = creds
        flag_modified(resto, "kitchen_credentials")

    return creds


class KitchenCredentialsOut(BaseModel):
    restaurant_id: UUID
    restaurant_name: str
    username: str
    password: str
    kitchen_url: str
    login_url: str


class KitchenCredentialsResetIn(BaseModel):
    new_password: str | None = None
    new_username: str | None = None


@router.get("/restaurants", response_model=list[RestaurantOut])
async def list_restaurants(db: AsyncSession = Depends(get_db)) -> list[Restaurant]:
    result = await db.scalars(select(Restaurant).order_by(Restaurant.created_at.desc()))
    return list(result.all())


@router.post("/restaurants/sync-kitchen-credentials")
async def sync_all_kitchen_credentials(
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Barcha restoranlar uchun oshxona akkauntlarini tekshirish va yetishmayotganlarini yaratish."""
    result = await db.scalars(select(Restaurant).order_by(Restaurant.created_at.desc()))
    restaurants = list(result.all())
    count = 0
    for r in restaurants:
        if not r.kitchen_credentials or not r.kitchen_credentials.get("password") or not r.kitchen_credentials.get("username"):
            try:
                await ensure_kitchen_credentials(r, db)
                await db.commit()
                count += 1
            except Exception as e:
                await db.rollback()
    return {"success": True, "synced_count": count}


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantOut)
async def get_restaurant(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> Restaurant:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    return resto


@router.get(
    "/restaurants/{restaurant_id}/kitchen-credentials",
    response_model=KitchenCredentialsOut,
)
async def get_kitchen_credentials(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> KitchenCredentialsOut:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    creds = await ensure_kitchen_credentials(resto, db)
    await db.commit()
    return KitchenCredentialsOut(
        restaurant_id=resto.id,
        restaurant_name=resto.name,
        username=creds["username"],
        password=creds["password"],
        kitchen_url=creds.get("kitchen_url", f"{settings.app_url.rstrip('/')}/standalone/kitchen"),
        login_url=creds.get("login_url", f"{settings.app_url.rstrip('/')}/login"),
    )


@router.post(
    "/restaurants/{restaurant_id}/kitchen-credentials/reset",
    response_model=KitchenCredentialsOut,
)
async def reset_kitchen_credentials(
    restaurant_id: UUID,
    body: KitchenCredentialsResetIn,
    db: AsyncSession = Depends(get_db),
) -> KitchenCredentialsOut:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    chef = await db.scalar(
        select(AdminUser).where(
            AdminUser.restaurant_id == resto.id,
            AdminUser.role == AdminRole.CHEF,
        ).order_by(AdminUser.created_at.asc())
    )

    new_pass = body.new_password.strip() if body.new_password else f"chef{secrets.randbelow(9000) + 1000}"
    if len(new_pass) < 6:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")

    new_user = body.new_username.strip() if body.new_username else None

    if chef:
        if new_user and new_user != chef.username:
            taken = await db.scalar(select(AdminUser).where(AdminUser.username == new_user))
            if taken:
                raise HTTPException(status.HTTP_409_CONFLICT, f"'{new_user}' login allaqachon band")
            chef.username = new_user
        chef.password_hash = hash_password(new_pass)
        chef.is_active = True
        current_username = chef.username
    else:
        base_slug = _generate_clean_slug(resto.name)
        resto_hex = str(resto.id).replace("-", "")[:4]
        current_username = new_user or f"chef_{base_slug}_{resto_hex}"
        counter = 1
        while await db.scalar(select(AdminUser).where(AdminUser.username == current_username)):
            current_username = f"chef_{base_slug}_{resto_hex}_{secrets.randbelow(9000) + 1000}"
            counter += 1
            if counter > 10:
                current_username = f"chef_{secrets.token_hex(4)}"
                break
        chef = AdminUser(
            restaurant_id=resto.id,
            username=current_username,
            password_hash=hash_password(new_pass),
            full_name=f"{resto.name} Oshxona",
            role=AdminRole.CHEF,
            is_active=True,
        )
        db.add(chef)

    admin_url = _get_admin_base_url()
    resto.kitchen_credentials = {
        "username": current_username,
        "password": new_pass,
        "role": "chef",
        "kitchen_url": f"{admin_url}/standalone/kitchen",
        "login_url": f"{admin_url}/login",
    }
    flag_modified(resto, "kitchen_credentials")
    await db.commit()

    return KitchenCredentialsOut(
        restaurant_id=resto.id,
        restaurant_name=resto.name,
        username=current_username,
        password=new_pass,
        kitchen_url=f"{admin_url}/standalone/kitchen",
        login_url=f"{admin_url}/login",
    )


@router.post(
    "/restaurants", response_model=RestaurantOut, status_code=status.HTTP_201_CREATED
)
async def create_restaurant(
    body: RestaurantCreate, db: AsyncSession = Depends(get_db)
) -> Restaurant:
    try:
        bot_info = await validate_bot_token(body.bot_token)
    except BotTokenError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Bot token xatosi: {e}")

    waiter_bot_username = None
    if body.waiter_bot_token:
        try:
            waiter_bot_info = await validate_bot_token(body.waiter_bot_token)
            waiter_bot_username = str(waiter_bot_info.get("username") or "")
        except BotTokenError as e:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Ofitsiant bot token xatosi: {e}")

    existing_user = await db.scalar(
        select(AdminUser).where(AdminUser.username == body.admin_username)
    )
    if existing_user:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"'{body.admin_username}' login allaqachon band",
        )

    # Kitchen username tayyorlash
    kitchen_user = (body.kitchen_username or "").strip()
    if not kitchen_user:
        base_slug = _generate_clean_slug(body.name)
        kitchen_user = f"chef_{base_slug}"
        counter = 1
        while await db.scalar(select(AdminUser).where(AdminUser.username == kitchen_user)):
            kitchen_user = f"chef_{base_slug}_{secrets.randbelow(9000) + 1000}"
            counter += 1
            if counter > 10:
                kitchen_user = f"chef_{secrets.token_hex(4)}"
                break
    else:
        if await db.scalar(select(AdminUser).where(AdminUser.username == kitchen_user)):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"'{kitchen_user}' oshxona logini allaqachon band",
            )

    kitchen_pass = (body.kitchen_password or "").strip()
    if not kitchen_pass or len(kitchen_pass) < 6:
        kitchen_pass = f"chef{secrets.randbelow(9000) + 1000}"

    resto = Restaurant(
        name=body.name,
        description=body.description,
        tariff=body.tariff or "starter",
        bot_token=body.bot_token,
        bot_username=str(bot_info.get("username") or ""),
        waiter_bot_token=body.waiter_bot_token,
        waiter_bot_username=waiter_bot_username,
        phone=body.phone,
        address=body.address,
        default_language=body.default_language,
        status=RestaurantStatus.ACTIVE,
    )
    db.add(resto)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Bot token allaqachon ro'yxatdan o'tgan"
        )

    admin = AdminUser(
        restaurant_id=resto.id,
        username=body.admin_username,
        password_hash=hash_password(body.admin_password),
        full_name=body.admin_full_name,
        role=AdminRole.RESTAURANT_ADMIN,
    )
    db.add(admin)

    # Oshpaz (CHEF) foydalanuvchisi yaratish
    chef = AdminUser(
        restaurant_id=resto.id,
        username=kitchen_user,
        password_hash=hash_password(kitchen_pass),
        full_name=f"{resto.name} Oshxona",
        role=AdminRole.CHEF,
        is_active=True,
    )
    db.add(chef)

    admin_url = _get_admin_base_url()
    resto.kitchen_credentials = {
        "username": kitchen_user,
        "password": kitchen_pass,
        "role": "chef",
        "kitchen_url": f"{admin_url}/standalone/kitchen",
        "login_url": f"{admin_url}/login",
    }
    flag_modified(resto, "kitchen_credentials")

    await db.commit()
    await db.refresh(resto)

    await publish_bot_command(
        BotCommand.ADD_BOT, restaurant_id=resto.id, bot_token=body.bot_token
    )
    if body.waiter_bot_token:
        await publish_bot_command(
            BotCommand.ADD_WAITER_BOT, restaurant_id=resto.id, bot_token=body.waiter_bot_token
        )
    return resto


@router.patch("/restaurants/{restaurant_id}", response_model=RestaurantOut)
async def update_restaurant(
    restaurant_id: UUID,
    body: RestaurantUpdate,
    db: AsyncSession = Depends(get_db),
) -> Restaurant:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    data = body.model_dump(exclude_unset=True)
    status_changed = "status" in data and data["status"] != resto.status
    waiter_token_changed = "waiter_bot_token" in data and data["waiter_bot_token"] != resto.waiter_bot_token

    if waiter_token_changed:
        new_token = data["waiter_bot_token"]
        if new_token:
            try:
                waiter_bot_info = await validate_bot_token(new_token)
                resto.waiter_bot_username = str(waiter_bot_info.get("username") or "")
            except BotTokenError as e:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Ofitsiant bot token xatosi: {e}")
        else:
            resto.waiter_bot_username = None

    for field, value in data.items():
        setattr(resto, field, value)
    await db.commit()
    await db.refresh(resto)

    if status_changed:
        if resto.status == RestaurantStatus.ACTIVE:
            await publish_bot_command(
                BotCommand.ADD_BOT, restaurant_id=resto.id, bot_token=resto.bot_token
            )
            if resto.waiter_bot_token:
                await publish_bot_command(
                    BotCommand.ADD_WAITER_BOT, restaurant_id=resto.id, bot_token=resto.waiter_bot_token
                )
        else:
            await publish_bot_command(BotCommand.REMOVE_BOT, restaurant_id=resto.id)
            await publish_bot_command(BotCommand.REMOVE_WAITER_BOT, restaurant_id=resto.id)
    elif waiter_token_changed:
        if resto.status == RestaurantStatus.ACTIVE:
            if resto.waiter_bot_token:
                await publish_bot_command(
                    BotCommand.RELOAD_WAITER_BOT, restaurant_id=resto.id, bot_token=resto.waiter_bot_token
                )
            else:
                await publish_bot_command(
                    BotCommand.REMOVE_WAITER_BOT, restaurant_id=resto.id
                )

    return resto


@router.delete("/restaurants/{restaurant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_restaurant(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> None:
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")

    await publish_bot_command(BotCommand.REMOVE_BOT, restaurant_id=resto.id)
    await publish_bot_command(BotCommand.REMOVE_WAITER_BOT, restaurant_id=resto.id)
    await db.delete(resto)
    await db.commit()


@router.post(
    "/restaurants/{restaurant_id}/reload-bot", status_code=status.HTTP_204_NO_CONTENT
)
async def reload_bot(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> None:
    """Botni qayta yuklash. Token o'zgargan yoki bot avtomatik ulanmagan bo'lsa."""
    resto = await db.scalar(select(Restaurant).where(Restaurant.id == restaurant_id))
    if not resto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Restoran topilmadi")
    if resto.status != RestaurantStatus.ACTIVE:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Faqat ACTIVE restoranni qayta yuklash mumkin"
        )

    await publish_bot_command(
        BotCommand.RELOAD_BOT, restaurant_id=resto.id, bot_token=resto.bot_token
    )


# ===== Admin user management =====


class AdminUserInfo(BaseModel):
    id: UUID
    username: str
    full_name: str | None
    role: str
    is_active: bool


class AdminPasswordReset(BaseModel):
    new_password: str


class AdminPasswordResetResponse(BaseModel):
    username: str
    new_password: str
    admin_url: str


@router.get(
    "/restaurants/{restaurant_id}/admins", response_model=list[AdminUserInfo]
)
async def list_restaurant_admins(
    restaurant_id: UUID, db: AsyncSession = Depends(get_db)
) -> list[AdminUserInfo]:
    result = await db.scalars(
        select(AdminUser).where(AdminUser.restaurant_id == restaurant_id)
    )
    return [
        AdminUserInfo(
            id=a.id,
            username=a.username,
            full_name=a.full_name,
            role=a.role.value,
            is_active=a.is_active,
        )
        for a in result.all()
    ]


@router.post(
    "/restaurants/{restaurant_id}/admins/{admin_id}/reset-password",
    response_model=AdminPasswordResetResponse,
)
async def reset_admin_password(
    restaurant_id: UUID,
    admin_id: UUID,
    body: AdminPasswordReset,
    db: AsyncSession = Depends(get_db),
) -> AdminPasswordResetResponse:
    """Restoran administrator parolini yangidan o'rnatish."""
    if len(body.new_password) < 6:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Parol kamida 6 belgidan iborat bo'lishi kerak",
        )

    admin = await db.scalar(
        select(AdminUser).where(
            AdminUser.id == admin_id,
            AdminUser.restaurant_id == restaurant_id,
        )
    )
    if admin is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Admin topilmadi")

    admin.password_hash = hash_password(body.new_password)
    await db.commit()

    return AdminPasswordResetResponse(
        username=admin.username,
        new_password=body.new_password,
        admin_url=settings.app_url,
    )


# ===== Leads (Landing murojaatlari) =====


@router.get("/leads", response_model=list[LeadOut])
async def list_leads(
    status_filter: str | None = None,
    db: AsyncSession = Depends(get_db),
) -> list[Lead]:
    q = select(Lead)
    if status_filter:
        q = q.where(Lead.status == status_filter)
    q = q.order_by(Lead.created_at.desc()).limit(500)
    return list((await db.scalars(q)).all())


@router.patch("/leads/{lead_id}", response_model=LeadOut)
async def update_lead(
    lead_id: UUID, body: LeadUpdate, db: AsyncSession = Depends(get_db)
) -> Lead:
    lead = await db.scalar(select(Lead).where(Lead.id == lead_id))
    if not lead:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Murojaat topilmadi")
    for f, v in body.model_dump(exclude_unset=True).items():
        setattr(lead, f, v)
    await db.commit()
    await db.refresh(lead)
    return lead


@router.delete("/leads/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lead(lead_id: UUID, db: AsyncSession = Depends(get_db)) -> None:
    lead = await db.scalar(select(Lead).where(Lead.id == lead_id))
    if not lead:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Murojaat topilmadi")
    await db.delete(lead)
    await db.commit()


@router.get("/leads/count-new", response_model=dict)
async def leads_count_new(db: AsyncSession = Depends(get_db)) -> dict:
    """Yangi (status=new) murojaatlar soni — bell badge uchun."""
    count = await db.scalar(
        select(func.count(Lead.id)).where(Lead.status == "new")
    )
    return {"count": int(count or 0)}


# ===== Platform Settings =====


@router.get("/settings", response_model=PlatformSettingOut)
async def get_settings(db: AsyncSession = Depends(get_db)) -> PlatformSetting:
    setting = await get_or_create_setting(db)
    await db.commit()
    return setting


@router.patch("/settings", response_model=PlatformSettingOut)
async def update_settings(
    body: PlatformSettingUpdate, db: AsyncSession = Depends(get_db)
) -> PlatformSetting:
    setting = await get_or_create_setting(db)
    data = body.model_dump(exclude_unset=True)
    for f, v in data.items():
        setattr(setting, f, v)
    await db.commit()
    await db.refresh(setting)
    return setting


# ===== Admin users (cross-restaurant) =====


@router.get("/admin-users", response_model=list[AdminUserOut])
async def list_admin_users(db: AsyncSession = Depends(get_db)) -> list[AdminUserOut]:
    result = await db.scalars(select(AdminUser).order_by(AdminUser.created_at.desc(), AdminUser.username))
    admins = list(result.all())

    rid_set = {a.restaurant_id for a in admins if a.restaurant_id is not None}
    rname_map: dict[UUID, str] = {}
    rcred_map: dict[UUID, dict] = {}
    radmin_cred_map: dict[UUID, dict] = {}
    if rid_set:
        rresult = await db.scalars(
            select(Restaurant).where(Restaurant.id.in_(rid_set))
        )
        for r in rresult:
            rname_map[r.id] = r.name
            if r.kitchen_credentials:
                rcred_map[r.id] = r.kitchen_credentials
            if getattr(r, "admin_credentials", None):
                radmin_cred_map[r.id] = r.admin_credentials

    admin_base = _get_admin_base_url()
    out: list[AdminUserOut] = []
    for a in admins:
        plain_pwd = None
        if a.restaurant_id:
            if a.role == AdminRole.CHEF and a.restaurant_id in rcred_map:
                c = rcred_map[a.restaurant_id]
                if c.get("username") == a.username or not c.get("username"):
                    plain_pwd = c.get("password")
            elif a.restaurant_id in radmin_cred_map:
                c = radmin_cred_map[a.restaurant_id]
                if c.get("username") == a.username:
                    plain_pwd = c.get("password")

        out.append(
            AdminUserOut(
                id=a.id,
                username=a.username,
                full_name=a.full_name,
                role=a.role.value,
                is_active=a.is_active,
                restaurant_id=a.restaurant_id,
                restaurant_name=rname_map.get(a.restaurant_id) if a.restaurant_id else None,
                plain_password=plain_pwd,
                kitchen_url=f"{admin_base}/standalone/kitchen" if a.role == AdminRole.CHEF else None,
                admin_url=f"{admin_base}/login" if a.role != AdminRole.CHEF else None,
                created_at=a.created_at,
            )
        )
    return out


@router.patch("/admin-users/{admin_id}/toggle-active", response_model=AdminUserOut)
async def toggle_admin_active(
    admin_id: UUID, db: AsyncSession = Depends(get_db)
) -> AdminUserOut:
    admin = await db.scalar(select(AdminUser).where(AdminUser.id == admin_id))
    if not admin:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Admin topilmadi")
    admin.is_active = not admin.is_active
    await db.commit()
    await db.refresh(admin)
    rname = None
    admin_base = _get_admin_base_url()
    plain_pwd = None
    if admin.restaurant_id is not None:
        r = await db.scalar(select(Restaurant).where(Restaurant.id == admin.restaurant_id))
        if r:
            rname = r.name
            if admin.role == AdminRole.CHEF and r.kitchen_credentials:
                plain_pwd = r.kitchen_credentials.get("password")
            elif getattr(r, "admin_credentials", None):
                plain_pwd = r.admin_credentials.get("password")
    return AdminUserOut(
        id=admin.id,
        username=admin.username,
        full_name=admin.full_name,
        role=admin.role.value,
        is_active=admin.is_active,
        restaurant_id=admin.restaurant_id,
        restaurant_name=rname,
        plain_password=plain_pwd,
        kitchen_url=f"{admin_base}/standalone/kitchen" if admin.role == AdminRole.CHEF else None,
        admin_url=f"{admin_base}/login" if admin.role != AdminRole.CHEF else None,
        created_at=admin.created_at,
    )


class AdminUserPasswordResetIn(BaseModel):
    new_password: str


@router.post("/admin-users/{admin_id}/reset-password")
async def reset_admin_user_password(
    admin_id: UUID,
    body: AdminUserPasswordResetIn,
    db: AsyncSession = Depends(get_db),
) -> dict:
    admin = await db.scalar(select(AdminUser).where(AdminUser.id == admin_id))
    if not admin:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foydalanuvchi topilmadi")
    new_pass = body.new_password.strip()
    if len(new_pass) < 6:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Parol kamida 6 ta belgidan iborat bo'lishi kerak")
    admin.password_hash = hash_password(new_pass)
    admin.is_active = True

    admin_base = _get_admin_base_url()
    if admin.restaurant_id:
        resto = await db.scalar(select(Restaurant).where(Restaurant.id == admin.restaurant_id))
        if resto:
            if admin.role == AdminRole.CHEF:
                creds = dict(resto.kitchen_credentials or {})
                creds["username"] = admin.username
                creds["password"] = new_pass
                creds["role"] = "chef"
                creds["kitchen_url"] = f"{admin_base}/standalone/kitchen"
                resto.kitchen_credentials = creds
                flag_modified(resto, "kitchen_credentials")
            else:
                creds = dict(getattr(resto, "admin_credentials", None) or {})
                creds["username"] = admin.username
                creds["password"] = new_pass
                creds["role"] = admin.role.value
                creds["login_url"] = f"{admin_base}/login"
                resto.admin_credentials = creds
                flag_modified(resto, "admin_credentials")

    await db.commit()
    return {
        "success": True,
        "message": "Parol muvaffaqiyatli o'zgartirildi",
        "username": admin.username,
        "new_password": new_pass,
    }


# ===== Audit log =====


@router.get("/audit-log", response_model=list[AuditLogOut])
async def list_audit_log(
    limit: int = 200, offset: int = 0, db: AsyncSession = Depends(get_db)
) -> list[AuditLog]:
    q = (
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(min(limit, 500))
        .offset(offset)
    )
    return list((await db.scalars(q)).all())


# ===== Broadcast =====


@router.post("/broadcast", response_model=BroadcastResult)
async def broadcast(
    body: BroadcastIn, db: AsyncSession = Depends(get_db)
) -> BroadcastResult:
    """Telegram broadcast — barcha BotUser'larga xabar yuborish.

    Bot tomondan IPC orqali — `user_notifications` kanaliga publish qilamiz va
    har bot o'z BotUser'lariga yuboradi.
    """
    text_uz = body.text_uz.strip()
    text_ru = (body.text_ru or text_uz).strip()

    # Restoranlar filtri
    if body.restaurant_ids:
        rids = body.restaurant_ids
    else:
        result = await db.scalars(
            select(Restaurant.id).where(Restaurant.status == RestaurantStatus.ACTIVE)
        )
        rids = list(result.all())

    queued = 0
    for rid in rids:
        bot_users = list(
            (
                await db.scalars(
                    select(BotUser).where(BotUser.restaurant_id == rid)
                )
            ).all()
        )
        for u in bot_users:
            try:
                await publish_user_notification(
                    restaurant_id=rid,
                    telegram_user_id=u.telegram_id,
                    text_uz=text_uz,
                    text_ru=text_ru,
                )
                queued += 1
            except Exception:
                pass

    return BroadcastResult(queued=queued, restaurants=len(rids))


# ============================================================
# Landing CMS — super admin landing matnlarini boshqaradi
# ============================================================


async def _build_admin_content(db: AsyncSession) -> LandingContentAdmin:
    defaults = get_default_texts()
    sections = get_sections()
    settings = await get_or_create_setting(db)
    overrides = settings.landing_overrides or {}
    social = list(settings.landing_social_links or [])
    tariffs = list(settings.landing_tariffs or [])
    return LandingContentAdmin(
        defaults={k: LandingTextEntry(**v) for k, v in defaults.items()},
        overrides={k: LandingTextEntry(**v) for k, v in overrides.items()},
        sections=sections,
        social_links=[LandingSocialLink(**x) for x in social],
        tariffs=[LandingTariff(**x) for x in tariffs],
        default_social_links=[LandingSocialLink(**x) for x in get_default_social_links()],
        default_tariffs=[LandingTariff(**x) for x in get_default_tariffs()],
    )


@router.get("/landing/content", response_model=LandingContentAdmin)
async def landing_content_get(
    db: AsyncSession = Depends(get_db),
) -> LandingContentAdmin:
    return await _build_admin_content(db)


@router.patch("/landing/content", response_model=LandingContentAdmin)
async def landing_content_update(
    body: LandingContentUpdate,
    db: AsyncSession = Depends(get_db),
) -> LandingContentAdmin:
    """Override'lar, social_links, tariffs — har biri ixtiyoriy.

    Berilgan field saqlanadi, yo'qi tegmaydi. Matn override'larida default'dan
    farq qilmaydigan qiymatlar avtomatik tozalanadi (reset = bo'sh string)."""
    if body.overrides is not None:
        payload = {
            k: {"uz": v.uz, "ru": v.ru} for k, v in body.overrides.items()
        }
        await replace_overrides(db, payload)
    if body.social_links is not None:
        await set_social_links(
            db, [link.model_dump() for link in body.social_links]
        )
    if body.tariffs is not None:
        await set_tariffs(
            db, [tariff.model_dump() for tariff in body.tariffs]
        )
    return await _build_admin_content(db)


@router.post("/landing/content/reset", status_code=status.HTTP_204_NO_CONTENT)
async def landing_content_reset(db: AsyncSession = Depends(get_db)) -> None:
    """Faqat matn override'larini default'ga qaytaradi.

    Aloqa havolalari va tariflarni alohida tahrirlash kerak."""
    await reset_overrides(db)
