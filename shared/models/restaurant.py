from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import BigInteger, Enum, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.enums import Language, RestaurantStatus
from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from shared.models.admin_user import AdminUser
    from shared.models.expense import Expense
    from shared.models.inventory import InventoryItem
    from shared.models.menu import MenuCategory, MenuItem
    from shared.models.order import Order
    from shared.models.review import Review
    from shared.models.table import Table


class Restaurant(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "restaurants"

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    bot_token: Mapped[str | None] = mapped_column(String(200), unique=True, nullable=True)
    bot_username: Mapped[str | None] = mapped_column(String(100), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    default_language: Mapped[Language] = mapped_column(
        Enum(Language, name="language_enum"),
        default=Language.UZ,
        nullable=False,
    )
    status: Mapped[RestaurantStatus] = mapped_column(
        Enum(RestaurantStatus, name="restaurant_status_enum"),
        default=RestaurantStatus.ACTIVE,
        nullable=False,
        index=True,
    )

    working_hours_open: Mapped[str] = mapped_column(
        String(5), default="10:00", nullable=False
    )
    working_hours_close: Mapped[str] = mapped_column(
        String(5), default="23:00", nullable=False
    )
    reservation_advance_min_hours: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )

    # Bosqich F — restoran o'z customer sahifasini sozlay oladi
    theme_json: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    tariff: Mapped[str] = mapped_column(String(50), default="starter", nullable=False)
    operating_mode: Mapped[str] = mapped_column(String(50), default="full_ecosystem", nullable=False)
    payment_settings: Mapped[dict | None] = mapped_column(JSONB, nullable=True, default=dict)
    delivery_settings: Mapped[dict | None] = mapped_column(JSONB, nullable=True, default=dict)
    
    # Telegram Bot & Owner Reporting
    owner_telegram_id: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    card_number: Mapped[str | None] = mapped_column(String(50), nullable=True)
    card_holder: Mapped[str | None] = mapped_column(String(100), nullable=True)

    waiter_join_code: Mapped[str | None] = mapped_column(String(50), unique=True, nullable=True)
    waiter_bot_token: Mapped[str | None] = mapped_column(String(200), unique=True, nullable=True)
    waiter_bot_username: Mapped[str | None] = mapped_column(String(100), nullable=True)
    kitchen_credentials: Mapped[dict | None] = mapped_column(JSONB, nullable=True, default=dict)
    admin_credentials: Mapped[dict | None] = mapped_column(JSONB, nullable=True, default=dict)

    admins: Mapped[list["AdminUser"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    tables: Mapped[list["Table"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    menu_categories: Mapped[list["MenuCategory"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    menu_items: Mapped[list["MenuItem"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    orders: Mapped[list["Order"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    reviews: Mapped[list["Review"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    expenses: Mapped[list["Expense"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
    inventory_items: Mapped[list["InventoryItem"]] = relationship(
        back_populates="restaurant", cascade="all, delete-orphan"
    )
