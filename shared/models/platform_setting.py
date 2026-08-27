"""Platforma sozlamalari — singleton jadval (faqat 1 ta yozuv).

Super admin sayt brendi, aloqa, lead bot va boshqa sozlashlarni saqlaydi.
"""
from sqlalchemy import BigInteger, String
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from shared.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class PlatformSetting(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "platform_settings"

    # Brend
    site_name: Mapped[str] = mapped_column(
        String(200), default="ZAAD", nullable=False
    )
    support_email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    support_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    support_telegram: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Lead bildirishnoma uchun Telegram (alohida bot tokeni)
    lead_bot_token: Mapped[str | None] = mapped_column(String(200), nullable=True)
    lead_notify_chat_ids: Mapped[list[int]] = mapped_column(
        ARRAY(BigInteger), default=list, server_default="{}", nullable=False
    )

    # Landing page CMS — { key: {uz: str, ru: str} } ko'rinishida override'lar.
    # Default qiymatlar `backend/data/landing_defaults.json` dan keladi.
    landing_overrides: Mapped[dict] = mapped_column(
        JSONB, default=dict, server_default="{}", nullable=False
    )

    # Landing aloqa havolalari — har biri {platform, label_uz, label_ru, url, is_active, order_idx}
    landing_social_links: Mapped[list] = mapped_column(
        JSONB, default=list, server_default="[]", nullable=False
    )

    # Landing tariflar — har biri {id, name_uz, name_ru, price_uz, ..., features_uz[], ...}
    landing_tariffs: Mapped[list] = mapped_column(
        JSONB, default=list, server_default="[]", nullable=False
    )
