"""WebSocket router — admin paneli uchun real-time event'lar.

Auth: ?token=JWT (har bir admin uchun)
Restaurant scope: token'dagi restaurant_id bo'yicha filter.
Bridge: Redis pubsub ws_events:{rid} -> WebSocket clients.
"""
import asyncio
import json
import logging
from collections import defaultdict
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy import select

from backend.services.auth_service import decode_token
from shared.db import SessionLocal
from shared.models import AdminUser
from shared.services.notification_service import ws_channel
from shared.services.redis_client import get_redis

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ws", tags=["ws"])


class ConnectionManager:
    """Restoran ID bo'yicha guruhlangan ulanishlarni boshqaradi."""

    def __init__(self) -> None:
        self._connections: dict[UUID, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, restaurant_id: UUID, ws: WebSocket) -> None:
        async with self._lock:
            self._connections[restaurant_id].add(ws)

    async def disconnect(self, restaurant_id: UUID, ws: WebSocket) -> None:
        async with self._lock:
            self._connections[restaurant_id].discard(ws)
            if not self._connections[restaurant_id]:
                del self._connections[restaurant_id]

    async def broadcast(self, restaurant_id: UUID, message: dict[str, Any]) -> None:
        async with self._lock:
            clients = list(self._connections.get(restaurant_id, ()))
        dead: list[WebSocket] = []
        for ws in clients:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                for ws in dead:
                    self._connections.get(restaurant_id, set()).discard(ws)

    def restaurants(self) -> list[UUID]:
        return list(self._connections.keys())


manager = ConnectionManager()
_subscriber_task: asyncio.Task | None = None
_super_subscriber_task: asyncio.Task | None = None


# Super admin uchun alohida kanal — restoran tegishliligi yo'q, faqat global event'lar
SUPER_WS_CHANNEL = "super_ws_events"
_super_clients: set[WebSocket] = set()
_super_lock = asyncio.Lock()


async def _redis_subscriber() -> None:
    """Redis ws_events:* kanallarini tinglaydi va frontend'ga uzatadi."""
    r = get_redis()
    pubsub = r.pubsub()
    await pubsub.psubscribe(f"{ws_channel('*')}")
    logger.info("WS Redis subscriber started")
    try:
        async for msg in pubsub.listen():
            if msg.get("type") != "pmessage":
                continue
            channel = msg.get("channel", "")
            data = msg.get("data", "")
            try:
                _, rid_str = channel.rsplit(":", 1)
                restaurant_id = UUID(rid_str)
                event = json.loads(data)
            except (ValueError, json.JSONDecodeError):
                logger.warning("Invalid ws event channel=%s data=%s", channel, data)
                continue
            await manager.broadcast(restaurant_id, event)
    except asyncio.CancelledError:
        logger.info("WS Redis subscriber cancelled")
        raise


async def _super_redis_subscriber() -> None:
    """Super admin event'lari uchun alohida subscriber."""
    r = get_redis()
    pubsub = r.pubsub()
    await pubsub.subscribe(SUPER_WS_CHANNEL)
    logger.info("Super WS Redis subscriber started")
    try:
        async for msg in pubsub.listen():
            if msg.get("type") != "message":
                continue
            data = msg.get("data", "")
            try:
                event = json.loads(data)
            except json.JSONDecodeError:
                continue
            async with _super_lock:
                clients = list(_super_clients)
            dead: list[WebSocket] = []
            for ws in clients:
                try:
                    await ws.send_json(event)
                except Exception:
                    dead.append(ws)
            if dead:
                async with _super_lock:
                    for ws in dead:
                        _super_clients.discard(ws)
    except asyncio.CancelledError:
        logger.info("Super WS subscriber cancelled")
        raise
    finally:
        try:
            await pubsub.aclose()
        except Exception:
            pass


async def publish_super_event(event_type: str, payload: dict[str, Any]) -> None:
    """Super admin'ga global WS event yuborish."""
    r = get_redis()
    await r.publish(
        SUPER_WS_CHANNEL,
        json.dumps({"type": event_type, "payload": payload}, default=str),
    )


async def start_ws_subscriber() -> None:
    global _subscriber_task, _super_subscriber_task
    if _subscriber_task is None or _subscriber_task.done():
        _subscriber_task = asyncio.create_task(_redis_subscriber())
    if _super_subscriber_task is None or _super_subscriber_task.done():
        _super_subscriber_task = asyncio.create_task(_super_redis_subscriber())


async def stop_ws_subscriber() -> None:
    global _subscriber_task, _super_subscriber_task
    for task_ref in (_subscriber_task, _super_subscriber_task):
        if task_ref and not task_ref.done():
            task_ref.cancel()
            try:
                await task_ref
            except asyncio.CancelledError:
                pass
    _subscriber_task = None
    _super_subscriber_task = None


@router.websocket("/admin")
async def admin_websocket(websocket: WebSocket, token: str = Query(...)) -> None:
    try:
        payload = decode_token(token)
    except ValueError:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="invalid token")
        return

    admin_id = UUID(payload["sub"])
    async with SessionLocal() as db:
        admin = await db.scalar(select(AdminUser).where(AdminUser.id == admin_id))
        if not admin or not admin.is_active or admin.restaurant_id is None:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="forbidden")
            return
        restaurant_id = admin.restaurant_id

    await websocket.accept()
    await manager.connect(restaurant_id, websocket)
    await websocket.send_json({"type": "hello", "payload": {"restaurant_id": str(restaurant_id)}})

    try:
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.warning("WS error: %s", e)
    finally:
        await manager.disconnect(restaurant_id, websocket)


@router.websocket("/super")
async def super_admin_websocket(
    websocket: WebSocket, token: str = Query(...)
) -> None:
    """Super admin uchun global WS — Lead, audit va boshqa platforma event'lari."""
    try:
        payload = decode_token(token)
    except ValueError:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="invalid token")
        return

    admin_id = UUID(payload["sub"])
    async with SessionLocal() as db:
        admin = await db.scalar(select(AdminUser).where(AdminUser.id == admin_id))
        if not admin or not admin.is_active:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="forbidden")
            return
        if admin.role.value != "super_admin":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="forbidden")
            return

    await websocket.accept()
    async with _super_lock:
        _super_clients.add(websocket)
    await websocket.send_json({"type": "hello", "payload": {"super_admin": True}})

    try:
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.warning("Super WS error: %s", e)
    finally:
        async with _super_lock:
            _super_clients.discard(websocket)
