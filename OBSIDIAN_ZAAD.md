# 🏛️ ZAAD — TO'LIQ ARXITEKTURA VA LOYIHA TAHLILI (OBSIDIAN VAULT)

> **Loyiha nomi:** ZAAD (Smart QR & NFC Menyu, Xona/Stol Bron & Restoran Boshqaruv SaaS Ekotizimi)  
> **Status:** Production-Ready (Bozorga chiqarish arafasida)  
> **Brend nomi:** ZAAD  
> **Dizayn uslubi:** Noir Black / Pure White / Emerald (`#10b981`) & Manrope / Inter  
> **Hujjat yaratilgan sana:** 2026-yil 25-avgust  

---

## 📌 MUNDARIJA (TABLE OF CONTENTS)
1. [[#1. ZAAD Haqida va Biznes Modeli]]
2. [[#2. Tizim Arxitekturasi va Texnologik Stek]]
3. [[#3. Ma'lumotlar Bazasi Modellar Tahlili (Database Models)]]
4. [[#4. Backend API va Mikroservislar Tahlili]]
5. [[#5. Bot Runner (Telegram Bot Ekotizimi)]]
6. [[#6. Frontend Ilovalar Tahlili]]
7. [[#7. To'lov Tizimlari va Tashqi Integratsiyalar Holati]]
8. [[#8. Bozorga Chiqish Rejasi (Keyingi 4 ta Muhim Vazifa)]]

---

# 1. ZAAD Haqida va Biznes Modeli

**ZAAD** — bu restoranlar, kafelar, choyxonalar va lounge-barlar uchun mo'ljallangan ko'p ijarachili (**Multi-tenant B2B SaaS**) zamonaviy avtomatlashtirish platformasi.

### Asosiy Foydalanuvchi Rollari:
- **Mijoz (Customer):** Stoldagi QR/NFC orqali yoki Telegram Web App orqali menyuni ko'radi, taom tanlaydi, chaqiruv qiladi, xona/stol bron qiladi va oldindan buyurtma beradi.
- **Restoran Admini (Tenant Admin):** Menyu, stollar, xonalar, xodimlar (ofitsiant, oshpaz), kassa, moliyaviy hisobotlar va aksiyalarni boshqaradi.
- **Oshpaz (Kitchen Chef / KDS):** Oshxonadagi sensorli ekranda real-vaqtda tushgan buyurtmalarni pishirish bosqichlarini boshqaradi.
- **Ofitsiant (Waiter):** Mijoz chaqiruvlarini qabul qiladi, stoldan buyurtma uradi, taom tayyor bo'lgani haqida xabarnoma oladi.
- **Super Admin (Platform Owner):** Barcha restoranlarni, obuna to'lovlarini (MRR), tushgan lidlarni, platforma sozlamalarini va audit jurnallarini nazorat qiladi.

---

# 2. Tizim Arxitekturasi va Texnologik Stek

```mermaid
graph TD
    Client[📱 Mijoz - QR / NFC / Telegram WebApp] -->|HTTPS / WS| NGINX[🌐 Web Server / Reverse Proxy]
    Admin[💻 Restoran Admin & KDS Panel] -->|HTTPS / WS| NGINX
    Super[🛡️ Super Admin CMS] -->|HTTPS / WS| NGINX
    
    NGINX -->|/api| Backend[⚡ FastAPI Asynchronous Backend]
    NGINX -->|/*| Frontends[🎨 React Vite SPA Single Page Apps]
    
    Backend -->|Async Engine| DB[(🐘 PostgreSQL 16 DB)]
    Backend -->|Pub/Sub Event Bus| Redis[(⚡ Redis Cache & IPC)]
    
    BotEngine[🤖 Aiogram 3 Multi-Bot Runner] <-->|IPC Channel| Redis
    BotEngine <-->|Telegram API| TG[✈️ Telegram Platform]
```

### Texnologik Stek:
| Bo'lim | Texnologiya | Tavsif |
| :--- | :--- | :--- |
| **Backend API** | Python 3.11+, FastAPI, Pydantic v2 | Yuqori tezlikdagi asinxron REST & WebSocket serveri |
| **Ma'lumotlar bazasi** | PostgreSQL 16, SQLAlchemy 2.0 (asyncpg) | Relatsion asinxron ORM |
| **Migratsiyalar** | Alembic | Versiyalangan sxema o'zgarishlari |
| **Kesh & Xabarlar oqimi** | Redis 7 | Realtime WebSockets va Bot IPC (Inter-Process Communication) |
| **Telegram Botlar** | Aiogram 3.x, aiohttp | Dinamik ko'p botli tizim (Mijoz boti, Ofitsiant boti, Lid boti) |
| **Frontend Framework** | React 18 / 19, TypeScript, Vite | 4 ta mustaqil SPA ilova |
| **UI & Uslublar** | Tailwind CSS v3.4, Lucide Icons, Glassmorphism | Noir Black + Emerald zamonaviy dizayn |
| **Server & Konteyner** | Docker, Docker Compose, Nginx | Avtomatlashtirilgan konteynerizatsiya |

---

# 3. Ma'lumotlar Bazasi Modellar Tahlili (Database Models)

Fayllar joylashuvi: `shared/models/`

1. **`Restaurant` (`restaurant.py`)**:
   - `id`, `name`, `slug`, `bot_token`, `waiter_bot_token`, `phone`, `address`, `logo_url`, `status` (`active`, `inactive`, `suspended`), `default_language`.
2. **`AdminUser` (`admin_user.py`)**:
   - `id`, `restaurant_id`, `username`, `password_hash`, `full_name`, `role` (`super_admin`, `restaurant_admin`, `chef`, `cashier`), `is_active`.
3. **`MenuCategory` & `MenuItem` (`menu.py`)**:
   - Kategoriyalar: `name_uz`, `name_ru`, `image_url`, `order_index`, `is_active`.
   - Taomlar: `name_uz`, `name_ru`, `description_uz`, `description_ru`, `price`, `image_url`, `is_available`, `prep_time_minutes`, `calories`, `allergens`.
4. **`Table` & `Room` (`table.py`, `room.py`)**:
   - Stollar: `table_number`, `capacity`, `qr_code_url`, `status` (`available`, `occupied`, `reserved`, `calling_waiter`, `bill_requested`).
   - Xonalar (VIP): `name_uz`, `name_ru`, `capacity`, `min_spend`, `hourly_rate`, `deposit_amount`, `is_active`.
5. **`Order` & `OrderItem` (`order.py`)**:
   - Buyurtmalar: `order_number`, `status` (`pending`, `confirmed`, `cooking`, `ready`, `delivered`, `paid`, `cancelled`), `order_type` (`dine_in`, `takeaway`, `delivery`, `pre_order`), `total_amount`, `discount_amount`, `payment_method`, `payment_status`.
   - Buyurtma tarkibi: `menu_item_id`, `qty`, `price`, `special_instructions`.
6. **`Reservation` (`reservation.py`)**:
   - Bronlar: `table_id`, `room_id`, `customer_name`, `customer_phone`, `reservation_date`, `time_slot`, `guest_count`, `status` (`pending`, `confirmed`, `rejected`, `completed`, `cancelled`), `deposit_amount`, `pre_order_items`.
7. **`Waiter` (`waiter.py`)**:
   - Ofitsiantlar: `telegram_id`, `full_name`, `phone`, `assigned_tables`, `is_active`.
8. **`Review` (`review.py`)**:
   - Sharhlar: `rating` (1-5), `comment`, `customer_name`, `is_published`.
9. **`PromoCode` (`promo.py`)**:
   - Promokodlar: `code`, `discount_percent`, `discount_amount`, `min_order_amount`, `max_uses`, `valid_until`.
10. **`LoyaltyLedger` (`loyalty_ledger.py`)**:
    - Sodiqlik tizimi: `points`, `tier`, `spin_wheel_rewards`, `cashback_history`.
11. **`Lead` (`lead.py`)**:
    - Landing sahifadan va botdan tushgan yangi mijoz murojaatlari: `name`, `phone`, `restaurant_name`, `source`, `status`.
12. **`AuditLog` (`audit_log.py`)**:
    - Barcha muhim operatsiyalarning xavfsizlik jurnali.

---

# 4. Backend API va Mikroservislar Tahlili

Fayllar joylashuvi: `backend/routers/`

### 1. `auth.py`:
- `POST /api/auth/login` — Foydalanuvchi autentifikatsiyasi (JWT Token chiqarish).
- `GET /api/auth/me` — Joriy foydalanuvchi ma'lumotlari.

### 2. `customer.py` (Mijozlar API):
- `GET /api/customer/{restaurant_slug}/menu` — Menyu va kategoriyalar ro'yxati.
- `GET /api/customer/{restaurant_slug}/table/{table_number}` — Stol holati va ma'lumotlari.
- `POST /api/customer/{restaurant_slug}/orders` — Yangi buyurtma yaratish.
- `POST /api/customer/{restaurant_slug}/call-waiter` — Ofitsiantni chaqirish / hisob so'rash.
- `POST /api/customer/{restaurant_slug}/reservations` — Stol/Xona bron qilish.
- `POST /api/customer/{restaurant_slug}/spin-wheel` — Gamifikatsiyalangan g'ildirak aylantirish.

### 3. `restaurant_admin.py` (Admin API):
- Menyu boshqaruvi (CRUD), Kategoriyalar (CRUD).
- Stollar va Xonalar boshqaruvi (Joylashtirish, holat o'zgartirish, QR kod olish).
- Buyurtmalar nazorati (Holatini o'zgartirish: `confirmed` ➔ `cooking` ➔ `ready` ➔ `paid`).
- Bronlarni boshqarish (Tasdiqlash / Bekor qilish).
- Sharhlar, Promokodlar, Moliyaviy tahlil va Sozlamalar.

### 4. `super_admin.py` (Super Admin API):
- Restoranlar ro'yxati (Yaratish, to'xtatish, faollashtirish, tahrirlash).
- Tushgan lidlarni boshqarish.
- Telegram orqali barcha restoranlarga yoki foydalanuvchilarga xabar tarqatish (Broadcast).
- Platforma umumiy moliyaviy statistikasi (MRR, Total Orders, Active Tenants).

### 5. `ws.py` (WebSocket Server):
- `ws://host/api/ws/admin/{restaurant_id}` — Admin, Kassa va KDS uchun jonli ma'lumot almashinuvi.
- Yangi buyurtma, bron yoki stol holati o'zgarganda sahifani yangilamasdan (0 millisekundda) ekranga chiqarish.

---

# 5. Bot Runner (Telegram Bot Ekotizimi)

Fayllar joylashuvi: `bot_runner/`

- **`runner.py`**: Dinamik bot menejeri. Bazadagi barcha faol restoranlarning tokenlarini o'qiydi va har biri uchun alohida `aiogram.Bot` instansiyasini ishga tushiradi.
- **`handlers/start.py`**: Mijoz botga kirganda tilni tanlash, menyu Web App'ini ochish.
- **`handlers/reservation.py`**: Telegram orqali bosqichma-bosqich stol va xona bron qilish.
- **`handlers/waiter.py`**: Ofitsiantlar boti (yangi buyurtma tushganda yoki mijoz chaqirganda darhol ofitsiantga yetkazish).
- **`handlers/lead.py`**: Landing page boti orqali yangi restoran arizalarini qabul qilish.
- **`ipc.py`**: Backend bilan Redis kanallari (`bot_commands`) orqali xavfsiz bog'lanish.

---

# 6. Frontend Ilovalar Tahlili

| Ilova | Joylashuvi | Port | Asosiy Vazifasi |
| :--- | :--- | :--- | :--- |
| **Landing Page** | `frontend/landing` | 5173 / 80 | Mijozlarni jalb qilish, interaktiv demo, narxlar, ro'yxatdan o'tish |
| **Admin Panel** | `frontend/admin` | 5174 / 80 | Restoran egasi boshqaruv paneli, KDS oshxona, Kassa, Jadvallar |
| **Super Admin** | `frontend/super_admin` | 5175 / 80 | ZAAD SaaS platforma boshqaruvi, barcha restoranlar nazorati |
| **Customer App** | `frontend/customer` | 5176 / 80 | Mobil Smart QR Menyu, Savat, Buyurtma, G'ildirak aylantirish |

---

# 7. To'lov Tizimlari va Tashqi Integratsiyalar Holati

- **Click / Payme / Uzum:** 
  - To'lov arxitekturasi va ma'lumotlar tuzilmasi tayyorlangan.
  - Ishlab chiqarish (Production) bosqichida restoranlarning yuridik hisob raqamlari ochilgach, ularning Click/Payme Merchant ID va Secret Key parametrlari biriktiriladi.
- **NFC Integratsiyasi:**
  - Barcha stol havolalari (masalan: `https://zaad.uz/r/sultan/t/12`) to'liq standart NTAG213/215/216 chiplariga yozilishga 100% mos holatda.

---

# 8. Loyiha Rivojlanish Yo'l Xaritasi (Roadmap: Bosqich 1.0 & 2.0)

> Batafsil to'liq texnik rejalar uchun qarang: [[ROADMAP.md]]

### 🟢 Bosqich 1.0 — Bozorga Kirish & Restoranlarni Jalb Qilish (Hozirgi Bosqich)
1. 🖨️ **Kassa va Oshxona Chek Printeri (Thermal ESC/POS 58mm/80mm):** Buyurtma tushganda avtomatik chek chiqarish (Bluetooth / USB / LAN).
2. 🛎️ **Smart Ofitsiant Chaqirish va Hisob So'rash (Waiter Call & Bill Request):** QR menyudan bir teginishda sabab va to'lov turini tanlab chaqirish.
3. 🤖 **AI Menu Importer (Gemini Vision):** Qog'oz menyu rasmi yoki PDF orqali bazani 1 daqiqada avtomatik to'ldirish.
4. 📱 **Telegram Mini App (TMA):** Telegram ichida to'liq interaktiv WebApp menyu ochilishi.
5. 🌐 **Ko'p Tillilik Tizimi (UZ / RU / EN):** Sayyohlar va mehmonlar uchun to'liq 3 tilli interfeys va AI tarjima.

### 🔵 Bosqich 2.0 — Masshtablash va Enterprise Ekotizim (50+ Restoranlar uchun)
1. 🏢 **Tarmoqli Restoranlar (Multi-branch / Franchise):** Bitta bosh ofisdan (Head Office) 5-50 tagacha filiallar menyusi, narxlari va hisobotlarini boshqarish.
2. 🥩 **Omborxona va Kalkulyatsiya (Inventory & Recipe Costing / Tex-karta):** Taom tayyorlanganda xomashyolarni avtomatik hisobdan chiqarish va qoldiq monitoringi.
3. 📍 **Yaqin Atrofdagi Oshxonalar (Discovery Marketplace & Geolocation):** ZAAD portalida GPS bo'yicha masofa, reyting va ochiq/yopiq holatiga ko'ra saralash agregatori.
4. 📦 **B2B Ta'minotchilar (Postavshiklar) Bozori:** Restoranlarga ulgurji go'sht, yog', poliz mahsulotlari yetkazib beruvchilar maydonchasi va komissiya modeli.
5. 🧠 **AI Menu Engineering & Prediktiv Analitika:** Taomlar rentabelligi (BCG matritsasi) va savdo prognozlari bo'yicha AI tavsiyalar.
6. 💳 **Universal ZAAD Keshbek Tarmog'i:** Barcha a'zo restoranlarda amal qiluvchi yagona sodiqlik ekotizimi.

---
*Ushbu hujjat Obsidian formatida yaratildi va barcha tizim modullari hamda ROADMAP.md bilan to'liq sinxronlashtirildi.*
