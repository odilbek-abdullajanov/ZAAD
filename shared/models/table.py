from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Enum, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.enums import TableStatus
from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.order import Order
    from shared.models.restaurant import Restaurant
    from shared.models.waiter import Waiter


class Table(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "tables"

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    number: Mapped[int] = mapped_column(Integer, nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    status: Mapped[TableStatus] = mapped_column(
        Enum(TableStatus, name="table_status_enum"),
        default=TableStatus.AVAILABLE,
        nullable=False,
    )
    qr_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    waiter_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("waiters.id", ondelete="SET NULL"),
        nullable=True,
    )

    restaurant: Mapped["Restaurant"] = relationship(back_populates="tables")
    orders: Mapped[list["Order"]] = relationship(back_populates="table")
    waiter: Mapped["Waiter | None"] = relationship("Waiter")
