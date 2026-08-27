"""rooms_and_room_id_links

Revision ID: fe10aac868fd
Revises: 28a1b9c5d2e3
Create Date: 2026-06-11 19:54:36.988901

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'fe10aac868fd'
down_revision: Union[str, None] = '28a1b9c5d2e3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    table_status_enum = postgresql.ENUM(
        'AVAILABLE', 'OCCUPIED', 'RESERVED', 'PENDING_ORDER', 'DIRTY',
        name='table_status_enum',
        create_type=False,
    )
    op.create_table('rooms',
    sa.Column('restaurant_id', sa.UUID(), nullable=False),
    sa.Column('name', sa.String(length=100), nullable=False),
    sa.Column('description', sa.Text(), nullable=True),
    sa.Column('capacity', sa.Integer(), nullable=False),
    sa.Column('image_url', sa.String(length=500), nullable=True),
    sa.Column('is_active', sa.Boolean(), nullable=False),
    sa.Column('status', table_status_enum, nullable=False),
    sa.Column('id', sa.UUID(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['restaurant_id'], ['restaurants.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('restaurant_id', 'name', name='uq_rooms_restaurant_name')
    )
    op.create_index(op.f('ix_rooms_restaurant_id'), 'rooms', ['restaurant_id'], unique=False)
    op.add_column('reservations', sa.Column('room_id', sa.UUID(), nullable=True))
    op.create_index(op.f('ix_reservations_room_id'), 'reservations', ['room_id'], unique=False)
    op.create_foreign_key('fk_reservations_room_id', 'reservations', 'rooms', ['room_id'], ['id'], ondelete='SET NULL')
    op.add_column('table_sessions', sa.Column('room_id', sa.UUID(), nullable=True))
    op.alter_column('table_sessions', 'table_id',
               existing_type=sa.UUID(),
               nullable=True)
    op.create_index(op.f('ix_table_sessions_room_id'), 'table_sessions', ['room_id'], unique=False)
    op.create_foreign_key('fk_table_sessions_room_id', 'table_sessions', 'rooms', ['room_id'], ['id'], ondelete='CASCADE')


def downgrade() -> None:
    op.drop_constraint('fk_table_sessions_room_id', 'table_sessions', type_='foreignkey')
    op.drop_index(op.f('ix_table_sessions_room_id'), table_name='table_sessions')
    op.alter_column('table_sessions', 'table_id',
               existing_type=sa.UUID(),
               nullable=False)
    op.drop_column('table_sessions', 'room_id')
    op.drop_constraint('fk_reservations_room_id', 'reservations', type_='foreignkey')
    op.drop_index(op.f('ix_reservations_room_id'), table_name='reservations')
    op.drop_column('reservations', 'room_id')
    op.drop_index(op.f('ix_rooms_restaurant_id'), table_name='rooms')
    op.drop_table('rooms')
