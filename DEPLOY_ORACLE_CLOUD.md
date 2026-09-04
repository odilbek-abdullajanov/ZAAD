# ☁️ ZAAD — ORACLE CLOUD FREE TIER & VPS SERVERGA O'RNATISH QO'LLANMASI

Ushbu qo'llanma **ZAAD** SaaS platformasini Oracle Cloud Free Tier (yoki istalgan Ubuntu 22.04/24.04 VPS server)ga **1-klikda va xavfsiz o'rnatish** bo'yicha to'liq bosqichlarni ko'rsatadi.

---

## 📌 1-QADAM: Oracle Cloud Server Sozlamalari (Tavsiya)

1. **Instance turi:** `VM.Standard.A1.Flex` (ARM Ampere — 4 OCPU, 24 GB RAM — Butunlay Bepul!)
2. **Operatsion Tizim:** `Ubuntu 22.04 LTS` yoki `Ubuntu 24.04 LTS`
3. **Xavfsizlik qoidalari (Ingress Rules / Security List):**
   - Port `80` (HTTP) — Ochish
   - Port `443` (HTTPS) — Ochish
   - Port `22` (SSH) — O'zingiz uchun ochish

---

## 📌 2-QADAM: Domen va DNS Sozlamalari

Domeningiz boshqaruv panelida (masalan: Cloudflare, Reg.ru, Eskiz) quyidagi **A-record** yozuvlarini serveringizning Static IP manziliga yo'naltiring:

| Turi | Host / Subdomain | Qiymat (IP) | Izoh |
| :--- | :--- | :--- | :--- |
| **A** | `@` (zaad.uz) | `123.45.67.89` | Asosiy Landing sahifa |
| **A** | `www` | `123.45.67.89` | WWW yo'naltiruvchi |
| **A** | `admin` | `123.45.67.89` | Restoran Admin paneli |
| **A** | `super` | `123.45.67.89` | Super Admin platforma paneli |
| **A** | `menu` | `123.45.67.89` | Mijoz Smart QR & Telegram WebApp |
| **A** | `api` | `123.45.67.89` | FastAPI Backend & WebSocket |

---

## 📌 3-QADAM: Serverga Docker va Node.js O'rnatish (Faqat birinchi marta)

SSH orqali serveringizga kiring va quyidagi buyruqni bering:

```bash
# 1. Tizimni yangilash
sudo apt update && sudo apt upgrade -y

# 2. Docker va Docker Compose o'rnatish
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# 3. Node.js (v20 LTS) va Git o'rnatish
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git certbot python3-certbot-nginx
```

---

## 📌 4-QADAM: Bepul SSL Sertifikati Olish (Let's Encrypt HTTPS)

```bash
# Barcha subdomenlar uchun avtomatik SSL olish:
sudo certbot certonly --standalone -d zaad.uz -d www.zaad.uz -d admin.zaad.uz -d super.zaad.uz -d menu.zaad.uz -d api.zaad.uz --agree-tos --email admin@zaad.uz --non-interactive
```

---

## 📌 5-QADAM: Loyihani Yuklash va Ishga Tushirish (1-Klikda)

```bash
# 1. Repozitoriyani serverga klonlash
git clone https://github.com/your-username/zaad.git /home/ubuntu/zaad
cd /home/ubuntu/zaad

# 2. Production .env faylini yaratish
cp .env.production.example .env
nano .env  # (Parol va Bot tokenlarni kiriting)

# 3. Deploy skriptini ishga tushirish
chmod +x deploy.sh scripts/*.sh rollback.sh
./deploy.sh
```

---

## 📌 6-QADAM: Avtomatik Zaxira (Backup) va Telegram Qorovul (Watchdog)ni Yoqish

Serverda ma'lumotlar va rasmlar yo'qolmasligi, muammo bo'lganda Telegramga ogohlantirish kelishi uchun Crontab sozlang:

```bash
# 1. Telegram aloqasini sinab ko'rish
./scripts/watchdog.sh --test

# 2. Avtomatik reja qo'shish
crontab -e
```
Fayl oxiriga quyidagi 2 qatorni yozib saqlang:
```cron
*/2 * * * * /bin/bash /home/ubuntu/zaad/scripts/watchdog.sh >> /var/log/zaad_watchdog.log 2>&1
0 3 * * * /bin/bash /home/ubuntu/zaad/scripts/backup.sh >> /var/log/zaad_backup.log 2>&1
```

---

## 🎉 Tizim Tayyor!

Barcha tizim to'liq ishlaydi:
- 🌐 **Landing Page:** https://zaad.uz
- 💻 **Admin Panel & KDS:** https://admin.zaad.uz
- 🛡️ **Super Admin:** https://super.zaad.uz
- 📱 **Smart QR & WebApp:** https://menu.zaad.uz
- ⚡ **API & WebSocket:** https://api.zaad.uz

Tizim holatini tekshirish:
```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
```
Avariya holati va tiklash bo'yicha to'liq qo'llanma: [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md)

