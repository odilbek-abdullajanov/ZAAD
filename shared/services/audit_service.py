"""Audit log — kim qaysi resurs ustida nima qildi."""
import logging
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from shared.models import AdminUser, AuditLog

logger = logging.getLogger(__name__)


async def log_action(
    db: AsyncSession,
    *,
    actor: AdminUser | None,
    action: str,
    resource_type: str,
    resource_id: str | UUID | None = None,
    details: dict[str, Any] | None = None,
    ip_address: str | None = None,
    summary: str | None = None,
) -> AuditLog:
    """Audit log yozish.

    Misol:
        await log_action(
            db,
            actor=current_admin,
            action="create",
            resource_type="restaurant",
            resource_id=str(restaurant.id),
            summary=f"Yangi restoran: {restaurant.name}",
        )
    """
    entry = AuditLog(
        actor_id=actor.id if actor else None,
        actor_username=actor.username if actor else None,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else None,
        details=details,
        ip_address=ip_address,
        summary=summary,
    )
    db.add(entry)
    try:
        await db.flush()
    except Exception as e:
        logger.warning("audit log saqlashda xato: %s", e)
    return entry
