"""landing_overrides

PlatformSetting'ga landing CMS uchun JSONB ustun.

Revision ID: g4h9i0j1k607
Revises: f3g8h9i0j506
Create Date: 2026-06-18 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'g4h9i0j1k607'
down_revision: Union[str, None] = 'f3g8h9i0j506'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'platform_settings',
        sa.Column(
            'landing_overrides',
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default='{}',
        ),
    )


def downgrade() -> None:
    op.drop_column('platform_settings', 'landing_overrides')
