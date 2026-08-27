@echo off
setlocal
cd /d "%~dp0"

echo Alembic migratsiyani ishga tushirish (DB head ga olib chiqish)...
docker compose exec backend alembic upgrade head
echo.
pause
