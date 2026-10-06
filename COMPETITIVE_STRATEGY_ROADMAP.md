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

### 1-BOSQICH: Offline Rejim va Zaxira Tizimi (HOZIR BOSHLANADI)
**Muammo:** Internet uzilsa yoki Wi-Fi o'chsa, restoran ishi to'xtab qolmasligi shart (VKassa'ning asosiy ustunligi).
* **Texnik yechim:**
  1. `frontend/admin` (POS & Waiter Terminal) va `frontend/customer` uchun **IndexedDB Offline Queue** arxitekturasini yaratish.
  2. Menyu va stollar holatini brauzer xotirasiga keshlab qo'yish (offline rejimda menyu yo'qolib qolmaydi).
  3. Internet uzilganda buyurtmalarni lokal navbatga olish (`OFFLINE_SAVED`) va ekranda aniq sariq indikator chiqarish.
  4. Internet qaytishi bilan avtomatik orqa fonda backendga sinxronizatsiya (`Auto-Sync Engine`) va kassa chekiga chiqarish.

---

### 2-BOSQICH: Fiskalizatsiya va Soliq (DSQ / OFD) Muvofiqligi
**Muammo:** Rasmiy restoranlar DSQ talabi bo'yicha chekda fiskal QR kod va fiskal belgi talab qiladi.
* **Texnik yechim:**
  1. `backend/services/fiscal_service.py` moduli — O'zbekiston MXIK (ИКПУ) kodlari, QQS (NDS) stavkalari va to'lov turlarini qo'llab-quvvatlash.
  2. Virtual Kassa API integratsiyasi (Multikassa / Prosklad / MySoliq API drayveri).
  3. Termal printer chekiga fiskal QR-kod va fiskal rekvizitlarni chop etish formati.

---

### 3-BOSQICH: Narxlar, "White-Glove" Onboarding va Birinchi 5 ta Pilot
**Muammo:** Ishonch kamligi, real keyslarning yo'qligi va restoran egalarining texnik bo'lmaganligi.
* **Amaliy yechim:**
  1. **"Birinchi 5 ta Pilot" dasturi:** 3-5 ta restoran/choyxonaga 30 kun mutlaqo bepul to'liq ekotizim o'rnatib berish, evaziga haqiqiy videolavha, foto va o'lchangan metrikalarni ("Ofitsiant tezligi +45%, xatolar 0%") olish.
  2. **1 soatda o'rnatish kafolati:** Restoranga borib, stollarga QR stikerlarni yopishtirish, ofitsiantlar telefoniga Telegram botni 15 daqiqada ulab o'rgatish.
  3. Shaffof narxlar:
     - **START (Kichik kafelar):** 199 000 so'm / oy
     - **BUSINESS (To'liq KDS + Telegram Bot):** 399 000 so'm / oy
     - **PREMIUM (VIP xonalar + Ombor + Analitika):** 699 000 so'm / oy

---

### 4-BOSQICH: Yetkazib berish (Delivery) va Yirik Kassalar Bilan Bog'lanish
* Uzum Tezkor / Yandex Eats webhook integratsiyasi.
* iiko/R-Keeper ishlatuvchi restoranlar uchun "Faqat Smart QR & Telegram Bot" plagin rejimi (SmartMenu nishasini tortib olish).

---

## 4. Nazorat va Metrikalar (KPI)

1. **Offline ishlash barqarorligi:** 0 ta yo'qolgan buyurtma (100% zaxiralash).
2. **Pilot konversiyasi:** 5 ta pilot restorandan kamida 4 tasi pullik obunaga o'tishi.
3. **NPS (Mehmonlar qoniqishi):** QR menyu orqali buyurtma berish qulayligi > 95%.
