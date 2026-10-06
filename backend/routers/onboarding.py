import logging
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import (
    get_admin_restaurant_id,
    get_db,
    require_restaurant_admin,
)
from shared.enums import TableStatus
from shared.models import (
    MenuCategory,
    MenuItem,
    Restaurant,
    Room,
    Table,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/admin/onboarding",
    tags=["onboarding"],
    dependencies=[Depends(require_restaurant_admin)],
)


class OnboardingStatusOut(BaseModel):
    has_menu: bool
    menu_items_count: int
    categories_count: int
    has_tables: bool
    tables_count: int
    rooms_count: int
    has_bot: bool
    bot_username: str | None
    has_fiscal: bool
    fiscal_tin: str | None
    percent_complete: int
    ready_to_launch: bool


class SeedTemplateRequest(BaseModel):
    template_type: str = Field(
        default="choyxona_milliy",
        description="'choyxona_milliy' yoki 'fastfood_cafe'",
    )
    seed_tables: bool = True
    seed_rooms: bool = True
    override_existing: bool = False


class SeedTemplateResponse(BaseModel):
    status: str
    template_type: str
    categories_added: int
    items_added: int
    tables_added: int
    rooms_added: int
    message: str


class QRSheetItem(BaseModel):
    type: str  # "table" yoki "room"
    id: str
    label: str
    sub_label: str
    qr_url: str
    capacity: int


# ===== 1. Onboarding Status Checklist =====


@router.get("/status", response_model=OnboardingStatusOut)
async def get_onboarding_status(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> OnboardingStatusOut:
    """Restoranning ishga tushirishga tayyorlik darajasini tekshirish."""
    resto = await db.get(Restaurant, restaurant_id)
    if not resto:
        raise HTTPException(status_code=404, detail="Restoran topilmadi")

    cat_count = await db.scalar(
        select(func.count(MenuCategory.id)).where(MenuCategory.restaurant_id == restaurant_id)
    ) or 0

    item_count = await db.scalar(
        select(func.count(MenuItem.id)).where(MenuItem.restaurant_id == restaurant_id)
    ) or 0

    table_count = await db.scalar(
        select(func.count(Table.id)).where(Table.restaurant_id == restaurant_id)
    ) or 0

    room_count = await db.scalar(
        select(func.count(Room.id)).where(Room.restaurant_id == restaurant_id)
    ) or 0

    payment_settings = resto.payment_settings or {}
    has_fiscal = bool(payment_settings.get("tin") or payment_settings.get("fiscal_enabled"))
    fiscal_tin = payment_settings.get("tin")
    has_bot = bool(resto.bot_token)

    # Foizni hisoblash
    score = 0
    if cat_count > 0:
        score += 25
    if item_count >= 5:
        score += 25
    if table_count >= 1:
        score += 25
    if has_bot or has_fiscal:
        score += 25

    ready = (cat_count > 0 and item_count > 0 and table_count > 0)

    return OnboardingStatusOut(
        has_menu=item_count > 0,
        menu_items_count=item_count,
        categories_count=cat_count,
        has_tables=table_count > 0,
        tables_count=table_count,
        rooms_count=room_count,
        has_bot=has_bot,
        bot_username=resto.bot_username,
        has_fiscal=has_fiscal,
        fiscal_tin=fiscal_tin,
        percent_complete=score,
        ready_to_launch=ready,
    )


# ===== 2. 1-Click Starter Pack Seeder =====


TEMPLATES_DATA = {
    "choyxona_milliy": {
        "title": "Milliy Choyxona va Restoran",
        "categories": [
            {
                "name_uz": "Issiq taomlar",
                "name_ru": "Горячие блюда",
                "sort_order": 1,
                "items": [
                    {
                        "name_uz": "Toshkent To'y Oshi",
                        "name_ru": "Ташкентский праздничный плов",
                        "description_uz": "Devzira guruch, sarxil mol va qo'y go'shti, sariq sabzi, no'xat, mayiz, bedana tuxumi va kazy bilan.",
                        "description_ru": "Рис девзира, отборная говядина и баранина, жёлтая морковь, нут, изюм, перепелиные яйца и казы.",
                        "price": Decimal("45000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": True,
                        "prep_minutes": 5,
                        "image_url": "https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Qozon Kabob",
                        "name_ru": "Казан-кабоб",
                        "description_uz": "Qizargan mayin qo'y go'shti va qovurilgan tillarang kartoshka, yupqa piyoz va xushbo'y rayhon bilan.",
                        "description_ru": "Подрумяненная нежная баранина с золотистым картофелем, луком и ароматным базиликом.",
                        "price": Decimal("65000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 15,
                        "image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Uyg'urcha Qo'g'irma Lag'mon",
                        "name_ru": "Жареный уйгурский лагман",
                        "description_uz": "Qo'lda cho'zilgan maxsus xamir, shirali go'sht, bulg'or qalampiri, pomidor va maxsus sous.",
                        "description_ru": "Тянутая вручную лапша, сочное мясо, болгарский перец, томаты и фирменный соус.",
                        "price": Decimal("42000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 15,
                        "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Manti (Go'shtli, 4 dona)",
                        "name_ru": "Манты с мясом (4 шт)",
                        "description_uz": "Yupqa xamir, mayin lahm go'sht va qora murchli piyoz, tabiiy smetana bilan.",
                        "description_ru": "Тонкое тесто, сочное рубленое мясо с луком и черным перцем, подается со сметаной.",
                        "price": Decimal("36000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 10,
                        "image_url": "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Jiz (Samarqandcha)",
                        "name_ru": "Джиз по-самаркандски",
                        "description_uz": "O'z sharbatida qovurilgan mayin mol go'shti, sirka, yangi uzilgan piyoz va ko'katlar.",
                        "description_ru": "Томленая в собственном соку нежная говядина с лучком и свежей зеленью.",
                        "price": Decimal("75000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": True,
                        "prep_minutes": 20,
                        "image_url": "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Shashlik va kaboblar",
                "name_ru": "Шашлыки и кебабы",
                "sort_order": 2,
                "items": [
                    {
                        "name_uz": "G'ijduvon Qiyma Shashlik",
                        "name_ru": "Гиждуванский люля-кебаб",
                        "description_uz": "Haqiqiy Buxoro retsepti asosida tayyorlangan shirali va mayin qiyma shashlik.",
                        "description_ru": "Сочный и мягкий шашлык из рубленого мяса по традиционному бухарскому рецепту.",
                        "price": Decimal("22000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 15,
                        "image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Kavkazcha Kuskovoy Shashlik",
                        "name_ru": "Кусковой шашлык из говядины",
                        "description_uz": "Maxsus marinadlangan sarxil mol go'shti, ko'mir cho'g'ida pishirilgan.",
                        "description_ru": "Отборное маринованное мясо на углях с маринованным луком.",
                        "price": Decimal("26000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 15,
                        "image_url": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Tovuq Shashlik (Qanot)",
                        "name_ru": "Куриные крылышки на углях",
                        "description_uz": "Tandirda qizartirib pishirilgan xushbo'y tovuq qanotlari.",
                        "description_ru": "Ароматные куриные крылышки, запеченные до золотистой корочки на мангале.",
                        "price": Decimal("20000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 12,
                        "image_url": "https://images.unsplash.com/photo-1527477378377-a8b276725838?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Sho'rvalar",
                "name_ru": "Первые блюда (Супы)",
                "sort_order": 3,
                "items": [
                    {
                        "name_uz": "Ko'za Sho'rva",
                        "name_ru": "Шурпа в кувшине (Куза-шурпа)",
                        "description_uz": "Sopol ko'zada dimlab pishirilgan barra qo'y go'shti, sabzavotlar va no'xat.",
                        "description_ru": "Ароматный суп в глиняном горшочке со свежей бараниной, овощами и нутом.",
                        "price": Decimal("38000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 5,
                        "image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Choyxona Mastava",
                        "name_ru": "Чайханская мастава",
                        "description_uz": "Guruchli va to'yimli an'anaviy sho'rva, qatiq va rayhon sepilgan.",
                        "description_ru": "Наваристый рисовый суп с рубленой говядиной, подается с катыком.",
                        "price": Decimal("32000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 5,
                        "image_url": "https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Salatlar va gazaklar",
                "name_ru": "Салаты и закуски",
                "sort_order": 4,
                "items": [
                    {
                        "name_uz": "Achchiq-Chuchuk (Shakarob)",
                        "name_ru": "Ачик-чучук (Шакароб)",
                        "description_uz": "Yozgi shirin pomidor, yupqa archilgan piyoz, rayhon va qizil qalampir.",
                        "description_ru": "Тонко нарезанные спелые томаты, сладкий лук, базилик и стручковый перец к плову.",
                        "price": Decimal("18000.00"),
                        "mxik_code": "10802002001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 5,
                        "image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Suzma (Ko'katli)",
                        "name_ru": "Сузьма с зеленью и чесноком",
                        "description_uz": "Tabiiy nordon suzma, barra kashnich, arpabodiyon va sarimsoq.",
                        "description_ru": "Традиционная густая кисломолочная сузьма со свежей зеленью и чесноком.",
                        "price": Decimal("14000.00"),
                        "mxik_code": "10802002001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 3,
                        "image_url": "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Ichimliklar va non",
                "name_ru": "Напитки и выпечка",
                "sort_order": 5,
                "items": [
                    {
                        "name_uz": "Choyxona Patir Non",
                        "name_ru": "Чайханский патыр",
                        "description_uz": "Tandirda pishirilgan issiq, yog'li va xushbo'y patir non.",
                        "description_ru": "Горячая слоёная лепешка патыр прямо из тандыра.",
                        "price": Decimal("8000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 2,
                        "image_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Ko'k Choy (Limon va asal)",
                        "name_ru": "Зеленый чай с лимоном и медом",
                        "description_uz": "Maxsus 95-ko'k choy, barra limon bo'lagi va tog' asali bilan choynakda.",
                        "description_ru": "Освежающий зеленый чай №95 с лимоном и натуральным горным медом в чайнике.",
                        "price": Decimal("12000.00"),
                        "mxik_code": "10802003001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 3,
                        "image_url": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
        ],
        "tables": [
            {"number": i, "capacity": 4 if i <= 6 else 6} for i in range(1, 11)
        ],
        "rooms": [
            {
                "name": "VIP-1 Zarafshon",
                "capacity": 10,
                "description": "Sharqona gilamlar, keng xontaxta, konditsioner va alohida audio-tizim.",
            },
            {
                "name": "VIP-2 Samarqand",
                "capacity": 12,
                "description": "Smart TV, milliy naqshlar, shinam divanlar va ofitsiant chaqiruv tugmasi.",
            },
            {
                "name": "VIP-3 Xiva",
                "capacity": 16,
                "description": "Katta tantanalar va oilaviy o'tirishlar uchun keng VIP saroy xonasi.",
            },
        ],
    },
    "fastfood_cafe": {
        "title": "Zamonaviy Kafe va Fast-Food",
        "categories": [
            {
                "name_uz": "Burger va Lavash",
                "name_ru": "Бургеры и Лаваш",
                "sort_order": 1,
                "items": [
                    {
                        "name_uz": "Klassik Chizburger",
                        "name_ru": "Классический Чизбургер",
                        "description_uz": "Shirali mol go'shti kotleti, Cheddar pishlog'i, marinadlangan bodring va sous.",
                        "description_ru": "Сочная говяжья котлета, сыр Чеддер, соленые огурцы и фирменный соус.",
                        "price": Decimal("38000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": True,
                        "prep_minutes": 10,
                        "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
                    },
                    {
                        "name_uz": "Go'shtli Lavash (Pishloqli)",
                        "name_ru": "Мясной Лаваш с сыром",
                        "description_uz": "Yupqa xamirda to'g'ralgan barra mol go'shti, pomidor, bodring, pishloq va sous.",
                        "description_ru": "Тонкий лаваш с сочной рубленой говядиной, сыром, томатами и огурчиками.",
                        "price": Decimal("35000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 8,
                        "image_url": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Pitsa",
                "name_ru": "Пицца",
                "sort_order": 2,
                "items": [
                    {
                        "name_uz": "Pepperoni Pitsa (32 sm)",
                        "name_ru": "Пицца Пепперони (32 см)",
                        "description_uz": "Motsarella pishlog'i, achchiq pepperoni kolbasasi va pomidor sousi.",
                        "description_ru": "Сыр Моцарелла, пикантные колбаски пепперони и томатный соус.",
                        "price": Decimal("75000.00"),
                        "mxik_code": "10802001001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 15,
                        "image_url": "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
            {
                "name_uz": "Qahva va Ichimliklar",
                "name_ru": "Кофе и Напитки",
                "sort_order": 3,
                "items": [
                    {
                        "name_uz": "Kapuchino (300 ml)",
                        "name_ru": "Капучино (300 мл)",
                        "description_uz": "Yangi tuyilgan arabika qahvasi va mayin sutli ko'pik.",
                        "description_ru": "Свежесваренный эспрессо арабика со взбитой нежной молочной пенкой.",
                        "price": Decimal("22000.00"),
                        "mxik_code": "10802003001000000",
                        "vat_percent": Decimal("0.00"),
                        "is_daily_special": False,
                        "prep_minutes": 4,
                        "image_url": "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=600&q=80",
                    },
                ],
            },
        ],
        "tables": [
            {"number": i, "capacity": 2 if i <= 4 else 4} for i in range(1, 9)
        ],
        "rooms": [],
    },
}


@router.post("/seed-template", response_model=SeedTemplateResponse)
async def seed_restaurant_template(
    body: SeedTemplateRequest,
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> SeedTemplateResponse:
    """Restoranni 1-bosishda tayyor milliy yoki zamonaviy shablon bilan to'ldirish (White-Glove Setup)."""
    resto = await db.get(Restaurant, restaurant_id)
    if not resto:
        raise HTTPException(status_code=404, detail="Restoran topilmadi")

    tpl_key = body.template_type if body.template_type in TEMPLATES_DATA else "choyxona_milliy"
    tpl = TEMPLATES_DATA[tpl_key]

    categories_added = 0
    items_added = 0
    tables_added = 0
    rooms_added = 0

    # 1. Kategoriyalar va Taomlarni qo'shish
    for cat_data in tpl["categories"]:
        # Agar bunday nomli kategoriya allaqachon mavjud bo'lsa, mavjudini ishlatamiz
        existing_cat = await db.scalar(
            select(MenuCategory).where(
                MenuCategory.restaurant_id == restaurant_id,
                MenuCategory.name_uz == cat_data["name_uz"],
            )
        )
        if not existing_cat:
            cat = MenuCategory(
                restaurant_id=restaurant_id,
                name_uz=cat_data["name_uz"],
                name_ru=cat_data["name_ru"],
                sort_order=cat_data["sort_order"],
                is_active=True,
            )
            db.add(cat)
            await db.flush()
            categories_added += 1
            cat_id = cat.id
        else:
            cat_id = existing_cat.id

        for item_data in cat_data["items"]:
            # Taom mavjudligini tekshirish
            existing_item = await db.scalar(
                select(MenuItem).where(
                    MenuItem.restaurant_id == restaurant_id,
                    MenuItem.name_uz == item_data["name_uz"],
                )
            )
            if not existing_item:
                item = MenuItem(
                    restaurant_id=restaurant_id,
                    category_id=cat_id,
                    name_uz=item_data["name_uz"],
                    name_ru=item_data["name_ru"],
                    description_uz=item_data.get("description_uz"),
                    description_ru=item_data.get("description_ru"),
                    price=item_data["price"],
                    mxik_code=item_data.get("mxik_code", "10802001001000000"),
                    package_code="796",
                    vat_percent=item_data.get("vat_percent", Decimal("0.00")),
                    image_url=item_data.get("image_url"),
                    is_available=True,
                    is_daily_special=item_data.get("is_daily_special", False),
                    prep_minutes=item_data.get("prep_minutes", 10),
                )
                db.add(item)
                items_added += 1

    # 2. Stollarni qo'shish
    if body.seed_tables and tpl.get("tables"):
        for t_info in tpl["tables"]:
            existing_t = await db.scalar(
                select(Table).where(
                    Table.restaurant_id == restaurant_id,
                    Table.number == t_info["number"],
                )
            )
            if not existing_t:
                qr_url = f"https://zaad.uz/menu/{restaurant_id}?table={t_info['number']}"
                table = Table(
                    restaurant_id=restaurant_id,
                    number=t_info["number"],
                    capacity=t_info["capacity"],
                    status=TableStatus.AVAILABLE,
                    qr_url=qr_url,
                )
                db.add(table)
                tables_added += 1

    # 3. VIP Xonalarni qo'shish
    if body.seed_rooms and tpl.get("rooms"):
        for r_info in tpl["rooms"]:
            existing_r = await db.scalar(
                select(Room).where(
                    Room.restaurant_id == restaurant_id,
                    Room.name == r_info["name"],
                )
            )
            if not existing_r:
                room = Room(
                    restaurant_id=restaurant_id,
                    name=r_info["name"],
                    description=r_info["description"],
                    capacity=r_info["capacity"],
                    status=TableStatus.AVAILABLE,
                    is_active=True,
                )
                db.add(room)
                rooms_added += 1

    await db.commit()

    return SeedTemplateResponse(
        status="ok",
        template_type=tpl_key,
        categories_added=categories_added,
        items_added=items_added,
        tables_added=tables_added,
        rooms_added=rooms_added,
        message=f"'{tpl['title']}' shabloni yuklandi: {items_added} ta taom, {tables_added} ta stol, {rooms_added} ta VIP xona qo'shildi!",
    )


# ===== 3. Fast Print QR Sheets =====


@router.get("/qr-sheets", response_model=list[QRSheetItem])
async def get_qr_sheets_data(
    db: AsyncSession = Depends(get_db),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
) -> list[QRSheetItem]:
    """Barcha stollar va VIP xonalar uchun chop etishga tayyor QR-kartochkalar ro'yxati."""
    tables_res = await db.scalars(
        select(Table).where(Table.restaurant_id == restaurant_id).order_by(Table.number)
    )
    tables = list(tables_res.all())

    rooms_res = await db.scalars(
        select(Room).where(Room.restaurant_id == restaurant_id).order_by(Room.name)
    )
    rooms = list(rooms_res.all())

    result: list[QRSheetItem] = []

    for t in tables:
        target_url = t.qr_url or f"https://zaad.uz/menu/{restaurant_id}?table={t.number}"
        result.append(
            QRSheetItem(
                type="table",
                id=str(t.id),
                label=f"{t.number}-STOL",
                sub_label=f"Sig'im: {t.capacity} kishi",
                qr_url=target_url,
                capacity=t.capacity,
            )
        )

    for r in rooms:
        target_url = f"https://zaad.uz/menu/{restaurant_id}?room={r.name}"
        result.append(
            QRSheetItem(
                type="room",
                id=str(r.id),
                label=r.name,
                sub_label=f"VIP Kabinet ({r.capacity} kishi)",
                qr_url=target_url,
                capacity=r.capacity,
            )
        )

    return result
