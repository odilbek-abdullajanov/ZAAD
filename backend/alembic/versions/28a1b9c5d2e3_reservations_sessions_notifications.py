"""reservations sessions notifications

Revision ID: 28a1b9c5d2e3
Revises: 27f84e316037
Create Date: 2026-06-11 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '28a1b9c5d2e3'
down_revision: Union[str, None] = '27f84e316037'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1) Mavjud enum'larga yangi qiymatlar
    op.execute("ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'PENDING_ORDER'")
    op.execute("ALTER TYPE table_status_enum ADD VALUE IF NOT EXISTS 'DIRTY'")
    op.execute("ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS 'SCHEDULED'")

    # Mavjud enumlar uchun referenslar (create_type=False!)
    language_enum = postgresql.ENUM(
        'UZ', 'RU', name='language_enum', create_type=False
    )
    reservation_status_enum = postgresql.ENUM(
        'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED',
        name='reservation_status_enum',
    )
    reservation_status_enum.create(op.get_bind(), checkfirst=True)

    notification_type_enum = postgresql.ENUM(
        'CALL_WAITER',
        'REQUEST_BILL',
        'RESERVATION_REQUEST',
        'NEW_ORDER',
        'ORDER_STATUS_CHANGE',
        name='notification_type_enum',
        create_type=False,
    )
    # 2) Yangi enum: notification_type_enum
    pg_notification_type = postgresql.ENUM(
        'CALL_WAITER',
        'REQUEST_BILL',
        'RESERVATION_REQUEST',
        'NEW_ORDER',
        'ORDER_STATUS_CHANGE',
        name='notification_type_enum',
    )
    pg_notification_type.create(op.get_bind(), checkfirst=True)

    # 3) restaurants ga yangi ustunlar
    op.add_column(
        'restaurants',
        sa.Column('working_hours_open', sa.String(length=5), nullable=False, server_default='10:00'),
    )
    op.add_column(
        'restaurants',
        sa.Column('working_hours_close', sa.String(length=5), nullable=False, server_default='23:00'),
    )
    op.add_column(
        'restaurants',
        sa.Column('reservation_advance_min_hours', sa.Integer(), nullable=False, server_default='1'),
    )

    # 4) reservations jadvali
    op.create_table(
        'reservations',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column('table_id', sa.UUID(), nullable=True),
        sa.Column('bot_user_id', sa.UUID(), nullable=True),
        sa.Column('customer_telegram_id', sa.BigInteger(), nullable=False),
        sa.Column('customer_name', sa.String(length=200), nullable=False),
        sa.Column('customer_phone', sa.String(length=30), nullable=False),
        sa.Column('people_count', sa.Integer(), nullable=False),
        sa.Column('reserved_for', sa.DateTime(timezone=True), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False, server_default='120'),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('pin_hash', sa.String(length=255), nullable=True),
        sa.Column('pin_attempts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('pin_locked_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            'status',
            postgresql.ENUM(
                'PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED',
                name='reservation_status_enum', create_type=False,
            ),
            nullable=False,
        ),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column(
            'language',
            postgresql.ENUM(
                'UZ', 'RU', name='language_enum', create_type=False,
            ),
            nullable=False,
        ),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['table_id'], ['tables.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['bot_user_id'], ['bot_users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_reservations_restaurant_id', 'reservations', ['restaurant_id'])
    op.create_index('ix_reservations_customer_telegram_id', 'reservations', ['customer_telegram_id'])
    op.create_index('ix_reservations_restaurant_status', 'reservations', ['restaurant_id', 'status'])
    op.create_index('ix_reservations_reserved_for', 'reservations', ['reserved_for'])

    # 5) table_sessions jadvali
    op.create_table(
        'table_sessions',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column('table_id', sa.UUID(), nullable=False),
        sa.Column('reservation_id', sa.UUID(), nullable=True),
        sa.Column('pin_hash', sa.String(length=255), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('members', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['table_id'], ['tables.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reservation_id'], ['reservations.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_table_sessions_restaurant_id', 'table_sessions', ['restaurant_id'])
    op.create_index('ix_table_sessions_table_id', 'table_sessions', ['table_id'])
    op.create_index('ix_table_sessions_restaurant_active', 'table_sessions', ['restaurant_id', 'is_active'])

    # 6) notifications jadvali
    op.create_table(
        'notifications',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column(
            'type',
            postgresql.ENUM(
                'CALL_WAITER',
                'REQUEST_BILL',
                'RESERVATION_REQUEST',
                'NEW_ORDER',
                'ORDER_STATUS_CHANGE',
                name='notification_type_enum',
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('body', sa.Text(), nullable=True),
        sa.Column('related_table_id', sa.UUID(), nullable=True),
        sa.Column('related_order_id', sa.UUID(), nullable=True),
        sa.Column('related_reservation_id', sa.UUID(), nullable=True),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['related_table_id'], ['tables.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['related_order_id'], ['orders.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['related_reservation_id'], ['reservations.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_notifications_restaurant_id', 'notifications', ['restaurant_id'])
    op.create_index('ix_notifications_restaurant_unread', 'notifications', ['restaurant_id', 'is_read'])
    op.create_index('ix_notifications_created_desc', 'notifications', ['created_at'])

    # 7) orders ga yangi ustunlar
    op.add_column('orders', sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=True))
    op.add_column('orders', sa.Column('reservation_id', sa.UUID(), nullable=True))
    op.add_column('orders', sa.Column('table_session_id', sa.UUID(), nullable=True))
    op.create_foreign_key(
        'fk_orders_reservation', 'orders', 'reservations',
        ['reservation_id'], ['id'], ondelete='SET NULL',
    )
    op.create_foreign_key(
        'fk_orders_table_session', 'orders', 'table_sessions',
        ['table_session_id'], ['id'], ondelete='SET NULL',
    )
    op.create_index('ix_orders_scheduled_for', 'orders', ['scheduled_for'])
    op.create_index('ix_orders_table_session_id', 'orders', ['table_session_id'])


def downgrade() -> None:
    # orders dan ustunlarni olib tashlash
    op.drop_index('ix_orders_table_session_id', table_name='orders')
    op.drop_index('ix_orders_scheduled_for', table_name='orders')
    op.drop_constraint('fk_orders_table_session', 'orders', type_='foreignkey')
    op.drop_constraint('fk_orders_reservation', 'orders', type_='foreignkey')
    op.drop_column('orders', 'table_session_id')
    op.drop_column('orders', 'reservation_id')
    op.drop_column('orders', 'scheduled_for')

    # Jadvallarni o'chirish
    op.drop_index('ix_notifications_created_desc', table_name='notifications')
    op.drop_index('ix_notifications_restaurant_unread', table_name='notifications')
    op.drop_index('ix_notifications_restaurant_id', table_name='notifications')
    op.drop_table('notifications')

    op.drop_index('ix_table_sessions_restaurant_active', table_name='table_sessions')
    op.drop_index('ix_table_sessions_table_id', table_name='table_sessions')
    op.drop_index('ix_table_sessions_restaurant_id', table_name='table_sessions')
    op.drop_table('table_sessions')

    op.drop_index('ix_reservations_reserved_for', table_name='reservations')
    op.drop_index('ix_reservations_restaurant_status', table_name='reservations')
    op.drop_index('ix_reservations_customer_telegram_id', table_name='reservations')
    op.drop_index('ix_reservations_restaurant_id', table_name='reservations')
    op.drop_table('reservations')

    # restaurants ustunlari
    op.drop_column('restaurants', 'reservation_advance_min_hours')
    op.drop_column('restaurants', 'working_hours_close')
    op.drop_column('restaurants', 'working_hours_open')

    # Enum'larni tushirish
    op.execute('DROP TYPE IF EXISTS notification_type_enum')
    op.execute('DROP TYPE IF EXISTS reservation_status_enum')
    # NOTE: Postgres ENUM dan VALUE olib tashlash to'g'ridan-to'g'ri qo'llab-quvvatlanmaydi.
    # PENDING_ORDER, DIRTY, SCHEDULED qiymatlari downgrade'da qoladi.
