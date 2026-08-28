"""add restaurant tariff column

Revision ID: j6k1l2m3n809
Revises: 8410d1df5b78
Create Date: 2026-08-28 16:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'j6k1l2m3n809'
down_revision: Union[str, None] = '8410d1df5b78'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'restaurants',
        sa.Column('tariff', sa.String(length=50), nullable=False, server_default='starter')
    )


def downgrade() -> None:
    op.drop_column('restaurants', 'tariff')
