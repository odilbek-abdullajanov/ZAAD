"""add bot reporting and booking fields

Revision ID: l8m3n4o5p011
Revises: k7l2m3n4o910
Create Date: 2026-09-01 13:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'l8m3n4o5p011'
down_revision: Union[str, None] = 'k7l2m3n4o910'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Restaurants table
    op.execute("ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS owner_telegram_id BIGINT;")
    op.execute("ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS card_number VARCHAR(50);")
    op.execute("ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS card_holder VARCHAR(100);")

    # 2. Rooms table
    op.execute("""
        CREATE TABLE IF NOT EXISTS rooms (
            id UUID PRIMARY KEY,
            restaurant_id UUID REFERENCES restaurants(id) ON DELETE CASCADE,
            name VARCHAR(100) NOT NULL,
            capacity INTEGER DEFAULT 10,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            price_per_hour NUMERIC(12,2) DEFAULT 0,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );
    """)

    # 3. Reservations table
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS room_id UUID;")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_items JSONB;")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS pre_order_total NUMERIC(12, 2) DEFAULT 0;")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS wishlist JSONB;")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS reminder_minutes_before INTEGER DEFAULT 60;")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS receipt_url VARCHAR(500);")
    op.execute("ALTER TABLE reservations ADD COLUMN IF NOT EXISTS receipt_submitted_at TIMESTAMPTZ;")

    # 4. Notifications table
    op.execute("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS related_reservation_id UUID;")
    op.execute("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;")
    op.execute("ALTER TABLE notifications ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;")


def downgrade() -> None:
    pass
