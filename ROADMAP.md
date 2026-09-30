# 🗺️ ZAAD (Online Dasturxon) — Loyiha Yo'l Xaritasi (Roadmap)

> **Platforma:** ZAAD (Online Dasturxon) — Multi-Tenant Restoran Boshqaruv & Smart QR/NFC SaaS Ekotizimi  
> **Status:** Ishlab chiqish va bozorga integratsiya jarayonida  
> **Oxirgi yangilanish:** 2026-yil sentabr  

---

## 📌 Rejalar Arxitekturasi

Platformaning barqaror rivojlanishi ikki strategik bosqichga ajratilgan:
1. **Bosqich 1.0 (Bozorga tezkor kirish va Onboarding):** Restoranlarni platformaga tez jalb qilish, ularning eng og'riqli muammolarini (chek chiqarish, ofitsiant chaqirish, menyu kiritish) hal qilish orqali tizimga bog'lash.
2. **Bosqich 2.0 (Masshtablash va Enterprise Ekotizim):** 50+ restoranlar darajasiga yetganda tarmoqli boshqaruv, ombor kalkulyatsiyasi, geolokatsion agregator (Discovery) va B2B ta'minot bozorini yo'lga qo'yish.

---

## 🟢 BOSQICH 1.0: Bozorga Tezkor Kirish & Restoranlarni Jalb Qilish (Hozirgi Bosqich)

Ushbu bosqichning asosiy maqsadi — restoran egalariga platformaning darhol seziladigan amaliy foydasini ko'rsatish va ulanish jarayonini (Onboarding) bir necha daqiqaga tushirish.

### 1.1. 🖨️ Kassa va Oshxona Chek Printeri (Thermal ESC/POS 58mm/80mm)
* **Vazifa:** Buyurtma tushishi bilan kassa yoki oshxona printeridan avtomatik ravishda qog'oz chek chop etish.
* **Qo'llab-quvvatlash:** Web Print API, Raw ESC/POS buyruqlari, USB/LAN/Bluetooth printerlar.
* **Natija:** Oshpazlar sensorli ekranlarga qaramasdan odatiy qog'oz cheklar bilan ishlashda davom eta oladi. R-Keeper va iiko o'rnini to'liq bosa oladi.

### 1.2. 🛎️ Smart Ofitsiant Chaqirish va Hisob So'rash (Waiter Call & Bill Request)
* **Vazifa:** Mijoz stol ustidagi QR menyudan ofitsiantni chaqirish yoki hisobni so'rash tugmalarini bosishi.
* **Funksionallik:**
  * Sababni tanlash: *Salfetka/Suv, Menyu, Savol bor, Tozalash*.
  * To'lov turini tanlash: *Naqd, Karta (Terminal), Onlayn*.
* **Yetkazish kanali:** Ofitsiantning Telegram boti (`waiter_bot`), Admin paneldagi jonli ovozli bildirishnoma va Waiter Web Terminal.

### 1.3. 🤖 AI Menu Importer (Gemini Vision orqali 1 daqiqada raqamlashtirish)
* **Vazifa:** Restoranning mavjud qog'oz menyusi rasmini (yoki PDF faylini) yuklaganda, sun'iy intellekt yordamida barcha taomlar, kategoriyalar, narxlar va tavsiflarni avtomatik o'qib, bazaga import qilish.
* **Natija:** Yangi restoranlarni tizimga ulash vaqti 2 kundan 5 daqiqaga qisqaradi (Zero-friction onboarding).

### 1.4. 📱 Telegram Mini App (TMA) To'liq Integratsiyasi
* **Vazifa:** Mijozlar brauzerga chiqmasdan, to'g'ridan-to'g'ri Telegram ichida to'liq funksional QR-menyu va savatni ochishi.
* **Texnologiya:** Telegram WebApp SDK (`window.Telegram.WebApp`), Telegram haptics, asosiy tugmalar (`MainButton`, `BackButton`).

### 1.5. 🌐 Ko'p Tillilik Tizimi (UZ / RU / EN)
* **Vazifa:** Sayyohlik shaharlari (Toshkent, Samarqand, Buxoro) uchun barcha interfeyslar, taom nomlari va tavsiflarini 3 tilda to'liq qo'llab-quvvatlash.
* **Qulaylik:** Restoran admini taom nomini o'zbekcha kiritganda, AI yordamida avtomatik ruscha va inglizchaga tarjima qilish imkoniyati.

---

## 🔵 BOSQICH 2.0: Masshtablash va Enterprise Ekotizim (50+ Restoranlar uchun)

Ushbu bosqich tizimda restoranlar soni 50 tadan oshganda va yirik tarmoqlar (franchayzalar) ulanganda ishga tushiriladi.

```mermaid
flowchart TD
    subgraph Phase2 [BOSQICH 2.0 EKOTIZIMI]
        direction TB
        MultiBranch[🏢 Tarmoqli Restoranlar / Franchise]
        Inventory[🥩 Ombor & Retseptura / Tex-karta]
        Discovery[📍 Yaqin Oshxonalar / Discovery Portal]
        B2BSuppliers[📦 B2B Ta'minotchilar Bozori]
        AIMenu[🧠 AI Menu Engineering & Tahlil]
        UniversalCashback[💳 Universal ZAAD Cashback]
    end

    MultiBranch --> Inventory
    Discovery --> UniversalCashback
    Inventory --> B2BSuppliers
    Inventory --> AIMenu
```

### 2.1. 🏢 Tarmoqli Restoranlar (Multi-Branch & Franchise Architecture)
* **Tavsif:** "Evos", "Rayhon", "Oqtepa Lavash" kabi 5 dan 50 tagacha filiali bor yirik tarmoqlarni boshqarish.
* **Imkoniyatlar:**
  * **Head Office (Bosh admin):** Barcha filiallar uchun yagona global menyu, markazlashtirilgan narxlar va agregatsiyalangan moliyaviy hisobotlar.
  * **Branch Overrides:** Muayyan filialda ayrim taomlar mavjud emasligi yoki narxi farq qilishini alohida boshqarish.
  * **Rol va vakolatlar:** Filial menejeri faqat o'z filialini ko'radi, tarmoq direktori barcha filiallar o'rtasida solishtirma analitikani kuzatadi.

### 2.2. 🥩 Omborxona va Kalkulyatsiya (Inventory & Recipe Costing / Tex-karta)
* **Tavsif:** Restoranlar uchun xomashyo yo'qotishlari va o'g'irlikning oldini oluvchi hisob-kitob moduli.
* **Imkoniyatlar:**
  * **Tex-karta (Recipe BOM):** Masalan: 1 porsiya Osh = 150g go'sht + 150g guruch + 50g yog' + 1 dona tuxum.
  * **Avtomatik Spisaniye:** Buyurtma oshxonada yopilishi (`delivered` / `paid`) bilan ombor qoldig'idan xomashyo avtomatik kamayadi.
  * **Kritik Qoldiq Ogohlantirishi:** Go'sht yoki yog' belgilangan minimal miqdordan kam qolganda adminga Telegram orqali ogohlantirish yuborish.
  * **Tannarx va Sof Foyda:** Taomning o'z tannarxi va sotuv narxi o'rtasidagi real marjani hisoblash.

### 2.3. 📍 Yaqin Atrofdagi Eng Yaxshi Oshxonalar (Discovery Marketplace & Geolocation)
* **Tavsif:** ZAAD umumiy portalida (`zaad.uz`) va umumiy Telegram botida mijoz lokatsiyasi bo'yicha eng yaqin va eng yaxshi restoranlarni topib beruvchi agregator.
* **Imkoniyatlar:**
  * **GPS / Geolocation Qidiruvi:** Foydalanuvchi koordinatalari bo'yicha radiusda masofani hisoblash (PostGIS / Haversine formulasi).
  * **Aqlli Filtrlash:** Masofa bo'yicha (*500m, 1km, 3km*), Reyting bo'yicha (*4.8+ yulduz*), Ochiq/Yopiq holati, Oshxona turi (*Milliy, Shashlik, Fastfood, Kofe*), O'rtacha chek.
  * **Xavfsiz Izolyatsiya:** Alohida restoranning shaxsiy stolidagi QR menyuda raqobatchilar ko'rsatilmaydi; bu faqat umumiy marketplace portalida amal qiladi.
  * **Promoted / VIP Listing:** Restoranlar ro'yxatning yuqorisiga chiqish uchun reklama paketi sotib olishi mumkin.

### 2.4. 📦 B2B Ta'minotchilar (Postavshiklar) Bozori
* **Tavsif:** Restoranlar va ulgurji oziq-ovqat ta'minotchilari (go'shtxona, un, poliz mahsulotlari, qadoqlash idishlari) o'rtasidagi B2B maydoncha.
* **Imkoniyatlar:**
  * Restoran admin paneli orqali 1 ta tugma bilan yangi go'sht yoki sabzavot buyurtma qiladi.
  * Ta'minotchilar to'g'ridan-to'g'ri o'z narxlari bilan qatnashadi.
  * ZAAD platformasi har bir yetkazilgan xomashyo partiyasidan vositachilik komissiyasi (1–3%) oladi.

### 2.5. 🧠 AI Menu Engineering & Prediktiv Analitika
* **Tavsif:** Google Gemini asosida restoran menyusining daromadliligini oshirish bo'yicha aqlli biznes maslahatchi.
* **Imkoniyatlar:**
  * **BCG / Menu Matrix tahlili:** Taomlarni toifalarga ajratish (*Yulduzlar, Ishchi otlar, Jumboqlar, Itlar*).
  * **Narx optimallashtirish:** Qaysi taom narxini 5% ko'tarsa mijozlar kamaymasligi, qaysi taom esa talabni pasaytirayotganini aniqlash.
  * **Talab prognozi:** Ob-havo, bayramlar va hafta kunlariga qarab xomashyo tayyorlash tavsiyalari.

### 2.6. 💳 Universal ZAAD Keshbek / Sodiqlik Tarmog'i (Cross-Restaurant Loyalty)
* **Tavsif:** Mijozlar uchun yagona sodiqlik hamyoni.
* **Imkoniyatlar:**
  * Istalgan ZAAD a'zosi bo'lgan oshxonada to'plangan keshbek ballarini boshqa hamkor restoranlarda ishlatish imkoniyati.
  * Mijozlarni doim ZAAD tizimi mavjud restoranlarni tanlashga rag'batlantiruvchi tarmoq effekti (Network Effect).

---

## 📊 Bosqichlarning Taqqoslash Jadvali

| Mezon | Bosqich 1.0 (Bozorga Kirish) | Bosqich 2.0 (Masshtablash) |
| :--- | :--- | :--- |
| **Asosiy Maqsad** | Tez ulanish, ofitsiant va oshpaz ishini osonlashtirish | Tarmoqlar, ombor nazorati, agregatsiya va yangi daromadlar |
| **Mo'ljallangan Restoranlar** | 1 – 50 ta mustaqil kafe/restoranlar | 50 – 500+ ta filiallar va yirik tarmoqlar |
| **Texnik Murakkablik** | O'rtacha (Printer, TMA, Waiter Bot) | Yuqori (PostGIS, Multi-tenant Branching, Tex-karta) |
| **Monetizatsiya** | Oylik SaaS obuna (Starter / Pro / Enterprise) | Obuna + VIP Reklama + B2B Ta'minot komissiyasi |
| **Foydalanuvchi Tajribasi** | Shaxsiy QR menyu, tezkor buyurtma | Geolocation agregator, universal keshbek, franchise |
