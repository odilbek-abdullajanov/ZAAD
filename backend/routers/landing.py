import logging
import re
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

from backend.deps import get_db
from backend.routers.ws import publish_super_event
from backend.services.auth_service import create_access_token, hash_password
from backend.services.bot_control import (
    BotTokenError,
    publish_bot_command,
    validate_bot_token,
)
from shared.config import settings
from shared.enums import AdminRole, BotCommand, Language, RestaurantStatus
from sqlalchemy.exc import IntegrityError
from shared.models import AdminUser, Lead, Restaurant, Room, Table
from shared.models.order import Order
from shared.models.lead import LeadSource
from shared.schemas.lead import LeadCreate, LeadOut, RestaurantPublicCardOut
from shared.schemas.platform import (
    LandingContentPublic,
    LandingSocialLink,
    LandingTariff,
    LandingTextEntry,
)
from shared.services.landing_content_service import (
    get_merged_content,
    get_social_links,
    get_tariffs,
)
from shared.services.lead_notify import notify_super_admin_lead
from shared.services.review_service import restaurant_rating_summary

router = APIRouter(prefix="/api/landing", tags=["landing"])


class RegisterRestaurantRequest(BaseModel):
    restaurant_name: str = Field(..., min_length=2, max_length=200)
    owner_name: str = Field(..., min_length=2, max_length=200)
    phone: str = Field(..., min_length=7, max_length=30)
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=4, max_length=100)
    bot_token: str | None = Field(default=None, max_length=200)
    owner_telegram_id: int | None = Field(default=None)
    address: str | None = None
    description: str | None = None
    tariff: str = Field(default="starter", max_length=50)


class RegisterRestaurantResponse(BaseModel):
    success: bool
    restaurant_id: UUID
    restaurant_name: str
    username: str
    tariff: str
    access_token: str
    bot_username: str | None = None
    message: str


class CheckUsernameResponse(BaseModel):
    available: bool
    username: str
    message: str


@router.get("/check-username", response_model=CheckUsernameResponse)
async def check_username_availability(
    username: str, db: AsyncSession = Depends(get_db)
) -> CheckUsernameResponse:
    """Admin login (username) band yoki bo'shligini real-vaqtda tekshirish."""
    clean = (username or "").strip().lower()
    if len(clean) < 3:
        return CheckUsernameResponse(
            available=False,
            username=clean,
            message="Login kamida 3 ta belgidan iborat bo'lishi kerak.",
        )

    if clean in {"admin", "superadmin", "root", "administrator", "support"}:
        return CheckUsernameResponse(
            available=False,
            username=clean,
            message="Ushbu login tizim tomonidan band qilingan.",
        )

    existing_user = await db.scalar(
        select(AdminUser).where(func.lower(AdminUser.username) == clean)
    )
    if existing_user:
        return CheckUsernameResponse(
            available=False,
            username=clean,
            message="Ushbu login allaqachon band qilingan.",
        )

    return CheckUsernameResponse(
        available=True,
        username=clean,
        message="Login bo'sh va foydalanish mumkin.",
    )


@router.post(
    "/register-restaurant",
    response_model=RegisterRestaurantResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_restaurant(
    body: RegisterRestaurantRequest, db: AsyncSession = Depends(get_db)
) -> RegisterRestaurantResponse:
    """Landing sahifasidan yangi restoran va uning adminini to'g'ridan-to'g'ri ro'yxatdan o'tkazish.
    
    Telegram Bot API tokeni va Oshxona egasi Telegram ID si ixtiyoriy.
    Kiritilgan taqdirda bot shu zahotiyoq ishga tushiriladi, aks holda keyinroq sozlamalardan ulanishi mumkin.
    """
    # 1. Login band emasligini tekshirish
    clean_username = body.username.strip()
    if clean_username.lower() in {"admin", "superadmin", "root", "administrator", "support"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ushbu login tizim tomonidan band qilingan. Boshqa login tanlang.",
        )

    existing_user = await db.scalar(
        select(AdminUser).where(func.lower(AdminUser.username) == func.lower(clean_username))
    )
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ushbu login allaqachon band qilingan. Boshqa login tanlang.",
        )

    # 2. Telegram bot tokenni tozalash va tekshirish (agar kiritilgan bo'lsa)
    clean_bot_token = body.bot_token.strip() if body.bot_token and body.bot_token.strip() else None
    bot_username = None

    if clean_bot_token:
        existing_bot = await db.scalar(
            select(Restaurant).where(Restaurant.bot_token == clean_bot_token)
        )
        if existing_bot:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ushbu Telegram bot tokeni allaqachon boshqa restoran tomonidan ro'yxatdan o'tkazilgan.",
            )

        # Telegram API orqali bot tokenini tekshirish
        try:
            bot_info = await validate_bot_token(clean_bot_token)
            bot_username = bot_info.get("username")
        except BotTokenError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Telegram bot tokeni yaroqsiz: {e}. Iltimos, @BotFather bergan to'g'ri tokenni kiriting yoki o'tkazib yuboring.",
            )

    clean_owner_id = body.owner_telegram_id if (body.owner_telegram_id and body.owner_telegram_id > 0) else None

    # 3. Restoran yaratish
    selected_tariff = body.tariff.strip().lower() if body.tariff else "starter"
    resto = Restaurant(
        name=body.restaurant_name.strip(),
        description=body.description.strip() if body.description else None,
        phone=body.phone.strip(),
        address=body.address.strip() if body.address else None,
        bot_token=clean_bot_token,
        bot_username=str(bot_username) if bot_username else None,
        owner_telegram_id=clean_owner_id,
        default_language=Language.UZ,
        status=RestaurantStatus.ACTIVE,
        working_hours_open="10:00",
        working_hours_close="23:00",
        reservation_advance_min_hours=1,
        tariff=selected_tariff,
        payment_settings={},
    )
    db.add(resto)

    try:
        await db.flush()

        # 4. Admin foydalanuvchisini yaratish
        admin = AdminUser(
            restaurant_id=resto.id,
            username=body.username.strip(),
            password_hash=hash_password(body.password),
            full_name=body.owner_name.strip(),
            role=AdminRole.RESTAURANT_ADMIN,
            is_active=True,
        )
        db.add(admin)
        await db.flush()

        # 5. Boshlang'ich 1-stol yaratish
        default_table = Table(
            restaurant_id=resto.id,
            number=1,
            capacity=4,
        )
        db.add(default_table)

        # 6. Lead sifatida ham saqlash
        lead = Lead(
            name=body.owner_name.strip(),
            phone=body.phone.strip(),
            message=f"Landing o'zidan ro'yxatdan o'tdi (Tarif: {selected_tariff}, Login: {body.username}, Bot: @{bot_username or 'ulanganicha yo''q'}, Owner TG: {clean_owner_id or 'biriktirilmagan'})",
            source=LeadSource.LANDING_FORM.value,
        )
        db.add(lead)

        await db.commit()
        await db.refresh(resto)
        await db.refresh(admin)
    except IntegrityError as ie:
        await db.rollback()
        logger.error(f"IntegrityError during restaurant registration: {ie}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ushbu login, bot token yoki telefon raqami allaqachon ro'yxatdan o'tgan bo'lishi mumkin.",
        )
    except Exception as e:
        await db.rollback()
        logger.error(f"Error during restaurant registration: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ro'yxatdan o'tkazishda tizim xatoligi yuz berdi. Iltimos qaytadan urinib ko'ring.",
        )

    # 7. Telegram botni shu zahotiyoq ishga tushirish (agar bot_token kiritilgan bo'lsa)
    if resto.bot_token:
        try:
            await publish_bot_command(
                BotCommand.ADD_BOT,
                restaurant_id=resto.id,
                bot_token=resto.bot_token,
            )
            logger.info(
                "Yangi restoran boti shu zahotiyoq ishga tushirildi: id=%s token=%s username=@%s",
                resto.id,
                resto.bot_token[:10] + "...",
                resto.bot_username,
            )
        except Exception as e:
            logger.error("publish_bot_command ADD_BOT xatoligi: %s", e, exc_info=True)

    # Super admin'ga xabar (xatolik bo'lsa ham ro'yxatdan o'tish to'xtamasligi uchun)
    try:
        await publish_super_event(
            "restaurant_registered",
            {
                "restaurant_id": str(resto.id),
                "restaurant_name": resto.name,
                "owner_name": admin.full_name,
                "username": admin.username,
                "phone": resto.phone,
                "bot_username": resto.bot_username,
                "owner_telegram_id": resto.owner_telegram_id,
                "tariff": resto.tariff,
                "created_at": resto.created_at.isoformat(),
            },
        )
    except Exception as e:
        logger.warning(f"publish_super_event failed: {e}")

    try:
        await notify_super_admin_lead(db, lead)
    except Exception as e:
        logger.warning(f"notify_super_admin_lead failed: {e}")

    # JWT token yaratish (avtomatik login qilish uchun)
    token = create_access_token(
        admin_id=admin.id,
        username=admin.username,
        role=admin.role.value,
        restaurant_id=admin.restaurant_id,
    )

    return RegisterRestaurantResponse(
        success=True,
        restaurant_id=resto.id,
        restaurant_name=resto.name,
        username=admin.username,
        tariff=resto.tariff,
        access_token=token,
        bot_username=resto.bot_username,
        message=(
            f"Restoran muvaffaqiyatli ro'yxatdan o'tdi va @{resto.bot_username} boti ishga tushirildi!"
            if resto.bot_username
            else "Restoran muvaffaqiyatli ro'yxatdan o'tkazildi!"
        ),
    )



@router.post(
    "/leads", response_model=LeadOut, status_code=status.HTTP_201_CREATED
)
async def submit_lead(
    body: LeadCreate, db: AsyncSession = Depends(get_db)
) -> Lead:
    """Sayt formasidan kelgan murojaat."""
    lead = Lead(
        name=body.name.strip(),
        phone=body.phone.strip(),
        restaurant_name=(body.restaurant_name or "").strip() or None,
        message=(body.message or "").strip() or None,
        source=LeadSource.LANDING_FORM.value,
    )
    db.add(lead)
    await db.commit()
    await db.refresh(lead)

    # Super admin'ga real-time WS + Telegram xabar
    await publish_super_event(
        "lead_created",
        {
            "lead_id": str(lead.id),
            "name": lead.name,
            "phone": lead.phone,
            "restaurant_name": lead.restaurant_name,
            "source": lead.source,
            "created_at": lead.created_at.isoformat(),
        },
    )
    await notify_super_admin_lead(db, lead)

    return lead


@router.get(
    "/restaurants", response_model=list[RestaurantPublicCardOut]
)
async def list_public_restaurants(
    db: AsyncSession = Depends(get_db),
) -> list[RestaurantPublicCardOut]:
    """Sayt'da ko'rinadigan ACTIVE restoranlar ro'yxati."""
    result = await db.scalars(
        select(Restaurant)
        .where(Restaurant.status == RestaurantStatus.ACTIVE)
        .order_by(Restaurant.name)
    )
    restaurants = list(result.all())

    cards: list[RestaurantPublicCardOut] = []
    for resto in restaurants:
        avg, count = await restaurant_rating_summary(db, restaurant_id=resto.id)

        # Mijoz kirish URL'i: ustuvor — eng kichik xona, keyin eng kichik stol
        first_url: str | None = None
        room = await db.scalar(
            select(Room)
            .where(Room.restaurant_id == resto.id, Room.is_active.is_(True))
            .order_by(Room.name)
            .limit(1)
        )
        if room is not None:
            first_url = f"/r/{resto.id}/room/{room.id}"
        else:
            table = await db.scalar(
                select(Table)
                .where(Table.restaurant_id == resto.id)
                .order_by(Table.number)
                .limit(1)
            )
            if table is not None:
                first_url = f"/r/{resto.id}/t/{table.id}"

        if first_url is None:
            # Stol ham xona ham yo'q — yashiramiz
            continue

        cards.append(
            RestaurantPublicCardOut(
                id=resto.id,
                name=resto.name,
                description=resto.description,
                logo_url=resto.logo_url,
                address=resto.address,
                phone=resto.phone,
                rating_avg=round(avg, 2),
                rating_count=count,
                first_url=first_url,
            )
        )
    return cards


@router.get("/content", response_model=LandingContentPublic)
async def get_landing_content(
    db: AsyncSession = Depends(get_db),
) -> LandingContentPublic:
    """Landing app — defaults + super admin override'lari birga qaytariladi.

    Aloqa havolalari va tariflar ham (faqat is_active=true) qaytariladi.
    DB'da bo'sh bo'lsa default'lardan keladi (regression-safe)."""
    merged = await get_merged_content(db)
    social = await get_social_links(db)
    tariffs = await get_tariffs(db)
    return LandingContentPublic(
        texts={k: LandingTextEntry(**v) for k, v in merged.items()},
        social_links=[
            LandingSocialLink(**x) for x in social if x.get("is_active", True)
        ],
        tariffs=[
            LandingTariff(**x) for x in tariffs if x.get("is_active", True)
        ],
    )


@router.get("/receipt/{identifier}")
async def verify_receipt(
    identifier: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Chek haqiqiyligini tekshirish (QR-kod orqali olingan ID yoki chek raqami).
    Ochiq (public) API - mijozlar kamerada QR kodni skaner qilganda ishlaydi.
    """
    try:
        raw_id = identifier.strip()
        order = None

        # 1. Agar UUID bo'lsa
        try:
            order_uuid = UUID(raw_id)
            res = await db.execute(select(Order).where(Order.id == order_uuid))
            order = res.scalar_one_or_none()
        except (ValueError, TypeError):
            pass

        # 2. Agar legacy format bo'lsa (ZAAD_RECEIPT:#8...) yoki oddiy chek raqami (#8, 8)
        if not order:
            digits = re.findall(r"\d+", raw_id)
            if digits:
                num = int(digits[0])
                res = await db.execute(
                    select(Order)
                    .where(Order.order_number == num)
                    .order_by(Order.created_at.desc())
                )
                order = res.scalars().first()

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Ushbu raqamli chek tizimda topilmadi yoki chek kodi haqiqiy emas.",
            )

        # Restoran ma'lumotlari
        resto = None
        if order.restaurant_id:
            resto_res = await db.execute(
                select(Restaurant).where(Restaurant.id == order.restaurant_id)
            )
            resto = resto_res.scalar_one_or_none()

        # Stol va xona ma'lumotlari
        table_num = None
        if order.table_id:
            t_res = await db.execute(select(Table).where(Table.id == order.table_id))
            t = t_res.scalar_one_or_none()
            if t:
                table_num = t.number

        room_name = None
        if order.room_id:
            r_res = await db.execute(select(Room).where(Room.id == order.room_id))
            r = r_res.scalar_one_or_none()
            if r:
                room_name = r.name

        clean_items = []
        for it in (order.items or []):
            if isinstance(it, dict):
                qty = int(it.get("qty", 1))
                price = float(it.get("price", 0))
                total = float(it.get("total", price * qty))
                clean_items.append({
                    "name_uz": it.get("name_uz") or it.get("name") or "Taom",
                    "qty": qty,
                    "price": price,
                    "total": total,
                    "note": it.get("note"),
                })

        return {
            "valid": True,
            "id": str(order.id),
            "order_number": order.order_number,
            "created_at": order.created_at.isoformat() if order.created_at else None,
            "paid_at": order.paid_at.isoformat() if order.paid_at else None,
            "is_paid": bool(order.is_paid),
            "status": order.status.value if hasattr(order.status, "value") else str(order.status or "completed"),
            "service_type": order.service_type.value if hasattr(order.service_type, "value") else str(order.service_type or "waiter"),
            "payment_method": order.payment_method.value if order.payment_method and hasattr(order.payment_method, "value") else (str(order.payment_method) if order.payment_method else "cash"),
            "customer_name": order.customer_name or "Mijoz",
            "table_number": table_num,
            "room_name": room_name,
            "note": order.note,
            "items": clean_items,
            "total_amount": float(order.total_amount or 0),
            "discount_amount": float(order.discount_amount or 0),
            "service_fee_amount": float(order.service_fee_amount or 0),
            "service_fee_percent": float(order.service_fee_percent or 0),
            "restaurant": {
                "id": str(resto.id) if resto else None,
                "name": resto.name if resto else "ZAAD Restoran",
                "address": resto.address if resto else None,
                "phone": resto.phone if resto else None,
                "logo_url": resto.logo_url if resto else None,
            } if resto else None,
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception(f"verify_receipt error for '{identifier}': {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Chek ma'lumotlarini yuklashda ichki xatolik: {str(exc)}",
        )

