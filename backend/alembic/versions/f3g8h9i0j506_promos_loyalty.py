"""promos_loyalty

Bosqich 10 — Promo kodlar va Loyalty ledger jadvallari + Order ustunlari.

Revision ID: f3g8h9i0j506
Revises: e2f7g8h9i405
Create Date: 2026-06-18 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'f3g8h9i0j506'
down_revision: Union[str, None] = 'e2f7g8h9i405'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()

    # ===== ENUM tiplari (qo'lda yaratamiz, kerak bo'lsa) =====
    promo_discount_enum = postgresql.ENUM(
        'percent', 'fixed', name='promo_discount_type_enum'
    )
    promo_discount_enum.create(bind, checkfirst=True)

    loyalty_reason_enum = postgresql.ENUM(
        'order_earn', 'redeem', 'admin_adjust', 'refund',
        name='loyalty_reason_enum'
    )
    loyalty_reason_enum.create(bind, checkfirst=True)

    # ===== promos =====
    # Column ichidagi ENUM'lar `create_type=False` bilan — qayta yaratilmaydi
    op.create_table(
        'promos',
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column('code', sa.String(length=40), nullable=False),
        sa.Column(
            'discount_type',
            postgresql.ENUM(
                'percent', 'fixed',
                name='promo_discount_type_enum',
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column('discount_value', sa.Numeric(12, 2), nullable=False),
        sa.Column('min_order_amount', sa.Numeric(12, 2), nullable=False, server_default='0'),
        sa.Column('max_uses', sa.Integer(), nullable=True),
        sa.Column('current_uses', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('valid_from', sa.DateTime(timezone=True), nullable=True),
        sa.Column('valid_until', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('restaurant_id', 'code', name='uq_promo_restaurant_code'),
    )
    op.create_index(op.f('ix_promos_restaurant_id'), 'promos', ['restaurant_id'], unique=False)
    op.create_index(op.f('ix_promos_code'), 'promos', ['code'], unique=False)

    # ===== loyalty_ledger =====
    op.create_table(
        'loyalty_ledger',
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column('bot_user_id', sa.UUID(), nullable=False),
        sa.Column('order_id', sa.UUID(), nullable=True),
        sa.Column('points_delta', sa.Integer(), nullable=False),
        sa.Column(
            'reason',
            postgresql.ENUM(
                'order_earn', 'redeem', 'admin_adjust', 'refund',
                name='loyalty_reason_enum',
                create_type=False,
            ),
            nullable=False,
        ),
        sa.Column('note', sa.String(length=200), nullable=True),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['bot_user_id'], ['bot_users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_loyalty_ledger_restaurant_id'), 'loyalty_ledger', ['restaurant_id'], unique=False)
    op.create_index(op.f('ix_loyalty_ledger_bot_user_id'), 'loyalty_ledger', ['bot_user_id'], unique=False)
    op.create_index(op.f('ix_loyalty_ledger_order_id'), 'loyalty_ledger', ['order_id'], unique=False)

    # ===== orders: discount/promo/loyalty columns =====
    op.add_column('orders', sa.Column('discount_amount', sa.Numeric(12, 2), nullable=False, server_default='0'))
    op.add_column('orders', sa.Column('promo_code', sa.String(length=40), nullable=True))
    op.add_column('orders', sa.Column('loyalty_points_earned', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('orders', sa.Column('loyalty_points_redeemed', sa.Integer(), nullable=False, server_default='0'))


def downgrade() -> None:
    op.drop_column('orders', 'loyalty_points_redeemed')
    op.drop_column('orders', 'loyalty_points_earned')
    op.drop_column('orders', 'promo_code')
    op.drop_column('orders', 'discount_amount')

    op.drop_index(op.f('ix_loyalty_ledger_order_id'), table_name='loyalty_ledger')
    op.drop_index(op.f('ix_loyalty_ledger_bot_user_id'), table_name='loyalty_ledger')
    op.drop_index(op.f('ix_loyalty_ledger_restaurant_id'), table_name='loyalty_ledger')
    op.drop_table('loyalty_ledger')

    op.drop_index(op.f('ix_promos_code'), table_name='promos')
    op.drop_index(op.f('ix_promos_restaurant_id'), table_name='promos')
    op.drop_table('promos')

    bind = op.get_bind()
    postgresql.ENUM(name='loyalty_reason_enum').drop(bind, checkfirst=True)
    postgresql.ENUM(name='promo_discount_type_enum').drop(bind, checkfirst=True)
