from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import BigInteger, DateTime, Enum, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.enums import Language, ReservationStatus
from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.bot_user import BotUser
    from shared.models.restaurant import Restaurant
    from shared.models.table import Table


class Reservation(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "reservations"
    __table_args__ = (
        Index("ix_reservations_restaurant_status", "restaurant_id", "status"),
        Index("ix_reservations_reserved_for", "reserved_for"),
    )

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    table_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("tables.id", ondelete="SET NULL"),
        nullable=True,
    )
    room_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("rooms.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    bot_user_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bot_users.id", ondelete="SET NULL"),
        nullable=True,
    )

    customer_telegram_id: Mapped[int] = mapped_column(BigInteger, nullable=False, index=True)
    customer_name: Mapped[str] = mapped_column(String(200), nullable=False)
    customer_phone: Mapped[str] = mapped_column(String(30), nullable=False)
    people_count: Mapped[int] = mapped_column(Integer, nullable=False)

    reserved_for: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=120, nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Pre-order (Oldindan taom tanlash / Dasturxon yozdirish)
    pre_order_items: Mapped[list[dict] | None] = mapped_column(JSONB, nullable=True)
    pre_order_total: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), server_default="0", nullable=False
    )
    
    # Wishlist & Special requests
    preparation_timing: Mapped[str] = mapped_column(
        String(50), default="ready_on_arrival", server_default="ready_on_arrival", nullable=False
    )
    wishlist: Mapped[list[str] | None] = mapped_column(JSONB, nullable=True)
    reminder_minutes_before: Mapped[int] = mapped_column(
        Integer, default=60, server_default="60", nullable=False
    )
    receipt_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    receipt_submitted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    pin_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    pin_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    pin_locked_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    status: Mapped[ReservationStatus] = mapped_column(
        Enum(ReservationStatus, name="reservation_status_enum"),
        default=ReservationStatus.PENDING,
        nullable=False,
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    language: Mapped[Language] = mapped_column(
        Enum(Language, name="language_enum", create_type=False),
        default=Language.UZ,
        nullable=False,
    )

    restaurant: Mapped["Restaurant"] = relationship()
    table: Mapped["Table | None"] = relationship()
    bot_user: Mapped["BotUser | None"] = relationship()
