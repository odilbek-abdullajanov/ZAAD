@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   QR Menyu — to'xtatilmoqda
echo ============================================
echo.

REM Docker konteynerlarni to'xtatish
echo [1/2] Docker konteynerlarini to'xtatish...
docker compose stop
echo.

REM Frontend dev oynalarini yopish (sarlavha bo'yicha)
echo [2/2] Frontend konsol oynalarini yopish...
taskkill /FI "WINDOWTITLE eq Admin :5173*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Customer :5174*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Landing :5175*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Super Admin :5180*" /T /F >nul 2>&1
echo.

echo ============================================
echo   TO'XTATILDI
echo ============================================
echo.
pause
