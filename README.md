# 🍽️ Online Dasturxon — Multi-Tenant Restoran Boshqaruv Platformasi

> **Online Dasturxon** — restoranlar, kafelar va umumiy ovqatlanish maskanlari uchun mo'ljallangan, ko'p ijarachili (multi-tenant) SaaS platformasi. Har bir restoran uchun alohida Telegram botlari, shaxsiy boshqaruv panellari va mijozlar uchun moslashuvchan QR-menyu tizimini taqdim etadi.

Loyihada zamonaviy **iOS 26 Liquid Glass** premium dizayn tili qo'llanilgan bo'lib, dark/light rejim, glassmorphism effektlari, dynamic animatsiyalar va real-time integratsiyalar bilan boyitilgan.

---

## 🚀 Loyiha Arxitekturasi va Imkoniyatlari

Platforma 4 ta asosiy moduldan tashkil topgan:

### 1. 🤖 Multi-Bot Telegram Runner (`bot_runner`)
Har bir faol restoran uchun alohida Telegram bot ishga tushiriladi va barcha botlar yagona jarayonda (single process, multi-bot) parallel ravishda boshqariladi.
*   **Reaktiv Reconciliation:** Har 30 soniyada ma'lumotlar bazasi bilan sinxronlashib, yangi qo'shilgan faol restoran botlarini ishga tushiradi yoki o'chirilgan/bloklangan restoran botlarini to'xtatadi.
*   **Aqlli AI Chatbot Fallback:** Mijozlar bot bilan erkin muloqot qilishi mumkin (Gemini / Groq Llama integratsiyasi). AI chatbot restoran menyusi, ish vaqtlari, manzil va telefon raqamlari bo'yicha aniq ma'lumot beradi.
*   **Avtomatik Bron va Buyurtma:** AI chatbot orqali mijozning nutqidan xona/stol bron qilish yoki taom buyurtma qilish istagi aniqlansa, chatbot maxsus XML formatida `<action_call>` yuboradi va tizim **avtomatik ravishda buyurtma va bronni DB'da yaratadi**, so'ngra admin va ofitsiantlarni xabardor qiladi.
*   **Ofitsiantlar Boti (Waiter Bot):** Har bir restoran uchun alohida yoki umumiy ofitsiantlar boti ulanishi mumkin. Yangi buyurtmalar, hisob-kitob yoki ofitsiantni chaqirish so'rovlari real-time ofitsiantlar botiga kelib tushadi.

### 2. 🍽️ Mijozlar uchun Web Ilova (`frontend/customer`)
Mobil qurilmalar uchun to'liq optimallashtirilgan, premium animatsiyalar bilan jihozlangan dynamic web-menyu.
*   **Layout Engine:** Har bir restoran o'z brendiga mos ravishda 5 xil Header, 5 xil Hero, 5 xil Kategoriya Navigatsiyasi, 5 xil Menu Item Card va 3 xil Savatcha uslublarini birlashtirishi mumkin.
*   **Google Fonts & Styling:** Admin paneldan tanlangan shriftlar va ranglar dynamic tarzda yuklanadi.
*   **Savatcha & Buyurtma:** Mahalliy Redis storage yordamida tezkor savatcha boshqaruvi, xizmat ko'rsatish turlarini (Ofitsiant, Olib ketish, Stol band qilish) tanlash.

### 3. 📊 Restoran Admin Paneli (`frontend/admin`)
Restoran faoliyatini to'liq nazorat qilish uchun mo'ljallangan real-time ish stoli (dashboard).
*   **Real-time Buyurtmalar Oqimi:** WebSockets orqali yangi buyurtmalar darhol ekranda paydo bo'ladi va tovushli xabar beradi.
*   **Dizayn Tizimi (20+ Templates):** Restoran menyusi ko'rinishini sozlash uchun 20 ta tayyor premium template. Burchak radiusi, soya intensivligi, ranglar va shriftlarni tanlash va **real-time iframe preview** orqali natijani darhol ko'rish.
*   **KDS (Kitchen Display System) Rejimi:** Oshxona monitorlari uchun maxsus interfeys. Kirish talab qilinmaydi, xodimlar faqat xavfsiz PIN-kod orqali faol buyurtmalarni boshqarishi mumkin.
*   **Stol va Xonalar (Rooms) CRUD:** Restorandagi barcha stollar va xonalarni boshqarish, statuslarni real-time kuzatish.
*   **Sodiqlik (Loyalty) & Promolar:** Ballar berish tizimi (masalan, har 1000 so'm uchun 1 ball) va promo-kodlar yaratish.
*   **Analitika & Xarajatlar:** Tushumlar va xarajatlarni (mahsulotlar, oyliklar, ijara) solishtirish, foydani hisoblash, Recharts grafiklari.

### 4. 👑 Super Admin Paneli (`frontend/super_admin`)
Platforma egalari uchun global boshqaruv paneli.
*   **Restoranlar Boshqaruvi:** Yangi restoranlarni qo'shish, bot tokenlarini Telegram API orqali validatsiya qilish, statusni o'zgartirish (active, inactive, suspended).
*   **Impersonate:** Istalgan restoranning admin paneliga sub-tizim sifatida to'g'ridan-to'g'ri uning o'rnida kirish (kirish huquqini taqlid qilish).
*   **Landing CMS:** Saytning marketing landing sahifasidagi barcha matnlarni (UZ/RU), ijtimoiy tarmoq havolalarini va tarif rejalarini (Pricing) dynamic tarzda boshqarish.

---

## 🛠️ Texnologiyalar (Tech Stack)

| Qatlam | Texnologiya | Tavsif |
|---|---|---|
| **Backend** | Python 3.12 + FastAPI | Async REST API, OpenAPI (Swagger) |
| **Telegram Bot** | aiogram 3.x | Multi-bot dynamic runner |
| **Ma'lumotlar Bazasi** | PostgreSQL 16 | JSONB, UUID va indekslar bilan optimallashtirilgan |
| **Kesh / FSM** | Redis 7 | Bot FSM storage, savatcha va IPC xabarlar |
| **ORM / Migratsiya** | SQLAlchemy 2.x + Alembic | Async engine, DB migratsiyalari |
| **Frontend** | React 18 + TS + Vite | Admin, Super Admin, Customer va Landing ilovalari |
| **Styling & UI** | Tailwind CSS + shadcn/ui | **iOS 26 Liquid Glass** glassmorphism dizayni |
| **AI Integratsiya** | Google Gemini (2.0 Flash) & Groq | Aqlli chatbot va avtomatik action-call'lar |
| **Fayllar Ombori** | Cloudinary / Local Storage | Rasmlarni saqlash va yuklash xizmati |
| **Real-time** | FastAPI WebSockets | Buyurtmalar oqimi va dashboard yangilanishlari |

---

## 📂 Loyiha Strukturasi

```
online-dasturxon/
├── backend/                  # FastAPI REST API + Alembic migratsiyalari
│   ├── alembic/              # Ma'lumotlar bazasi migratsiya versiyalari
│   ├── routers/              # API routerlar (auth, customer, super_admin, etc.)
│   ├── services/             # Biznes mantiq (auth, bot_control, scheduler, uploader)
│   ├── main.py               # API va WebSocket initsializatsiyasi
│   └── requirements.txt      # Backend kutubxonalari
├── bot_runner/               # aiogram multi-bot runner
│   ├── handlers/             # Telegram handlerlar (start, reservation, ai_chat, waiter)
│   ├── middlewares/          # i18n, db_session, restaurant_ctx
│   ├── main.py               # Botlarni boshqarish entry-pointi
│   ├── runner.py             # MultiBotRunner klassi
│   └── ipc.py                # Redis Pub/Sub IPC listener
├── shared/                   # Backend va Bot Runner orasidagi umumiy kodlar
│   ├── models/               # SQLAlchemy ma'lumotlar bazasi modellari
│   ├── schemas/              # Pydantic sxemalari
│   ├── services/             # Umumiy servislar (AI, Loyalty, Analytics, Landing Content)
│   ├── enums.py              # Umumiy enumlar (OrderStatus, TableStatus, vb.)
│   └── config.py             # .env'dan yuklanadigan sozlamalar
├── frontend/                 # React front-end loyihalari
│   ├── admin/                # Restoran admin paneli (5173-port)
│   ├── customer/             # Mobil QR menyu mijozlar sayti (5174-port)
│   ├── landing/              # Marketing/Lending sahifasi (5175-port)
│   └── super_admin/          # Super admin boshqaruv paneli (5180-port)
├── docker-compose.yml        # PostgreSQL, Redis, Backend, Bot Runner xizmatlari
├── start.bat                 # Loyihani to'liq ishga tushirish skripti (Windows)
├── stop.bat                  # Loyihani to'xtatish skripti (Windows)
├── migrate.bat               # Alembic migratsiyalarini o'tkazish skripti
└── logs.bat                  # Docker konteynerlari loglarini ko'rish skripti
```

---

## ⚙️ Sozlash va Ishga Tushirish

### 1. Shartlar
*   [Docker Desktop](https://www.docker.com/products/docker-desktop/) o'rnatilgan bo'lishi kerak.
*   [Node.js](https://nodejs.org/) (v18 yoki undan yuqori) o'rnatilgan bo'lishi kerak.

### 2. `.env` faylini tayyorlash
Loyiha ildiz papkasida (root) `.env` faylini yarating va quyidagi namuna asosida to'ldiring:

```env
# Ma'lumotlar bazasi va Kesh
POSTGRES_USER=postgres
POSTGRES_PASSWORD=securepassword
POSTGRES_DB=dasturxon_db
DATABASE_URL=postgresql+asyncpg://postgres:securepassword@postgres:5432/dasturxon_db
REDIS_URL=redis://redis:6379/0

# JWT Auth Xavfsizligi
JWT_SECRET_KEY=yotingizdagi_juda_uzun_va_murakkab_kalit_soz
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# Platforma Super Admin Sozlamalari
SUPER_ADMIN_USERNAME=superadmin
SUPER_ADMIN_PASSWORD=superpassword123

# Cloudinary (Rasm yuklash uchun)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# AI Kalitlari (Gemini yoki Groq)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile

# Telegram Bot Tokenlari
LANDING_BOT_TOKEN=your_marketing_platform_bot_token
WAITER_BOT_TOKEN=your_global_fallback_waiter_bot_token
```

---

## 🚀 Loyihani Ishga Tushirish

Windows tizimida loyihani bir marta bosish orqali tezkor ishga tushirish uchun yozilgan batch-skriptlardan foydalaning:

*   **Loyihani boshlash:** Loyiha papkasida `start.bat` faylini administrator huquqi bilan ishga tushiring. Skript quyidagi ishlarni bajaradi:
    1. Docker orqali `postgres`, `redis`, `backend` va `bot_runner` konteynerlarini ishga tushiradi.
    2. Barcha 4 ta frontend loyihasining (`admin`, `customer`, `landing`, `super_admin`) dev serverlarini alohida konsol oynalarida ochadi (`npm run dev`).
    3. 8 soniya kutib, kerakli manzillarni brauzerda avtomatik ochadi.
*   **Loyihani to'xtatish:** Konteynerlarni yopish va to'xtatish uchun `stop.bat` ishga tushiring.
*   **Loglarni kuzatish:** Docker loglarini terminalda real-time ko'rish uchun `logs.bat` skriptidan foydalaning.
*   **Migratsiya o'tkazish:** Ma'lumotlar bazasi modellaridagi o'zgarishlardan so'ng `migrate.bat` skriptini ishga tushiring.

---

## 🗺️ Tizim Manzillari

Ishga tushgandan so'ng xizmatlar quyidagi portlarda mavjud bo'ladi:

*   **Backend API (Swagger):** [http://localhost:8000/docs](http://localhost:8000/docs)
*   **Landing Marketing Sahifasi:** [http://localhost:5175](http://localhost:5175)
*   **Restoran Admin Paneli:** [http://localhost:5173](http://localhost:5173)
*   **Mijozlar uchun Web-Menyu:** [http://localhost:5174/r/{restaurant_id}/t/{table_id}](http://localhost:5174/r/{restaurant_id}/t/{table_id})
*   **Super Admin Paneli:** [http://localhost:5180](http://localhost:5180)

---

## 📡 IPC (Inter-Process Communication) va Real-time Arxitektura

Backend va Telegram Bot Runner alohida mustaqil jarayonlar (konteynerlar) bo'lganligi sababli, ular bir-biri bilan **Redis Pub/Sub** kanallari orqali aloqa o'rnatishadi:

```mermaid
sequenceDiagram
    participant Admin as Admin Panel (React)
    participant BE as Backend (FastAPI)
    participant Redis as Redis Pub/Sub
    participant Bot as Bot Runner (aiogram)
    participant User as Mijoz (Telegram)

    Admin->>BE: Restoran statusini ACTIVE qildi / Yangi bot qo'shdi
    BE->>Redis: Publish (bot_commands channel) "add_bot"
    Redis-->>Bot: Yangi token haqida xabar yetib keldi
    Bot->>Bot: Yangi polling task yaratadi va ishga tushiradi
    User->>Bot: /start buyrug'ini yubordi
    Bot-->>User: Restoran menyusini taqdim etadi
```

### Muhim Redis pub/sub kanallari:
*   `bot_commands` — yangi bot qo'shish, o'chirish yoki reload qilish buyruqlari.
*   `user_notifications` — mijozlarga bot orqali status o'zgarishlari bo'yicha xabarlar yuborish.
*   `reservation_responses` — stol band qilish so'rovi admin tomonidan tasdiqlanganida yoki rad etilganida mijozga xabar berish.
*   `waiter_notifications` — mijoz stoldan turib ofitsiant chaqirganda yoki hisobni so'raganda ofitsiant botiga zudlik bilan bildirishnoma jo'natish.
