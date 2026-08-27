@echo off
setlocal
cd /d "%~dp0"

echo Backend + bot loglarini ko'rsatish (Ctrl+C — chiqish)
echo ============================================
docker compose logs -f backend bot_runner
