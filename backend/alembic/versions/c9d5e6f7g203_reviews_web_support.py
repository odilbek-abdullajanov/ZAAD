"""reviews_web_support

Reviews jadvalida web mijoz uchun moslash:
- menu_item_id endi nullable (restoran umumiy otzivi uchun)
- customer_telegram_id nullable (web mijozda yo'q)
- customer_name qo'shildi
- is_hidden qo'shildi (admin yashira oladi)

Revision ID: c9d5e6f7g203
Revises: b8c4d5e6f102
Create Date: 2026-06-14 11:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c9d5e6f7g203'
down_revision: Union[str, None] = 'b8c4d5e6f102'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        'reviews',
        'menu_item_id',
        existing_type=sa.UUID(),
        nullable=True,
    )
    op.alter_column(
        'reviews',
        'customer_telegram_id',
        existing_type=sa.BigInteger(),
        nullable=True,
    )
    op.add_column(
        'reviews', sa.Column('customer_name', sa.String(length=200), nullable=True)
    )
    op.add_column(
        'reviews',
        sa.Column(
            'is_hidden', sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.alter_column('reviews', 'is_hidden', server_default=None)


def downgrade() -> None:
    op.drop_column('reviews', 'is_hidden')
    op.drop_column('reviews', 'customer_name')
    op.alter_column(
        'reviews',
        'customer_telegram_id',
        existing_type=sa.BigInteger(),
        nullable=False,
    )
    op.alter_column(
        'reviews',
        'menu_item_id',
        existing_type=sa.UUID(),
        nullable=False,
    )
