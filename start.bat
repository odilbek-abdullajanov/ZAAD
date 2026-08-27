@echo off
setlocal
cd /d "%~dp0"

echo =======================================================
echo   ONLINE DASTURXON — Tizim Ishga Tushirilmoqda...
echo =======================================================
echo.

REM 0) Aniqlaymiz: Wi-Fi / Local Tarmoq IP manzili (Telefon uchun)
powershell -NoProfile -Command "(Get-NetIPAddress -InterfaceAlias '*Wi-Fi*' -AddressFamily IPv4).IPAddress | Out-File -Encoding ascii ([System.IO.Path]::GetTempPath() + 'dasturxon_ip.txt')"
set "WIFI_IP="
if exist "%TEMP%\dasturxon_ip.txt" (
    set /p WIFI_IP=<"%TEMP%\dasturxon_ip.txt"
    del "%TEMP%\dasturxon_ip.txt" >nul 2>&1
)
if "%WIFI_IP%"=="" set "WIFI_IP=localhost"

REM 1) Docker (postgres, redis, backend, bot_runner)
echo [1/6] Docker konteynerlar (PostgreSQL, Redis, Backend, Bot)...
docker compose up -d
if errorlevel 1 (
  echo.
  echo XATO: Docker ishga tushmadi. Docker Desktop ochiq ekanini tekshiring.
  pause
  exit /b 1
)
echo.

REM 2) Frontend dev serverlar (barchasi --host bilan tarmoqqa ochiladi)
echo [2/6] Admin panel ishga tushirilmoqda (Port: 5173)...
start "Admin Panel :5173" cmd /k "cd /d %~dp0frontend\admin && npm run dev -- --host 0.0.0.0"

echo [3/6] Mijoz Menyu sahifasi ishga tushirilmoqda (Port: 5174)...
start "Mijoz Menyu :5174" cmd /k "cd /d %~dp0frontend\customer && npm run dev -- --host 0.0.0.0"

echo [4/6] Landing sahifasi ishga tushirilmoqda (Port: 5175)...
start "Landing :5175" cmd /k "cd /d %~dp0frontend\landing && npm run dev -- --host 0.0.0.0"

echo [5/6] Super Admin paneli ishga tushirilmoqda (Port: 5180)...
start "Super Admin :5180" cmd /k "cd /d %~dp0frontend\super_admin && npm run dev -- --host 0.0.0.0"

REM 3) Brauzerda ochish
echo [6/6] Kompyuter brauzerida ochilmoqda...
timeout /t 6 /nobreak >nul
start "" "http://localhost:5173"
start "" "http://localhost:5175"
start "" "http://localhost:5180"

echo.
echo =======================================================
echo   🎉 TIZIM TAYYOR! QUYIDAGI HAVOLALAR ORQALI KIRING:
echo =======================================================
echo.
echo   💻 KOMPYUTER UCHUN (Local):
echo   -----------------------------------------------------
echo   - Admin Panel        : http://localhost:5173
echo   - Mijoz Menyusi      : http://localhost:5174
echo   - Landing Asosiy Sayt: http://localhost:5175
echo   - Super Admin        : http://localhost:5180
echo   - Backend API Docs   : http://localhost:8000/docs
echo.
echo   📱 TELEFONINGIZ UCHUN (Bir xil Wi-Fi tarmog'ida):
echo   -----------------------------------------------------
echo   - 🍽️  Mijoz Menyusi      : http://%WIFI_IP%:5174
echo   - 🧑‍🍳 Ofitsiant Terminali: http://%WIFI_IP%:5173/standalone/waiter
echo   - 🍳 Oshxona Ekrani (KDS): http://%WIFI_IP%:5173/standalone/kitchen
echo   - ⚙️  Admin Paneli       : http://%WIFI_IP%:5173
echo   - 🌐 Landing Sayti       : http://%WIFI_IP%:5175
echo.
echo   To'xtatish uchun: stop.bat ni ishga tushuring.
echo =======================================================
echo.
pause
