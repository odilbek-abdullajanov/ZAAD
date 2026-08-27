"""restaurant_images

Restoran galereyasi uchun rasmlar jadvali.

Revision ID: b8c4d5e6f102
Revises: a7b3c92e4f01
Create Date: 2026-06-14 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b8c4d5e6f102'
down_revision: Union[str, None] = 'a7b3c92e4f01'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'restaurant_images',
        sa.Column('restaurant_id', sa.UUID(), nullable=False),
        sa.Column('url', sa.String(length=500), nullable=False),
        sa.Column('caption', sa.String(length=200), nullable=True),
        sa.Column('sort_order', sa.Integer(), nullable=False),
        sa.Column('image_type', sa.String(length=20), nullable=False),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False,
        ),
        sa.Column(
            'updated_at',
            sa.DateTime(timezone=True),
            server_default=sa.text('now()'),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        op.f('ix_restaurant_images_restaurant_id'),
        'restaurant_images',
        ['restaurant_id'],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        op.f('ix_restaurant_images_restaurant_id'), table_name='restaurant_images'
    )
    op.drop_table('restaurant_images')
