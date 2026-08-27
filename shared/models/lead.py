"""Landing page murojaatlari — restoran egalari yoki potensial mijozlar."""
import enum

from sqlalchemy import BigInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class LeadSource(str, enum.Enum):
    LANDING_FORM = "landing_form"
    TELEGRAM_BOT = "telegram_bot"
    OTHER = "other"


class LeadStatus(str, enum.Enum):
    NEW = "new"
    CONTACTED = "contacted"
    CONVERTED = "converted"
    REJECTED = "rejected"


class Lead(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "leads"

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    restaurant_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    # PostgreSQL ENUM uchun alembic murakkab — String + Python enum'ni boshqaramiz
    source: Mapped[str] = mapped_column(
        String(30), default=LeadSource.LANDING_FORM.value, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(30), default=LeadStatus.NEW.value, nullable=False, index=True
    )
    telegram_user_id: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
