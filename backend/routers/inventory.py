import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.deps import (
    get_admin_restaurant_id,
    get_current_admin,
    get_db,
    require_restaurant_admin,
)
from shared.enums import ExpenseCategory
from shared.models import AdminUser, Expense, MenuItem
from shared.models.inventory import (
    InventoryItem,
    InventorySupplier,
    InventoryTransaction,
    MenuItemIngredient,
)
from shared.schemas.inventory import (
    InventoryItemCreate,
    InventoryItemOut,
    InventoryItemUpdate,
    InventoryStatsOut,
    InventorySupplierCreate,
    InventorySupplierOut,
    InventorySupplierUpdate,
    InventoryTransactionCreate,
    InventoryTransactionOut,
    MenuItemIngredientCreate,
    MenuItemIngredientOut,
    RecipeOut,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/admin/inventory",
    tags=["inventory"],
    dependencies=[Depends(require_restaurant_admin)],
)


# ===== Stats & Summary =====


@router.get("/stats", response_model=InventoryStatsOut)
async def get_inventory_stats(
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Ombor umumiy ko'rsatkichlari: mahsulotlar soni, kam qolganlar, jami qiymat, oylik kirim/chiqim."""
    items = (
        await db.scalars(
            select(InventoryItem).where(InventoryItem.restaurant_id == restaurant_id)
        )
    ).all()

    total_items = len(items)
    low_stock_items = sum(1 for it in items if it.current_stock <= it.min_stock_alert)
    total_val = sum(it.current_stock * it.unit_cost for it in items)

    # Oxirgi 30 kundagi operatsiyalar
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    trans = (
        await db.scalars(
            select(InventoryTransaction).where(
                InventoryTransaction.restaurant_id == restaurant_id,
                InventoryTransaction.created_at >= thirty_days_ago,
            )
        )
    ).all()

    monthly_in = sum(t.total_price for t in trans if t.type == "in")
    monthly_waste = sum(t.total_price for t in trans if t.type in ("waste", "out"))

    return InventoryStatsOut(
        total_items=total_items,
        low_stock_items=low_stock_items,
        total_inventory_value=total_val.quantize(Decimal("0.01")),
        monthly_in_amount=monthly_in.quantize(Decimal("0.01")),
        monthly_waste_amount=monthly_waste.quantize(Decimal("0.01")),
    )


# ===== Items (Mahsulotlar) =====


@router.get("/items", response_model=list[InventoryItemOut])
async def list_inventory_items(
    category: str | None = None,
    search: str | None = None,
    low_stock_only: bool = False,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Ombordagi mahsulotlar ro'yxati (qidiruv, kategoriya va kam qolganlar filtrlari bilan)."""
    stmt = select(InventoryItem).where(InventoryItem.restaurant_id == restaurant_id)

    if category and category != "all":
        stmt = stmt.where(InventoryItem.category == category)

    if search:
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            (InventoryItem.name.ilike(term))
            | (InventoryItem.sku.ilike(term))
            | (InventoryItem.supplier_name.ilike(term))
        )

    stmt = stmt.order_by(InventoryItem.name)
    items = (await db.scalars(stmt)).all()

    result = []
    for it in items:
        is_low = it.current_stock <= it.min_stock_alert
        if low_stock_only and not is_low:
            continue
        tot_val = (it.current_stock * it.unit_cost).quantize(Decimal("0.01"))
        out = InventoryItemOut.model_validate(it)
        out.is_low_stock = is_low
        out.total_value = tot_val
        result.append(out)

    return result


@router.post("/items", response_model=InventoryItemOut, status_code=status.HTTP_201_CREATED)
async def create_inventory_item(
    payload: InventoryItemCreate,
    admin: AdminUser = Depends(get_current_admin),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Omborga yangi mahsulot/xom-ashyo qo'shish."""
    item = InventoryItem(
        restaurant_id=restaurant_id,
        name=payload.name.strip(),
        category=payload.category.strip().lower(),
        unit=payload.unit.strip().lower(),
        current_stock=payload.current_stock,
        min_stock_alert=payload.min_stock_alert,
        unit_cost=payload.unit_cost,
        sku=payload.sku.strip() if payload.sku else None,
        supplier_name=payload.supplier_name.strip() if payload.supplier_name else None,
        notes=payload.notes,
    )
    db.add(item)
    await db.flush()

    # Agar dastlabki zaxira kiritilgan bo'lsa, uni boshlang'ich harakat sifatida jurnalga yozamiz
    if payload.current_stock > 0:
        trans = InventoryTransaction(
            restaurant_id=restaurant_id,
            item_id=item.id,
            type="in",
            quantity=payload.current_stock,
            unit_price=payload.unit_cost,
            total_price=(payload.current_stock * payload.unit_cost).quantize(Decimal("0.01")),
            reason="Boshlang'ich zaxira",
            performed_by=admin.full_name or admin.username,
            notes="Dastlabki qo'shish",
        )
        db.add(trans)

    await db.commit()
    await db.refresh(item)

    out = InventoryItemOut.model_validate(item)
    out.is_low_stock = item.current_stock <= item.min_stock_alert
    out.total_value = (item.current_stock * item.unit_cost).quantize(Decimal("0.01"))
    return out


@router.put("/items/{item_id}", response_model=InventoryItemOut)
async def update_inventory_item(
    item_id: UUID,
    payload: InventoryItemUpdate,
    admin: AdminUser = Depends(get_current_admin),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Mahsulot parametrlarini tahrirlash."""
    item = await db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.restaurant_id == restaurant_id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")

    if payload.name is not None:
        item.name = payload.name.strip()
    if payload.category is not None:
        item.category = payload.category.strip().lower()
    if payload.unit is not None:
        item.unit = payload.unit.strip().lower()
    if payload.current_stock is not None and payload.current_stock != item.current_stock:
        # Zaxira to'g'ridan-to'g'ri o'zgarsa, audit uchun adjustment yozamiz
        diff = payload.current_stock - item.current_stock
        trans = InventoryTransaction(
            restaurant_id=restaurant_id,
            item_id=item.id,
            type="adjustment",
            quantity=abs(diff),
            unit_price=item.unit_cost,
            total_price=(abs(diff) * item.unit_cost).quantize(Decimal("0.01")),
            reason="Qo'lda tuzatish (inventarizatsiya)",
            performed_by=admin.full_name or admin.username,
            notes=f"Eski: {item.current_stock} -> Yangi: {payload.current_stock}",
        )
        db.add(trans)
        item.current_stock = payload.current_stock

    if payload.min_stock_alert is not None:
        item.min_stock_alert = payload.min_stock_alert
    if payload.unit_cost is not None:
        item.unit_cost = payload.unit_cost
    if payload.sku is not None:
        item.sku = payload.sku.strip() if payload.sku else None
    if payload.supplier_name is not None:
        item.supplier_name = payload.supplier_name.strip() if payload.supplier_name else None
    if payload.notes is not None:
        item.notes = payload.notes

    await db.commit()
    await db.refresh(item)

    out = InventoryItemOut.model_validate(item)
    out.is_low_stock = item.current_stock <= item.min_stock_alert
    out.total_value = (item.current_stock * item.unit_cost).quantize(Decimal("0.01"))
    return out


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inventory_item(
    item_id: UUID,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Mahsulotni ombordan butunlay o'chirish."""
    item = await db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == item_id,
            InventoryItem.restaurant_id == restaurant_id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")

    await db.delete(item)
    await db.commit()


# ===== Transactions (Kirim / Chiqim / Spisaniye) =====


@router.get("/transactions", response_model=list[InventoryTransactionOut])
async def list_transactions(
    item_id: UUID | None = None,
    trans_type: str | None = None,
    limit: int = Query(default=100, le=500),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Ombor harakatlari tarixi jurnali."""
    stmt = (
        select(InventoryTransaction, InventoryItem.name, InventoryItem.unit)
        .join(InventoryItem, InventoryTransaction.item_id == InventoryItem.id)
        .where(InventoryTransaction.restaurant_id == restaurant_id)
    )

    if item_id:
        stmt = stmt.where(InventoryTransaction.item_id == item_id)
    if trans_type and trans_type != "all":
        stmt = stmt.where(InventoryTransaction.type == trans_type)

    stmt = stmt.order_by(InventoryTransaction.created_at.desc()).limit(limit)
    rows = (await db.execute(stmt)).all()

    result = []
    for trans, item_name, unit in rows:
        out = InventoryTransactionOut.model_validate(trans)
        out.item_name = item_name
        out.unit = unit
        result.append(out)

    return result


@router.post("/transactions", response_model=InventoryTransactionOut, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    payload: InventoryTransactionCreate,
    admin: AdminUser = Depends(get_current_admin),
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Kirim qilish (Prixod) yoki Chiqim / Yaroqsiz chiqarish (Spisaniye).
    
    Agar add_to_expenses=True bo'lsa va type=='in' bo'lsa, avtomatik restoran xarajatlariga ham qo'shiladi!
    """
    item = await db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == payload.item_id,
            InventoryItem.restaurant_id == restaurant_id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")

    unit_price = payload.unit_price if payload.unit_price is not None else item.unit_cost
    total_price = (payload.quantity * unit_price).quantize(Decimal("0.01"))

    # Qoldiqni yangilash
    if payload.type == "in":
        item.current_stock += payload.quantity
        if payload.unit_price is not None and payload.unit_price > 0:
            item.unit_cost = payload.unit_price
        if payload.supplier_name:
            item.supplier_name = payload.supplier_name.strip()
    elif payload.type in ("out", "waste", "adjustment"):
        item.current_stock = max(Decimal("0"), item.current_stock - payload.quantity)

    trans = InventoryTransaction(
        restaurant_id=restaurant_id,
        item_id=item.id,
        type=payload.type,
        quantity=payload.quantity,
        unit_price=unit_price,
        total_price=total_price,
        reason=payload.reason.strip() if payload.reason else ("Kirim (xarid)" if payload.type == "in" else "Spisaniye"),
        supplier_name=payload.supplier_name.strip() if payload.supplier_name else item.supplier_name,
        performed_by=admin.full_name or admin.username,
        notes=payload.notes,
    )
    db.add(trans)

    # Agar kirim bo'lsa va xarajatlarga qo'shish so'ralgan bo'lsa:
    if payload.type == "in" and payload.add_to_expenses and total_price > 0:
        exp = Expense(
            restaurant_id=restaurant_id,
            category=ExpenseCategory.INGREDIENTS,
            title=f"Ombor xaridi: {item.name} ({payload.quantity} {item.unit})",
            description=f"Yetkazib beruvchi: {payload.supplier_name or 'Noma`lum'}. {payload.notes or ''}".strip(),
            amount=total_price,
            expense_date=date.today(),
        )
        db.add(exp)

    await db.commit()
    await db.refresh(trans)

    out = InventoryTransactionOut.model_validate(trans)
    out.item_name = item.name
    out.unit = item.unit
    return out


# ===== Recipes (Texkarta / Retseptlar) =====


@router.get("/recipes", response_model=list[RecipeOut])
async def list_recipes(
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Barcha menyu taomlari va ularga biriktirilgan masalliqlar (tannarx va foyda marjasi bilan)."""
    # Menyu taomlarini olamiz
    menu_items = (
        await db.scalars(
            select(MenuItem)
            .where(MenuItem.restaurant_id == restaurant_id)
            .order_by(MenuItem.name_uz)
        )
    ).all()

    # Barcha ingredient bog'lanmalarini olamiz
    ing_rows = (
        await db.execute(
            select(
                MenuItemIngredient,
                InventoryItem.name,
                InventoryItem.unit,
                InventoryItem.unit_cost,
            )
            .join(InventoryItem, MenuItemIngredient.inventory_item_id == InventoryItem.id)
            .where(MenuItemIngredient.restaurant_id == restaurant_id)
        )
    ).all()

    # Taom bo'yicha guruhlaymiz
    ing_by_menu: dict[UUID, list[MenuItemIngredientOut]] = {}
    for ing, item_name, unit, unit_cost in ing_rows:
        portion_cost = (ing.quantity_per_portion * unit_cost).quantize(Decimal("0.01"))
        out = MenuItemIngredientOut(
            id=ing.id,
            menu_item_id=ing.menu_item_id,
            inventory_item_id=ing.inventory_item_id,
            item_name=item_name,
            unit=unit,
            unit_cost=unit_cost,
            quantity_per_portion=ing.quantity_per_portion,
            cost_per_portion=portion_cost,
        )
        ing_by_menu.setdefault(ing.menu_item_id, []).append(out)

    recipes = []
    for m in menu_items:
        ings = ing_by_menu.get(m.id, [])
        tot_cost = sum((i.cost_per_portion for i in ings), Decimal("0.00"))
        margin = m.price - tot_cost
        margin_pct = float((margin / m.price * 100).quantize(Decimal("0.1"))) if m.price > 0 else 0.0

        recipes.append(
            RecipeOut(
                menu_item_id=m.id,
                menu_item_name_uz=m.name_uz,
                menu_item_name_ru=m.name_ru,
                menu_item_price=m.price,
                category_name="Taom",
                ingredients=ings,
                total_cost=tot_cost,
                gross_margin=margin,
                gross_margin_pct=margin_pct,
            )
        )

    return recipes


@router.post("/recipes", response_model=MenuItemIngredientOut, status_code=status.HTTP_201_CREATED)
async def add_recipe_ingredient(
    payload: MenuItemIngredientCreate,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Menyu taomiga masalliq biriktirish (Texkarta bandi)."""
    # Mavjudligini tekshiramiz
    existing = await db.scalar(
        select(MenuItemIngredient).where(
            MenuItemIngredient.restaurant_id == restaurant_id,
            MenuItemIngredient.menu_item_id == payload.menu_item_id,
            MenuItemIngredient.inventory_item_id == payload.inventory_item_id,
        )
    )
    inv_item = await db.scalar(
        select(InventoryItem).where(
            InventoryItem.id == payload.inventory_item_id,
            InventoryItem.restaurant_id == restaurant_id,
        )
    )
    if not inv_item:
        raise HTTPException(status_code=404, detail="Ombor mahsuloti topilmadi")

    if existing:
        existing.quantity_per_portion = payload.quantity_per_portion
        await db.commit()
        await db.refresh(existing)
        target = existing
    else:
        target = MenuItemIngredient(
            restaurant_id=restaurant_id,
            menu_item_id=payload.menu_item_id,
            inventory_item_id=payload.inventory_item_id,
            quantity_per_portion=payload.quantity_per_portion,
        )
        db.add(target)
        await db.commit()
        await db.refresh(target)

    cost = (target.quantity_per_portion * inv_item.unit_cost).quantize(Decimal("0.01"))
    return MenuItemIngredientOut(
        id=target.id,
        menu_item_id=target.menu_item_id,
        inventory_item_id=target.inventory_item_id,
        item_name=inv_item.name,
        unit=inv_item.unit,
        unit_cost=inv_item.unit_cost,
        quantity_per_portion=target.quantity_per_portion,
        cost_per_portion=cost,
    )


@router.delete("/recipes/{ingredient_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_recipe_ingredient(
    ingredient_id: UUID,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Texkarta bandini o'chirish."""
    ing = await db.scalar(
        select(MenuItemIngredient).where(
            MenuItemIngredient.id == ingredient_id,
            MenuItemIngredient.restaurant_id == restaurant_id,
        )
    )
    if not ing:
        raise HTTPException(status_code=404, detail="Texkarta bandi topilmadi")

    await db.delete(ing)
    await db.commit()


# ===== Suppliers (Yetkazib beruvchilar) =====


@router.get("/suppliers", response_model=list[InventorySupplierOut])
async def list_suppliers(
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Yetkazib beruvchilar (postavshiklar) ro'yxati."""
    suppliers = (
        await db.scalars(
            select(InventorySupplier)
            .where(InventorySupplier.restaurant_id == restaurant_id)
            .order_by(InventorySupplier.name)
        )
    ).all()
    return suppliers


@router.post("/suppliers", response_model=InventorySupplierOut, status_code=status.HTTP_201_CREATED)
async def create_supplier(
    payload: InventorySupplierCreate,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Yangi yetkazib beruvchi qo'shish."""
    supplier = InventorySupplier(
        restaurant_id=restaurant_id,
        name=payload.name.strip(),
        phone=payload.phone.strip() if payload.phone else None,
        company=payload.company.strip() if payload.company else None,
        products_supplied=payload.products_supplied,
        notes=payload.notes,
    )
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


@router.put("/suppliers/{supplier_id}", response_model=InventorySupplierOut)
async def update_supplier(
    supplier_id: UUID,
    payload: InventorySupplierUpdate,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Yetkazib beruvchi ma'lumotlarini yangilash."""
    supplier = await db.scalar(
        select(InventorySupplier).where(
            InventorySupplier.id == supplier_id,
            InventorySupplier.restaurant_id == restaurant_id,
        )
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Yetkazib beruvchi topilmadi")

    if payload.name is not None:
        supplier.name = payload.name.strip()
    if payload.phone is not None:
        supplier.phone = payload.phone.strip() if payload.phone else None
    if payload.company is not None:
        supplier.company = payload.company.strip() if payload.company else None
    if payload.products_supplied is not None:
        supplier.products_supplied = payload.products_supplied
    if payload.notes is not None:
        supplier.notes = payload.notes

    await db.commit()
    await db.refresh(supplier)
    return supplier


@router.delete("/suppliers/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_supplier(
    supplier_id: UUID,
    restaurant_id: UUID = Depends(get_admin_restaurant_id),
    db: AsyncSession = Depends(get_db),
):
    """Yetkazib beruvchini o'chirish."""
    supplier = await db.scalar(
        select(InventorySupplier).where(
            InventorySupplier.id == supplier_id,
            InventorySupplier.restaurant_id == restaurant_id,
        )
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Yetkazib beruvchi topilmadi")

    await db.delete(supplier)
    await db.commit()
