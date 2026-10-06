import logging
from sqlalchemy import text
from shared.db import engine

logger = logging.getLogger("db_upgrade")


async def auto_upgrade_db_schema() -> None:
    """Ma'lumotlar bazasi jadvallarini yangi qo'shilgan ustunlar bilan xavfsiz sinxronizatsiya qiladi."""
    statements = [
        # 1. Leads table (Landing registrations and inquiries)
        """CREATE TABLE IF NOT EXISTS leads (
            id UUID PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            phone VARCHAR(30) NOT NULL,
            restaurant_name VARCHAR(200),
            message TEXT,
            source VARCHAR(30) DEFAULT 'landing_form' NOT NULL,
            status VARCHAR(30) DEFAULT 'new' NOT NULL,
            telegram_user_id BIGINT,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 2. Platform Settings table
        """CREATE TABLE IF NOT EXISTS platform_settings (
            id UUID PRIMARY KEY,
            site_name VARCHAR(200) DEFAULT 'ZAAD' NOT NULL,
            support_email VARCHAR(200),
            support_phone VARCHAR(30),
            support_telegram VARCHAR(100),
            lead_bot_token VARCHAR(200),
            lead_notify_chat_ids BIGINT[] DEFAULT '{}'::bigint[] NOT NULL,
            landing_overrides JSONB DEFAULT '{}'::jsonb NOT NULL,
            landing_social_links JSONB DEFAULT '[]'::jsonb NOT NULL,
            landing_tariffs JSONB DEFAULT '[]'::jsonb NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 3. Rooms table (must exist before reservations references it)
        """CREATE TABLE IF NOT EXISTS rooms (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            name VARCHAR(100) NOT NULL,
            capacity INTEGER DEFAULT 10,
            description TEXT,
            image_url VARCHAR(500),
            is_active BOOLEAN DEFAULT TRUE,
            price_per_hour NUMERIC(12,2) DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 4. Restaurants table additions
        "ALTER TABLE restaurants ALTER COLUMN bot_token DROP NOT NULL;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_telegram_id BIGINT;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS card_number VARCHAR(50);",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS card_holder VARCHAR(100);",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS working_hours_open VARCHAR(5) DEFAULT '10:00';",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS working_hours_close VARCHAR(5) DEFAULT '23:00';",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS reservation_advance_min_hours INTEGER DEFAULT 1;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS theme_json JSONB;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS tariff VARCHAR(50) DEFAULT 'starter';",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS payment_settings JSONB DEFAULT '{}'::jsonb;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS waiter_join_code VARCHAR(50);",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS waiter_bot_token VARCHAR(200);",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS waiter_bot_username VARCHAR(100);",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS kitchen_credentials JSONB DEFAULT '{}'::jsonb;",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS admin_credentials JSONB DEFAULT '{}'::jsonb;",

        # 5. Rooms table additions
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS waiter_id UUID;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS price_per_hour NUMERIC(12, 2) DEFAULT 0;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS capacity INTEGER DEFAULT 10;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS description TEXT;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);",

        # 6. Tables table additions
        "ALTER TABLE tables ADD COLUMN IF NOT EXISTS waiter_id UUID;",
        "ALTER TABLE tables ADD COLUMN IF NOT EXISTS room_id UUID;",

        # 7. Reservations table additions
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS room_id UUID;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_items JSONB;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_total NUMERIC(12, 2) DEFAULT 0;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS preparation_timing VARCHAR(50) DEFAULT 'ready_on_arrival';",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS wishlist JSONB;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS reminder_minutes_before INTEGER DEFAULT 60;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS receipt_url VARCHAR(500);",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS receipt_submitted_at TIMESTAMPTZ;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pin_hash VARCHAR(255);",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pin_attempts INTEGER DEFAULT 0;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pin_locked_until TIMESTAMPTZ;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS rejection_reason TEXT;",

        # 8. Notifications table additions
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_reservation_id UUID;",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;",

        # 9. Admin users additions
        "ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;",
        "ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS full_name VARCHAR(200);",

        # 10. Orders additions
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT FALSE;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12, 2) DEFAULT 0;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code VARCHAR(50);",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS loyalty_points_earned INTEGER DEFAULT 0;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS loyalty_points_redeemed INTEGER DEFAULT 0;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_fee_amount NUMERIC(12, 2) DEFAULT 0;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_fee_percent NUMERIC(5, 2) DEFAULT 0;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashier_shift_id UUID;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_metadata JSONB DEFAULT '{}'::jsonb;",

        # 10a. Menu Items Fiskal & MXIK additions (DSQ / OFD)
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS mxik_code VARCHAR(30);",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS package_code VARCHAR(30) DEFAULT '796';",
        "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS vat_percent NUMERIC(5, 2) DEFAULT 0;",

        # 10b. Delivery & External POS Integrations (Step 4)
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS operating_mode VARCHAR(50) DEFAULT 'full_ecosystem';",
        "ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS delivery_settings JSONB DEFAULT '{}'::jsonb;",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_metadata JSONB DEFAULT '{}'::jsonb;",
        "ALTER TYPE service_type_enum ADD VALUE IF NOT EXISTS 'delivery';",
        "ALTER TYPE service_type_enum ADD VALUE IF NOT EXISTS 'DELIVERY';",

        # 10b. Enum values sync (safe against uppercase/lowercase discrepancies)
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'CASH';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'CARD';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'CLICK';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'PAYME';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'UZUM';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'OTHER';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'cash';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'card';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'click';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'payme';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'uzum';",
        "ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'other';",

        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'AVAILABLE';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'OCCUPIED';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'RESERVED';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'PENDING_ORDER';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'DIRTY';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'available';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'occupied';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'reserved';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'pending_order';",
        "ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'dirty';",

        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'PENDING';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'CONFIRMED';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'COOKING';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'READY';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'COMPLETED';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'CANCELLED';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'SCHEDULED';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'pending';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'confirmed';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'cooking';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'ready';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'completed';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'cancelled';",
        "ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'scheduled';",

        # 10c. Timestamps on inventory tables
        "ALTER TABLE inventory_transactions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();",
        "ALTER TABLE menu_item_ingredients ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();",

        # 11. Cashier Shifts (Kassa smenalari)
        """CREATE TABLE IF NOT EXISTS cashier_shifts (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            cashier_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
            cashier_name VARCHAR(200) DEFAULT 'Kassir' NOT NULL,
            opened_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
            closed_at TIMESTAMPTZ,
            opening_cash NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            closing_cash_actual NUMERIC(12, 2),
            closing_cash_expected NUMERIC(12, 2),
            total_orders_count INTEGER DEFAULT 0 NOT NULL,
            total_cash_sales NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            total_card_sales NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            total_other_sales NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            total_discount_amount NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            status VARCHAR(20) DEFAULT 'open' NOT NULL,
            note TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 12. Inventory Items (Ombordagi mahsulotlar va xom-ashyo)
        """CREATE TABLE IF NOT EXISTS inventory_items (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            name VARCHAR(200) NOT NULL,
            category VARCHAR(100) DEFAULT 'other' NOT NULL,
            unit VARCHAR(20) DEFAULT 'kg' NOT NULL,
            current_stock NUMERIC(12, 3) DEFAULT 0 NOT NULL,
            min_stock_alert NUMERIC(12, 3) DEFAULT 5.0 NOT NULL,
            unit_cost NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            sku VARCHAR(50),
            supplier_name VARCHAR(200),
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 13. Inventory Transactions (Kirim, Chiqim, Spisaniye tarixi)
        """CREATE TABLE IF NOT EXISTS inventory_transactions (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE,
            type VARCHAR(30) NOT NULL,
            quantity NUMERIC(12, 3) NOT NULL,
            unit_price NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            total_price NUMERIC(12, 2) DEFAULT 0 NOT NULL,
            reason VARCHAR(100),
            supplier_name VARCHAR(200),
            performed_by VARCHAR(100),
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 14. Menu Item Ingredients (Texkarta / Retseptlar)
        """CREATE TABLE IF NOT EXISTS menu_item_ingredients (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
            inventory_item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE,
            quantity_per_portion NUMERIC(12, 3) NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 15. Inventory Suppliers (Yetkazib beruvchilar)
        """CREATE TABLE IF NOT EXISTS inventory_suppliers (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            name VARCHAR(200) NOT NULL,
            phone VARCHAR(50),
            company VARCHAR(200),
            products_supplied TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",
    ]

    for stmt in statements:
        try:
            async with engine.begin() as conn:
                await conn.execute(text(stmt))
        except Exception as e:
            logger.debug("Schema stmt '%s' info: %s", stmt[:40].strip(), e)
    logger.info("DB Schema avtomatik tekshirildi va yangilandi")

    # 12. Barcha mavjud restoranlar uchun oshxona (CHEF) hisoblarini kafolatlash
    try:
        from shared.db import SessionLocal
        from shared.models import Restaurant
        from backend.routers.super_admin import ensure_kitchen_credentials
        from sqlalchemy import select

        async with SessionLocal() as session:
            result = await session.scalars(select(Restaurant))
            restaurants = list(result.all())
            count = 0
            for r in restaurants:
                if not r.kitchen_credentials or not r.kitchen_credentials.get("password") or not r.kitchen_credentials.get("username"):
                    try:
                        await ensure_kitchen_credentials(r, session)
                        await session.commit()
                        count += 1
                    except Exception as err:
                        await session.rollback()
                        logger.warning("Restoran %s uchun oshxona yaratishda xato: %s", r.id, err)
            logger.info("Oshxona hisoblari yangilandi: %d ta", count)

            # 13. Restoranlar uchun boshlang'ich ombor mahsulotlarini kafolatlash
            from shared.models.inventory import InventoryItem, InventorySupplier
            from decimal import Decimal
            from sqlalchemy import func

            for r in restaurants:
                item_count = await session.scalar(
                    select(func.count(InventoryItem.id)).where(InventoryItem.restaurant_id == r.id)
                )
                if item_count == 0:
                    starter_items = [
                        ("Mol go'shti (lahm)", "meat", "kg", 25.0, 5.0, 95000, "Go'sht markazi"),
                        ("Qo'y go'shti (qovurg'a)", "meat", "kg", 15.0, 3.0, 105000, "Go'sht markazi"),
                        ("Guruch (Lazer)", "groceries", "kg", 50.0, 10.0, 28000, "Chorsu Guruch"),
                        ("O'simlik yog'i (Pista)", "groceries", "l", 30.0, 5.0, 18000, "Optom Yog'"),
                        ("Ziravorlar to'plami (Zira, kashnich)", "spices", "kg", 5.0, 1.0, 80000, "Sharq Ziravorlari"),
                        ("Piyoz (Oq)", "vegetables", "kg", 40.0, 10.0, 3500, "Dehqon bozori"),
                        ("Sabzi (Sariq)", "vegetables", "kg", 45.0, 10.0, 4000, "Dehqon bozori"),
                        ("Pomidor (Yusupov)", "vegetables", "kg", 20.0, 5.0, 15000, "Issiqxona Agro"),
                        ("Bodring", "vegetables", "kg", 18.0, 5.0, 12000, "Issiqxona Agro"),
                        ("Kartoshka", "vegetables", "kg", 35.0, 10.0, 5500, "Dehqon bozori"),
                        ("Coca-Cola 0.5L", "drinks", "dona", 48.0, 12.0, 7000, "CCI Distributsiya"),
                        ("Fanta 0.5L", "drinks", "dona", 36.0, 12.0, 7000, "CCI Distributsiya"),
                        ("Ko'k choy (95)", "drinks", "pachka", 25.0, 5.0, 12000, "Samarqand Choy"),
                        ("Qora choy (110)", "drinks", "pachka", 20.0, 5.0, 14000, "Samarqand Choy"),
                        ("Non (Tandir non)", "other", "dona", 30.0, 5.0, 4000, "Tandir Nonvoyxona"),
                    ]
                    for name, cat, unit, stock, min_s, cost, supp in starter_items:
                        it = InventoryItem(
                            restaurant_id=r.id,
                            name=name,
                            category=cat,
                            unit=unit,
                            current_stock=Decimal(str(stock)),
                            min_stock_alert=Decimal(str(min_s)),
                            unit_cost=Decimal(str(cost)),
                            supplier_name=supp,
                        )
                        session.add(it)
                    supp1 = InventorySupplier(
                        restaurant_id=r.id,
                        name="Go'sht markazi",
                        phone="+998 90 123 45 67",
                        company="Meat Trade OOO",
                        products_supplied="Mol go'shti, qo'y go'shti, qiyma",
                    )
                    supp2 = InventorySupplier(
                        restaurant_id=r.id,
                        name="Dehqon bozori ta'minot",
                        phone="+998 93 987 65 43",
                        company="Agro Servis MCHJ",
                        products_supplied="Piyoz, sabzi, kartoshka, pomidor, bodring",
                    )
                    session.add(supp1)
                    session.add(supp2)
                    await session.commit()
                    logger.info("Restoran %s uchun omborxona boshlang'ich zaxiralari yaratildi", r.id)
    except Exception as e:
        logger.warning(f"Oshxona hisoblarini yoki ombor zaxirasini avto-yaratishda xatolik: {e}")
