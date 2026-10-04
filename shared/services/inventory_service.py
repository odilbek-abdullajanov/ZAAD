import logging
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from shared.models.inventory import (
    InventoryItem,
    InventoryTransaction,
    MenuItemIngredient,
)
from shared.models.order import Order

logger = logging.getLogger(__name__)


async def deduct_inventory_for_order(
    db: AsyncSession,
    order: Order,
) -> int:
    """Buyurtma yakunlanganda (COMPLETED), unga biriktirilgan texkartalar (retseptlar)
    bo'yicha ombordagi masalliqlarni avtomatik hisobdan chiqaradi (spisanie qiladi).
    
    Qaytaradi: hisobdan chiqarilgan masalliqlar soni.
    """
    if not order or not order.items:
        return 0

    deducted_count = 0
    try:
        async with db.begin_nested():
            for order_item in order.items:
                menu_item_id_str = order_item.get("menu_item_id")
                if not menu_item_id_str:
                    continue

                try:
                    m_id = UUID(str(menu_item_id_str))
                except (ValueError, TypeError):
                    continue

                order_qty = Decimal(str(order_item.get("quantity", 1)))
                item_name = order_item.get("name") or order_item.get("name_uz") or "Taom"

                # Ushbu taomning barcha ingredientlarini (texkartasini) olamiz
                stmt = select(MenuItemIngredient).where(
                    MenuItemIngredient.menu_item_id == m_id,
                    MenuItemIngredient.restaurant_id == order.restaurant_id,
                )
                res = await db.scalars(stmt)
                ingredients = list(res.all())

                for ing in ingredients:
                    inv_item = await db.scalar(
                        select(InventoryItem).where(
                            InventoryItem.id == ing.inventory_item_id,
                            InventoryItem.restaurant_id == order.restaurant_id,
                        )
                    )
                    if not inv_item:
                        continue

                    needed_qty = ing.quantity_per_portion * order_qty
                    # Ombordan yechamiz (qoldiq manfiyga tushib ketishi ham mumkin, bu oshxona yetishmovchiligini ko'rsatadi)
                    inv_item.current_stock = inv_item.current_stock - needed_qty

                    # Harakatlar jurnaliga qayd qilamiz
                    total_cost = (needed_qty * inv_item.unit_cost).quantize(Decimal("0.01"))
                    trans = InventoryTransaction(
                        restaurant_id=order.restaurant_id,
                        item_id=inv_item.id,
                        type="order_deduct",
                        quantity=needed_qty,
                        unit_price=inv_item.unit_cost,
                        total_price=total_cost,
                        reason=f"Buyurtma #{order.order_number}",
                        performed_by="Tizim (Avto)",
                        notes=f"{item_name} ({order_qty} dona)",
                    )
                    db.add(trans)
                    deducted_count += 1

            if deducted_count > 0:
                logger.info(
                    "Buyurtma #%s uchun ombordan %d ta masalliq yechildi",
                    order.order_number,
                    deducted_count,
                )
    except Exception as e:
        logger.warning(
            "Buyurtma #%s uchun ombordan yechishda xatolik: %s",
            getattr(order, "order_number", "?"),
            e,
        )

    return deducted_count
