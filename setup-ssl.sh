#!/usr/bin/env bash
# =======================================================
# ZAAD 1-Click SSL (HTTPS) Setup Script
# =======================================================
set -e

DOMAINS="-d zaad.uz -d www.zaad.uz -d admin.zaad.uz -d super.zaad.uz -d menu.zaad.uz -d api.zaad.uz"
EMAIL="admin@zaad.uz"

echo "🔐 [1/4] Certbot tekshirilmoqda..."
if ! command -v certbot &> /dev/null; then
    sudo apt update
    sudo apt install -y certbot
fi

echo "🛑 [2/4] Port 80 vaqtinchalik bo'shatilmoqda..."
docker compose -f docker-compose.prod.yml stop nginx 2>/dev/null || true

echo "📜 [3/4] Let's Encrypt SSL sertifikatlari olinmoqda..."
sudo certbot certonly --standalone \
    $DOMAINS \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    --expand

echo "⚙️ [4/4] Nginx HTTPS konfiguratsiyasi faollashtirilmoqda..."
cat << 'EOF' > nginx/conf.d/zaad.conf
# =======================================================
# ZAAD SaaS Production NGINX (HTTPS Enabled)
# =======================================================

limit_req_zone $binary_remote_addr zone=api_limit:10m rate=30r/s;
limit_req_zone $binary_remote_addr zone=login_limit:10m rate=5r/m;

gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_proxied any;
gzip_types text/plain text/css text/xml text/javascript application/javascript application/x-javascript application/json application/xml+rss image/svg+xml;

# HTTP -> HTTPS Redirect for All Domains
server {
    listen 80;
    listen [::]:80;
    server_name zaad.uz www.zaad.uz admin.zaad.uz super.zaad.uz menu.zaad.uz api.zaad.uz;
    return 301 https://$host$request_uri;
}

# Direct IP / Fallback HTTP Access
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name 16.171.198.130.sslip.io 16.171.198.130.nip.io _ "";

    root /var/www/landing;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ^~ /r/ {
        root /var/www/customer;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://backend:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }
}

# 1. LANDING HTTPS
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name zaad.uz www.zaad.uz;

    ssl_certificate /etc/letsencrypt/live/zaad.uz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zaad.uz/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /var/www/landing;
    index index.html;
    client_max_body_size 50M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ^~ /r/ {
        root /var/www/customer;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://backend:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# 2. RESTAURANT ADMIN HTTPS
server {
    listen 443 ssl;
    server_name admin.zaad.uz;

    ssl_certificate /etc/letsencrypt/live/zaad.uz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zaad.uz/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /var/www/admin;
    index index.html;
    client_max_body_size 50M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /ws {
        proxy_pass http://backend:8000/ws;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# 3. SUPER ADMIN HTTPS
server {
    listen 443 ssl;
    server_name super.zaad.uz;

    ssl_certificate /etc/letsencrypt/live/zaad.uz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zaad.uz/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /var/www/super_admin;
    index index.html;
    client_max_body_size 50M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# 4. CUSTOMER MENU HTTPS
server {
    listen 443 ssl;
    server_name menu.zaad.uz;

    ssl_certificate /etc/letsencrypt/live/zaad.uz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zaad.uz/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /var/www/customer;
    index index.html;
    client_max_body_size 50M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# 5. API BACKEND HTTPS
server {
    listen 443 ssl;
    server_name api.zaad.uz;

    ssl_certificate /etc/letsencrypt/live/zaad.uz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/zaad.uz/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    client_max_body_size 50M;

    location / {
        limit_req zone=api_limit burst=50 nodelay;
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
        expires 30d;
    }
}
EOF

echo "🔄 Docker konteynerlar qayta ishga tushirilmoqda..."
docker compose -f docker-compose.prod.yml restart nginx

echo "✨ Barcha domenlarga SSL muvaffaqiyatli o'rnatildi!"
echo "🌐 https://zaad.uz"
echo "🌐 https://admin.zaad.uz"
echo "🌐 https://super.zaad.uz"
echo "🌐 https://menu.zaad.uz"
echo "🌐 https://api.zaad.uz"
