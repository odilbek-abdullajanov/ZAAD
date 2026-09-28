from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.admin_user import AdminUser
    from shared.models.restaurant import Restaurant


class CashierShift(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "cashier_shifts"

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    cashier_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("admin_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    cashier_name: Mapped[str] = mapped_column(
        String(200), default="Kassir", nullable=False
    )

    opened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    closed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    opening_cash: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    closing_cash_actual: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    closing_cash_expected: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2), nullable=True
    )

    total_orders_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_cash_sales: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    total_card_sales: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    total_other_sales: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )
    total_discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), default=Decimal("0"), nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20), default="open", nullable=False, index=True
    )  # "open", "closed"
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    restaurant: Mapped["Restaurant"] = relationship()
    cashier: Mapped["AdminUser | None"] = relationship()
