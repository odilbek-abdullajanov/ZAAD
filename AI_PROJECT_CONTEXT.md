# 🤖 ZAAD.UZ — AI Agent & Developer Project Context (Master Knowledge Base)

> **Ushbu fayl nima uchun?**  
> Bu hujjat istalgan sun'iy intellektga (ChatGPT, Claude, Gemini, Cursor, Copilot, Antigravity) berilganda, u **ZAAD.uz** loyihasining arxitekturasi, ma'lumotlar bazasi, dizayn tizimi, modullari (KDS, Kassa, QR Menyu, Ofitsiant, Admin), API yo'llari va biznes mantiqini 100% tushunib, xatosiz kod yozishi uchun tayyorlangan universal master kontekstdir.

---

## 1. 📌 Loyihaning Pasporti va Qisqacha Tavsifi (Executive Summary)

* **Loyiha nomi:** ZAAD (zaad.uz) — Aqlli Restoran Tizimi
* **Asosiy maqsad:** Restoran, kafe, oshxona va choyxonalardagi ofitsiantlar yetishmasligi, qog'oz cheklar chalkashishi, uzoq kutish va tushum nazoratsizligi muammolarini to'liq raqamlashtirish.
* **Asosiy qiymat:**
  * ⚡ **2X xizmat ko'rsatish tezligi:** Mehmon stoldagi QR kodni skaner qiladi va 10 soniyada buyurtma beradi.
  * ❌ **0% buyurtma xatoliklari:** Buyurtma darhol oshpaz monitorida (KDS) paydo bo'ladi.
  * 📈 **+30% ko'proq tushum:** Stollar aylanishi tezlashadi, qog'oz cheklar yo'qolmaydi, hisob-kitob shaffof bo'ladi.
* **Biznes modeli:** B2B SaaS (14 kunlik to'liq bepul sinov davri, so'ng oylik/yillik obuna).
* **Diqqat (Scope):** Ushbu hujjat restoran boshqaruvi, KDS, Kassa, Mijoz va Ofitsiant tizimlarini qamrab oladi (**Platforma Super Admini chiqarib tashlangan**).

---

## 2. 🏗️ Monorepo Strukturasi va Portlar Xaritasi

Loyiha monorepo formatida tuzilgan bo'lib, quyidagi mustaqil qismlardan iborat:

```
online-dasturxon/
├── backend/                       # Python FastAPI asinxron REST & WebSocket server (Port: 8000)
│   ├── routers/                   # API marshrutlari (customer, pos, inventory, restaurant_admin, payments, ws)
│   ├── services/                  # Yordamchi servislar (auth, bot_control, payment, scheduler, upload)
│   ├── main.py                    # FastAPI ilova nuqtasi, lifespan, CORS, middleware
│   └── seed.py                    # Boshlang'ich test ma'lumotlarini yuklash
├── shared/                        # Backend va botlar o'rtasida umumiy modellar va modullar
│   ├── models/                    # SQLAlchemy 2.0 asinxron DB modellari (20+ jadvallar)
│   ├── schemas/                   # Pydantic v2 validatsiya sxemalari
│   ├── enums.py                   # Barcha global status va rollar enumlari
│   ├── db.py                      # Async session maker va PostgreSQL ulanishi
│   └── config.py                  # Pydantic BaseSettings konfiguratsiyasi (.env dan o'qiydi)
├── frontend/
│   ├── landing/                   # zaad.uz marketing veb-sayti (Port: 5175)
│   │   └── src/components/        # Hero, LiveSimulator, Pricing, RegisterModal, HowItWorks
│   ├── customer/                  # Mijoz mobil QR veb-ilovasi (PWA / Telegram WebApp) (Port: 5174)
│   │   └── src/pages/             # MenuPage, CartPage, CheckoutPage, OrderStatusPage, ReservationPage
│   └── admin/                     # Restoran Boshqaruvi, KDS va POS Kassa ilovasi (Port: 5173)
│       └── src/pages/             # PosTerminal (Kassa), Kitchen (KDS), WaiterTerminal, Menu, Tables, Inventory, Analytics
├── bot_runner/                    # Aiogram 3 asosidagi Telegram Ofitsiant va Bildirishnoma boti
├── instagram_promo/               # Instagram marketing, 60fps reklama roliklari va karusel materiallari
└── docker-compose.yml             # Postgres, Redis, Backend va Nginx konteynerlari
```

### 🔌 Portlar Konfiguratsiyasi (Local Dev):
* `http://localhost:8000` — FastAPI Backend API & Swagger (`/docs`)
* `http://localhost:5175` — Landing Page (zaad.uz)
* `http://localhost:5174` — Customer Web App (`/r/{restaurant_id}/t/{table_id}`)
* `http://localhost:5173` — Restaurant Admin / KDS / POS Terminal
* `localhost:5432` — PostgreSQL 16
* `localhost:6379` — Redis 7 (Pub/Sub & Kesh)

---

## 3. 🎨 Brend Dizayn Tizimi (Design System Tokens)

> **AI UCHUN QAT'IY QOIDA:** Interfeys yaratishda yoki tahrirlashda umumiy sovuq ko'k/kulrang ranglardan foydalanmang! ZAAD brendi o'ziga xos iliq, mehmondo'st va nozik yapon/skandinaviya estetikasiga ega.

### 3.1. Ranglar (Color Tokens & Hex)
* **Porcelain White (`#FDFCF8`):** Asosiy fon rangi. Issiq, tabiiy qog'ozsimon tus.
* **Coral Primary (`#FFB7B2`):** Brendning asosiy marjon rangi. Logotip, asosiy CTA tugmalar, faol holatlar.
* **Deep Stone (`#292524`):** Barcha asosiy sarlavhalar, kontrast matnlar va logotip harfi.
* **Soft Peach (`#FFE4E1`):** Fon nurlari, yumshoq yoritishlar va fon aksentlari.
* **Soft Sage (`#E8EFE8`):** Yalpiz/orom yashili. Yangi buyurtmalar, muvaffaqiyat foni.
* **Emerald Accent (`#10B981`):** Tayyor taom, tasdiqlash, o'sish ko'rsatkichlari.
* **Muted Stone (`#78716C`):** Yordamchi tushuntirish matnlari va sanalar.
* **Border Stone (`#E7E5E4`):** Kartochkalar va jadvallar chegarasi (1px solid).
* **Pure Opaque White (`#FFFFFF`):** **Barcha kartochkalar asosi.** 100% no-shaffof oq bo'lishi shart (`background-color: #FFFFFF !important;`). Xira ko'rinish va fon qorishishiga yo'l qo'yilmaydi!

### 3.2. Shriftlar (Typography Hierarchy)
1. **Outfit:** Sarlavhalar (`h1`, `h2`, `h3`), metrikalar, taom nomlari, brend yozuvlari (`font-weight: 600 - 900`).
2. **Plus Jakarta Sans:** Funksional UI elementlari, tugmalar, formalar, narxlar, buyurtma jadvallari (`font-weight: 400 - 700`).
3. **Reenie Beanie:** "Oshpazdan tavsiya", "Xit taom" kabi samimiy qo'lyozma stikerlar (`font-weight: 400`).

### 3.3. Vizual Elementlar Standarti
* **Burchaklar:** Katta bloklar `border-radius: 32px`, kartalar `border-radius: 20px - 24px`, tugmalar `border-radius: 9999px` (to'liq dumaloq).
* **Ikonkalar:** Bolalarbop emojilar taqiqlanadi! Faqat **Lucide Icons** yoki toza **SVG** vektor ikonkalardan foydalaniladi.
* **Soyalar:** Yumshoq va hashamatli (`box-shadow: 0 8px 30px -4px rgba(41, 37, 36, 0.06);`).

---

## 4. 📲 Mijoz QR Tizimi (Customer Web App — `frontend/customer`)

### 4.1. Marshrutlash va Kirish:
* URL formati: `https://zaad.uz/r/:rid/t/:tableId` (Stol) yoki `https://zaad.uz/r/:rid/room/:roomId` (VIP xona).
* Ilova o'rnatish yoki ro'yxatdan o'tish talab qilinmaydi (Zero-friction).
* `rid` orqali restoranning shaxsiy brend rangi, logotipi va menyusi avtomatik yuklanadi.

### 4.2. Funksiyalar va Imkoniyatlar:
1. **Interaktiv Menyu:** Kategoriyalar bo'yicha saralash, qidiruv, yuqori sifatli fotosuratlar, taom tarkibi va taxminiy tayyorlanish vaqti.
2. **Porsiyalar va Modifikatorlar:** 1 porsiya, 0.7 porsiya, qo'shimcha sous yoki masalliqlar.
3. **Maxsus Istak:** Har bir taom tagiga mehmon erkin matn yoza oladi (masalan: *"Piyoz solinmasin"*).
4. **Aqlli Savatcha:** Taomlar summasi + Restoran xizmat haqi (%) avtomatik hisoblanadi.
5. **Jonli Status Kuzatuvi (Real-time Tracking):**
   `PENDING (Qabul qilindi)` ➔ `COOKING (Tayyorlanmoqda)` ➔ `READY (Tayyor bo'ldi)` ➔ `SERVED (Yetkazildi)`.
6. **Tezkor Chaqiruv Tugmalari:**
   * 🔔 **Ofitsiantni chaqirish:** Telegram bot va ofitsiant terminaliga xabar boradi.
   * 🧾 **Hisobni so'rash:** Kassaga va ofitsiantga signal yuboriladi.
7. **Joy Band Qilish (Reservation):** `/r/:rid/book` orqali sana, vaqt, mehmonlar soni va xonani tanlab bron qilish.

---

## 5. 👨‍🍳 Oshxona Monitor Tizimi — KDS (`frontend/admin/src/pages/Kitchen.tsx`)

### 5.1. Vazifasi:
Qog'oz cheklarsiz, oshxona plansheti yoki televizorida buyurtmalarni ketma-ketlikda ko'rsatish va boshqarish. To'liq ekran rejimi: `/standalone/kitchen`.

### 5.2. Chipta (Ticket) Strukturasi va Vaqt Taymeri:
* Har bir chiptada: Stol raqami, Ofitsiant ismi, Buyurtma raqami va **jonli sekundomer**.
* **Vaqt bo'yicha rang o'zgarishi:**
  * `0 - 10 daqiqa`: Yashil chegara (Meyorida).
  * `10 - 20 daqiqa`: Sariq chegara (Diqqat).
  * `20+ daqiqa`: Miltillovchi qizil chegara (Kechikmoqda!).
* **Item-by-item completion:** Oshpaz har bir taom pishgan sari ustiga bosib belgilay oladi (masalan: 2 ta osh tayyor, salat tayyorlanmoqda).
* **Hammasi tayyor:** Tugma bosilishi bilan WebSocket orqali status `READY`ga o'tadi va ofitsiant botiga push-xabar yuboriladi.
* **Audio ogohlantirish:** Yangi buyurtma tushganda "Ding-dong" audiosi yangraydi.
* **Sexlar filtri:** Issiq ovqat, Mangal/Shashlik, Salatlar, Bar bo'yicha saralash.

---

## 6. 💳 Kassa va POS Terminal (`frontend/admin/src/pages/PosTerminal.tsx`)

### 6.1. Vazifasi:
Kassir va administrator uchun to'liq huquqli kassa va savdo nuqtasi. To'liq ekran rejimi: `/standalone/pos` yoki `/kassa`.

### 6.2. Asosiy Funksiyalari:
1. **Zallar va Stollar Xaritasi (Interactive Floor Map):**
   * Yashil: Bo'sh.
   * Qizil: Band (Ichidagi hisob ko'rsatiladi).
   * Sariq: Mehmon hisob so'ragan.
   * Ko'k: Bron qilingan.
2. **Tezkor Buyurtma Olish:** Bar, Fast-Food yoki Olib ketish (Takeaway) uchun sensorli ekranda 3 bosishda buyurtma shakllantirish.
3. **To'lov Turlari:**
   * Naqd pul (avtomatik qaytim kalkulyatori).
   * Plastik karta (Uzcard / Humo).
   * Click / Payme (bir martalik QR kod chiqarish).
   * **Split Payment (Aralash to'lov):** Bir qismini naqd, bir qismini karta orqali qabul qilish.
   * Doimiy mijoz hisobiga qarz yozish.
4. **Chegirmalar va Promokodlar:** Foizli yoki qat'iy summali chegirmalarni qo'llash.
5. **Chek Chop Etish:** Termal printerlarga (58mm / 80mm ESC/POS) pre-check va yakuniy fiskal chek yuborish.
6. **Kassa Smenalari (Shift Management):** Smena ochish (boshlang'ich naqd pul), kassa xarajatlari, smena yopish va Z-Otchyot.

---

## 7. 🏃 Ofitsiant Terminali va Telegram Bot

### 7.1. Veb Terminal (`frontend/admin/src/pages/WaiterTerminal.tsx`):
* Ofitsiant planshet yoki telefonida faqat o'ziga biriktirilgan stollarni ko'radi va boshqaradi.
* Mehmon chaqirganda telefon vibratsiyasi va tovush bilan ogohlantiradi.

### 7.2. Telegram Ofitsiant Boti (`bot_runner/`):
* FastAPI bilan Redis IPC orqali bog'langan.
* **Xabarlar turlari:**
  * 🔔 *"Stol #4: Oshpaz taomni tayyorladi! Darhol oling."*
  * 🏃 *"Stol #9 ofitsiantni chaqirmoqda!"*
  * 🧾 *"Stol #2 hisob so'ramoqda!"*

---

## 8. 📊 Restoran Boshqaruv Paneli (`frontend/admin/src/pages/`)

1. **Dashboard (`Dashboard.tsx`):** Bugungi tushum, stollar bandligi, faol buyurtmalar soni va top sotilgan taomlar.
2. **Menyu Boshqaruvi (`Menu.tsx`):** Kategoriyalar, taomlar, rasmlar, modifikatorlar va **Stop-List** (masalliq tugaganda 1 tugma bilan vaqtincha to'xtatish).
3. **Stollar va QR Generator (`TablesAndRooms.tsx`):** Zallar, stollar raqami va sig'imi. Bitta tugma bilan restoran logotipi tushirilgan, chop etishga tayyor brendli QR stendlarni yaratib berish.
4. **Omborxona va Tex-Karta (`Inventory.tsx`):** Masalliqlar bazasi, retseptura (masalan: 1 porsiya osh = 150g go'sht, 200g guruch). Taom sotilganda ombordan avtomatik kamayishi (Auto-deduction).
5. **Bronlar Taqvim Rejasi (`Reservations.tsx`):** Sana va soatlar bo'yicha interaktiv kalendar, depozitlar nazorati.
6. **Analitika va Moliya (`Analytics.tsx`):** Kunlik/oylik savdo grafigi, xarajatlar daftari, eng faol ofitsiantlar va eng serdaromad soatlar (Peak Hours).
7. **Brending va Mavzular (`Theme.tsx`):** Restoran logotipi, asosiy rangi, dark/light rejimini sozlash.
8. **Xodimlar va Huquqlar (`Settings.tsx`):** Menejer, Kassir, Oshpaz va Ofitsiant uchun alohida ruxsat darajalari (RBAC).

---

## 9. 🗄️ Ma'lumotlar Bazasi Sxemasi va Modellar (`shared/models/`)

Asosiy jadvallar va ularning munosabatlari:

```
Restaurant (1) ───< Table (N) ───< TableSession (N) ───< Order (N) ───< OrderItem (N)
     │                 │                                     │
     ├───< Room (N) ───┘                                     ├───< Payment (N)
     ├───< MenuCategory (N) ───< MenuItem (N)                └───< Notification (N)
     │                                │
     ├───< InventoryItem (N) ───< RecipeItem (N)
     ├───< CashierShift (N)
     ├───< Reservation (N)
     └───< Waiter (N) / AdminUser (N)
```

### Muhim Enumlar (`shared/enums.py`):
* `OrderStatus`: `PENDING`, `CONFIRMED`, `COOKING`, `READY`, `COMPLETED`, `CANCELLED`
* `TableStatus`: `AVAILABLE`, `OCCUPIED`, `RESERVED`, `PENDING_ORDER`, `DIRTY`
* `PaymentMethod`: `CASH`, `CARD`, `CLICK`, `PAYME`, `UZUM`, `OTHER`
* `AdminRole`: `RESTAURANT_ADMIN`, `CHEF`, `CASHIER` (Super Admin chiqarib tashlangan)
* `NotificationType`: `CALL_WAITER`, `REQUEST_BILL`, `NEW_ORDER`, `ORDER_STATUS_CHANGE`

---

## 10. ⚡ Real-vaqt WebSocket Xabarlar Protokoli

WebSocket marshruti: `ws://localhost:8000/ws/{restaurant_id}`  
Hodisalar JSON ko'rinishida yuboriladi:

```json
// 1. Yangi buyurtma kelganda (KDS va Kassa uchun)
{
  "event": "NEW_ORDER",
  "data": {
    "order_id": "ord_108",
    "table_number": 4,
    "waiter_name": "Sardor",
    "items": [{"name": "To'y Oshi", "quantity": 2, "notes": "Piyozsiz"}],
    "created_at": "2026-10-02T12:00:00Z"
  }
}

// 2. Taom tayyor bo'lganda (Ofitsiant va Mijoz uchun)
{
  "event": "ORDER_STATUS_CHANGE",
  "data": {
    "order_id": "ord_108",
    "status": "ready",
    "table_number": 4
  }
}

// 3. Ofitsiant chaqirilganda
{
  "event": "CALL_WAITER",
  "data": {
    "table_number": 7,
    "timestamp": "2026-10-02T12:05:00Z"
  }
}
```

---

## 11. 🛡️ AI Kod Yozish Qo'llanmasi (Strict Rules for AI)

Agar siz ushbu repozitoriyada kod yozayotgan bo'lsangiz, quyidagi qoidalarga qat'iy amal qiling:

1. **Multi-tenancy qoidasi:** Har qanday ma'lumotlar bazasi so'rovida (SELECT/UPDATE/DELETE) doimo `restaurant_id` tekshirilishi shart! Boshqa restoranning ma'lumotlari ko'rinmasligi kerak.
2. **Asinxronlik qoidasi:** Backendda barcha endpointlar `async def` bo'lishi va `AsyncSession` orqali `await db.execute(...)` qilinishi shart.
3. **Kartalar qoidasi (Frontend):** Barcha asosiy kartalarda `background: #FFFFFF !important;` bo'lishi shart. Shaffoflik tufayli orqa fon bilan qorishishiga yo'l qo'ymang.
4. **To'liq avtonomiya:** Foydalanuvchiga tasdiqlash tugmalari yoki ruxsat so'rovlarini chiqarmang, avtomatik va tezkor ishlang.
5. **Super Admin taqiqlangan:** Restoran boshqaruvi va amaliyotlarida faqat `restaurant_admin`, `cashier`, `chef` rollari bilan ishlang.
