"""Lokal rasm yuklash xizmati.

Rasmlar /app/uploads/ ga UUID nomi bilan saqlanadi.
FastAPI StaticFiles orqali /uploads/ URL'da xizmat qiladi.
"""
import logging
import os
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

logger = logging.getLogger(__name__)

# Container ichida /app/uploads/ (volume orqali host'ga mount qilinishi mumkin)
UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", "/app/uploads"))
UPLOAD_URL_PREFIX = "/uploads"

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_BYTES = 5 * 1024 * 1024  # 5 MB


def ensure_upload_dir() -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


async def save_image(upload: UploadFile) -> str:
    """Yuklangan rasmni saqlaydi va public URL qaytaradi.

    Returns: "/uploads/<uuid>.<ext>"
    """
    ensure_upload_dir()

    content_type = (upload.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Faqat rasm fayllari qabul qilinadi (jpeg, png, webp, gif). Olingan: {content_type}",
        )

    # Faylni o'qib hajmini tekshirish
    data = await upload.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"Rasm hajmi {MAX_BYTES // (1024 * 1024)} MB dan kichik bo'lishi kerak",
        )
    if len(data) == 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Bo'sh fayl")

    ext = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
    }[content_type]

    file_name = f"{uuid4().hex}{ext}"
    file_path = UPLOAD_DIR / file_name

    try:
        file_path.write_bytes(data)
    except OSError as e:
        logger.exception("Rasmni saqlashda xato")
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Rasmni saqlab bo'lmadi: {e}",
        )

    return f"{UPLOAD_URL_PREFIX}/{file_name}"


def delete_image(url: str) -> None:
    """URL bo'yicha rasmni o'chiradi (agar lokal bo'lsa)."""
    if not url or not url.startswith(UPLOAD_URL_PREFIX + "/"):
        return
    name = url[len(UPLOAD_URL_PREFIX) + 1 :]
    try:
        resolved_path = (UPLOAD_DIR / name).resolve()
        # Xavfsizlik: path traversal (masalan /uploads/../../etc/passwd) oldini olish
        if resolved_path.parent != UPLOAD_DIR.resolve():
            logger.warning("Xavfli rasm o'chirish urinishi bloklandi: %s", url)
            return
        resolved_path.unlink(missing_ok=True)
    except (OSError, ValueError):
        pass
