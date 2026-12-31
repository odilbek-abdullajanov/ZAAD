# 🍽️ ZAAD (Online Dasturxon) — Multi-Tenant Restoran Boshqaruv & Smart QR Platformasi

[English guide](README.en.md) | [Contributing](CONTRIBUTING.md)

<div align="center">

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111.0-009688.svg?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB.svg?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1.svg?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7.0-DC382D.svg?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io)
[![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED.svg?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

**Restoranlar, kafelar va umumiy ovqatlanish maskanlari uchun eng so'nggi texnologiyalar asosida qurilgan, to'liq avtomatlashtirilgan Multi-Tenant SaaS platformasi.**

[Xususiyatlar](#-asosiy-imkoniyatlar) • [Arxitektura](#-tizim-arxitekturasi) • [O'rnatish](#-sozlash-va-ishga-tushirish) • [API Hujjatlar](#-api-hujjatlari) • [Deploy](#-production-deploy-aws--vps)

</div>

---

## 🌟 Loyiha Haqida

**ZAAD (Online Dasturxon)** — har bir restoran uchun alohida Telegram botlari, shaxsiy boshqaruv panellari (Admin), oshxona monitorlari (KDS), mijozlar uchun interaktiv QR-menyu tizimi hamda global platforma boshqaruvi (Super Admin)ni yagona ekotizimda birlashtiruvchi zamonaviy platforma.

Loyihada **iOS 26 Liquid Glass** zamonaviy dizayn tili (dark/light rejim, nozik glassmorphism, dynamic animatsiyalar) va **Google Gemini / Groq AI** aqlli yordamchisi qo'llanilgan.

---

## 🚀 Asosiy Imkoniyatlar

### 1. 🤖 Multi-Bot Telegram Runner (`bot_runner`)
*   **Single-Process Multi-Bot:** Barcha faol restoranlarning Telegram botlari yagona yuqori unumdorlikka ega asinxron jarayonda ishlaydi.
*   **Reaktiv Reconciliation:** Har 30 soniyada ma'lumotlar bazasi bilan sinxronlashib, yangi qo'shilgan restoran botlarini avtomatik ishga tushiradi yoki nofaol botlarni to'xtatadi.
*   **Aqlli AI Chatbot & Action-Calls:** Gemini 2.0 Flash / Groq LLM yordamida mijoz nutqidan stol band qilish yoki taom buyurtma qilish istagini aniqlab, DB'da avtomatik bron va buyurtma yaratadi.
*   **Ofitsiantlar Boti (Waiter Bot):** Chaqiruvlar, buyurtmalar va to'lov so'rovlari ofitsiantlar botiga soniyalar ichida yetib boradi.

### 2. 📱 Mijozlar uchun Smart Web QR-Menyu (`frontend/customer`)
*   **Dinamik Layout Engine:** Restoran o'z didiga qarab 5 xil Header, 5 xil Hero, 5 xil Kategoriya va 5 xil Taom kartasi ko'rinishlarini tanlay oladi.
*   **Tezkor Savatcha & Buyurtma:** Mahalliy xotira va Redis yordamida kechikishlarsiz savatcha va buyurtma shakllantirish.
*   **Xizmat Turlari:** Joyida tanovul (Stol QR), Olib ketish (Takeaway) va Yetkazib berish.

### 3. 📊 Restoran Admin Paneli & KDS (`frontend/admin`)
*   **Real-time Buyurtmalar Oqimi:** WebSockets orqali yangi buyurtmalar darhol ekranda ovozli bildirishnoma bilan paydo bo'ladi.
*   **KDS (Kitchen Display System):** Oshxona oshpazlari uchun buyurtmalarni tayyorlash bosqichlarini boshqaruvchi maxsus PIN-kodli xavfsiz ekran.
*   **Stol va Xonalar (Rooms/Tables CRUD):** Stollar holatini real-time kuzatish va band qilish.
*   **Sodiqlik (Loyalty) & Promolar:** Keshbek ballari va chegirma promokodlari tizimi.
*   **Moliyaviy Analitika:** Tushumlar, xarajatlar, sof foyda va sotuvlar bo'yicha vizual grafiklar (Recharts).

### 4. 👑 Super Admin Platforma Paneli (`frontend/super_admin`)
*   **Restoranlar Boshqaruvi:** Restoranlarni faollashtirish, bot tokenlarini Telegram API orqali tekshirish.
*   **Impersonate Rejimi:** Istalgan restoranning admin paneliga 1 ta klik bilan sub-tizim sifatida kirish.
*   **Landing CMS:** Asosiy landing sahifadagi barcha matnlar, narxlar va havolalarni to'g'ridan-to'g'ri admin paneldan tahrirlash (UZ/RU).

---

## 🏗️ Tizim Arxitekturasi

```mermaid
flowchart TB
    subgraph Clients["Foydalanuvchi Qatlami"]
        TG["🤖 Telegram Botlar (aiogram)"]
        WEB_CUST["📱 Smart QR Menyu (menu.zaad.uz)"]
        WEB_ADM["📊 Restoran Admin & KDS (admin.zaad.uz)"]
        WEB_SUP["👑 Super Admin (super.zaad.uz)"]
        WEB_LAND["🌐 Landing Sahifa (zaad.uz)"]
    end

    subgraph Gateway["Reverse Proxy & Gateway"]
        NGINX["⚡ NGINX / Cloudflare SSL"]
    end

    subgraph Core["Backend Xizmatlari"]
        API["🚀 FastAPI Async REST & WebSockets (api.zaad.uz)"]
        BOT_RUNNER["🤖 Multi-Bot Engine (aiogram 3.x)"]
        AI_ENGINE["🧠 Google Gemini / Groq LLaMA 3.3"]
    end

    subgraph Data["Ma'lumotlar Qatlami"]
        PG[("🐘 PostgreSQL 16 (Asosiy Baza)")]
        REDIS[("⚡ Redis 7 (Kesh, FSM & Pub/Sub IPC)")]
    end

    Clients --> NGINX
    NGINX --> API
    API <--> REDIS
    API <--> PG
    BOT_RUNNER <--> REDIS
    BOT_RUNNER <--> PG
    BOT_RUNNER <--> AI_ENGINE
    TG <--> BOT_RUNNER
```

---

## 🛠️ Texnologiyalar Jamlanmasi (Tech Stack)

| Qatlam | Texnologiya | Vazifasi |
|---|---|---|
| **Backend** | Python 3.12, FastAPI, Pydantic v2 | Yuqori tezlikdagi Asinxron REST API va WebSockets |
| **Telegram Multi-Bot** | aiogram 3.x, aiohttp | Parallel multi-bot boshqaruvi va webhook/polling |
| **Ma'lumotlar Bazasi** | PostgreSQL 16, SQLAlchemy 2.0 (Async), Alembic | Relyatsion baza, JSONB, indekslar va avto-migratsiyalar |
| **Kesh & Xabarlar** | Redis 7 | Bot FSM xotirasi, kesh va Redis Pub/Sub IPC |
| **Frontend Ilovalar** | React 18, TypeScript, Vite | 4 ta mustaqil SPA ilova (Admin, Customer, Super Admin, Landing) |
| **UI & Styling** | Tailwind CSS, Lucide Icons, Framer Motion | iOS 26 Liquid Glass dizayn tizimi |
| **Sun'iy Intellekt (AI)** | Google Gemini 2.0 Flash / Groq LLaMA 3.3 | Aqlli chatbot va buyurtmalarni avtomatik shakllantirish |
| **Infratuzilma** | Docker, Docker Compose, Nginx, Certbot SSL | Konteynerizatsiya va xavfsiz marshrutlash |

---

## 📂 Loyiha Strukturasi

```
online-dasturxon/
├── backend/                  # FastAPI REST API va WebSocket server
│   ├── alembic/              # Ma'lumotlar bazasi migratsiyalari
│   ├── routers/              # API routerlar (auth, customer, admin, super_admin, etc.)
│   ├── services/             # Biznes mantiq (auth, bot_control, scheduler, uploader)
│   ├── main.py               # Asosiy API initsializatsiyasi
│   ├── Dockerfile            # Backend Docker fayli
│   └── requirements.txt      # Python kutubxonalari
├── bot_runner/               # aiogram multi-bot runner
│   ├── handlers/             # Telegram handlerlar (start, reservation, ai_chat, waiter)
│   ├── middlewares/          # i18n, db_session, restaurant_ctx
│   ├── runner.py             # MultiBotRunner asinxron boshqaruvchi
│   ├── ipc.py                # Redis Pub/Sub IPC xabarlar tinglovchisi
│   └── Dockerfile            # Bot runner Docker fayli
├── shared/                   # Umumiy modellar va servislar
│   ├── models/               # SQLAlchemy DB modellari
│   ├── schemas/              # Pydantic validatsiya sxemalari
│   ├── services/             # Umumiy servislar (AI, Loyalty, Analytics, Settings)
│   ├── enums.py              # Tizim enumlari
│   └── config.py             # Global konfiguratsiya sozlamalari
├── frontend/                 # React frontend ilovalari
│   ├── admin/                # Restoran Admin paneli va KDS (Port: 5173)
│   ├── customer/             # Smart QR Mijozlar menyusi (Port: 5174)
│   ├── landing/              # Marketing Landing sahifasi (Port: 5175)
│   └── super_admin/          # Platforma Super Admin paneli (Port: 5180)
├── nginx/                    # Production Nginx konfiguratsiyasi
│   └── conf.d/zaad.conf      # Subdomenlar marshrutlari
├── docker-compose.yml        # Development muhiti (Postgres, Redis, Backend, Bot)
├── docker-compose.prod.yml   # Production muhiti (Full stack + Nginx)
├── start.bat                 # Windows'da loyihani 1-klikda ishga tushirish skripti
├── stop.bat                  # Loyihani to'xtatish skripti
├── migrate.bat               # DB migratsiyalarini o'tkazish skripti
└── logs.bat                  # Real-time loglarni kuzatish skripti
```

---

## ⚙️ Sozlash va Ishga Tushirish

### 1. Talablar
*   **Docker Desktop** va **Docker Compose**
*   **Node.js** (v18 yoki undan yuqori)
*   **Python** (3.12+)

### 2. Atrof-muhit o'zgaruvchilari (`.env`)
Loyiha ildiz papkasida `.env` faylini yarating (`.env.example` namunasidan nusxa oling):

```bash
cp .env.example .env
```

`.env` faylini asosiy parametrlar bilan to'ldiring:

```env
# Ma'lumotlar bazasi va Kesh
POSTGRES_USER=dasturxon
POSTGRES_PASSWORD=dasturxon_secure_pw
POSTGRES_DB=dasturxon_db
DATABASE_URL=postgresql+asyncpg://dasturxon:dasturxon_secure_pw@postgres:5432/dasturxon_db
REDIS_URL=redis://redis:6379/0

# JWT Auth Xavfsizlik Kaliti
JWT_SECRET_KEY=generate_a_very_long_and_secure_random_string_here
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# Platforma Super Admin Boshlang'ich Hisobi
SUPER_ADMIN_USERNAME=superadmin
SUPER_ADMIN_PASSWORD=supersecretpassword123

# Cloudinary (Rasmlarni bulutda saqlash)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# AI Integratsiyasi (Gemini yoki Groq)
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile

# Telegram Botlar
LANDING_BOT_TOKEN=your_landing_marketing_bot_token
WAITER_BOT_TOKEN=your_fallback_waiter_bot_token
```

---

### 3. Lokal Ishga Tushirish (Development)

#### Windows foydalanuvchilari uchun (1-klikda):
Loyiha papkasida `start.bat` faylini ishga tushiring. U avtomatik:
1. Docker konteynerlarini (`postgres`, `redis`, `backend`, `bot_runner`) ko'taradi;
2. Barcha 4 ta React ilovasining dev serverlarini alohida ochadi;
3. Brauzerda barcha boshqaruv sahifalarini ishga tushiradi.

#### Qo'lda ishga tushirish:
```bash
# 1. Konteynerlarni ishga tushirish
docker compose up -d --build

# 2. Ma'lumotlar bazasi migratsiyalarini o'tkazish
docker compose exec backend alembic upgrade head

# 3. Frontend ilovalarini ishga tushirish
cd frontend/admin && npm install && npm run dev
cd frontend/customer && npm install && npm run dev
cd frontend/landing && npm install && npm run dev
cd frontend/super_admin && npm install && npm run dev
```

---

## 🗺️ Tizim Manzillari (Lokal Portlar)

| Xizmat | Manzil | Vazifasi |
|---|---|---|
| **Backend API Docs** | [http://localhost:8000/docs](http://localhost:8000/docs) | Swagger OpenAPI interaktiv dokumentatsiyasi |
| **Landing Marketing** | [http://localhost:5175](http://localhost:5175) | Asosiy marketing va tanishtiruv sayti |
| **Restoran Admin** | [http://localhost:5173](http://localhost:5173) | Restoran boshqaruv paneli va KDS oshxona ekrani |
| **Mijoz QR Menyu** | [http://localhost:5174](http://localhost:5174) | Smart QR mobil veb-menyu |
| **Super Admin** | [http://localhost:5180](http://localhost:5180) | Global platforma boshqaruv paneli |

---

## 🌐 Production Deploy (AWS / VPS / Cloud)

Loyiha to'liq **Nginx reverse proxy** va **Docker Compose** orqali production uchun tayyorlangan.

### Domen va Subdomenlar strukturasi:
*   `zaad.uz` / `www.zaad.uz` — Asosiy Landing sahifa
*   `admin.zaad.uz` — Restoran Admin paneli va KDS
*   `menu.zaad.uz` — Mijoz Smart QR menyusi
*   `super.zaad.uz` — Super Admin paneli
*   `api.zaad.uz` — FastAPI REST API va WebSockets

### Production Deploy buyruqlari:
```bash
# 1. SSL Sertifikatlarni olish (Certbot)
sudo certbot certonly --standalone -d zaad.uz -d www.zaad.uz -d admin.zaad.uz -d super.zaad.uz -d menu.zaad.uz -d api.zaad.uz

# 2. Production Docker Compose'ni ishga tushirish
docker compose -f docker-compose.prod.yml up -d --build

# 3. Migratsiyalarni o'tkazish
docker compose -f docker-compose.prod.yml exec backend alembic upgrade head
```

---

## 📄 Litsenziya

Ushbu loyiha xususiy mulk hisoblanadi va **ZAAD Platform** mualliflik huquqi bilan himoyalangan.
