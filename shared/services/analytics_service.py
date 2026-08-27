"""Analytics service — restoran moliyaviy hisobotlari."""
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import case, cast, func, select
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from shared.enums import ExpenseCategory, OrderStatus
from shared.models import Expense, MenuItem, Order
from shared.schemas.analytics import (
    AnalyticsReport,
    DailyStat,
    ExpenseByCategory,
    HourlyStat,
    TopMenuItem,
    WeekdayStat,
)


def _to_utc_range(d_from: date, d_to: date) -> tuple[datetime, datetime]:
    start = datetime.combine(d_from, time.min, tzinfo=timezone.utc)
    end = datetime.combine(d_to + timedelta(days=1), time.min, tzinfo=timezone.utc)
    return start, end


async def build_report(
    db: AsyncSession,
    *,
    restaurant_id: UUID,
    d_from: date,
    d_to: date,
) -> AnalyticsReport:
    start, end = _to_utc_range(d_from, d_to)

    # Yakunlangan buyurtmalar (completed_at bo'yicha)
    completed_q = select(Order).where(
        Order.restaurant_id == restaurant_id,
        Order.status == OrderStatus.COMPLETED,
        Order.completed_at >= start,
        Order.completed_at < end,
    )

    # 1) Umumiy tushum + buyurtma soni
    revenue_total = await db.scalar(
        select(func.coalesce(func.sum(Order.total_amount), 0)).where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= start,
            Order.completed_at < end,
        )
    )
    orders_total = await db.scalar(
        select(func.count(Order.id)).where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= start,
            Order.completed_at < end,
        )
    )

    revenue_total = Decimal(revenue_total or 0)
    orders_total = int(orders_total or 0)
    avg_order = (
        revenue_total / orders_total if orders_total > 0 else Decimal("0")
    )

    # 2) Kunlik statistika
    day_col = func.date_trunc("day", Order.completed_at)
    daily_rows = await db.execute(
        select(
            day_col.label("day"),
            func.coalesce(func.sum(Order.total_amount), 0).label("revenue"),
            func.count(Order.id).label("orders_count"),
        )
        .where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= start,
            Order.completed_at < end,
        )
        .group_by(day_col)
        .order_by(day_col)
    )
    daily: list[DailyStat] = [
        DailyStat(
            day=row.day.date() if hasattr(row.day, "date") else row.day,
            revenue=Decimal(row.revenue),
            orders_count=int(row.orders_count),
        )
        for row in daily_rows.all()
    ]

    # 3) Top taomlar — Order.items JSONB ichidan
    # items: [{menu_item_id, name_uz, name_ru, price, qty}]
    completed_orders = list((await db.scalars(completed_q)).all())
    item_agg: dict[str, dict] = {}
    for o in completed_orders:
        for it in o.items or []:
            mid = it.get("menu_item_id")
            if not mid:
                continue
            qty = int(it.get("qty", 0))
            price = Decimal(str(it.get("price", "0")))
            entry = item_agg.setdefault(
                mid,
                {
                    "name_uz": it.get("name_uz", ""),
                    "name_ru": it.get("name_ru", ""),
                    "qty_sold": 0,
                    "revenue": Decimal("0"),
                },
            )
            entry["qty_sold"] += qty
            entry["revenue"] += price * qty

    top_items_sorted = sorted(
        item_agg.items(), key=lambda kv: kv[1]["qty_sold"], reverse=True
    )[:10]
    top_items: list[TopMenuItem] = []
    for mid, d in top_items_sorted:
        try:
            menu_item_id = UUID(mid)
        except (ValueError, TypeError):
            continue
        top_items.append(
            TopMenuItem(
                menu_item_id=menu_item_id,
                name_uz=d["name_uz"],
                name_ru=d["name_ru"],
                qty_sold=d["qty_sold"],
                revenue=d["revenue"],
            )
        )

    # 4) Soat bo'yicha statistika (UTC)
    hour_col = func.extract("hour", Order.completed_at).label("hour")
    hourly_rows = await db.execute(
        select(hour_col, func.count(Order.id).label("orders_count"))
        .where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= start,
            Order.completed_at < end,
        )
        .group_by(hour_col)
        .order_by(hour_col)
    )
    hourly_map = {int(r.hour): int(r.orders_count) for r in hourly_rows.all()}
    hourly: list[HourlyStat] = [
        HourlyStat(hour=h, orders_count=hourly_map.get(h, 0)) for h in range(24)
    ]

    # 5) Hafta kuni bo'yicha (0=Monday..6=Sunday)
    # PostgreSQL: dow (0=Sunday..6=Saturday) — moslashtirib olamiz
    dow_col = func.extract("dow", Order.completed_at).label("dow")
    weekday_rows = await db.execute(
        select(dow_col, func.count(Order.id).label("orders_count"))
        .where(
            Order.restaurant_id == restaurant_id,
            Order.status == OrderStatus.COMPLETED,
            Order.completed_at >= start,
            Order.completed_at < end,
        )
        .group_by(dow_col)
        .order_by(dow_col)
    )
    # PG dow: Sunday=0 → Python: Monday=0, Sunday=6
    raw_wd = {int(r.dow): int(r.orders_count) for r in weekday_rows.all()}
    weekday: list[WeekdayStat] = []
    for py_day in range(7):
        pg_day = (py_day + 1) % 7  # Mon(0)→1, Tue(1)→2, ..., Sun(6)→0
        weekday.append(
            WeekdayStat(weekday=py_day, orders_count=raw_wd.get(pg_day, 0))
        )

    # 6) Xarajatlar
    expenses_total = await db.scalar(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(
            Expense.restaurant_id == restaurant_id,
            Expense.expense_date >= d_from,
            Expense.expense_date <= d_to,
        )
    )
    expenses_total = Decimal(expenses_total or 0)

    exp_by_cat_rows = await db.execute(
        select(
            Expense.category,
            func.coalesce(func.sum(Expense.amount), 0).label("total"),
        )
        .where(
            Expense.restaurant_id == restaurant_id,
            Expense.expense_date >= d_from,
            Expense.expense_date <= d_to,
        )
        .group_by(Expense.category)
    )
    expenses_by_category: list[ExpenseByCategory] = [
        ExpenseByCategory(category=r.category, total=Decimal(r.total))
        for r in exp_by_cat_rows.all()
    ]

    # 7) Foyda
    profit = revenue_total - expenses_total
    margin = (
        float(profit / revenue_total * 100)
        if revenue_total > 0
        else 0.0
    )

    return AnalyticsReport(
        period_from=d_from,
        period_to=d_to,
        revenue_total=revenue_total,
        orders_total=orders_total,
        avg_order_value=avg_order,
        expenses_total=expenses_total,
        profit=profit,
        profit_margin_pct=round(margin, 2),
        daily=daily,
        top_items=top_items,
        hourly=hourly,
        weekday=weekday,
        expenses_by_category=expenses_by_category,
    )
