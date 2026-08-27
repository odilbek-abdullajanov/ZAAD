"""landing structured data — social_links + tariffs

PlatformSetting'ga 2 ta yangi JSONB ustun (list).

Revision ID: h5i0j1k2l708
Revises: g4h9i0j1k607
Create Date: 2026-06-19 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'h5i0j1k2l708'
down_revision: Union[str, None] = 'g4h9i0j1k607'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'platform_settings',
        sa.Column(
            'landing_social_links',
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default='[]',
        ),
    )
    op.add_column(
        'platform_settings',
        sa.Column(
            'landing_tariffs',
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default='[]',
        ),
    )


def downgrade() -> None:
    op.drop_column('platform_settings', 'landing_tariffs')
    op.drop_column('platform_settings', 'landing_social_links')
