#!/usr/bin/env bash
# =======================================================
# ZAAD SSL (HTTPS) Auto-Certificate Setup Script
# Let's Encrypt orqali bepul 100% rasmiy SSL olish
# =======================================================

set -e

DOMAINS="-d zaad.uz -d www.zaad.uz -d admin.zaad.uz -d super.zaad.uz -d menu.zaad.uz -d api.zaad.uz"
EMAIL="admin@zaad.uz"

echo "🔐 [1/3] Certbot tekshirilmoqda..."
if ! command -v certbot &> /dev/null; then
    sudo apt update
    sudo apt install -y certbot
fi

echo "🛑 [2/3] Port 80 vaqtinchalik bo'shatilmoqda..."
docker compose -f docker-compose.prod.yml stop nginx 2>/dev/null || true

echo "📜 [3/3] SSL sertifikatlari olinmoqda (Let's Encrypt)..."
sudo certbot certonly --standalone \
    $DOMAINS \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    --expand

echo "🔄 Nginx qayta ishga tushirilmoqda..."
docker compose -f docker-compose.prod.yml start nginx

echo "✨ Barcha domenlarga SSL muvaffaqiyatli o'rnatildi!"
echo "🌐 https://zaad.uz"
echo "🌐 https://admin.zaad.uz"
echo "🌐 https://super.zaad.uz"
echo "🌐 https://menu.zaad.uz"
echo "🌐 https://api.zaad.uz"
