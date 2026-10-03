"""Landing page CMS — defaults JSON + DB overrides.

Default'lar `backend/data/landing_defaults.json` faylda saqlanadi.
Super admin'ning override'lari `PlatformSetting.landing_overrides` JSONB ustunida.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from shared.services.settings_service import get_or_create

_DEFAULTS_PATH = (
    Path(__file__).resolve().parents[2] / "backend" / "data" / "landing_defaults.json"
)


@lru_cache(maxsize=1)
def _load_defaults() -> dict[str, Any]:
    if not _DEFAULTS_PATH.exists():
        return {}
    with open(_DEFAULTS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_defaults() -> dict[str, Any]:
    """Default tarkib (sections + key→{uz,ru})."""
    return _load_defaults()


def get_sections() -> dict[str, list[str]]:
    data = _load_defaults()
    return data.get("_sections", {})


def get_default_texts() -> dict[str, dict[str, str]]:
    """`_sections` va `_default_*` ni filtrlab faqat tarjima'larni qaytaradi."""
    data = _load_defaults()
    return {k: v for k, v in data.items() if not k.startswith("_")}


def get_default_social_links() -> list[dict[str, Any]]:
    """`backend/data/landing_defaults.json` dan default aloqa havolalari."""
    return list(_load_defaults().get("_default_social_links", []))


def get_default_tariffs() -> list[dict[str, Any]]:
    """`backend/data/landing_defaults.json` dan default tariflar."""
    return list(_load_defaults().get("_default_tariffs", []))


async def get_merged_content(db: AsyncSession) -> dict[str, dict[str, str]]:
    """Default + override = mijozga ko'rsatiladigan to'liq tarkib."""
    settings = await get_or_create(db)
    merged = {**get_default_texts()}
    for k, v in (settings.landing_overrides or {}).items():
        if isinstance(v, dict) and ("uz" in v or "ru" in v or "en" in v):
            base = merged.get(k, {"uz": "", "ru": "", "en": ""})
            merged[k] = {**base, **v}
    return merged


async def replace_overrides(
    db: AsyncSession, overrides: dict[str, dict[str, str]]
) -> dict[str, dict[str, str]]:
    """Override'larni butunlay almashtirish (faqat default'da bor key'lar saqlanadi).

    Default'dagi qiymatdan farq qilmaydigan yozuvlar saqlanmaydi (kichkina JSONB)."""
    settings = await get_or_create(db)
    defaults = get_default_texts()
    cleaned: dict[str, dict[str, str]] = {}
    for k, v in (overrides or {}).items():
        if k not in defaults or not isinstance(v, dict):
            continue
        d = defaults[k]
        sub: dict[str, str] = {}
        for lang in ("uz", "ru", "en"):
            new = (v.get(lang) or "").strip()
            old = (d.get(lang) or "")
            if new and new != old:
                sub[lang] = new
        if sub:
            cleaned[k] = sub
    settings.landing_overrides = cleaned
    flag_modified(settings, 'landing_overrides')
    await db.commit()
    return cleaned


async def reset_overrides(db: AsyncSession) -> None:
    settings = await get_or_create(db)
    settings.landing_overrides = {}
    flag_modified(settings, 'landing_overrides')
    await db.commit()


# ===== Social links + tariffs (struktura'lar) =====


async def get_social_links(db: AsyncSession) -> list[dict[str, Any]]:
    """DB'da bo'sh bo'lsa default qaytaradi."""
    settings = await get_or_create(db)
    items = list(settings.landing_social_links or [])
    if not items:
        return get_default_social_links()
    return items


async def set_social_links(
    db: AsyncSession, items: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Aloqa havolalarini saqlash. Bo'sh ro'yxat = default'ga qaytarish."""
    settings = await get_or_create(db)
    cleaned: list[dict[str, Any]] = []
    for i, item in enumerate(items or []):
        if not isinstance(item, dict):
            continue
        url = (item.get("url") or "").strip()
        if not url:
            continue
        cleaned.append(
            {
                "platform": item.get("platform") or "custom",
                "label_uz": (item.get("label_uz") or "").strip(),
                "label_ru": (item.get("label_ru") or "").strip(),
                "label_en": (item.get("label_en") or "").strip(),
                "url": url,
                "is_active": bool(item.get("is_active", True)),
                "order_idx": int(item.get("order_idx", i)),
            }
        )
    cleaned.sort(key=lambda x: x["order_idx"])
    settings.landing_social_links = cleaned
    flag_modified(settings, 'landing_social_links')
    await db.commit()
    return cleaned


async def get_tariffs(db: AsyncSession) -> list[dict[str, Any]]:
    """DB'da bo'sh bo'lsa default qaytaradi."""
    settings = await get_or_create(db)
    items = list(settings.landing_tariffs or [])
    if not items:
        return get_default_tariffs()
    return items


async def set_tariffs(
    db: AsyncSession, items: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Tariflarni saqlash. Bo'sh ro'yxat = default'ga qaytarish."""
    settings = await get_or_create(db)
    cleaned: list[dict[str, Any]] = []
    for i, item in enumerate(items or []):
        if not isinstance(item, dict):
            continue
        tariff_id = (item.get("id") or "").strip()
        if not tariff_id:
            continue
        cleaned.append(
            {
                "id": tariff_id,
                "name_uz": (item.get("name_uz") or "").strip(),
                "name_ru": (item.get("name_ru") or "").strip(),
                "name_en": (item.get("name_en") or "").strip(),
                "description_uz": (item.get("description_uz") or "").strip(),
                "description_ru": (item.get("description_ru") or "").strip(),
                "description_en": (item.get("description_en") or "").strip(),
                "price_uz": (item.get("price_uz") or "").strip(),
                "price_ru": (item.get("price_ru") or "").strip(),
                "price_en": (item.get("price_en") or "").strip(),
                "period_uz": (item.get("period_uz") or "").strip(),
                "period_ru": (item.get("period_ru") or "").strip(),
                "period_en": (item.get("period_en") or "").strip(),
                "badge_uz": (item.get("badge_uz") or "").strip(),
                "badge_ru": (item.get("badge_ru") or "").strip(),
                "badge_en": (item.get("badge_en") or "").strip(),
                "features_uz": [
                    s.strip() for s in (item.get("features_uz") or []) if s and s.strip()
                ],
                "features_ru": [
                    s.strip() for s in (item.get("features_ru") or []) if s and s.strip()
                ],
                "features_en": [
                    s.strip() for s in (item.get("features_en") or []) if s and s.strip()
                ],
                "cta_text_uz": (item.get("cta_text_uz") or "Boshlash").strip(),
                "cta_text_ru": (item.get("cta_text_ru") or "Начать").strip(),
                "cta_text_en": (item.get("cta_text_en") or "Get Started").strip(),
                "cta_url": (item.get("cta_url") or "#contact").strip(),
                "is_highlighted": bool(item.get("is_highlighted", False)),
                "is_active": bool(item.get("is_active", True)),
                "order_idx": int(item.get("order_idx", i)),
            }
        )
    cleaned.sort(key=lambda x: x["order_idx"])
    settings.landing_tariffs = cleaned
    flag_modified(settings, 'landing_tariffs')
    await db.commit()
    return cleaned
