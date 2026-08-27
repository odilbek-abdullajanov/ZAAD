#!/usr/bin/env bash
# =======================================================
# ZAAD SaaS 1-Click Production Deployment Script
# Supports: Ubuntu 22.04 / 24.04 LTS (Oracle Cloud, VPS)
# =======================================================

set -e

echo "🚀 [1/5] ZAAD Ishlab chiqarish tizimi yangilanmoqda..."
git pull origin main || true

echo "📦 [2/5] Frontend loyihalar yig'ilmoqda (Build)..."

cd frontend/landing && npm install --silent && npm run build
cd ../admin && npm install --silent && npm run build
cd ../super_admin && npm install --silent && npm run build
cd ../customer && npm install --silent && npm run build
cd ../../

echo "🐘 [3/5] Docker konteynerlar ishga tushirilmoqda..."
docker compose -f docker-compose.prod.yml up -d --build

echo "🔄 [4/5] Ma'lumotlar bazasi migratsiyalari qo'llanilmoqda..."
docker compose -f docker-compose.prod.yml exec -T backend alembic upgrade head

echo "✨ [5/5] ZAAD muvaffaqiyatli ishga tushdi!"
echo "🌐 Saytlar:"
echo "   • Landing:     https://zaad.uz"
echo "   • Admin:       https://admin.zaad.uz"
echo "   • Super Admin: https://super.zaad.uz"
echo "   • Menu WebApp: https://menu.zaad.uz"
echo "   • API Backend: https://api.zaad.uz"
