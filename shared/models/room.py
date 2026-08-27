from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.enums import TableStatus
from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.restaurant import Restaurant
    from shared.models.waiter import Waiter


class Room(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Restoran ichidagi alohida xona — bron uchun asosiy birlik.

    Har xonada bitta katta peshxon bor, sig'imi capacity bilan belgilanadi.
    Bron stolga emas, xonaga qilinadi.
    """

    __tablename__ = "rooms"
    __table_args__ = (
        UniqueConstraint("restaurant_id", "name", name="uq_rooms_restaurant_name"),
    )

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    status: Mapped[TableStatus] = mapped_column(
        Enum(TableStatus, name="table_status_enum", create_type=False),
        default=TableStatus.AVAILABLE,
        nullable=False,
    )
    waiter_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("waiters.id", ondelete="SET NULL"),
        nullable=True,
    )

    restaurant: Mapped["Restaurant"] = relationship()
    waiter: Mapped["Waiter | None"] = relationship("Waiter")
