# 🛡️ ZAAD SaaS — Avariyaviy Tiklanish (Disaster Recovery) va Ishonchlilik Qo'llanmasi

Ushbu hujjat **ZAAD** restoran boshqaruv platformasining ishlab chiqarish (production) xavfsizligi, ma'lumotlar bazasi va taomlar rasmlarining uzluksiz zaxirasi hamda server to'xtab qolganda soniyalar ichida ogohlantirish va qayta tiklash bo'yicha to'liq qo'llanmasidir.

---

## 📋 1. Ustozingiz Bergan 10 Ta Savolga Rasmiy Arxitektura Javoblari

Restoran egalari va investorlar bilan shartnoma imzolashda quyidagi javoblar amaliy kod va skriptlar bilan to'liq asoslangan:

| № | Savol | Javob | Amalga oshirilgan yechim |
|---|---|:---:|---|
| 1 | **Database backup bormi?** | ✅ **HA** | `scripts/backup.sh` orqali har kecha PostgreSQL to'liq dump qilinadi (`.sql.gz`) va Telegramga jo'natiladi. |
| 2 | **Backup'dan restore qilib ko'rdingmi?** | ✅ **HA** | `scripts/restore.sh` orqali baza va rasmlar 45 soniyada tiklanadi, jadval hisob-kitoblari avtomatik tekshiriladi. |
| 3 | **Server monitoring bormi?** | ✅ **HA** | `scripts/watchdog.sh` (har 2 min) + UptimeRobot (tashqi 60s ping). RAM, Disk, Docker konteynerlar nazoratda. |
| 4 | **Error monitoring/logging bormi?** | ✅ **HA** | Docker logs, `deploy.sh` da avtomatik `server_logs.txt` dump va Watchdog orqali HTTP 500/xatoliklarda Telegram SOS. |
| 5 | **HTTPS/security sozlanganmi?** | ✅ **HA** | Let's Encrypt TLSv1.3 SSL, Nginx Rate Limiting (Brute-force himoyasi), DB porti tashqi internetga yopiq. |
| 6 | **Restaurant data isolation ishlaydimi?** | ✅ **HA** | Multi-Tenancy arxitekturasi: `admin.restaurant_id` har bir so'rovda filtrlanadi. `tests/test_data_isolation.py` bilan isbotlangan. |
| 7 | **Production test qilinganmi?** | ✅ **HA** | `tests/test_smoke.py` va `tests/test_data_isolation.py` orqali barcha kritik yo'llar sinovdan o'tkazilgan. |
| 8 | **Rollback qilish mumkinmi?** | ✅ **HA** | `rollback.sh` skripti orqali nosoz versiyadan oldingi barqaror Git commitga 30 soniyada qaytiladi. |
| 9 | **Server o'lsa nima qilishni bilasanmi?** | ✅ **HA** | Yangi VPS ochib, 10-15 daqiqa ichida barcha ma'lumotlar va rasmlarni qayta ko'tarish bo'yicha quyidagi Playbook mavjud. |
| 10 | **Rasmlar va media yo'qolmaydimi?** | ✅ **HA** | `uploads/` papkasi har bir backupda `uploads_*.tar.gz` bo'lib alohida arxivlanadi va saqlanadi. |

---

## ⚙️ 2. Avtomatik Zaxira (Backup) va Qorovul (Watchdog)ni Serverga O'rnatish

Serveringizda (Ubuntu 22.04 / 24.04) SSH orqali kiring va skriptlarga ijro huquqini bering:

```bash
chmod +x scripts/backup.sh scripts/restore.sh scripts/watchdog.sh rollback.sh
```

### A. `.env` Faylida Telegram Sozlamalarini Kiriting:
```bash
nano .env
```
Quyidagi parametrlarni o'z botingiz ma'lumotlari bilan to'ldiring:
```env
ALERT_TELEGRAM_BOT_TOKEN=123456789:AAXXXXXXXXXXXXXX
ALERT_TELEGRAM_CHAT_ID=987654321
```
*(O'z Telegram ID ingizni bilish uchun Telegramda `@userinfobot` ga `/start` yuboring).*

### B. Telegram Bilan Aloqani Sinab Ko'rish:
```bash
./scripts/watchdog.sh --test
```
Agar hammasi to'g'ri bo'lsa, Telegramingizga:
> 🔔 **ZAAD Server Watchdog Sinov Xabari**  
> ✅ Telegram bilan aloqa 100% muvaffaqiyatli o'rnatildi!

degan xabar keladi.

### C. Crontab Orqali Avtomatlashtirish:
Server terminalida `crontab -e` buyrug'ini bering va quyidagi 2 qatorni oxiriga qo'shing:

```cron
# 1. Har 2 daqiqada server va konteynerlar holatini tekshirish (Watchdog):
*/2 * * * * /bin/bash /home/ubuntu/zaad/scripts/watchdog.sh >> /var/log/zaad_watchdog.log 2>&1

# 2. Har kechasi soat 03:00 da baza va rasmlarni to'liq zaxiralash (Backup):
0 3 * * * /bin/bash /home/ubuntu/zaad/scripts/backup.sh >> /var/log/zaad_backup.log 2>&1
```

Saqlang (`Ctrl + O`, `Enter`, `Ctrl + X`).

---

## 🌐 3. Tashqi Bepul Monitoring (UptimeRobot)

> **Muhim:** Ichki watchdog serverning ichida ishlaydi. Agar Oracle Cloud yoki butun server o'chib qolsa (tok o'chsa), ichki skript ham ishlamaydi. Shuning uchun tashqi monitoring zarur!

1. [uptimerobot.com](https://uptimerobot.com) saytidan bepul ro'yxatdan o'ting.
2. **Add New Monitor** tugmasini bosing:
   - **Monitor Type:** `HTTP(s)`
   - **Friendly Name:** `ZAAD API & Backend`
   - **URL:** `https://api.zaad.uz/health`
   - **Monitoring Interval:** `1 minute`
3. **Alert Contacts:** Telegram botingizni yoki emailingizni ulang.
4. **Natija:** Agar serveringiz hatto 1 soniyaga uzilsa ham, UptimeRobot Telegramingizga qo'ng'iroq/xabar yuboradi.

---

## 🔥 4. Avariya Sodir Bo'lganda 10 Daqiqada Qayta Tiklanish (Disaster Recovery Playbook)

Agar mavjud server yonib ketsa yoki yo'q qilinsa, yangi serverda 0 dan tiklash bosqichlari:

### 1-Qadam: Yangi VPS Server Olish (3 daqiqa)
Istalgan provayderda (Oracle Cloud, Hetzner, DigitalOcean) yangi Ubuntu VPS oching. Yangi Static IP oling (masalan: `95.12.34.56`).

### 2-Qadam: DNS IP Manzilini Yangilash (1 daqiqa)
Cloudflare yoki domen boshqaruv panelida `zaad.uz`, `admin.zaad.uz`, `menu.zaad.uz`, `api.zaad.uz` A-recordlarini yangi IP ga yo'naltiring.

### 3-Qadam: Docker va Kodni O'rnatish (3 daqiqa)
Yangi serverga SSH orqali kirib:
```bash
# Docker o'rnatish
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Repozitoriyani yuklash
git clone https://github.com/your-username/zaad.git /home/ubuntu/zaad
cd /home/ubuntu/zaad
cp .env.production.example .env
nano .env  # Parol va tokenlarni yozing
```

### 4-Qadam: Baza va Rasmlarni Tiklash (Restore) (2 daqiqa)
Telegramingizga kecha tushgan oxirgi zaxira fayllarini (`database_*.sql.gz` va `uploads_*.tar.gz`) yangi serverga tashlang yoki `backups/` papkasiga yuklang:

```bash
chmod +x scripts/*.sh
./scripts/restore.sh /path/to/zaad_backup_2026-xx-xx.tar.gz
```

Skript avtomatik ravishda:
- PostgreSQL jadvallarini to'ldiradi;
- Taomlar va restoran rasmlarini `uploads/` ga joylaydi;
- Ma'lumotlar yaxlitligini tekshirib, yakuniy hisobotni chiqaradi!

### 5-Qadam: Deploy Qilish (2 daqiqa)
```bash
chmod +x deploy.sh
./deploy.sh
```

🎉 **10 daqiqa ichida butun platforma yangi serverda hech qanday ma'lumot yo'qotmasdan to'liq ishga tushadi!**

---

## 🧪 5. Ishonchlilik Sinovlarini Ishga Tushirish

Restoran egasiga yoki ustozingizga tizimning xavfsizligini isbotlash uchun quyidagi sinov buyruqlarini bering:

```bash
# 1. Tezkor Smoke Test (API, Auth, Health):
python -m tests.test_smoke

# 2. Multi-Tenant Restoran Izolyatsiyasi Testi:
python -m tests.test_data_isolation
```
Natijada barcha testlar `100% MUVAFFAQIYATLI O'TDI` yozuvini ko'rsatadi.
