#!/usr/bin/env bash
# =======================================================
# ZAAD Continuous Deployment Watcher Daemon
# Har 30 soniyada GitHub'dagi yangi commitlarni tekshiradi
# Yangi commit bo'lsa, o'zi avtomatik tortib olib deploy qiladi!
# =======================================================

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo "🤖 [ZAAD Auto-Deploy] Avtomatik yangilash xizmati ishga tushdi..."
echo "📡 GitHub (main) filiali har 30 soniyada kuzatib boriladi..."

while true; do
    # Serverdan yangi commitlarni tekshirish
    git fetch origin main --quiet 2>/dev/null || true
    LOCAL=$(git rev-parse HEAD)
    REMOTE=$(git rev-parse origin/main)

    if [ "$LOCAL" != "$REMOTE" ]; then
        echo "🚀 [$(date '+%Y-%m-%d %H:%M:%S')] Yangi kod topildi! Avtomatik deploy boshlanmoqda..."
        git reset --hard origin/main
        chmod +x deploy.sh
        ./deploy.sh
        echo "✨ [$(date '+%Y-%m-%d %H:%M:%S')] Tizim to'liq yangilandi va ishga tushdi!"
    fi

    sleep 30
done
