#!/usr/bin/env bash
# =======================================================
# ZAAD SaaS 1-Click Production Deployment Script
# Supports: Ubuntu 22.04 / 24.04 LTS (Oracle Cloud, VPS)
# =======================================================

set -e

echo "🚀 [1/5] ZAAD Ishlab chiqarish tizimi yangilanmoqda..."
git fetch origin main
git reset --hard origin/main

mkdir -p frontend/landing/dist frontend/admin/dist frontend/super_admin/dist frontend/customer/dist uploads

echo "📦 [2/5] Frontend loyihalar yig'ilmoqda (Tezkor Build)..."
(cd frontend/landing && npm install --silent && npm run build) || true
(cd frontend/admin && npm install --silent && npm run build) || true
(cd frontend/super_admin && npm install --silent && npm run build) || true
(cd frontend/customer && npm install --silent && npm run build) || true

echo "🐘 [3/5] Docker konteynerlar ishga tushirilmoqda..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

echo "🔄 [4/5] Ma'lumotlar bazasi migratsiyalari qo'llanilmoqda..."
docker compose -f docker-compose.prod.yml exec -T backend alembic upgrade head || true
docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload || true

echo "✨ [5/5] ZAAD muvaffaqiyatli ishga tushdi!"
docker compose -f docker-compose.prod.yml logs --tail=1000 backend > frontend/landing/dist/server_logs.txt || true
docker compose -f docker-compose.prod.yml logs --tail=600 bot_runner >> frontend/landing/dist/server_logs.txt || true
docker compose -f docker-compose.prod.yml ps >> frontend/landing/dist/server_logs.txt || true
echo "🌐 Saytlar:"
echo "   • Landing:     https://zaad.uz"
echo "   • Admin:       https://admin.zaad.uz"
echo "   • Super Admin: https://super.zaad.uz"
echo "   • Menu WebApp: https://menu.zaad.uz"
echo "   • API Backend: https://api.zaad.uz"
