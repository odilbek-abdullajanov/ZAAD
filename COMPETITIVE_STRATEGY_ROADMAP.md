# ZAAD.UZ — Raqobatbardoshlik va Bozor Monopoliyasi Strategik Yo'l Xaritasi (Roadmap)

> **Hujjat maqsadi:** Toshkent va O'zbekiston bozoridagi to'g'ridan-to'g'ri (VKassa, Unipos, Urest, AliPos) va bilvosita (SmartMenu, BROS, iiko/Jowi) raqobatchilarga qarshi ZAAD ekotizimining ustunligini ta'minlash, zaif tomonlarni yopish va aniq harakatlar rejasini amalga oshirish.

---

## 1. Bozordagi Raqobatchilar Matritsasi

| Raqobatchi | Kuchli tomonlari | Zaif tomonlari | ZAAD uchun imkoniyat |
|---|---|---|---|
| **VKassa (vkassa.uz)** | Offline rejim, 99k-599k tariflar, uskunani yetkazib berish | Faqat Toshkent, qimmat hardware sotishga urg'u, Telegram bot faqat mijoz buyurtmasi uchun | Ofitsiant uchun professional push-bot, VIP xona/depozit va nolinchi uskuna xarajati |
| **Unipos (Mostbyte)** | DSQ/OFD fiskalizatsiya, Uzum Tezkor, yirik mijozlar (Turkiston, LevelUp) | Qimmat, og'ir interfeys, ilova o'rnatish shart, choyxona/VIP segmentiga moslashmagan | Zero-friction (hech narsa o'rnatilmaydi), chaqmoqdek tezlik, choyxona va milliy taomlar nishasi |
| **Urest (urest.uz)** | Respublika bo'ylab faol, tex-karta va ombor kuchli | Eski dizayn, mobil tajriba sust, ofitsiant bilan mijoz aloqasi yo'q | Zamonaviy dizayn (Japandi/Coral), real-time KDS va Telegram ofitsiant aloqasi |
| **SmartMenu** | 500+ restoran, iiko/Poster/Jowi bilan integratsiya | Faqat QR menyu (kassasi yo'q), yuqori komissiya yoki abonent to'lovi | To'liq yaxlit ekotizim (QR + KDS + POS + Ofitsiant Bot bir joyda) |
| **BROS (bros.uz)** | Choyxona va kafelarga yo'nalgan | Texnologik jihatdan zaif, AI va kengaytirilgan analitika yo'q | AI tavsiyalar, zamonaviy sensor KDS, VIP depozit boshqaruvi |

---

## 2. ZAAD'ning Strategik Pozitsiyasi: "Choyxona, VIP Kabinetlar va Milliy Restoranlar Qiroli"

Katta fast-food tarmoqlari (iiko / R-Keeper) birdaniga o'tmaydi. Bizning **asosiy strategik nishamiz**:
1. **Choyxonalar va Milliy Taomlar maskanlari** (Toshkent va viloyatlar)
2. **VIP kabinetli va shinam xonali restoranlar**
3. **Shahar tashqarisidagi dam olish zonalari (Bo'stonliq, Chimyon, sohil bo'yi kafelari)**

### Nega aynan bu segment?
* Bu maskanlarda ofitsiantlar doim uzoqda bo'ladi, mehmonlar ofitsiantni topolmay asabiylashadi.
* ZAAD stoldagi QR orqali ofitsiant chaqiruvi, hisob so'rovi va to'g'ridan-to'g'ri Telegram push signalini beradi.
* VIP xonalar uchun alohida QR, bron kalendari va depozit nazorati raqobatchilarda deyarli yo'q.

---

## 3. Asosiy 4 Bosqichli Amaliy Reja (Execution Plan)

```mermaid
graph TD
    A[1-QADAM: Offline Rejim va PWA Sync] --> B[2-QADAM: Fiskalizatsiya va DSQ Moduli]
    B --> C[3-QADAM: Narxlar, Onboarding va 5 ta Pilot Restoran]
    C --> D[4-QADAM: Yetkazib berish va Tarmoqli Kengayish]
```

---

### 1-BOSQICH: Offline Rejim va Zaxira Tizimi (TUGALLANDI ✓)
**Muammo:** Internet uzilsa yoki Wi-Fi o'chsa, restoran ishi to'xtab qolmasligi shart (VKassa'ning asosiy ustunligi).
* **Amalga oshirilgan texnik yechim:**
  1. `frontend/admin` (POS & Waiter Terminal) uchun **IndexedDB Offline Queue** (`zaad_pos_offline_v1`) arxitekturasi yaratildi.
  2. Menyu va stollar holati brauzer xotirasiga keshlanadi (internet uzilganda ham menyu to'liq ishlaydi).
  3. Internet uzilganda buyurtmalar lokal navbatga olinadi (`OFFLINE_SAVED`) va ekranda aniq sariq indikator (`OfflineStatusBadge` / `OfflineBanner`) chiqariladi.
  4. Internet qaytishi bilan avtomatik orqa fonda backendga sinxronizatsiya (`Auto-Sync Engine`) va kassa chekiga chiqarish.

---

### 2-BOSQICH: Fiskalizatsiya va Soliq (DSQ / OFD) Muvofiqligi (TUGALLANDI ✓)
**Muammo:** Rasmiy restoranlar DSQ talabi bo'yicha chekda fiskal QR kod, 12 xonali fiskal belgi (ФП) va MXIK talab qiladi.
* **Amalga oshirilgan texnik yechim:**
  1. `backend/services/fiscal_service.py` moduli — O'zbekiston MXIK (ИКПУ: `10802001001000000` va h.k.) katalogi, QQS (NDS: 0% yoki 12%) hisobi, 12 xonali Fiskal belgi (ФП) hisoblash algoritmi va rasmiy `https://ofd.soliq.uz/check?...` QR-kod generatori.
  2. Buyurtma to'langanda avtomatik DSQ OFD ma'lumotlarini `order.payment_metadata["fiscal_data"]` ga yozish va `POST /api/admin/orders/{id}/fiscalize` qayta ro'yxatga olish endpointi.
  3. Restoran admin panelida (`Settings.tsx` -> "To'lovlar" bo'limi) **Fiskalizatsiya va Soliq (DSQ / OFD) Moduli** sozlamalari (STIR/INN, yuridik korxona nomi, manzil, FM seriya, QQS, standart MXIK kodi, Virtual kassa drayveri).
  4. Termal printer cheki (`PosReceipt.tsx` 80mm / 58mm / A4) rasmiy Davlat Soliq Qo'mitasi talabidagi rekvizitlar, STIR, FM seriya, har bir taom uchun MXIK kodi, ФП belgisi va **"📲 Soliq mobil ilovasida skanerlang va 1% keshbek oling!"** bloki bilan ta'minlandi.

---

### 3-BOSQICH: Narxlar, "White-Glove" Onboarding va Birinchi 5 ta Pilot (TUGALLANDI ✓)
**Muammo:** Ishonch kamligi, real keyslarning yo'qligi va restoran egalarining texnik bo'lmaganligi.
* **Amalga oshirilgan texnik va amaliy yechim:**
  1. **Raqobatbardosh va shaffof narxlar modeli joriy qilindi:**
     - **START (Kichik kafelar & Fast-food):** 199 000 so'm / oy (14 kun bepul sinov, cheksiz stollar, POS kassa, DSQ soliq cheki).
     - **BUSINESS (Restoran & Choyxona ⭐):** 399 000 so'm / oy (Oshpaz KDS ekrani, Ofitsiant Telegram bot 2.0, Offline zaxira, moliyaviy hisobotlar).
     - **PREMIUM (VIP Kabinetlar, Ombor & Tarmoqlar 👑):** 699 000 so'm / oy (VIP xonalar va depozit boshqaruvi, bron kalendari, ombor va tex-kartalar, shaxsiy menejer va joyida bepul o'rnatish).
  2. **Landing sahifada "Toshkentdagi Ilk 5 ta Pilot Restoran" maxsus dasturi:**
     - 30 kun mutlaqo bepul to'liq ekotizim + mutaxassisimiz 1 soatda borib o'rnatib berish kafolati (`Pricing.tsx`).
  3. **Backend Onboarding moduli (`backend/routers/onboarding.py`):**
     - `POST /api/admin/onboarding/seed-template` — 1 bosishda restoranga 14 ta haqiqiy milliy taom (Toshkent to'y oshi, Qozon kabob, G'ijduvon shashlik, Manti, Lag'mon va h.k.), rasmiy DSQ MXIK kodlari, 10 ta stol va 3 ta VIP xonani yuklash.
     - `GET /api/admin/onboarding/qr-sheets` — barcha stollar va xonalar uchun chop etishga tayyor QR-kartochkalar ma'lumotlari.
  4. **Admin "1 Soatda Restoranni Ishga Tushirish" Ustasi (`OnboardingWizard.tsx`):**
     - Boshqaruv panelida 4 qadamli progress indikatori, 1-bosishda shablon yuklash va A4/termal formatda barcha QR stikerlarni chop etish oynasi (`window.print()`).
  5. **Savdo va O'rnatish Qo'llanmasi (`PILOT_ONBOARDING_GUIDE.md`):**
     - 1-soatlik joyiga borib o'rnatish protokoli (0–60 daqiqa).
     - Restoran egasi bilan muzokara va e'tirozlarga javoblar (Pitch & Objection Handling).
     - Ofitsiant, kassir va oshpaz uchun 10 daqiqalik tezkor eslatma.
     - 30 kunlik rasmiy pilot memorandumi shabloni.

---

### 4-BOSQICH: Yetkazib berish (Delivery) va Yirik Kassalar Bilan Bog'lanish (TUGALLANDI ✓)
1. **Uzum Tezkor & Yandex Eats Webhook Integratsiyasi:**
   - Universal qabul qilish marshruti: `POST /api/integrations/delivery/webhook/{restaurant_id}/{provider}` (`backend/routers/integrations.py`).
   - Avtomatik agregator buyurtmalarini qabul qilish (`backend/services/delivery_service.py`): tashqi taom nomlari va narxlarini avtomatik qatorlarga aylantirish, MXIK catering kodlarini biriktirish.
   - Oshxona KDS va Kassir POS-iga real-vaqtda bildirishnoma va tovushli qo'ng'iroq yuborish.
2. **KDS va Buyurtmalar Panelida Vizual Ajratish:**
   - Oshxona ekranida (`Kitchen.tsx`): `🟣 Uzum Tezkor #ID`, `🟡 Yandex Eats #ID` va `🛵 Dostavka` rangli yorliqlari hamda mijoz yetkazish manzili to'g'ridan-to'g'ri oshpazga ko'rinadi.
   - Buyurtmalar panelida (`Orders.tsx`): Yetkazib berish xizmati turi, mijoz manzili, kuryer ismi va telefon raqami ko'rsatiladi.
3. **iiko / R-Keeper / 1C "Smart QR & Telegram Bot" Plagin Rejimi (SmartMenu Nishasi):**
   - Restoranning ishlash rejimi tanlovi (`operating_mode`):
     - `To'liq Ekotizim` (ZAAD POS + KDS + QR + Ofitsiant).
     - `Smart QR & Waiter Plagin` (Faqat stol QR menyu va ofitsiant chaqiruv).
   - Stoldan berilgan buyurtmalarni restoranning mavjud tashqi kassa serveriga avtomatik webhook orqali uzatish (`notify_external_pos_webhook`).
   - Admin Sozlamalari panelida ("Yetkazib Berish & iiko") ulanishni tekshirish uchun "Ulanishni Sinash (Test Ping)" tugmasi.
4. **O'z Kuryerini Biriktirish va Boshqarish:**
   - `POST /api/integrations/admin/orders/{order_id}/courier` orqali kuryer ismi, telefon raqami va taxminiy daqiqalarni biriktirish.

---

## 4. Nazorat va Metrikalar (KPI)

1. **Offline ishlash barqarorligi:** 0 ta yo'qolgan buyurtma (100% zaxiralash).
2. **Pilot konversiyasi:** 5 ta pilot restorandan kamida 4 tasi pullik obunaga o'tishi.
3. **NPS (Mehmonlar qoniqishi):** QR menyu orqali buyurtma berish qulayligi > 95%.
