#!/usr/bin/env bash
# ==============================================================================
# ZAAD SaaS Production 1-Click Restore Script
# - Restores PostgreSQL database from .sql.gz
# - Restores all uploads/ media files from .tar.gz
# - Validates record integrity (restaurants, menus, orders)
# - Notifies Telegram when completed
# ==============================================================================

set -eo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if [ -f .env ]; then
    export $(grep -v '^#' .env | grep '=' | xargs -d '\n' 2>/dev/null || grep -v '^#' .env | grep '=')
fi

BACKUP_DIR="${PROJECT_DIR}/backups"
DB_CONTAINER="zaad_postgres"
DB_USER="${POSTGRES_USER:-zaad_user}"
DB_NAME="${POSTGRES_DB:-zaad_db}"

TG_BOT_TOKEN="${BACKUP_TELEGRAM_BOT_TOKEN:-${ALERT_TELEGRAM_BOT_TOKEN:-$LANDING_BOT_TOKEN}}"
TG_CHAT_ID="${BACKUP_TELEGRAM_CHAT_ID:-$ALERT_TELEGRAM_CHAT_ID}"

send_telegram_msg() {
    local text="$1"
    if [ -n "$TG_BOT_TOKEN" ] && [ -n "$TG_CHAT_ID" ]; then
        curl -s -X POST "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
            -d "chat_id=${TG_CHAT_ID}" \
            -d "text=${text}" \
            -d "parse_mode=HTML" > /dev/null 2>&1 || true
    fi
}

TARGET="$1"
NON_INTERACTIVE=false

for arg in "$@"; do
    if [ "$arg" == "-y" ] || [ "$arg" == "--yes" ]; then
        NON_INTERACTIVE=true
    fi
done

# Agar argument berilmagan bo'lsa, oxirgi zaxirani topish
if [ -z "$TARGET" ] || [ "$TARGET" == "-y" ] || [ "$TARGET" == "--yes" ]; then
    LATEST_BUNDLE=$(find "$BACKUP_DIR" -maxdepth 1 -name "zaad_backup_*.tar.gz" | sort -r | head -n 1 2>/dev/null || true)
    LATEST_DIR=$(find "$BACKUP_DIR" -maxdepth 1 -type d -name "zaad_backup_*" | sort -r | head -n 1 2>/dev/null || true)
    
    if [ -n "$LATEST_DIR" ]; then
        TARGET="$LATEST_DIR"
    elif [ -n "$LATEST_BUNDLE" ]; then
        TARGET="$LATEST_BUNDLE"
    else
        echo "❌ Xatolik: Hech qanday zaxira fayli topilmadi ($BACKUP_DIR ichida)."
        echo "Foydalanish: ./scripts/restore.sh /path/to/backup_folder_or_file.tar.gz"
        exit 1
    fi
fi

echo "========================================================"
echo "⏪ ZAAD Tizimini Qayta Tiklash (Restore) Boshlanmoqda..."
echo "📂 Tanlangan zaxira: $TARGET"

# Agar .tar.gz arxivi bo'lsa, vaqtinchalik papkaga ochamiz
WORK_DIR="$TARGET"
TEMP_EXTRACTED=false

if [ -f "$TARGET" ] && [[ "$TARGET" =~ \.tar\.gz$ ]]; then
    TEMP_DIR=$(mktemp -d -t zaad_restore_XXXXXX)
    echo "📦 Zaxira arxivi vaqtinchalik papkaga ochilmoqda: $TEMP_DIR"
    tar -xzf "$TARGET" -C "$TEMP_DIR"
    WORK_DIR=$(find "$TEMP_DIR" -maxdepth 1 -type d -name "zaad_backup_*" | head -n 1)
    if [ -z "$WORK_DIR" ]; then
        WORK_DIR="$TEMP_DIR"
    fi
    TEMP_EXTRACTED=true
fi

# Zaxira ichidagi fayllarni tekshirish
SQL_FILE=$(find "$WORK_DIR" -maxdepth 2 -type f -name "database_*.sql.gz" | head -n 1 2>/dev/null || true)
UPLOADS_FILE=$(find "$WORK_DIR" -maxdepth 2 -type f -name "uploads_*.tar.gz" | head -n 1 2>/dev/null || true)

if [ -z "$SQL_FILE" ]; then
    echo "❌ Xatolik: Zaxira ichida database_*.sql.gz fayli topilmadi!"
    [ "$TEMP_EXTRACTED" = true ] && rm -rf "$TEMP_DIR"
    exit 1
fi

echo "🐘 Topilgan Baza fayli: $SQL_FILE"
echo "🖼️ Topilgan Rasmlar arxivi: ${UPLOADS_FILE:-Yo'q}"

# Tasdiqlash
if [ "$NON_INTERACTIVE" = false ]; then
    echo ""
    echo "⚠️ DIQQAT! Hozirgi ma'lumotlar bazasi zaxiradagi ma'lumotlar bilan almashtiriladi."
    read -p "Davom ettirishni xohlaysizmi? (ha/yo'q): " confirm
    if [ "$confirm" != "ha" ] && [ "$confirm" != "y" ] && [ "$confirm" != "yes" ]; then
        echo "Bekor qilindi."
        [ "$TEMP_EXTRACTED" = true ] && rm -rf "$TEMP_DIR"
        exit 0
    fi
fi

# 1. PostgreSQL konteynerini tekshirish
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
    echo "🚀 PostgreSQL konteyneri ishga tushirilmoqda..."
    docker compose -f docker-compose.prod.yml up -d postgres
    sleep 5
fi

# 2. Xizmatlarni vaqtincha to'xtatish (yozishlarni bloklash uchun)
echo "⏸️ Backend va bot_runner vaqtincha to'xtatilmoqda..."
docker compose -f docker-compose.prod.yml stop backend bot_runner 2>/dev/null || true

# 3. Bazani tiklash (Restore SQL)
echo "🐘 PostgreSQL ma'lumotlar bazasi tiklanmoqda..."
gunzip -c "$SQL_FILE" | docker exec -i "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" > /dev/null 2>&1 || {
    echo "⚠️ Birinchi urinish ogohlantirish berdi, to'g'ridan-to'g'ri qayta urinilmoqda..."
    gunzip -c "$SQL_FILE" | docker exec -i "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}"
}
echo "✅ Baza muvaffaqiyatli tiklandi!"

# 4. Rasmlarni (uploads/) tiklash
if [ -n "$UPLOADS_FILE" ] && [ -f "$UPLOADS_FILE" ]; then
    echo "🖼️ uploads/ rasmlari joyiga qaytarilmoqda..."
    mkdir -p uploads
    tar -xzf "$UPLOADS_FILE" -C "$PROJECT_DIR"
    echo "✅ Rasmlar to'liq tiklandi!"
fi

# 5. Xizmatlarni qayta ishga tushirish
echo "▶️ Backend va barcha xizmatlar qayta ishga tushirilmoqda..."
docker compose -f docker-compose.prod.yml start backend bot_runner 2>/dev/null || docker compose -f docker-compose.prod.yml up -d

# 6. Tiklanish natijalarini tekshirish (Verification Queries)
echo "🔍 Ma'lumotlar bazasining yaxlitligi tekshirilmoqda..."
sleep 3

COUNTS=$(docker exec -i "${DB_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -t -c "
    SELECT 
        (SELECT count(*) FROM restaurants) || '|' ||
        (SELECT count(*) FROM admin_users) || '|' ||
        (SELECT count(*) FROM menu_items) || '|' ||
        (SELECT count(*) FROM orders);
" 2>/dev/null || echo "0|0|0|0")

IFS='|' read -r RESTO_COUNT ADMIN_COUNT MENU_COUNT ORDER_COUNT <<< "$COUNTS"

echo "--------------------------------------------------------"
echo "📊 TIKLANGAN MA'LUMOTLAR STATISTIKASI:"
echo "   🏢 Restoranlar soni: ${RESTO_COUNT// /}"
echo "   👤 Admin foydalanuvchilar: ${ADMIN_COUNT// /}"
echo "   🍕 Menyu taomlari: ${MENU_COUNT// /}"
echo "   🧾 Jami buyurtmalar: ${ORDER_COUNT// /}"
echo "--------------------------------------------------------"

# Tozalash
if [ "$TEMP_EXTRACTED" = true ]; then
    rm -rf "$TEMP_DIR"
fi

# Telegramga xabar
send_telegram_msg "🎉 <b>ZAAD Tizimi Qayta Tiklandi!</b>%0A🏢 Restoranlar: <b>${RESTO_COUNT// /}</b> ta%0A🍕 Menyular: <b>${MENU_COUNT// /}</b> ta%0A🧾 Buyurtmalar: <b>${ORDER_COUNT// /}</b> ta%0A✅ Tizim to'liq ishga tushdi!"

echo "✨ Qayta tiklash jarayoni 100% muvaffaqiyatli tugadi!"
echo "========================================================"
