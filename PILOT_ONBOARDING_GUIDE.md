# ZAAD.UZ — "White-Glove" Onboarding va Birinchi 5 ta Pilot Restoran Qo'llanmasi

> **Hujjat maqsadi:** Ushbu qo'llanma ZAAD asoschisi va savdo jamoasi uchun Toshkentdagi dastlabki 5 ta nufuzli milliy choyxona va restoranni jalb qilish, ularda tizimni 1 soat ichida to'liq ishga tushirish ("White-Glove" o'rnatish) va 30 kunlik sinovdan so'ng pullik obunachiga aylantirish bo'yicha to'liq amaliy strategiyani beradi.

---

## 1. Strategik Maqsad va "5 ta Pilot" Dasturi

### Nima uchun "White-Glove" (Qo'lda O'rnatib Berish)?
VKassa va Unipos restoranlarga shunchaki dasturiy ta'minot yoki qimmat apparat sotadi, lekin restoran egalari texnik jihatdan bilimga ega emas. Restoranga **o'zimiz shaxsan borib**, stollarga sifatli laminatsiyalangan QR-stikerlarni yopishtirib, ofitsiantlar va kassirni 15 daqiqada o'rgatib bersak:
1. Restoran egasida 100% ishonch paydo bo'ladi.
2. 0 ta texnik to'siq bo'ladi (birinchi kundan buyurtmalar oqimi boshlanadi).
3. 30 kundan keyin restoran ushbu qulaylikdan aslo voz kecholmaydi.

### Pilot Dasturi Shartlari:
* **Davomiyligi:** 30 kun mutlaqo bepul.
* **Paket:** BUSINESS / PREMIUM (barcha imkoniyatlar: QR-menyu, KDS oshxona ekrani, Ofitsiant Telegram bot 2.0, POS kassa, DSQ soliq fiskal cheklari, VIP xonalar depoziti).
* **Restorandan talab:** 30 kundan so'ng 2 daqiqalik video-fikr (otziv) berish va natijalarni (ofitsiant tezligi, mehmonlar fikri) ochiqlashga ruxsat.

---

## 2. Restoran Egalari Bilan Muzokara Skripti (Pitch & Sales Script)

### Kirish (Lift Pitch — 60 soniya):
> *"Assalomu alaykum [Akam / Ismi]! Men ZAAD kompaniyasidan [Ismingiz]. Biz aynan milliy restoranlar va choyxonalar uchun maxsus QR-ekotizim yaratdik. Ko'pincha choyxonalarda mehmonlar choy so'rashga yoki hisob olishga ofitsiantni topolmay qoladi, to'g'rimi? Bizning tizimimiz orqali mehmon stoldagi QR-kodni kamerasi bilan skaner qiladi — ofitsiant cho'ntagidagi Telegram botiga darhol '4-stol hisob so'ramoqda' yoki '1 ta ko'k choy buyurtma qildi' deb xabar boradi.
> 
> Biz hozir Toshkentda eng zo'r 5 ta maskanni tanlab, 1 oyga mutlaqo bepul o'rnatib berayapmiz. Hech qanday apparat sotib olishingiz shart emas, barcha QR stikerlarni o'zimiz yasab, 1 soatda o'rnatib beramiz."*

### Asosiy E'tirozlarga Javoblar (Objection Handling):

| E'tiroz | Standart Xato | To'g'ri Javob (ZAAD Skripti) |
|---|---|---|
| *"Bizda allaqachon iiko / R-Keeper / Jowi bor"* | "Bizniki ulardan yaxshiroq" | *"Ajoyib! Biz ularni o'rnini bosmaymiz. ZAAD faqat stol va ofitsiant o'rtasidagi ko'prik: mehmon kutib o'tirmaydi, chaqiruv to'g'ridan-to'g'ri ofitsiantning Telegramiga tushadi. Oshxonangiz va kassangiz o'z holicha ishlayveradi."* |
| *"Ofitsiantlarimiz yoshi katta, tushunmaydi"* | "Ilova juda oson" | *"Ularga hech qanday yangi ilova o'rnatilmaydi! Ular har kuni ishlatadigan oddiy Telegram botiga xabar keladi: bitta tugma — 'Qabul qildim'. 5 daqiqada o'rganib olishadi."* |
| *"Internetimiz tez-tez o'chib qoladi"* | "Wi-Fi kuchaytiring" | *"ZAAD'da maxsus Offline zaxira tizimi bor. Internet o'chsa ham menyu va buyurtmalar ishlayveradi, internet kelishi bilan avtomatik sinxronlanadi."* |
| *"Keyin qimmat bo'lib ketmaydimi?"* | "Ko'ramiz" | *"Yo'q, narximiz ochiq va shaffof: oyiga bor-yo'g'i 199 000 yoki 399 000 so'm — bu bir kunda 1 ta shashlikning puli, ammo kuniga o'nlab norozi mehmonlarning oldini oladi."* |

---

## 3. "1 Soatda Ishga Tushirish" Protokoli (Action Checklist)

```mermaid
graph TD
    A[0-10 daqiqa: Admin Panelda 1-Click Shablonni Yuklash] --> B[10-25 daqiqa: Stol va VIP Xonalarni Belgilash]
    B --> C[25-40 daqiqa: QR Stikerlarni Yopishtirish]
    C --> D[40-55 daqiqa: Ofitsiant va Kassirni O'qitish]
    D --> E[55-60 daqiqa: Birinchi Sinov Buyurtmasi va Tantanali Ishga Tushirish]
```

### 0–10 daqiqa: Boshqaruv Panelini Dastlabki To'ldirish
1. `admin.zaad.uz` ga kiriladi.
2. Bosh sahifadagi **"🍲 Milliy Choyxona Shablonini Yuklash"** tugmasi bosiladi (14 ta milliy taom, rasmiy DSQ MXIK kodlari va narxlar avtomatik paydo bo'ladi).
3. Restoranning haqiqiy taom narxlari bilan solishtirilib, kerak bo'lsa 2-3 ta asosiy narx o'zgartiriladi.

### 10–25 daqiqa: Stollar va VIP Xonalarni Sozlash
1. Restorandagi haqiqiy stollar soni (masalan, 1 dan 15 gacha) va VIP kabinetlar nomi kiritiladi.
2. `Settings` -> `Fiskalizatsiya va Soliq (DSQ)` bo'limida korxona STIR (INN) kiritiladi (agar rasmiy chek xohlasa).

### 25–40 daqiqa: Stol QR Stikerlarini Joylashtirish
1. Boshqaruv panelidagi **"🖨️ QR Stikerlarni Chop Etish"** bosiladi va oldindan tayyorlangan akril stend yoki laminatsiya qilingan stikerlar har bir stolning ko'rinarli markaziga yopishtiriladi.
2. Har bir stol QR-kodi telefon kamerasi orqali skaner qilinib tekshiriladi.

### 40–55 daqiqa: Ofitsiantlar va Kassirni 10 Daqiqada O'qitish
1. Ofitsiantlarning telefonida restoranning Telegram boti ochilib, `/start` bosiladi va ofitsiant kodi bilan ulanadi.
2. Kassir kompyuterida yoki planshetida `admin.zaad.uz/pos` (yoki `/kitchen`) ekrani ochiladi.
3. Mashg'ulot:
   * 1-stol stikerini skanerlab taom buyurtma qilinadi.
   * Ofitsiant telefonida ovozli signal eshitiladi: *"Yangi chaqiruv: 1-stol"*.
   * Kassada buyurtma ko'rinadi va Soliq fiskal cheki bosib chiqariladi.

### 55–60 daqiqa: Jonli Start
* Tizim to'liq topshiriladi, ma'mur (administrator) bilan qo'l berib ko'rishiladi.

---

## 4. Xodimlar Uchun 1 Sahifalik Eslatma (Cheat-Sheet)

### 📲 Ofitsiant Uchun (Telegram Bot):
1. Telegram botdan xabar kelganda **[Qabul qildim]** tugmasini bosing.
2. Agar mehmon ofitsiant chaqirsa, xabarda **"🔔 3-stol ofitsiant chaqirmoqda"** chiqadi — stolga yaqinlashing.
3. Agar mehmon hisob so'rasa, xabarda **"💳 5-stol hisob so'ramoqda"** chiqadi — chekni olib boring.

### 💻 Kassir / Bar Uchun (POS Terminal):
1. Ekrandagi stollar rangiga qarang:
   * **Yashil:** Stol bo'sh
   * **Qizil:** Stol band (faol buyurtma bor)
2. To'lov paytida naqd, karta yoki Click/Payme tanlang.
3. **[🧾 Soliq fiskal chek]** belgisi yoqilgan holda "To'lash" bosilsa, chekda 12 xonali Fiskal belgi (ФП) va 1% keshbekli QR-kod chiqadi.

---

## 5. 30 Kunlik Pilot Hamkorlik Memorandumi (Shablon)

```markdown
HAMKORLIK VA SINOV FOYDALANISH MEMORANDUMI

Toshkent shahri                                      "___" __________ 202_ yil

Bir tomondan "ZAAD Smart Systems" (Ijrochi), ikkinchi tomondan "____________________" 
restorani (Buyurtmachi) o'rtasida quyidagilar bo'yicha kelishuv tuzildi:

1. KELISHUV PREDMETI:
1.1. Ijrochi Buyurtmachiga "ZAAD" avtomatlashtirilgan restoran boshqaruv tizimini 
     (QR-menyu, Ofitsiant Telegram boti, Kassa va KDS oshxona tizimi) 30 (o'ttiz) 
     kalendar kuni davomida BEPUL foydalanishga taqdim etadi.
1.2. Ijrochi tizimni o'z kuchi bilan 1 (bir) soat ichida o'rnatadi va xodimlarni o'rgatadi.

2. TOMONLARNING MAJBURIYATLARI:
2.1. Ijrochi:
     - Tizimning 24/7 uzluksiz ishlashini ta'minlash;
     - Texnik nosozlik yuz berganda 15 daqiqa ichida masofadan bartaraf etish.
2.2. Buyurtmachi:
     - Sinov davrida stollardagi QR-kodlarning saqlanishini ta'minlash;
     - Sinov yakunida tizim samaradorligi bo'yicha 2 daqiqalik video/og'zaki fikr taqdim etish.

3. SINOVDAN SO'NG:
3.1. 30 kunlik muddat tugagach, Buyurtmachi tizimdan doimiy foydalanish uchun 
     oylik 199 000 yoki 399 000 so'mlik tariflardan biriga o'z ixtiyori bilan o'tishi mumkin.
3.2. Agar Buyurtmachi xizmatni to'xtatmoqchi bo'lsa, hech qanday jarima yoki to'lovsiz 
     hamkorlik yakunlanadi.

Tomonlar imzolari:
Ijrochi: ZAAD Systems _____________      Buyurtmachi: Restoran Rahbari _____________
```

---

## 6. Pilot Natijalari va Konversiya (KPI)

Pilot restoranda 30 kun davomida quyidagi 3 ta asosiy ko'rsatkich qayd etiladi:
1. **O'rtacha xizmat ko'rsatish tezligi:** Mehmon ofitsiant chaqirgandan stolga yetib borish vaqti (avval: 4-7 daqiqa -> ZAAD bilan: 1-2 daqiqa).
2. **Kassadagi xatolar:** 0% (yo'qolgan yoki adashgan buyurtmalar yo'qligi).
3. **Mijozlar mamnuniyati:** QR menyu orqali qulay tanlov qilgan mehmonlarning ijobiy baholari.

Ushbu metrikalar bilan Toshkentdagi boshqa 100 lab restoranlarga sotish oson va tabiiy jarayonga aylanadi.
