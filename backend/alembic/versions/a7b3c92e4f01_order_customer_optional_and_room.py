"""order_customer_optional_and_room

Order.customer_telegram_id endi nullable (web mijozi Telegram'siz buyurtma beradi).
Order.room_id ustuni qo'shildi (xona uchun buyurtma).

Revision ID: a7b3c92e4f01
Revises: fe10aac868fd
Create Date: 2026-06-12 02:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a7b3c92e4f01'
down_revision: Union[str, None] = 'fe10aac868fd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        'orders',
        'customer_telegram_id',
        existing_type=sa.BigInteger(),
        nullable=True,
    )
    op.add_column('orders', sa.Column('room_id', sa.UUID(), nullable=True))
    op.create_index(
        op.f('ix_orders_room_id'), 'orders', ['room_id'], unique=False
    )
    op.create_foreign_key(
        'fk_orders_room_id',
        'orders',
        'rooms',
        ['room_id'],
        ['id'],
        ondelete='SET NULL',
    )


def downgrade() -> None:
    op.drop_constraint('fk_orders_room_id', 'orders', type_='foreignkey')
    op.drop_index(op.f('ix_orders_room_id'), table_name='orders')
    op.drop_column('orders', 'room_id')
    op.alter_column(
        'orders',
        'customer_telegram_id',
        existing_type=sa.BigInteger(),
        nullable=False,
    )
