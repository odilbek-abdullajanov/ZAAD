#!/usr/bin/env bash
# ==============================================================================
# ZAAD SaaS Production 1-Click Rollback Script
# - Reverts codebase to previous Git commit (HEAD~1)
# - Quickly rebuilds/restarts affected containers
# - Re-verifies API health after rollback
# ==============================================================================

set -eo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

COMPOSE="docker compose -f docker-compose.prod.yml"

echo "========================================================"
echo "⏪ ZAAD 1-Klikda Oldingi Versiyaga Qaytish (Rollback)..."

CURRENT_COMMIT=$(git rev-parse --short HEAD)
echo "📍 Hozirgi commit: $CURRENT_COMMIT"

# Oldingi commitga qaytish
git reset --hard HEAD~1
NEW_COMMIT=$(git rev-parse --short HEAD)
echo "🔄 Qaytarilgan commit: $NEW_COMMIT"

# Frontend buildlarni tezkor qayta yig'ish
echo "📦 Frontend ilovalar qayta yig'ilmoqda..."
bash -c "(cd frontend/landing && npm run build --silent)" 2>/dev/null || true
bash -c "(cd frontend/admin && npm run build --silent)" 2>/dev/null || true
bash -c "(cd frontend/super_admin && npm run build --silent)" 2>/dev/null || true
bash -c "(cd frontend/customer && npm run build --silent)" 2>/dev/null || true

# Backend va Nginx'ni tezkor qayta ko'tarish
echo "🔄 Konteynerlar yangilanmoqda..."
$COMPOSE up -d --build backend bot_runner nginx

# Tekshirish
echo "⏳ Tizim holati tekshirilmoqda..."
sleep 5
HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:8000/health" || echo "failed")

if [ "$HTTP_STATUS" == "200" ]; then
    echo "✅ ROLLBACK MUVAFFAQIYATLI YAKUNLANDI!"
    echo "Tizim barqaror holatda ($NEW_COMMIT). API: 200 OK."
else
    echo "⚠️ Ogohlantirish: Health tekshiruvi kodi: $HTTP_STATUS"
fi
echo "========================================================"
