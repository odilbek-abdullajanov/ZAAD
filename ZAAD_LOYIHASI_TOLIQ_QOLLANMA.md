# 🍽️ ZAAD.UZ — Aqlli Restoran Tizimi: Keng Qamrovli Texnik & Funksional Qo'llanma

> **Loyiha nomi:** ZAAD (zaad.uz)  
> **Yo'nalishi:** Restoran, kafe, choyxona va umumiy ovqatlanish maskanlarini to'liq raqamlashtirish va avtomatlashtirish ekotizimi  
> **Hujjat turi:** To'liq arxitektura, dizayn tizimi, modullar, KDS, Kassa va foydalanuvchi interfeyslari qo'llanmasi (Super Admin chiqarib tashlangan)  
> **Versiya:** 2.5 (2026)

---

## MUNDARIJA

1. [Loyiha Haqida Umumiy Tushuncha](#1-loyiha-haqida-umumiy-tushuncha)
2. [Brend Dizayn Tizimi (Design System & Aesthetics)](#2-brend-dizayn-tizimi-design-system--aesthetics)
   - 2.1. Ranglar Palitrasi (Color Palette & Hex)
   - 2.2. Tipografiya va Shriftlar (Typography Hierarchy)
   - 2.3. Kartalar, Soya va Shaffoflik Standartlari
   - 2.4. Ikonkalar va Grafika Uslubi
3. [Asosiy Landing Sahifasi (zaad.uz Marketing Portali)](#3-asosiy-landing-sahifasi-zaaduz-marketing-portali)
4. [Mijoz QR Menyu Tizimi (Customer Web App)](#4-mijoz-qr-menyu-tizimi-customer-web-app)
   - 4.1. Stol va Xona bo'yicha kirish (Zero-friction)
   - 4.2. Interaktiv Taomlar Menyusi & Filtrlar
   - 4.3. Savatcha, Porsiyalar va Maxsus Istaklar
   - 4.4. Jonli Buyurtma Kuzatuvi (Real-time Status)
   - 4.5. Ofitsiant Chaqirish va Hisob So'rash
   - 4.6. Stol va Xonani Bron Qilish (Reservation)
5. [Oshxona Monitor Tizimi — KDS (Kitchen Display System)](#5-oshxona-monitor-tizimi--kds-kitchen-display-system)
   - 5.1. KDS Maqsadi va Ekranning Tuzilishi
   - 5.2. Chiptalar (Tickets) Ierarxiyasi va Vaqt Taymeri
   - 5.3. Alohida Taomlarni Belgilash (Item-by-Item)
   - 5.4. Tovushli Xabarnomalar va WebSocket
   - 5.5. Sexlar (Station) bo'yicha Filtrlash
6. [Kassa va POS Terminal Tizimi (Kassa & Billing)](#6-kassa-va-pos-terminal-tizimi-kassa--billing)
   - 6.1. Zallar va Stollar Xaritasi (Interactive Floor Map)
   - 6.2. Tezkor Buyurtma Olish (POS Order Creation)
   - 6.3. Hisob-Kitob va To'lov Turlari (Split Payments, Click/Payme)
   - 6.4. Chegirmalar, Promokodlar va Xizmat Haqi
   - 6.5. Chek Chop Etish (Thermal Printer 58mm/80mm)
   - 6.6. Kassa Smenalari (Shift Management & Z-Otchyot)
7. [Ofitsiant Terminali va Telegram Bot Ekotizimi](#7-ofitsiant-terminali-va-telegram-bot-ekotizimi)
   - 7.1. Veb Ofitsiant Terminali
   - 7.2. Telegram Ofitsiant Boti (Ikki Tomonlama IPC)
8. [Restoran Boshqaruv Paneli (Restaurant Admin Panel)](#8-restoran-boshqaruv-paneli-restaurant-admin-panel)
   - 8.1. Boshqaruv Paneli Dashboard (Jonli Metrikalar)
   - 8.2. Menyu va Taomlar Boshqaruvi
   - 8.3. Stop-List (Vaqtincha Tugagan Taomlar)
   - 8.4. Stollar, Xonalar va QR Stendlar Generatori
   - 8.5. Omborxona va Xom-ashyo (Inventory & Tex-Karta)
   - 8.6. Bronlar Taqvim Rejasi (Reservations Calendar)
   - 8.7. Moliya va Biznes Analitikasi (Financial Reports)
   - 8.8. Restoran Shaxsiy Brendingi va Mavzulari (Theme Engine)
   - 8.9. Xodimlar va Huquqlar (Staff & RBAC)
9. [Texnik Arxitektura va Ma'lumotlar Oqimi](#9-texnik-arxitektura-va-malumotlar-oqimi)
   - 9.1. Backend va API Servislari
   - 9.2. Real-vaqt Rejimi (WebSockets & Redis)
   - 9.3. Xavfsizlik va Ma'lumotlar Bazasining Tuzilishi

---

## 1. Loyiha Haqida Umumiy Tushuncha

**ZAAD** — O'zbekiston umumiy ovqatlanish bozoridagi eng og'riqli muammolar (ofitsiantlar yetishmasligi, buyurtmalarning chalkashishi, uzoq kutish, qog'oz cheklar yo'qolishi va tushum hisob-kitobidagi kamchiliklar)ni tubdan hal etuvchi yangi avlod avtomatlashtirilgan platformasi.

Tizim restoran ichidagi barcha ishtirokchilarni yagona zanjirga birlashtiradi:
```mermaid
graph LR
    A["Mijoz (Stoldagi QR)"] -->|Buyurtma beradi| B["KDS (Oshpaz Monitori)"]
    A -->|Ofitsiant chaqiradi| C["Telegram Bot / Ofitsiant Terminali"]
    B -->|Taom tayyor!| C
    B -->|Barcha cheklar| D["Kassa / POS Terminal"]
    D -->|To'lov qabul qiladi| E["Moliya & Analitika"]
    F["Restoran Boshqaruvchi"] -->|Menyu, Stollar, Xodimlar| D
```

Ushbu ekotizim tufayli:
- Mehmon hech qanday maxsus mobil ilova o'rnatmasdan, stoldagi QR kod orqali 10 soniyada buyurtma beradi.
- Oshpaz qog'ozsiz KDS ekranida buyurtmalarni ketma-ketlikda ko'radi.
- Ofitsiant qo'lidagi Telegram bot yoki planshet orqali taom tayyor bo'lishi bilanoq xabar oladi.
- Kassir va restoran egasi esa har bir so'm tushum va qoldiq mahsulotni to'liq nazorat qiladi.

---

## 2. Brend Dizayn Tizimi (Design System & Aesthetics)

ZAAD an'anaviy sovuq, quruq va ko'k rangli korporativ dasturlardan butunlay farq qiladi. Uning vizual tili **iliq mehmondo'stlik, Skandinaviya tozaligi va yapon minimalizmi** uyg'unligida yaratilgan.

### 2.1. Ranglar Palitrasi (Color Palette & Hex)

| Rang Nomi | Hex Kodi | Vazifasi & Qo'llanilishi |
| :--- | :--- | :--- |
| **Porcelain Base (Asosiy Fon)** | `#FDFCF8` | Barcha ekranlarning ko'zni toliqtirmaydigan iliq, tabiiy qog'ozsimon asosi. |
| **Soft Peach (Muloyim Shaftoli)** | `#FFE4E1` | Fon nurlari, yumshoq fon gradientlari va diqqatni tortuvchi aksentlar. |
| **Coral Primary (Asosiy Marjon)** | `#FFB7B2` | Brendning asosiy identifikatori, logotip foni, asosiy tugmalar (CTA) va belgilashlar. |
| **Deep Stone (Tosh Qorasi)** | `#292524` | Barcha asosiy sarlavhalar, matnlar, logotip harfi va kontrast elementlar. |
| **Muted Stone (Sokin Kulrang)** | `#78716C` | Ikkinchi darajali tushuntirish matnlari, sanalar, nofaol maydonlar. |
| **Soft Sage (Yalpiz / Orom Yashili)** | `#E8EFE8` | Yangi holat, tasdiqlangan buyurtmalar va ijobiy ko'rsatkichlar foni. |
| **Emerald Accent (Zangori Yashil)** | `#10B981` | Muvaffaqiyatli buyurtma, tayyor taom, "Savatchaga qo'shish" tugmasi, o'sish ko'rsatkichi. |
| **Soft Lavender (Muloyim Binafsha)** | `#EFEDF4` | Fonning pastki o'ng burchagidagi radial nurlar, balans yaratuvchi fon aksi. |
| **Pure Opaque White (Qat'iy Oq)** | `#FFFFFF` | **Barcha kartochkalar asosi.** Shaffofliksiz, 100% no-shaffof oq karta bo'lib, fon ranglari bilan qorishib ketmaydi. |
| **Border Stone (Chegara Chizig'i)** | `#E7E5E4` | Kartochkalar, jadvallar va ajratuvchilarning juda nozik (1px) chegaralari. |
| **Danger Rose (Ogohlantirish Qizili)** | `#EF4444` | Kechikkan chiptalar, bekor qilingan buyurtma, "Stop-list" holati. |

### 2.2. Tipografiya va Shriftlar (Typography Hierarchy)

Tizimda 3 ta ierarxik shrift oilasidan foydalaniladi:

1. **Outfit (Asosiy Display Shrift):**
   - *Og'irliklar:* 600 (SemiBold), 700 (Bold), 800 (ExtraBold), 900 (Black).
   - *Qo'llanilishi:* Barcha katta sarlavhalar (`H1`, `H2`, `H3`), taom nomlari, statistik yirik raqamlar, brend logotipi.
   - *Xususiyati:* Geometrik, zamonaviy, mehmondo'st va yuqori darajada o'qilishi oson.
2. **Plus Jakarta Sans (Funksional UI Shrift):**
   - *Og'irliklar:* 400 (Regular), 500 (Medium), 600 (SemiBold), 700 (Bold).
   - *Qo'llanilishi:* Butun interfeys matnlari, taom tarkibi, menyu narxlari, forma maydonlari, jadval ma'lumotlari, vaqt taymerlari.
   - *Xususiyati:* Kichik o'lchamlarda ham ravon o'qiladigan texnik mukammal shrift.
3. **Reenie Beanie (Qo'lyozma Aksent Shrifti):**
   - *Og'irlik:* 400 (Handwritten style).
   - *Qo'llanilishi:* "Tavsiya etamiz!", "Oshpazdan maxsus!", "Xit taom" kabi samimiy va insoniy teginish beruvchi stikerlar.

```css
/* Tipografik Ierarxiya */
--font-display: 'Outfit', sans-serif;
--font-ui: 'Plus Jakarta Sans', sans-serif;
--font-hand: 'Reenie Beanie', cursive;
```

### 2.3. Kartalar, Soya va Shaffoflik Standartlari

- **Solid Card Qoidasi:** Kartochkalar aslo xira yoki yarim-shaffof bo'lmasligi shart. Asos doimo `background-color: #FFFFFF !important;` bo'ladi.
- **Soya (Luxury Elevation):**
  - Oddiy karta: `box-shadow: 0 4px 20px -2px rgba(41, 37, 36, 0.05);`
  - Faol / Bosilgan karta: `box-shadow: 0 12px 32px -4px rgba(41, 37, 36, 0.10);`
- **Radius (Burchak Dumaloqligi):**
  - Katta konteynerlar va sahna bloklari: `border-radius: 32px;`
  - Taom va chipta kartalari: `border-radius: 20px` - `24px;`
  - Tugmalar va pill-teglar: `border-radius: 9999px;` (to'liq dumaloq).

### 2.4. Ikonkalar va Grafika Uslubi

- Bolalarbop emojilar o'rniga faqat **Lucide Icons** va **Pure SVG** vektor grafikalaridan foydalaniladi (2px yoki 2.5px stroke width).
- Barcha ikonka konteynerlari mos fonli kichik kvadrat yoki doiralar ichiga o'raladi (masalan, yashil ikonka uchun `#DCFCE7` fon).

---

## 3. Asosiy Landing Sahifasi (zaad.uz Marketing Portali)

`frontend/landing` qismida joylashgan bosh sahifa restoran egalarini loyiha bilan tanishtirish va 14 kunlik bepul sinovga jalb etish uchun xizmat qiladi:

1. **Hero Section:**
   - "Restoran boshqaruvida yangi davr" shiori.
   - 3 soniyali video/animatsion ko'rinish.
   - "14 Kun Bepul Sinab Ko'ring" bosh tugmasi.
2. **Jonli Restoran Simulyatori (Live Simulator):**
   - Mehmon telefoni (QR skaner) va Oshpaz monitori (KDS) yonma-yon interaktiv ko'rsatiladi.
   - Mehmon taom tanlab buyurtma berishi bilan ekranning narigi tomonidagi KDSda chipta paydo bo'lishi jonli animatsiya qilinadi.
3. **Foyda Kalkulyatori (ROI & Revenue Calculator):**
   - Restoran egasi stollar soni va o'rtacha chekni kiritadi.
   - Tizim 1 oyda qancha vaqt tejalishini va daromad necha foizga oshishini hisoblab beradi.
4. **Ro'yxatdan O'tish Modali (RegisterModal):**
   - Restoran nomi, rahbar ismi, telefon raqami, manzil va oshxona turi kiritiladi.
   - Tugma bosilishi bilan avtomatik tarzda restoranning shaxsiy admin domeni va demo ma'lumotlari yaratiladi.

---

## 4. Mijoz QR Menyu Tizimi (Customer Web App)

`frontend/customer` — mehmonlar uchun mo'ljallangan mobil veb-ilova. U **PWA** va **Telegram WebApp** standartlariga to'liq javob beradi.

### 4.1. Stol va Xona bo'yicha kirish (Zero-friction)
- URL formati: `https://zaad.uz/r/{restoran_id}/t/{stol_id}` yoki `https://zaad.uz/r/{restoran_id}/room/{xona_id}`.
- Mehmon kamera orqali QR kodni ochganida, tizim avtomatik tarzda restoran nomi va stol raqamini taniydi (masalan: *"Rayhon Choyxonasi • 7-Stol"*).
- Ilova yuklab olish yoki ro'yxatdan o'tish mutlaqo talab etilmaydi!

### 4.2. Interaktiv Taomlar Menyusi & Filtrlar
- **Kategoriyalar lentasi:** Qovurma taomlar, Sho'rvalar, Shashliklar, Salatlar, Ichimliklar, Shirinliklar.
- **Qidiruv:** Harflarni kiritish bilan bir zumda filtrlanadi.
- **Taom kartochkasi:**
  - Katta sifatli fotosurat.
  - Taom nomi va grammaj/kaloriya ma'lumoti.
  - Narxi (masalan: `45 000 so'm`).
  - Tarkibi (go'sht, ziravorlar, qo'shimchalar).
  - Tayyorlanishning taxminiy vaqti (masalan: `15-20 daqiqa`).

### 4.3. Savatcha, Porsiyalar va Maxsus Istaklar
- **Porsiya tanlash:** 1 porsiya, 0.7 porsiya yoki Maxsus katta tovoq.
- **Modifikatorlar:** Gazli/gazsiz, muzli, achchiq/achchiqsiz.
- **Izoh maydoni:** Mehmon har bir taom tagiga istak yozishi mumkin (masalan: *"Iltimos, piyoz solinmasin"*).
- **Hisob-kitob:** Taomlar summasi + Restoranning xizmat haqi foizi avtomatik qo'shilib, yakuniy summa shaffof ko'rinadi.

### 4.4. Jonli Buyurtma Kuzatuvi (Real-time Status)
Mehmon "Buyurtma berish" tugmasini bosgach, ekranda jonli progress-bar paydo bo'ladi:
1. `Qabul qilindi` ⚪
2. `Oshxonada tayyorlanmoqda` 🟡 (Oshpaz tayyorlashni boshlaganda)
3. `Taom tayyor bo'ldi` 🟢 (Oshpaz monitorida tugatilganida)
4. `Stolga yetkazildi` 🍽️

### 4.5. Ofitsiant Chaqirish va Hisob So'rash
Ekran pastida doimiy 2 ta qulay tezkor tugma mavjud:
- 🔔 **Ofitsiantni chaqirish:** Bir marta bosilsa, ofitsiant botiga "Stol #7 ofitsiant chaqirmoqda" signali yuboriladi.
- 🧾 **Hisobni so'rash:** Kassaga va ofitsiantga mehmon ketishga tayyorligi haqida bildirishnoma boradi.

### 4.6. Stol va Xonani Bron Qilish (Reservation)
Mehmonlar uydan turib ham restoranning rasmiy sahifasiga kirib (`/r/{rid}/book`):
- Ochiq sanani va vaqtni tanlaydi;
- Mehmonlar sonini ko'rsatadi;
- Zallar (Asosiy zal, Terassa, VIP xona) fotosuratlarini ko'rib, stolni band qiladi.

---

## 5. Oshxona Monitor Tizimi — KDS (Kitchen Display System)

`frontend/admin/src/pages/Kitchen.tsx` hamda to'liq ekranli `/standalone/kitchen` marshrutida ishlovchi oshpazlar ekrani. Bu planshet, televizor yoki sensorli monoblokda 24/7 ishlaydi.

### 5.1. KDS Maqsadi va Ekranning Tuzilishi
KDS oshxonadagi barcha qog'oz cheklar o'rnini bosadi. Buyurtmalar kelib tushishi bilan ekranda alohida interaktiv kartochkalar (chiptalar) ko'rinishida paydo bo'ladi.

### 5.2. Chiptalar (Tickets) Ierarxiyasi va Vaqt Taymeri
Har bir chiptaning boshida:
- **Buyurtma raqami:** `#108`
- **Stol / Xona nomi:** `Stol #4 (Asosiy Zal)`
- **Ofitsiant ismi:** `Sardor K.`
- **Jonli Sekundomer (Elapsed Timer):** Buyurtma kelgan daqiqadan boshlab soniyalab hisoblaydi.
  - *0 - 10 daqiqa:* Yashil chegara (Meyorida).
  - *10 - 20 daqiqa:* Sariq chegara (Diqqat).
  - *20+ daqiqa:* Miltillovchi qizil chegara (Kechikmoqda!).

### 5.3. Alohida Taomlarni Belgilash (Item-by-Item)
Oshpaz butun buyurtmani birdaniga emas, har bir taom pishgan sari ustiga bosib belgilashi mumkin:
- [x] 2x To'y Oshi — **Tayyor** (ustidan chiziladi)
- [ ] 1x Qozon Kabob — **Pishmoqda**

Barcha taomlar tayyor bo'lgach, "HAMMASI TAYYOR" tugmasi bosiladi va chipta "Tugatilganlar" ro'yxatiga o'tadi.

### 5.4. Tovushli Xabarnomalar va WebSocket
Yangi buyurtma tushgan lahzada KDS karnaylaridan yoqimli, jarangdor "Ding-dong" tovushi yangraydi. Bu oshpaz ekranga qaramay turgan bo'lsa ham, darhol e'tiborini qaratishini ta'minlaydi. Aloqa uzluksiz WebSocket orqali 0.1 soniyada amalga oshadi.

### 5.5. Sexlar (Station) bo'yicha Filtrlash
Katta restoranlarda bitta oshxona emas, balki bir nechta sexlar bo'ladi. KDS yuqorisidagi filtr orqali oshpaz o'ziga tegishli buyurtmalarni ajratib oladi:
- `Hammasi` | `Issiq Taomlar` | `Mangal / Shashlik` | `Salatlar & Sovuq gazaklar` | `Bar & Ichimliklar`.

---

## 6. Kassa va POS Terminal Tizimi (Kassa & Billing)

`frontend/admin/src/pages/PosTerminal.tsx` va `/standalone/pos` — kassir va administratorning yuragi hisoblangan to'liq quvvatli savdo nuqtasi.

### 6.1. Zallar va Stollar Xaritasi (Interactive Floor Map)
Kassa ekranining chap tomonida restoranning real joylashuvi ko'rinadi:
- 🟢 **Yashil stol:** Bo'sh (Mehmon o'tirishi mumkin).
- 🔴 **Qizil stol:** Band va buyurtma berilgan (Ichidagi jami summa ko'rsatiladi).
- 🟡 **Sariq stol:** Mehmon hisob so'ragan (Kassir e'tiborini kutmoqda).
- 🔵 **Moviy stol:** Bron qilingan.

### 6.2. Tezkor Buyurtma Olish (POS Order Creation)
Ofitsiant orqali emas, to'g'ridan-to'g'ri kassadan buyurtma olish (masalan, Fast-Food, Bar yoki olib ketish — Takeaway uchun):
- Sensorli menyudan taomlar bir marta bosish bilan savatchaga qo'shiladi.
- Taom soni `+` va `-` tugmalari orqali soniyada o'zgartiriladi.

### 6.3. Hisob-Kitob va To'lov Turlari
Mijoz to'lov qilishga kelganida, kassir quyidagi usullardan birini yoki bir nechtasini tanlaydi:
- **Naqd pul:** Mijoz bergan summa kiritiladi, tizim avtomatik qaytim (sdacha)ni hisoblaydi.
- **Plastik karta:** Uzcard yoki Humo terminali orqali.
- **Click / Payme:** Tizim ekranda bir martalik to'lov QR kodini chiqarib beradi.
- **Aralash to'lov (Split Payment):** Masalan, hisob `200 000 so'm` bo'lsa, `100 000 so'm` naqd, `100 000 so'm` karta orqali qabul qilinishi mumkin.
- **Nasiya / Doimiy mijoz hisobi:** Mijoz profiliga qarz sifatida yozib qo'yish imkoniyati.

### 6.4. Chegirmalar, Promokodlar va Xizmat Haqi
- Doimiy mijozlar uchun 5%, 10%, 20% avtomatik chegirmalar.
- Maxsus promokod kiritish maydoni.
- Restoran xizmat haqi (Service %)ni hisobga olish yoki kerak bo'lsa (VIP mehmonlarga) olib tashlash tugmasi.

### 6.5. Chek Chop Etish (Thermal Printer 58mm/80mm)
- Kassir "Hisob cheki" (Pre-check) yoki "To'lov cheki" (Fiscal / Final Receipt) tugmasini bosishi bilanoq, ulangan termal chek printeriga ESC/POS buyrug'i yuboriladi.
- Chekda restoran nomi, manzili, stol raqami, taomlar ro'yxati, ofitsiant ismi, xizmat haqi va QR kodli minnatdorchilik yozuvi aks etadi.

### 6.6. Kassa Smenalari (Shift Management & Z-Otchyot)
- **Smena ochish:** Kassir ish boshida seyfdagi boshlang'ich naqd pul qoldig'ini kiritadi.
- **Kun davomida kassa operatsiyalari:** Kassadan pul olish (Inkassatsiya, xarajat) va pul kiritish.
- **Smena yopish & Z-Otchyot:** Kun oxirida jami naqd pul, terminal tushumi, Click/Payme va umumiy savdo bo'yicha to'liq hisobot chiqariladi. Kamomad yoki ortiqcha mablag' avtomatik ko'rsatiladi.

---

## 7. Ofitsiant Terminali va Telegram Bot Ekotizimi

### 7.1. Veb Ofitsiant Terminali
`frontend/admin/src/pages/WaiterTerminal.tsx` — ofitsiantlar o'z telefonlarida yoki restoranning kichik planshetlarida ochib yuradigan qulay mobil interfeys.
- Ofitsiant faqat o'ziga biriktirilgan stollarni ko'radi.
- Mehmon chaqirganda telefon tebranadi (vibratsiya).
- Stolga yangi taom qo'shish yoki bekor qilish imkoniyati.

### 7.2. Telegram Ofitsiant Boti (Ikki Tomonlama IPC)
`bot_runner/` moduli orqali ishlaydigan rasmiy Telegram bot:
- **Tezkor PUSH xabar:**
  > 🔔 **Stol #4 xabari:**
  > Oshpaz: *"2x To'y Oshi tayyor bo'ldi! Darhol oling."*
- **Mehmon chaqiruvi:**
  > 🏃 **Stol #9 ofitsiantni kutmoqda!**
- **Buyurtma qabul qilish:** Ofitsiant bot ichidan turib ham stol buyurtmalarini tasdiqlashi mumkin.

---

## 8. Restoran Boshqaruv Paneli (Restaurant Admin Panel)

Restoran egasi va boshqaruvchilar uchun yaratilgan to'liq kompyuter boshqaruv tizimi (`frontend/admin/src/pages`).

### 8.1. Boshqaruv Paneli Dashboard (Jonli Metrikalar)
- **Kunlik tushum:** Real vaqtdagi kassa aylanmasi.
- **Faol buyurtmalar soni:** Ayni paytda oshxona va stollarda qancha mehmon borligi.
- **O'rtacha chek miqdori.**
- **Top taomlar reytingi:** Bugun eng ko'p sotilgan taomlar.

### 8.2. Menyu va Taomlar Boshqaruvi (`Menu.tsx`)
- Yangi taom qo'shish, tahrirlash, o'chirish.
- Taomga chiroyli rasm yuklash (avtomatik siqiladi va optimallashadi).
- Taom tarkibi, kaloriya, tayyorlanish vaqtini kiritish.
- Modifikatorlar to'plami (masalan: *"Qo'shimcha pishloq +5000", "Achchiq sous +3000"*).

### 8.3. Stop-List (Vaqtincha Tugagan Taomlar)
Agar oshxonada masalliq tugasa, oshpaz yoki menejer menyuni o'chirib tashlamaydi. Taom yonidagi tugma bosiladi va u **"Stop-list"**ga tushadi:
- Mehmon QR kodni ochganida, bu taom ustida "Vaqtincha tugagan" yozuvi chiqadi va buyurtma berib bo'lmaydi.
- Mahsulot kelishi bilan bitta tugma orqali yana faollashtiriladi.

### 8.4. Stollar, Xonalar va QR Stendlar Generatori (`TablesAndRooms.tsx`)
- Zallarni sozlash (Asosiy zal, Bog', Chortoq, 2-qavat, VIP kabinetlar).
- Stollar raqami va sig'imini belgilash (2 kishilik, 4 kishilik, 10 kishilik).
- **Yagona tugma orqali QR Kod yaratish:**
  - Tizim restoranning logotipi tushirilgan, o'zbek tilidagi chiroyli dizayndagi stol QR stendlarini **PDF / SVG formatida chop etishga tayyorlab beradi**.

### 8.5. Omborxona va Xom-ashyo (`Inventory.tsx` & Tex-Karta)
- **Xom-ashyo bazasi:** Go'sht, guruch, yog', sabzi, un, shakar va h.k.
- **Texnologik karta (Retseptura):**
  - Masalan, 1 porsiya "Osh" uchun:
    - Go'sht: 0.150 kg
    - Guruch: 0.200 kg
    - Yog': 0.050 litr
- **Avtomat hisobdan chiqarish (Auto-deduction):** Kassada 10 ta osh sotilishi bilan ombordan 1.5 kg go'sht va 2 kg guruch avtomatik kamayadi.
- **Kritik qoldiq ogohlantirishi:** Masalliq 5 kg dan kam qolsa, omborchiga signal boradi.

### 8.6. Bronlar Taqvim Rejasi (`Reservations.tsx`)
- Sana va soatlar bo'yicha interaktiv taqvim jadvali.
- Mijozning ismi, telefon raqami, kishi soni va oldindan qoldirilgan depozit summasi nazorati.

### 8.7. Moliya va Biznes Analitikasi (`Analytics.tsx`)
- Kunlik, haftalik, oylik va yillik tushum grafiklari.
- Xarajatlar daftari (Ijara, oylik maoshlar, kommunal to'lovlar).
- **Ofitsiantlar samaradorligi:** Qaysi ofitsiant qancha savdo qildi va necha daqiqada stolga xizmat ko'rsatdi.
- **Eng serdaromad soatlar (Peak Hours):** Restoranda mijozlar eng ko'p keladigan vaqt tahlili (masalan: 12:30 - 14:00 va 19:00 - 21:30).

### 8.8. Restoran Shaxsiy Brendingi va Mavzulari (`Theme.tsx`)
Har bir restoran o'ziga xos atmosferaga ega. Ushbu bo'limda:
- Restoran o'z logotipini yuklaydi.
- Asosiy brend rangini tanlaydi (masalan: Milliy taomlar uchun oltin/jigarrang, kofe-bar uchun zumrad yashil, zamonaviy lounge uchun qora/marjon).
- QR menyuda aynan shu ranglar aks etadi.

### 8.9. Xodimlar va Huquqlar (`Settings.tsx` & RBAC)
- **Menejer:** Barcha sozlamalar, hisobotlar va menyuga to'liq kirish.
- **Kassir:** Faqat Kassa (POS), to'lov olish va smena yopishga ruxsat.
- **Oshpaz:** Faqat KDS ekraniga ruxsat.
- **Ofitsiant:** Faqat o'z stollari va ofitsiant terminaliga ruxsat.

---

## 9. Texnik Arxitektura va Ma'lumotlar Oqimi

```
[Mijoz Telefoni]       [Oshpaz KDS]       [Kassir POS]       [Telegram Bot]
       │                    │                  │                   │
       ▼                    ▼                  ▼                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Nginx Reverse Proxy & SSL                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   FastAPI Asinxron Backend (Python 3.12)              │
│  - REST API Routers (/api/customer, /api/pos, /api/kitchen, /api/admin)│
│  - WebSocket Hub (/ws/{restaurant_id})                                 │
│  - Token Auth (JWT, RBAC)                                              │
└──────────────┬────────────────────┬────────────────────┬───────────────┘
               │                    │                    │
               ▼                    ▼                    ▼
┌──────────────────────┐ ┌────────────────────┐ ┌────────────────────────┐
│  PostgreSQL Database │ │   Redis Pub/Sub    │ │   Telegram IPC Runner  │
│  (SQLAlchemy Async)  │ │ (Live Sync & Cache)│ │  (Aiogram / Bot Engine)│
└──────────────────────┘ └────────────────────┘ └────────────────────────┘
```

### 9.1. Backend va API Servislari
- **Til & Freymvork:** Python 3.12, FastAPI (yuqori unumdor asinxron tizim).
- **ORM:** SQLAlchemy 2.0 (asyncpg drayveri orqali non-blocking so'rovlar).
- **Ma'lumotlar bazasi:** PostgreSQL (tranzaksiyalar xavfsizligi va ACID kafolati).
- **Kesh & Xabarlar navbati:** Redis (WebSocket xabarlarini tezkor tarqatish).

### 9.2. Real-vaqt Rejimi (WebSockets & Redis)
Restorandagi hodisalar soniyalar ichida yuz beradi. Shuning uchun:
- Mijoz buyurtma bergan lahzada `ws.broadcast({"event": "NEW_ORDER", ...})` chaqiriladi.
- KDS ekrani va Kassa terminali sahifani yangilamasdan (refresh-siz) o'z holatini o'zgartiradi.

### 9.3. Xavfsizlik va Ma'lumotlar Bazasining Tuzilishi
- Har bir restoran ma'lumotlari qat'iy ajratilgan (`tenant_id` / `restaurant_id`).
- Parollar xeshlanishi: `bcrypt`.
- Sessiyalar: `JWT Bearer Tokens` muddati va yangilanishi bilan.

---

## Xulosa

**ZAAD.uz** — bu shunchaki onlayn menyu emas. Bu restoranning barcha ichki bo'g'inlarini (mehmon, ofitsiant, oshxona, kassa, omborxona va rahbariyat) bir-biriga uzluksiz bog'lovchi, vaqt va mablag'ni tejovchi, insoniy xatoliklarni nolga tushiruvchi **yaxlit aqlli restoran boshqaruv tizimidir**.
