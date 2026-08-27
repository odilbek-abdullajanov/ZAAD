"""platform_audit_theme

Bosqich E va F uchun yangi jadvallar va Restaurant.theme_json.

Revision ID: e2f7g8h9i405
Revises: d1e6f7g8h304
Create Date: 2026-06-17 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'e2f7g8h9i405'
down_revision: Union[str, None] = 'd1e6f7g8h304'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ===== platform_settings =====
    op.create_table(
        'platform_settings',
        sa.Column('site_name', sa.String(length=200), nullable=False, server_default='QR Menyu'),
        sa.Column('support_email', sa.String(length=200), nullable=True),
        sa.Column('support_phone', sa.String(length=30), nullable=True),
        sa.Column('support_telegram', sa.String(length=100), nullable=True),
        sa.Column('lead_bot_token', sa.String(length=200), nullable=True),
        sa.Column(
            'lead_notify_chat_ids',
            postgresql.ARRAY(sa.BigInteger()),
            server_default='{}',
            nullable=False,
        ),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.alter_column('platform_settings', 'site_name', server_default=None)

    # ===== audit_logs =====
    op.create_table(
        'audit_logs',
        sa.Column('actor_id', sa.UUID(), nullable=True),
        sa.Column('actor_username', sa.String(length=150), nullable=True),
        sa.Column('action', sa.String(length=100), nullable=False),
        sa.Column('resource_type', sa.String(length=50), nullable=False),
        sa.Column('resource_id', sa.String(length=100), nullable=True),
        sa.Column('details', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('ip_address', sa.String(length=50), nullable=True),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['actor_id'], ['admin_users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_audit_logs_actor_id'), 'audit_logs', ['actor_id'], unique=False)
    op.create_index(op.f('ix_audit_logs_action'), 'audit_logs', ['action'], unique=False)

    # ===== restaurants.theme_json (Bosqich F) =====
    op.add_column(
        'restaurants',
        sa.Column('theme_json', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('restaurants', 'theme_json')
    op.drop_index(op.f('ix_audit_logs_action'), table_name='audit_logs')
    op.drop_index(op.f('ix_audit_logs_actor_id'), table_name='audit_logs')
    op.drop_table('audit_logs')
    op.drop_table('platform_settings')
