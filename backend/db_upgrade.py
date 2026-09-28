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
    except Exception as e:
        logger.warning(f"Oshxona hisoblarini avto-yaratishda xatolik: {e}")
