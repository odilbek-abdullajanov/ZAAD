"""Restoran customer sahifa ko'rinishini sozlash uchun schema'lar."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class HexColor(BaseModel):
    """Validation helper — to'g'ridan-to'g'ri ishlatilmaydi."""

    pass


_LAYOUT_STYLES = Literal[
    "classic", "compact", "glass", "minimal", "branded", "liquid_glass"
]
_CARD_STYLES = Literal[
    "minimal", "expanded", "rounded", "horizontal", "glass", "liquid_glass"
]
_CATEGORY_STYLES = Literal[
    "tab", "pill", "accordion", "scroll", "dropdown", "liquid_glass"
]
_HERO_STYLES = Literal[
    "full", "compact", "minimal", "split", "overlay"
]
_CART_STYLES = Literal[
    "bottom_bar", "fab", "slide_panel", "liquid_glass"
]
_BORDER_RADIUS = Literal[
    "none", "sm", "md", "lg", "xl", "2xl", "full"
]
_CARD_SHADOW = Literal[
    "none", "sm", "md", "lg", "xl"
]
_FONT_FAMILY = Literal[
    "Inter", "Playfair Display", "Cinzel",
    "DM Sans", "Cormorant Garamond",
    "Montserrat", "Lora", "Poppins",
]


class ThemeTemplate(BaseModel):
    """20 ta tayyor template'dan biri."""

    model_config = ConfigDict(extra="ignore")

    id: int = Field(..., ge=0, le=100)
    name_uz: str
    name_ru: str
    description_uz: str
    description_ru: str
    preview_primary: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")
    preview_accent: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")

    # RestaurantTheme maydonlari
    primary_color: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")
    accent_color: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")
    gradient_from: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")
    gradient_to: str = Field(..., pattern=r"^#[0-9a-fA-F]{6}$")
    gradient_angle: int = Field(..., ge=0, le=360)
    background_type: Literal["solid", "gradient", "mesh", "ambient_liquid", "ambient_nature", "liquid_mesh"] = "solid"
    background_color: str | None = None

    # Layout
    header_style: _LAYOUT_STYLES = "classic"
    hero_style: _HERO_STYLES = "full"
    category_style: _CATEGORY_STYLES = "tab"
    card_style: _CARD_STYLES = "expanded"
    cart_style: _CART_STYLES = "bottom_bar"
    font_family: _FONT_FAMILY = "Inter"
    border_radius: _BORDER_RADIUS = "lg"
    card_shadow: _CARD_SHADOW = "md"


class RestaurantTheme(BaseModel):
    """Mijoz sahifasini sozlash. Hammasi optional — null = default ko'rinish."""

    model_config = ConfigDict(extra="ignore")

    # Template ID (qaysi template asos qilib olingan)
    template_id: int | None = Field(None, ge=0, le=100)

    # Asosiy ranglar (hex format: #RRGGBB)
    primary_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    accent_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")

    # Gradient
    gradient_from: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    gradient_to: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    gradient_angle: int | None = Field(None, ge=0, le=360)

    # Fon ko'rinishi
    background_type: Literal["solid", "gradient", "mesh", "ambient_liquid", "ambient_nature", "liquid_mesh"] | None = None
    background_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")

    # Layout sozlamalari
    header_style: _LAYOUT_STYLES | None = None
    hero_style: _HERO_STYLES | None = None
    category_style: _CATEGORY_STYLES | None = None
    card_style: _CARD_STYLES | None = None
    cart_style: _CART_STYLES | None = None
    font_family: _FONT_FAMILY | None = None
    border_radius: _BORDER_RADIUS | None = None
    card_shadow: _CARD_SHADOW | None = None

    # Hero (bosh sahifa)
    hero_title_uz: str | None = Field(None, max_length=200)
    hero_title_ru: str | None = Field(None, max_length=200)
    hero_subtitle_uz: str | None = Field(None, max_length=500)
    hero_subtitle_ru: str | None = Field(None, max_length=500)
    hero_image_url: str | None = Field(None, max_length=500)

    # Restoran haqida
    about_text_uz: str | None = Field(None, max_length=2000)
    about_text_ru: str | None = Field(None, max_length=2000)

    # Omad Charxi sozlamalari
    spin_wheel_enabled: bool | None = None
    spin_wheel_theme: Literal["luxury", "light", "brand"] | None = None

    # Ofitsiant olib kelsin sozlamalari
    waiter_bring_out_enabled: bool | None = None
    waiter_bring_out_text_uz: str | None = Field(None, max_length=100)
    waiter_bring_out_text_ru: str | None = Field(None, max_length=100)
    waiter_bring_out_fee: int | None = Field(None, ge=0, le=1000000)

    # ===== Telegram WebApp Sozlamalari (Alohida) =====
    webapp_theme_mode: Literal["match_brand", "telegram_native", "dark_luxury", "light_clean", "liquid_glass"] | None = None
    webapp_primary_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    webapp_accent_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    webapp_bg_color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    webapp_header_style: Literal["compact", "banner", "minimal"] | None = None
    webapp_card_style: Literal["grid", "expanded", "horizontal"] | None = None
    webapp_category_style: Literal["pill", "scroll", "chip"] | None = None
    webapp_show_search: bool | None = None
    webapp_show_specials: bool | None = None
    webapp_sets_style: Literal["cards", "grid", "compact"] | None = None
    webapp_wishlist_style: Literal["chips", "checkbox"] | None = None
    webapp_card_display: Literal["card_chip", "text"] | None = None
    webapp_haptic_enabled: bool | None = None


# Default theme (null fieldlar default ko'rinish bilan ishlaydi)
def default_theme() -> RestaurantTheme:
    return RestaurantTheme()
