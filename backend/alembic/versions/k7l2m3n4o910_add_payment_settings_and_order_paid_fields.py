"""add payment settings and order paid fields

Revision ID: k7l2m3n4o910
Revises: j6k1l2m3n809
Create Date: 2026-08-29 17:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'k7l2m3n4o910'
down_revision: Union[str, None] = 'j6k1l2m3n809'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Restaurants table: payment_settings (JSONB)
    op.add_column(
        'restaurants',
        sa.Column('payment_settings', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}')
    )

    # 2. Add 'uzum' to payment_method_enum
    op.execute("ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'uzum'")

    # 3. Orders table: is_paid, paid_at, payment_transaction_id, payment_metadata
    op.add_column(
        'orders',
        sa.Column('is_paid', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column(
        'orders',
        sa.Column('paid_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        'orders',
        sa.Column('payment_transaction_id', sa.String(length=100), nullable=True)
    )
    op.add_column(
        'orders',
        sa.Column('payment_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True)
    )

    op.create_index(op.f('ix_orders_is_paid'), 'orders', ['is_paid'], unique=False)
    op.create_index(op.f('ix_orders_payment_transaction_id'), 'orders', ['payment_transaction_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_orders_payment_transaction_id'), table_name='orders')
    op.drop_index(op.f('ix_orders_is_paid'), table_name='orders')
    op.drop_column('orders', 'payment_metadata')
    op.drop_column('orders', 'payment_transaction_id')
    op.drop_column('orders', 'paid_at')
    op.drop_column('orders', 'is_paid')
    op.drop_column('restaurants', 'payment_settings')
