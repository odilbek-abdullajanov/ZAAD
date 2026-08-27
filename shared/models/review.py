from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import BigInteger, Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.menu import MenuItem
    from shared.models.order import Order
    from shared.models.restaurant import Restaurant


class Review(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Otziv — buyurtma yakunlangach mijoz yozadi.

    `menu_item_id` null bo'lsa — restoran umumiy otzivi.
    `customer_telegram_id` null bo'lsa — web mijoz (telegram emas).
    """

    __tablename__ = "reviews"

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    menu_item_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("menu_items.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    customer_telegram_id: Mapped[int | None] = mapped_column(
        BigInteger, nullable=True
    )
    customer_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    restaurant: Mapped["Restaurant"] = relationship(back_populates="reviews")
    order: Mapped["Order"] = relationship(back_populates="reviews")
    menu_item: Mapped["MenuItem | None"] = relationship(back_populates="reviews")
