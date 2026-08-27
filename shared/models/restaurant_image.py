from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.restaurant import Restaurant


class RestaurantImage(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Restoran galereyasi — bosh sahifa uchun rasmlar (ichkari, taom, jamoa)."""

    __tablename__ = "restaurant_images"

    restaurant_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    caption: Mapped[str | None] = mapped_column(String(200), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # Turi: 'interior' | 'exterior' | 'food' | 'team' | 'other'
    image_type: Mapped[str] = mapped_column(String(20), default="other", nullable=False)

    restaurant: Mapped["Restaurant"] = relationship()
