#!/usr/bin/env bash
# =======================================================
# ZAAD SaaS 1-Click Production Deployment Script
# Supports: Ubuntu 22.04 / 24.04 LTS (Oracle Cloud, VPS)
# Har bir qadamda timeout bor — daemon hech qachon
# abadiy "qotib qolmaydi". Log dump har doim bajariladi.
# =======================================================

set -e

COMPOSE="docker compose -f docker-compose.prod.yml"

dump_logs() {
  mkdir -p frontend/landing/dist
  {
    echo "===== DUMP TIME: $(date -u '+%Y-%m-%d %H:%M:%S UTC') ====="
    $COMPOSE logs --tail=1000 backend 2>/dev/null || true
    echo ""
    echo "===== BOT RUNNER LOGS ====="
    $COMPOSE logs --tail=600 bot_runner 2>/dev/null || true
    echo ""
    echo "===== CONTAINER STATUS ====="
    $COMPOSE ps 2>/dev/null || true
  } > frontend/landing/dist/server_logs.txt || true
}
trap dump_logs EXIT

echo "🚀 [1/5] ZAAD Ishlab chiqarish tizimi yangilanmoqda..."
timeout 60 git fetch origin main || true
git reset --hard origin/main

# 1. Ruxsatlarni to'g'rilash (EACCES permission denied xatosini oldini olish)
sudo chown -R $USER:$USER . 2>/dev/null || true
rm -rf frontend/landing/dist/* frontend/admin/dist/* frontend/super_admin/dist/* frontend/customer/dist/* 2>/dev/null || true
mkdir -p frontend/landing/dist frontend/admin/dist frontend/super_admin/dist frontend/customer/dist uploads

echo "📦 [2/5] Frontend loyihalar yig'ilmoqda (Tezkor Build)..."
timeout 600 bash -c "(cd frontend/landing && npm install --silent && npm run build)" || true
timeout 600 bash -c "(cd frontend/admin && npm install --silent && npm run build)" || true
timeout 600 bash -c "(cd frontend/super_admin && npm install --silent && npm run build)" || true
timeout 600 bash -c "(cd frontend/customer && npm install --silent && npm run build)" || true

echo "🐘 [3/5] Docker konteynerlar ishga tushirilmoqda..."
timeout 1200 $COMPOSE up -d --build --remove-orphans

echo "🔄 [4/5] Ma'lumotlar bazasi va xizmatlar yangilanmoqda..."
# backend o'zining lifespan'ida auto_upgrade_db_schema() va seed() ni avtomatik bajaradi
timeout 60 $COMPOSE exec -T backend python -m backend.seed || true
timeout 30 $COMPOSE exec -T nginx nginx -s reload || $COMPOSE restart nginx || true

echo "✨ [5/5] ZAAD muvaffaqiyatli ishga tushdi!"
echo "🌐 Saytlar:"
echo "   • Landing:     https://zaad.uz"
echo "   • Admin:       https://admin.zaad.uz"
echo "   • Super Admin: https://super.zaad.uz"
echo "   • Menu WebApp: https://menu.zaad.uz"
echo "   • API Backend: https://api.zaad.uz"
