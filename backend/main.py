import mimetypes
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Linux/Alpine konteynerda rasm MIME type'lar ro'yxatga olinmagan.
# Bu bo'lmasa StaticFiles `.webp`/`.jpg` uchun `text/plain` qaytaradi va
# brauzer rasmni ko'rsata olmaydi. Mount'dan oldin ro'yxatga qo'shamiz.
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/jpeg", ".jpg")
mimetypes.add_type("image/jpeg", ".jpeg")
mimetypes.add_type("image/png", ".png")
mimetypes.add_type("image/gif", ".gif")
mimetypes.add_type("image/svg+xml", ".svg")

from backend.routers import (
    auth,
    customer,
    inventory,
    integrations,
    landing,
    onboarding,
    payments,
    pos,
    restaurant_admin,
    super_admin,
    ws,
)
from backend.services.scheduler import start_scheduler, stop_scheduler
from backend.services.upload_service import UPLOAD_DIR, ensure_upload_dir
from shared.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_upload_dir()
    try:
        await ws.start_ws_subscriber()
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"WS subscriber note: {e}")

    try:
        start_scheduler()
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Scheduler note: {e}")

    try:
        from backend.db_upgrade import auto_upgrade_db_schema
        await auto_upgrade_db_schema()
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Auto-upgrade DB note: {e}")

    try:
        from backend.seed import seed
        await seed()
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Auto-seed note: {e}")

    try:
        yield
    finally:
        try:
            await stop_scheduler()
        except Exception:
            pass
        try:
            await ws.stop_ws_subscriber()
        except Exception:
            pass


app = FastAPI(
    title="ZAAD API",
    description="ZAAD Multi-tenant Restaurant Management Platform",
    version="0.1.0",
    lifespan=lifespan,
)

cors_regex = (
    r"^https?://([a-zA-Z0-9-]+\.)?zaad\.uz(:\d+)?$"
    if settings.environment == "production"
    else r"^https?://(localhost|127\.0\.0\.1|([a-zA-Z0-9-]+\.)?zaad\.uz|.*\.sslip\.io|.*\.nip\.io)(:\d+)?$"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://localhost:5176",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
        "http://127.0.0.1:5176",
        "https://zaad.uz",
        "https://admin.zaad.uz",
        "https://super.zaad.uz",
        "https://api.zaad.uz",
        "https://menu.zaad.uz",
    ],
    allow_origin_regex=cors_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from fastapi import Request


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

app.include_router(auth.router)
app.include_router(super_admin.router)
app.include_router(restaurant_admin.router)
app.include_router(onboarding.router)
app.include_router(integrations.router)
app.include_router(inventory.router)
app.include_router(pos.router)
app.include_router(customer.router)
app.include_router(landing.router)
app.include_router(payments.router)
app.include_router(ws.router)

# Yuklangan rasmlar uchun static fayllar
ensure_upload_dir()
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "environment": settings.environment,
        "service": "backend",
    }


@app.get("/")
async def root():
    return {
        "name": "ZAAD API",
        "version": "0.1.0",
        "docs": "/docs",
    }
