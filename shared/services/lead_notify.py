"""Yangi Lead kelganda super admin'ga Telegram xabar yuborish.

PlatformSetting'da saqlangan `lead_bot_token` va `lead_notify_chat_ids` ishlatiladi.
Agar sozlanmagan bo'lsa, jim o'tib ketadi.
"""
import logging

import httpx

from shared.models import Lead
from shared.services.settings_service import get_or_create
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

TELEGRAM_API = "https://api.telegram.org"


def _format_lead(lead: Lead) -> str:
    source_label = {
        "landing_form": "🌐 Sayt formasi",
        "telegram_bot": "💬 Telegram bot",
        "other": "❓ Boshqa",
    }.get(lead.source, lead.source)

    parts = [
        f"📩 <b>Yangi murojaat</b>",
        "",
        f"👤 <b>Ism:</b> {lead.name}",
        f"📞 <b>Telefon:</b> <code>{lead.phone}</code>",
    ]
    if lead.restaurant_name:
        parts.append(f"🍽 <b>Restoran:</b> {lead.restaurant_name}")
    if lead.message:
        parts.append(f"💬 <b>Xabar:</b> {lead.message}")
    parts.append("")
    parts.append(f"<i>{source_label}</i>")
    return "\n".join(parts)


async def notify_super_admin_lead(db: AsyncSession, lead: Lead) -> None:
    """PlatformSetting'dagi bot orqali Telegram'ga xabar yuboradi."""
    try:
        setting = await get_or_create(db)
        await db.commit()
    except Exception as e:
        logger.warning("PlatformSetting o'qib bo'lmadi: %s", e)
        return

    if not setting.lead_bot_token or not setting.lead_notify_chat_ids:
        logger.info("Lead notify token/chat_id sozlanmagan — Telegram xabar yuborilmadi")
        return

    text = _format_lead(lead)
    url = f"{TELEGRAM_API}/bot{setting.lead_bot_token}/sendMessage"

    async with httpx.AsyncClient(timeout=10.0) as client:
        for chat_id in setting.lead_notify_chat_ids:
            try:
                resp = await client.post(
                    url,
                    json={
                        "chat_id": chat_id,
                        "text": text,
                        "parse_mode": "HTML",
                    },
                )
                if resp.status_code != 200:
                    logger.warning(
                        "Lead notify: Telegram xato (chat=%s, status=%s, body=%s)",
                        chat_id,
                        resp.status_code,
                        resp.text[:200],
                    )
            except Exception as e:
                logger.warning("Lead notify Telegram xato (chat=%s): %s", chat_id, e)
