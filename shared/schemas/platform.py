from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PlatformSettingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    site_name: str
    support_email: str | None
    support_phone: str | None
    support_telegram: str | None
    lead_bot_token: str | None
    lead_notify_chat_ids: list[int]
    updated_at: datetime


class PlatformSettingUpdate(BaseModel):
    site_name: str | None = Field(None, min_length=1, max_length=200)
    support_email: str | None = Field(None, max_length=200)
    support_phone: str | None = Field(None, max_length=30)
    support_telegram: str | None = Field(None, max_length=100)
    lead_bot_token: str | None = Field(None, max_length=200)
    lead_notify_chat_ids: list[int] | None = None


# ===== Audit log =====


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    actor_id: UUID | None
    actor_username: str | None
    action: str
    resource_type: str
    resource_id: str | None
    details: dict[str, Any] | None
    summary: str | None
    ip_address: str | None
    created_at: datetime


# ===== Admin user (cross-restaurant) =====


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    username: str
    full_name: str | None
    role: str
    is_active: bool
    restaurant_id: UUID | None
    restaurant_name: str | None = None
    plain_password: str | None = None
    kitchen_url: str | None = None
    admin_url: str | None = None
    last_login_at: datetime | None = None
    created_at: datetime


# ===== Broadcast =====


class BroadcastIn(BaseModel):
    text_uz: str = Field(..., min_length=1, max_length=4000)
    text_ru: str | None = Field(None, max_length=4000)
    restaurant_ids: list[UUID] | None = None  # null/[] = barcha restoranlar


class BroadcastResult(BaseModel):
    queued: int  # publish qilingan IPC xabarlar soni
    restaurants: int  # qancha restoran qatnashdi


# ===== Landing CMS =====


class LandingTextEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")

    uz: str = ""
    ru: str = ""
    en: str = ""


SocialPlatform = Literal[
    'telegram', 'instagram', 'facebook', 'whatsapp',
    'youtube', 'email', 'phone', 'website', 'custom',
]


class LandingSocialLink(BaseModel):
    model_config = ConfigDict(extra="ignore")

    platform: SocialPlatform
    label_uz: str = ""
    label_ru: str = ""
    label_en: str = ""
    url: str = Field(..., min_length=1, max_length=500)
    is_active: bool = True
    order_idx: int = 0


class LandingTariff(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(..., min_length=1, max_length=50)
    name_uz: str = ""
    name_ru: str = ""
    name_en: str = ""
    description_uz: str | None = ""
    description_ru: str | None = ""
    description_en: str | None = ""
    price_uz: str = ""
    price_ru: str = ""
    price_en: str = ""
    period_uz: str = ""
    period_ru: str = ""
    period_en: str = ""
    badge_uz: str | None = ""
    badge_ru: str | None = ""
    badge_en: str | None = ""
    features_uz: list[str] = []
    features_ru: list[str] = []
    features_en: list[str] = []
    cta_text_uz: str = "Boshlash"
    cta_text_ru: str = "Начать"
    cta_text_en: str = "Get Started"
    cta_url: str = "#contact"
    is_highlighted: bool = False
    is_active: bool = True
    order_idx: int = 0


class LandingContentPublic(BaseModel):
    """Public — landing app foydalanadi."""
    texts: dict[str, LandingTextEntry]
    social_links: list[LandingSocialLink] = []
    tariffs: list[LandingTariff] = []


class LandingContentAdmin(BaseModel):
    """Super admin uchun — default'lar + override'lar + struktura'lar."""
    defaults: dict[str, LandingTextEntry]
    overrides: dict[str, LandingTextEntry]
    sections: dict[str, list[str]]
    social_links: list[LandingSocialLink] = []
    tariffs: list[LandingTariff] = []
    default_social_links: list[LandingSocialLink] = []
    default_tariffs: list[LandingTariff] = []


class LandingContentUpdate(BaseModel):
    overrides: dict[str, LandingTextEntry] | None = None
    social_links: list[LandingSocialLink] | None = None
    tariffs: list[LandingTariff] | None = None
