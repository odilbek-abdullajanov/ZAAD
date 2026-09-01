import logging
from sqlalchemy import text
from shared.db import engine

logger = logging.getLogger("db_upgrade")


async def auto_upgrade_db_schema() -> None:
    """Ma'lumotlar bazasi jadvallarini yangi qo'shilgan ustunlar bilan xavfsiz sinxronizatsiya qiladi."""
    statements = [
        # 1. Rooms table (must exist before reservations references it)
        """CREATE TABLE IF NOT EXISTS rooms (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            name VARCHAR(100) NOT NULL,
            capacity INTEGER DEFAULT 10,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            price_per_hour NUMERIC(12,2) DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );""",

        # 2. Restaurants table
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

        # 3. Rooms table additions
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS waiter_id UUID;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS price_per_hour NUMERIC(12, 2) DEFAULT 0;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS capacity INTEGER DEFAULT 10;",
        "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS description TEXT;",

        # 4. Tables table additions
        "ALTER TABLE tables ADD COLUMN IF NOT EXISTS waiter_id UUID;",
        "ALTER TABLE tables ADD COLUMN IF NOT EXISTS room_id UUID;",

        # 5. Reservations table additions
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS room_id UUID;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_items JSONB;",
        "ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_total NUMERIC(12, 2) DEFAULT 0;",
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

        # 6. Notifications table additions
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_reservation_id UUID;",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;",
        "ALTER TABLE notifications ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;",
    ]

    for stmt in statements:
        try:
            async with engine.begin() as conn:
                await conn.execute(text(stmt))
        except Exception as e:
            logger.debug("Schema stmt '%s' info: %s", stmt[:40].strip(), e)
    logger.info("DB Schema avtomatik tekshirildi va yangilandi")
