#!/usr/bin/env bash
# ==============================================================================
# ZAAD SaaS Production Automated Backup Script
# - Dumps PostgreSQL database (pg_dump + gzip)
# - Archives all media files (uploads/ directory + gzip)
# - Sends backup & summary to private Telegram channel / chat
# - Cleans up old backups (7-day retention policy)
# ==============================================================================

set -eo pipefail

# Loyiha ildiz jildiga o'tish
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

# .env faylini yuklash (agar mavjud bo'lsa)
if [ -f .env ]; then
    export $(grep -v '^#' .env | grep '=' | xargs -d '\n' 2>/dev/null || grep -v '^#' .env | grep '=')
fi

# Sozlamalar
BACKUP_DIR="${PROJECT_DIR}/backups"
TIMESTAMP="$(date +'%Y-%m-%d_%H-%M-%S')"
BACKUP_NAME="zaad_backup_${TIMESTAMP}"
CURRENT_BACKUP_DIR="${BACKUP_DIR}/${BACKUP_NAME}"
DB_CONTAINER="zaad_postgres"
DB_USER="${POSTGRES_USER:-zaad_user}"
DB_NAME="${POSTGRES_DB:-zaad_db}"
RETENTION_DAYS=7

# Telegram sozlamalari (.env dan olinadi)
TG_BOT_TOKEN="${BACKUP_TELEGRAM_BOT_TOKEN:-${ALERT_TELEGRAM_BOT_TOKEN:-$LANDING_BOT_TOKEN}}"
TG_CHAT_ID="${BACKUP_TELEGRAM_CHAT_ID:-$ALERT_TELEGRAM_CHAT_ID}"

mkdir -p "$CURRENT_BACKUP_DIR"
echo "========================================================"
echo "📦 [$(date '+%Y-%m-%d %H:%M:%S')] ZAAD Zaxiralash (Backup) Boshlandi..."
echo "📂 Papka: $CURRENT_BACKUP_DIR"

send_telegram_msg() {
    local text="$1"
    if [ -n "$TG_BOT_TOKEN" ] && [ -n "$TG_CHAT_ID" ]; then
        curl -s -X POST "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage" \
            -d "chat_id=${TG_CHAT_ID}" \
            -d "text=${text}" \
            -d "parse_mode=HTML" > /dev/null 2>&1 || true
    fi
}

send_telegram_file() {
    local file_path="$1"
    local caption="$2"
    if [ -n "$TG_BOT_TOKEN" ] && [ -n "$TG_CHAT_ID" ] && [ -f "$file_path" ]; then
        local file_size_mb
        file_size_mb=$(du -m "$file_path" | cut -f1)
        # Telegram bot API orqali maksimal 50 MB fayl yuborish mumkin
        if [ "$file_size_mb" -lt 49 ]; then
            curl -s -X POST "https://api.telegram.org/bot${TG_BOT_TOKEN}/sendDocument" \
                -F "chat_id=${TG_CHAT_ID}" \
                -F "document=@${file_path}" \
                -F "caption=${caption}" \
                -F "parse_mode=HTML" > /dev/null 2>&1 || true
        else
            send_telegram_msg "⚠️ <b>Zaxira fayli Telegram chegarasidan katta (>${file_size_mb}MB):</b> $(basename "$file_path"). Serverda saqlandi: <code>$file_path</code>"
        fi
    fi
}

# 1. PostgreSQL ma'lumotlar bazasini dump qilish
DB_DUMP_FILE="${CURRENT_BACKUP_DIR}/database_${TIMESTAMP}.sql.gz"
echo "🐘 1. PostgreSQL ma'lumotlar bazasi eksport qilinmoqda..."

# Docker container tekshiruvi
if docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
    docker exec -t "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists | gzip > "$DB_DUMP_FILE"
elif docker compose -f docker-compose.prod.yml ps --services 2>/dev/null | grep -q "postgres"; then
    docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists | gzip > "$DB_DUMP_FILE"
else
    echo "❌ Xatolik: PostgreSQL konteyneri (${DB_CONTAINER}) topilmadi yoki ishlamayapti!"
    send_telegram_msg "🚨 <b>ZAAD Backup Xatosi!</b>%0APostgreSQL konteyneri topilmadi yoki to'xtagan!"
    exit 1
fi

DB_SIZE=$(du -h "$DB_DUMP_FILE" | cut -f1)
echo "✅ Baza muvaffaqiyatli saqlandi ($DB_SIZE): $DB_DUMP_FILE"

# 2. Yuklangan rasmlarni (uploads/) arxivlash
UPLOADS_ARCHIVE="${CURRENT_BACKUP_DIR}/uploads_${TIMESTAMP}.tar.gz"
echo "🖼️ 2. Rasmlar papkasi (uploads/) arxivlanmoqda..."

if [ -d "uploads" ] && [ "$(ls -A uploads 2>/dev/null)" ]; then
    tar -czf "$UPLOADS_ARCHIVE" uploads/
    UPLOADS_SIZE=$(du -h "$UPLOADS_ARCHIVE" | cut -f1)
    echo "✅ Rasmlar arxivlandi ($UPLOADS_SIZE): $UPLOADS_ARCHIVE"
else
    echo "ℹ️ uploads/ papkasi bo'sh yoki mavjud emas. Bo'sh arxiv yaratildi."
    mkdir -p uploads
    tar -czf "$UPLOADS_ARCHIVE" uploads/
    UPLOADS_SIZE="0KB"
fi

# 3. Yagona yakuniy snapshot arxivi yaratish
FULL_BUNDLE="${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"
tar -czf "$FULL_BUNDLE" -C "$BACKUP_DIR" "$BACKUP_NAME"
FULL_SIZE=$(du -h "$FULL_BUNDLE" | cut -f1)
echo "📦 3. To'liq zaxira to'plami tayyorlandi ($FULL_SIZE): $FULL_BUNDLE"

# 4. Telegram orqali xabar va fayllarni jo'natish
echo "📲 4. Telegramga zaxira va hisobot yuborilmoqda..."
CAPTION="🛡️ <b>ZAAD Tizimi Avtomatik Zaxirasi</b>%0A📅 Sana: <code>${TIMESTAMP}</code>%0A🐘 Baza hajmi: <b>${DB_SIZE}</b>%0A🖼️ Rasmlar hajmi: <b>${UPLOADS_SIZE}</b>%0A📦 Umumiy to'plam: <b>${FULL_SIZE}</b>%0A✅ Holati: <i>Muvaffaqiyatli zaxiralandi</i>"

# Baza faylini yuborish
send_telegram_file "$DB_DUMP_FILE" "$CAPTION"

# Agar rasmlar arxivi kichik bo'lsa uni ham jo'natish
if [ -f "$UPLOADS_ARCHIVE" ]; then
    send_telegram_file "$UPLOADS_ARCHIVE" "🖼️ <b>ZAAD Taom va Restoran Rasmlari Zaxirasi</b> (${TIMESTAMP})"
fi

# 5. Eskirgan zaxiralarni tozalash (Retention: oxirgi 7 kun)
echo "🧹 5. ${RETENTION_DAYS} kundan eski zaxiralar tozalanmoqda..."
find "$BACKUP_DIR" -maxdepth 1 -type d -name "zaad_backup_*" -mtime "+${RETENTION_DAYS}" -exec rm -rf {} + 2>/dev/null || true
find "$BACKUP_DIR" -maxdepth 1 -type f -name "zaad_backup_*.tar.gz" -mtime "+${RETENTION_DAYS}" -delete 2>/dev/null || true

echo "🎉 [$(date '+%Y-%m-%d %H:%M:%S')] Zaxiralash to'liq yakunlandi!"
echo "========================================================"
