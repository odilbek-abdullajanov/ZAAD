"""leads_table

Landing page murojaatlari uchun jadval.

Revision ID: d1e6f7g8h304
Revises: c9d5e6f7g203
Create Date: 2026-06-15 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd1e6f7g8h304'
down_revision: Union[str, None] = 'c9d5e6f7g203'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'leads',
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('phone', sa.String(length=30), nullable=False),
        sa.Column('restaurant_name', sa.String(length=200), nullable=True),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column(
            'source',
            sa.String(length=30),
            nullable=False,
            server_default='landing_form',
        ),
        sa.Column(
            'status',
            sa.String(length=30),
            nullable=False,
            server_default='new',
        ),
        sa.Column('telegram_user_id', sa.BigInteger(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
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
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_leads_status'), 'leads', ['status'], unique=False)
    op.alter_column('leads', 'source', server_default=None)
    op.alter_column('leads', 'status', server_default=None)


def downgrade() -> None:
    op.drop_index(op.f('ix_leads_status'), table_name='leads')
    op.drop_table('leads')
