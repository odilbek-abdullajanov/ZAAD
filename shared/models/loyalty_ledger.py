from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Enum, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.enums import LoyaltyReason
from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.bot_user import BotUser
    from shared.models.restaurant import Restaurant


class LoyaltyLedger(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "loyalty_ledger"

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    bot_user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bot_users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    order_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("orders.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    points_delta: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[LoyaltyReason] = mapped_column(
        Enum(LoyaltyReason, name="loyalty_reason_enum", values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    note: Mapped[str | None] = mapped_column(String(200), nullable=True)

    bot_user: Mapped["BotUser"] = relationship()
    restaurant: Mapped["Restaurant"] = relationship()
