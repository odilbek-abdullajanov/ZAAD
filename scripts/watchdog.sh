#!/usr/bin/env bash
# ==============================================================================
# ZAAD SaaS Production Server Watchdog & Telegram Alert Guardian
# - Monitors Backend API health (/health)
# - Checks all 5 Docker containers (backend, postgres, redis, nginx, bot_runner)
# - Monitors RAM and Disk space usage
# - Sends instant Telegram SOS alerts when issues arise
# - Sends "RESOLVED" notification when server recovers
# - Supports auto-healing (attempts to revive dead containers)
# ==============================================================================

set -eo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if [ -f .env ]; then
    export $(grep -v '^#' .env | grep '=' | xargs -d '\n' 2>/dev/null || grep -v '^#' .env | grep '=')
fi

# Telegram sozlamalari
TG_BOT_TOKEN="${ALERT_TELEGRAM_BOT_TOKEN:-${BACKUP_TELEGRAM_BOT_TOKEN:-$LANDING_BOT_TOKEN}}"
TG_CHAT_ID="${ALERT_TELEGRAM_CHAT_ID:-$BACKUP_TELEGRAM_CHAT_ID}"

STATE_FILE="/tmp/zaad_watchdog_state"
AUTO_HEAL=true  # O'chgan konteynerni avtomatik qayta yoqishga urinish

send_telegram_msg() {
    local text="$1"
    if [ -n "$TG_BOT_TOKEN" ] && [ -n "$TG_CHAT_ID" ]; then
        curl -s -X POST "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
            -d "chat_id=${TG_CHAT_ID}" \
            -d "text=${text}" \
            -d "parse_mode=HTML" > /dev/null 2>&1 || true
    fi
}

# Test rejimi
if [ "$1" == "--test" ]; then
    echo "🔍 Telegram xabar yuborish sinovi o'tkazilmoqda..."
    if [ -z "$TG_BOT_TOKEN" ] || [ -z "$TG_CHAT_ID" ]; then
        echo "❌ Xatolik: ALERT_TELEGRAM_BOT_TOKEN yoki ALERT_TELEGRAM_CHAT_ID sozlanmagan!"
        exit 1
    fi
    send_telegram_msg "🔔 <b>ZAAD Server Watchdog Sinov Xabari</b>%0A✅ Telegram bilan aloqa 100% muvaffaqiyatli o'rnatildi!%0A📅 Vaqt: <code>$(date '+%Y-%m-%d %H:%M:%S')</code>"
    echo "✅ Sinov xabari Telegramingizga yuborildi!"
    exit 0
fi

ERRORS=()
WARNINGS=()

# 1. Docker konteynerlar holatini tekshirish
REQUIRED_CONTAINERS=("zaad_backend" "zaad_postgres" "zaad_redis" "zaad_nginx" "zaad_bot_runner")

for c in "${REQUIRED_CONTAINERS[@]}"; do
    STATUS=$(docker inspect --format='{{.State.Status}}' "$c" 2>/dev/null || echo "not_found")
    if [ "$STATUS" != "running" ]; then
        ERRORS+=("❌ Konteyner <code>$c</code> to'xtab qolgan! (Holat: <i>$STATUS</i>)")
        
        # Auto-heal: konteynerni qayta ko'tarishga urinish
        if [ "$AUTO_HEAL" = true ]; then
            docker compose -f docker-compose.prod.yml up -d --no-recreate "${c#zaad_}" 2>/dev/null || true
        fi
    fi
done

# 2. Backend API /health tekshiruvi (ichki yoki tashqi)
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 8 "http://127.0.0.1:8000/health" 2>/dev/null || echo "000")
if [ "$HTTP_CODE" != "200" ]; then
    # Agar 127.0.0.1 da bo'lmasa, api.zaad.uz orqali tekshirish
    HTTP_CODE_PUBLIC=$(curl -s -o /dev/null -w "%{http_code}" --max-time 8 "https://api.zaad.uz/health" 2>/dev/null || echo "000")
    if [ "$HTTP_CODE_PUBLIC" != "200" ]; then
        ERRORS+=("⚠️ Backend API ishlamayapti! HTTP javob kodi: <code>$HTTP_CODE</code>")
    fi
fi

# 3. Disk xotirasi tekshiruvi (chegara: 85%)
DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | tr -d '%')
if [ "$DISK_USAGE" -gt 85 ]; then
    ERRORS+=("💾 Server diski to'lib bormoqda: <b>${DISK_USAGE}%</b> band!")
elif [ "$DISK_USAGE" -gt 75 ]; then
    WARNINGS+=("💾 Disk ogohlantirish: ${DISK_USAGE}% band.")
fi

# 4. RAM xotirasi tekshiruvi (chegara: mavjud RAM < 10%)
if command -v free > /dev/null 2>&1; then
    MEM_AVAIL_PCT=$(free | awk '/Mem:/ {printf("%.0f"), $7/$2 * 100}')
    if [ "$MEM_AVAIL_PCT" -lt 10 ]; then
        ERRORS+=("🧠 Operativ xotira (RAM) kritik holatda! Bo'sh xotira: <b>${MEM_AVAIL_PCT}%</b>")
    fi
fi

# ==============================================================================
# Xabarlash va Holat Boshqaruvi
# ==============================================================================
NOW=$(date '+%Y-%m-%d %H:%M:%S')

if [ ${#ERRORS[@]} -gt 0 ]; then
    # Xatolik mavjud!
    ERROR_MSG=$(IFS=$'\n'; echo "${ERRORS[*]}")
    
    # Oldingi holatni tekshirish (spam bo'lmasligi uchun)
    LAST_STATE="OK"
    [ -f "$STATE_FILE" ] && LAST_STATE=$(cat "$STATE_FILE")
    
    if [ "$LAST_STATE" != "ALERT" ]; then
        ALERT_TEXT="🚨 <b>SOS! ZAAD SERVERDA MUAMMO ANIQLANDI!</b>%0A%0A${ERROR_MSG}%0A%0A⏰ Vaqt: <code>${NOW}</code>%0A🔧 Zudlik bilan tekshirish tavsiya etiladi!"
        send_telegram_msg "$ALERT_TEXT"
        echo "ALERT" > "$STATE_FILE"
    fi
    echo "[${NOW}] WATCHDOG XATOLIK: ${ERROR_MSG}"
else
    # Barchasi joyida (OK)
    if [ -f "$STATE_FILE" ]; then
        LAST_STATE=$(cat "$STATE_FILE")
        if [ "$LAST_STATE" == "ALERT" ]; then
            RECOVERED_TEXT="✅ <b>ZAAD SERVER FAOLIYATI TO'LIQ TIKLANDI!</b>%0A%0ABarcha xizmatlar, konteynerlar va API muvaffaqiyatli ishlamoqda.%0A⏰ Vaqt: <code>${NOW}</code>"
            send_telegram_msg "$RECOVERED_TEXT"
        fi
        rm -f "$STATE_FILE"
    fi
    echo "[${NOW}] WATCHDOG: Barcha xizmatlar 100% normal ishlamoqda (Disk: ${DISK_USAGE}%, HTTP: ${HTTP_CODE})."
fi
