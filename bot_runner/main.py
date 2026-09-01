import asyncio
import logging
import signal

from sqlalchemy import select

from bot_runner.ipc import listen_commands
from bot_runner.runner import MultiBotRunner
from shared.config import settings
from shared.db import SessionLocal
from shared.enums import RestaurantStatus
from shared.models import Restaurant

logging.basicConfig(
    level=settings.log_level,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("bot_runner")

# Reconciliation interval — har 30 sek DB bilan synchronize
RECONCILE_INTERVAL_SEC = 30


async def fetch_active_restaurants() -> list[Restaurant]:
    async with SessionLocal() as db:
        result = await db.scalars(
            select(Restaurant).where(Restaurant.status == RestaurantStatus.ACTIVE)
        )
        return list(result.all())


async def bootstrap_active_bots(runner: MultiBotRunner) -> None:
    restaurants = await fetch_active_restaurants()
    logger.info("DB'dan %d ta active restoran topildi", len(restaurants))
    for resto in restaurants:
        await runner.add_bot(resto.bot_token, resto.id)
        if resto.waiter_bot_token:
            await runner.add_waiter_bot(resto.waiter_bot_token, resto.id)


async def reconcile_loop(runner: MultiBotRunner) -> None:
    """Har 30 sek DB'da yangi ACTIVE restoranlarni topib bot ishga tushiradi."""
    while True:
        try:
            await asyncio.sleep(RECONCILE_INTERVAL_SEC)
            restaurants = await fetch_active_restaurants()
            running_ids = set(runner.list_bots())
            running_waiter_ids = set(runner.list_waiter_bots())

            for resto in restaurants:
                if resto.id not in running_ids:
                    logger.info(
                        "Reconcile: yangi bot topildi restaurant=%s", resto.id
                    )
                    await runner.add_bot(resto.bot_token, resto.id)

                # Custom waiter bot
                if resto.waiter_bot_token:
                    if resto.id not in running_waiter_ids:
                        logger.info(
                            "Reconcile: yangi custom ofitsiant bot topildi restaurant=%s", resto.id
                        )
                        await runner.add_waiter_bot(resto.waiter_bot_token, resto.id)
                else:
                    if resto.id in running_waiter_ids:
                        logger.info(
                            "Reconcile: custom ofitsiant bot o'chirildi restaurant=%s", resto.id
                        )
                        await runner.remove_waiter_bot(resto.id)
        except asyncio.CancelledError:
            raise
        except Exception as e:
            logger.warning("Reconcile xatosi: %s", e)


async def main() -> None:
    logger.info("Bot runner ishga tushdi")
    runner = MultiBotRunner()

    await bootstrap_active_bots(runner)

    if settings.waiter_bot_token:
        logger.info("Ofitsiant boti ishga tushirilmoqda...")
        await runner.start_waiter_bot(settings.waiter_bot_token)
    else:
        logger.warning("WAITER_BOT_TOKEN topilmadi, ofitsiant boti ishga tushmadi")

    if settings.landing_bot_token:
        logger.info("Platform (landing) bot ishga tushirilmoqda...")
        await runner.start_platform_bot(settings.landing_bot_token)
    else:
        logger.warning("LANDING_BOT_TOKEN topilmadi, platform bot ishga tushmadi")

    stop_event = asyncio.Event()

    def _signal_handler() -> None:
        logger.info("To'xtatish signali qabul qilindi")
        stop_event.set()

    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, _signal_handler)
        except NotImplementedError:
            pass

    from bot_runner.scheduler import scheduler_loop

    ipc_task = asyncio.create_task(listen_commands(runner), name="ipc-listener")
    reconcile_task = asyncio.create_task(reconcile_loop(runner), name="reconcile")
    scheduler_task = asyncio.create_task(scheduler_loop(runner), name="scheduler")

    try:
        await stop_event.wait()
    finally:
        logger.info("To'xtatish jarayoni...")
        for task in (ipc_task, reconcile_task, scheduler_task):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        await runner.shutdown()
        logger.info("Bot runner to'xtadi")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Bot runner to'xtadi (KeyboardInterrupt)")
