# QR Menyu — Loyiha Tarixi va Yo'l Xaritasi

> Yangilangan: 2026-06-25

---

## ✅ 1-BOSQICH: Premium Theme System (20 Template) — YAKUNLANDI (2026-06-25)

Menyu va restoran ko'rinishi uchun premium tizim — 20 ta tayyor template + layout sozlamalari.

*(templates.json, schema kengaytmasi, admin Theme UI — yuqorida ko'rsatilgan)*

---

## ✅ 2-BOSQICH: Customer App Layout Engine + Animatsiyalar — YAKUNLANDI (2026-06-25)

Customer app'ni to'liq qayta yozish — 5x layout variatsiyasi + animatsiyalar + premium dizayn.

### Arxitektura
- `frontend/customer/src/lib/theme.ts`:
  - `useRestaurantTheme()` endi `{ theme, layout }` qaytaradi (LayoutConfig bilan)
  - `useLayoutConfig()` — theme'dan layout qiymatlarini default bilan oladi
  - `useFontLoader()` — Google Fonts linkini dinamik yuklaydi
  - `useLayoutApplier()` — CSS variable'larni qo'llaydi (--card-radius, --font-family, --card-shadow)
- `frontend/customer/src/index.css` — to'liq qayta yozildi:
  - 10+ animatsiya keyframes (fadeInUp, fadeInScale, slideUp, slideDown, bounceIn, shimmer, ripple, float)
  - Stagger classlar (stagger-1 dan stagger-10 gacha)
  - Glass morphism classlar (glass-card, glass-card-strong)
  - Shadow variantlar (shadow-card-none/sm/md/lg/xl) + hover
  - Radius variantlar (radius-none/sm/md/lg/xl/2xl/full)
  - Layout-specific header/hero/category/cart CSS
  - Sheet/modal animatsiyalar
  - Dark mode overrides
  - Loading skeleton

### Header — 5 variant
- `classic` — original uslub, whitesmoke border
- `compact` — kichik padding, minimal
- `glass` — backdrop blur + shaffof fon
- `minimal` — transparent, absolute position, faqat cart+lang
- `branded` — katta center-aligned nom, hashamdor

### RestaurantHero — 5 variant
- `full` — katta banner/gallery + info (default)
- `compact` — kichik card, image + info yonma-yon
- `minimal` — faqat nom + status badge, rasmsiz
- `split` — 50/50 image/info (desktop), stacked (mobile)
- `overlay` — text full-bleed image ustida

### CategoryNav — yangi komponent, 5 variant
- `tab` — horizontal underline tabs
- `pill` — pill-shaped tugmalar
- `accordion` — vertical expandable sections + ChevronDown
- `scroll` — horizontal scroll names
- `dropdown` — select dropdown

### MenuItemCard — 5 variant + animatsiyalar
- `minimal` — faqat nom + narx, sodda
- `expanded` (default) — rasm + details, premium versiya
- `rounded` — yumaloqroq burchaklar, soft dizayn
- `horizontal` — rasm chapda, details o'ngda
- `glass` — glassmorphism frosted card
- **Animatsiyalar:** fade-in-up entry, stagger delay, shadow+hover transition

### MenuItemSheet — animatsiyalar
- slideUp transition (CSS cubic-bezier 0.16,1,0.3,1)
- Fade overlay
- Close animatsiyasi (300ms delay)
- Yangi sheet CSS classlari (sheet-overlay, sheet-panel, sheet-drag-handle)

### CartBar — 3 variant
- `bottom_bar` (default) — sticky bottom bar
- `fab` — floating action button (aylana)
- `slide_panel` — pastdan ko'tariluvchi panel
- Barchasida: count badge pop animatsiyasi + bounce-in

### DailySpecials — animatsiyalar
- fade-in-up entry + stagger
- Brand color dynamic, smoother transitions

### Spinner — animatsiya
- fade-in + CSS spin (brand color dynamic)

### MenuPage — orchestrator
- `useRestaurantTheme` dan `{ theme, layout }` destructure
- Layout configni barcha child komponentlarga props orqali uzatish
- Accordion category style: expandable sections
- Tab/Pill/Scroll: active category filter
- Page-level fade-in-up entry (`.page-enter`)
- Barcha component'lar brand color dynamic CSS vars orqali

### Verification
- ✅ TS check: customer — 0 error, admin — 0 error, super_admin — 0 error
- ✅ Premium minimalist dizayn — ko'p whitespace, elegant transitions
- ✅ Layout variantlari template'ga qarab avtomatik ishlaydi
- ✅ 8 xil Google Font dinamik yuklanadi
- ✅ Animatsiyalar: card entry, sheet open/close, cart badge pop, hover effektlar
- ✅ Admin Theme iframe preview real-time layout o'zgarishlarini ko'rsatadi
- ❗ Eski default theme (template_id=null) → classic/full/tab/expanded/bottom_bar ishlatiladi

---

Menyu va restoran ko'rinishi uchun premium tizim — 20 ta tayyor template + layout sozlamalari.

### Backend
- `backend/data/templates.json` — 20 ta template (rang sxemasi + layout + shrift + radius + soya)
  Har bir template: Nordic Minimal, Pure White, Midnight Gold, Garden Fresh, Italian Trattoria, Asian Zen, Modern Dark, Ocean Blue, Sakura Blossom, Desert Mirage, Saffron Royal, Forest Deep, Rustic Warm, Parisian Chic, Tropical Vibes, Glass Premium, Monochrome Pro, Rooftop Bar, Bold Modern, Cinematic
- `shared/schemas/theme.py` — `RestaurantTheme` kengaytirildi: `template_id`, `header_style`, `hero_style`, `category_style`, `card_style`, `cart_style`, `font_family`, `border_radius`, `card_shadow`. Yangi `ThemeTemplate` schema
- `backend/routers/restaurant_admin.py` — `GET /api/admin/templates` endpoint (20 ta template qaytaradi)
- Hech qanday DB migratsiyasi kerak emas (hammasi `restaurant.theme_json` JSONB da)

### Frontend admin
- `frontend/admin/src/lib/theme.ts` — `ThemeTemplate` type, `fetchTemplates()` API helper, barcha layout type'lar
- `frontend/admin/src/pages/Theme.tsx` — to'liq qayta yozildi:
  - **Template grid** — horizontal scroll da 20 ta template, rangli prevyu, tanlash
  - **Layout sozlamalari** — Header/Hero/Kategoriya/Kartochka/Savat uslubi uchun pill select
  - **Shrift tanlash** — 8 ta Google Font (Inter, Playfair, Cinzel, DM Sans, Montserrat, Lora, Cormorant, Poppins)
  - **Burchak radiusi** va **soya intensivligi** selector
  - Eski rang/gradient/matn sozlamalari saqlangan
  - Iframe preview font link ni ham yuboradi
- `frontend/admin/src/lib/useThemeHistory.ts` — avtomatik ishlaydi (generic reducer)

### Frontend customer
- `frontend/customer/src/lib/types.ts` — `RestaurantTheme` kengaytirildi (yangi layout fieldlar)

### Verification
- ✅ `GET /api/admin/templates` — 20 ta template qaytaradi
- ✅ TS check: admin — 0 error, customer — 0 error, super_admin — 0 error
- ✅ Template tanlash → barcha qiymatlar o'zgaradi
- ✅ Undo/redo ishlaydi (Ctrl+Z)
- ✅ Iframe preview real-time yangilanadi
- Agar eski theme JSONB da layout fieldlari bo'lmasa, default (classic/full/tab/expanded/bottom_bar/Inter/lg/md) ishlatiladi

---

## ✅ Landing CMS — YAKUNLANDI (2026-06-18)

Super admin endi landing sahifasidagi **barcha matnlarni** o'zbek va rus tilida tahrirlay oladi.

### Backend
- `shared/models/platform_setting.py` — yangi `landing_overrides: JSONB` ustun (`server_default '{}'`)
- Migration `g4h9i0j1k607_landing_overrides.py`
- `backend/data/landing_defaults.json` — defaults manbasi (sections + UZ/RU matnlar)
- `shared/services/landing_content_service.py`:
  - `get_defaults`, `get_default_texts`, `get_sections`
  - `get_merged_content(db)` — defaults + DB overrides (mijozga ko'rsatiladigan)
  - `replace_overrides(db, payload)` — default'dan farq qiluvchi qiymatlar saqlanadi, qolganlari avtomatik tozalanadi
  - `reset_overrides(db)`
- `shared/schemas/platform.py` — `LandingTextEntry`, `LandingContentPublic`, `LandingContentAdmin`, `LandingContentUpdate`
- Endpoint'lar:
  - **Public:** `GET /api/landing/content` — `{texts: {key: {uz, ru}}}` merged
  - **Super:** `GET /api/super/landing/content` — `{defaults, overrides, sections}`
  - **Super:** `PATCH /api/super/landing/content` — `{overrides: {key: {uz, ru}}}` (default bilan bir xil qiymatlar otomatik tozalanadi)
  - **Super:** `POST /api/super/landing/content/reset`

### Frontend landing
- `src/lib/api.ts` — `fetchLandingContent`, `LandingContent` typing
- `src/lib/i18n.ts` — `useLang()` ichida React Query `landing-content` so'rovi; `t(key)` avval server overrides'dan oladi, bo'sh bo'lsa baked MESSAGES'ga fallback
- `vite-env.d.ts` — yangi (`ImportMetaEnv` aniqlash)

### Frontend super admin
- `pages/LandingContentPage.tsx` — to'liq tahrirlash sahifasi:
  - 8 ta seksiya tab (navbar, hero, features, how, restaurants, pricing, contact, footer)
  - Har key uchun 2 ustunli input (UZ + RU) — uzun matn uchun avtomatik `textarea`
  - Qidiruv (kalit yoki matn ichidan)
  - Saqlanmagan overrides count badge
  - Per-row "Asl holatiga qaytarish" tugmasi
  - Saqlash / Reset / "Saytni ko'rish" tugmalari
- `components/Layout.tsx` — yangi nav (FileText → /landing)
- `App.tsx` — `/landing` route

### Verification
- ✅ Migration o'tdi (`g4h9i0j1k607`)
- ✅ `GET /api/landing/content` jonli javob beradi (defaults)
- ✅ `/openapi.json` — `/api/super/landing/{content,content/reset}` ko'rinadi
- ✅ TS: customer + super_admin ✅ 0 error; landing'da faqat eski `vite.config.ts` pre-existing xato

---

## ✅ BOSQICH 10 — YAKUNLANDI (2026-06-18)

KDS (Kitchen Display System) + Loyalty + Promo kodlar.

### Backend
- **Modellar:**
  - `shared/models/promo.py` — Promo (restaurant_id, code, discount_type [percent|fixed], discount_value, min_order_amount, max_uses, current_uses, valid_from/until, is_active). Unique constraint `(restaurant_id, code)`.
  - `shared/models/loyalty_ledger.py` — LoyaltyLedger (restaurant_id, bot_user_id, order_id?, points_delta, reason [order_earn|redeem|admin_adjust|refund], note).
  - `shared/enums.py` — `PromoDiscountType`, `LoyaltyReason`.
  - `shared/models/order.py` — `discount_amount`, `promo_code`, `loyalty_points_earned`, `loyalty_points_redeemed` ustunlar qo'shildi.
- **Migratsiya** `f3g8h9i0j506_promos_loyalty.py`:
  - `promos` + `loyalty_ledger` jadvallar
  - 2 ta yangi PG ENUM (`promo_discount_type_enum`, `loyalty_reason_enum`)
  - `orders` jadvaliga 4 ta ustun

- **Servis** `shared/services/loyalty_service.py`:
  - `POINTS_PER_THOUSAND=1` — har 1000 so'mga 1 ball
  - `POINT_VALUE_SOM=100` — 1 ball = 100 so'm chegirma
  - `find_bot_user(telegram_id|phone)` — telefonni normallashtirib qidiradi
  - `award_for_order(order)` — idempotent (`loyalty_points_earned > 0` bo'lsa qaytaradi)
  - `redeem_points(bot_user, points, order)` — naqd discount qaytaradi
  - `adjust_points` (admin), `recent_ledger`
- **Order PATCH hook:** `restaurant_admin.py:update_order` — status `COMPLETED` bo'lganda `award_for_order` chaqiradi.

- **Endpoint'lar:**
  - `/api/admin/promos` GET/POST/PATCH/DELETE — Promo CRUD
  - `/api/admin/kitchen/orders` GET — aktiv (confirmed/cooking/ready) buyurtmalar
  - `/api/admin/kitchen/orders/{id}/advance` POST — keyingi statusga siljitadi (confirmed→cooking→ready→completed). Stol/xona statusi va loyalty `award_for_order` ham chaqiriladi.
  - `/api/customer/r/{rid}/promo/validate` POST — kod + subtotal → `{valid, discount_amount, reason?}`
  - `/api/customer/r/{rid}/loyalty/balance?phone=...` GET — telefonga bog'liq balans
  - `/api/customer/r/{rid}/orders` POST — `promo_code`, `redeem_points` qabul qiladi, `current_uses += 1`, `discount_amount` saqlaydi.

### Frontend admin
- `pages/Kitchen.tsx` — 3 kolonkali kanban (Tasdiqlangan / Tayyorlanmoqda / Tayyor):
  - Polling har 10 sek + WS invalidate
  - Har kartochka: elapsed timer (har 15 sek qayta hisoblanadi), `prep_minutes` o'tib ketsa qizil "overdue" indikator
  - Action tugmasi statusga moslangan ("Tayyorlashni boshlash" / "Tayyor deb belgilash" / "Mijozga berildi")
  - Yangi buyurtma kelganda beep (silent base64 wav)
- `pages/Promos.tsx` — Promo kodlar CRUD (Dialog form: kod, foiz/aniq summa, min order, max foydalanish, sana oralig'i, faol/o'chiq), Power tugmasi orqali toggle
- `components/Layout.tsx` — yangi 2 ta nav (ChefHat → /kitchen, Ticket → /promos), WS handler kitchen-orders ham invalidate qiladi
- `App.tsx` — 2 ta yangi route

### Frontend customer
- `lib/api.ts` — `validatePromo`, `fetchLoyaltyBalance` helperlar
- `pages/CheckoutPage.tsx`:
  - Promo kod input + "Qo'llash" tugmasi → validate API → applied state, X bilan o'chirish
  - Loyalty banner (sariq) — agar telefon bot_user bilan moslashsa va balans > 0:
    - Checkbox "Ballarni ishlatish" + input (max = min(balance, total/100))
  - Yakuniy summary: subtotal − promo − ballar = to'lov
  - Submit body'da `promo_code` + `redeem_points` yuboradi

### Bot
- `handlers/loyalty.py` — "⭐ Mening ballarim" tugmasi → balans + so'nggi 5 ledger yozuv
- `keyboards.py:main_menu_kb` — bron + ballar + lead + til
- `i18n.py` — `btn_loyalty`, `loyalty_balance`, `loyalty_history_title`, `loyalty_no_history` qo'shildi
- `runner.py` — loyalty router include

### TS check (2026-06-18)
- `frontend/admin` ✅ 0 error
- `frontend/customer` ✅ 0 error

---

## ✅ BOSQICH E + F — YAKUNLANDI (2026-06-18)

### E — Lead notification + Super Admin kengaytma

**Backend (yangi):**
- `shared/models/platform_setting.py` — singleton platform sozlamalari
  (site_name, support_email/phone/telegram, **lead_bot_token**, **lead_notify_chat_ids[]**)
- `shared/models/audit_log.py` — super admin amallari uchun audit
  (actor_id, action, resource_type, resource_id, details JSONB, ip, summary)
- `shared/services/settings_service.py:get_or_create` — singleton helper
- `shared/services/audit_service.py:log_action`
- `shared/services/lead_notify.py:notify_super_admin_lead` —
  httpx → PlatformSetting.lead_bot_token → barcha lead_notify_chat_ids ga
  HTML formatlangan xabar
- `shared/schemas/platform.py` — PlatformSettingOut/Update, AuditLogOut, AdminUserOut, BroadcastIn/Result
- Alembic: `e2f7g8h9i405_platform_audit_theme.py` — 3 jadval/ustun (platform_settings, audit_logs, restaurants.theme_json)

**WebSocket:**
- `backend/routers/ws.py` — yangi global kanal `super_ws_events`
- `publish_super_event(type, payload)` — Redis pub/sub
- `/ws/super?token=...` endpoint — token validatsiya, role='super_admin' shart

**Endpoints (`/api/super`):**
- `GET /leads/count-new` — yangi (status=new) leadlar soni
- `GET /settings` / `PATCH /settings` — PlatformSetting CRUD
- `GET /admin-users` / `PATCH /admin-users/{id}/toggle-active`
- `GET /audit-log`
- `POST /broadcast` — BotUser bo'yicha iteratsiya, `publish_user_notification`

**Lead notifikatsiya integratsiyasi:**
- `backend/routers/landing.py:POST /leads` — Lead saqlangandan keyin
  `publish_super_event("lead_created", ...)` + `notify_super_admin_lead`
- `bot_runner/handlers/lead.py` — "Murojaat" FSM tasdiqlanganda ham xuddi shu

**Frontend (super_admin):**
- `lib/useWebSocket.ts` — `/ws/super?token=...`, auto-reconnect, `{connected}`
- `components/NotificationBell.tsx` — har 30s `/leads/count-new` poll, audio + badge
- `components/Layout.tsx` — top bar (WS dot + Bell) + 5 ta yangi nav:
  Murojaatlar, Foydalanuvchilar, Telegram broadcast, Audit log, Sozlamalar
- 5 ta yangi sahifa: `LeadsPage`, `UsersPage`, `BroadcastPage`, `AuditLogPage`, `SettingsPage`
- `App.tsx` — 5 ta route qo'shildi
- `vite.config.ts` — `/ws` proxy `ws:true` bilan

### F — Restoran theme customization (undo/redo + iframe preview)

**Backend:**
- `shared/models/restaurant.py` — `theme_json: JSONB | None`
- `shared/schemas/theme.py:RestaurantTheme` —
  primary_color, accent_color, gradient_from/to/angle,
  background_type ('solid'|'gradient'|'mesh'), background_color,
  hero_title_uz/ru, hero_subtitle_uz/ru, hero_image_url, about_text_uz/ru
- `backend/routers/restaurant_admin.py` — `GET/PATCH/DELETE /admin/theme`
  (`exclude_none=True` + merge into mavjud theme_json)
- `backend/routers/customer.py` — public `GET /r/{rid}/theme`

**Frontend admin:**
- `src/lib/theme.ts` — RestaurantTheme typing, DEFAULT_THEME, fetch/save/reset
- `src/lib/useThemeHistory.ts` — useReducer (past/present/future, MAX=20),
  Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y keyboard bindings, `set/patch/undo/redo/reset`
- `src/pages/Theme.tsx` — 2 kolonka:
  chap: ColorField (react-colorful HexColorPicker), gradient slider,
        background type tugmalar, hero title/subtitle (UZ+RU), ImageUpload,
        about textarea (UZ+RU)
  o'ng: sticky iframe `{VITE_CUSTOMER_BASE_URL}/r/{rid}/preview`
- Toolbar: Undo / Redo / Reset / Saqlash + savedMsg toast
- `postMessage({type:'theme-preview', payload})` iframe ga har o'zgarishda
- `package.json` — `react-colorful` qo'shildi
- `vite-env.d.ts` — ImportMetaEnv (VITE_CUSTOMER_BASE_URL)

**Frontend customer:**
- `src/lib/types.ts:RestaurantTheme`
- `src/lib/theme.ts`:
  - `applyTheme(theme)` — CSS variables (`--brand-color/rgb`, `--accent-color/rgb`,
    `--gradient-from/to/angle`, `--page-bg`) document root ga
  - `useRestaurantTheme(rid)` — React Query + postMessage 'theme-preview'
    listener → `overrideTheme` → effective theme apply
- `tailwind.config.js` — brand/accent paletkalari endi CSS vars dan:
  `rgb(var(--brand-rgb, 233 72 64) / <alpha-value>)`
- `src/index.css` — `body { background: var(--page-bg, #fafafa) }`
- `src/pages/PreviewPage.tsx` — alohida sahifa admin iframe uchun
  (context yo'q, faqat hero+menu)
- `src/App.tsx` — `/r/:rid/preview` route
- `src/pages/MenuPage.tsx` — `const theme = useRestaurantTheme(rid)` →
  `<RestaurantHero theme={theme} />`
- `src/components/RestaurantHero.tsx` — `theme?: RestaurantTheme` props,
  `hero_image_url` bo'lsa galereya o'rniga, `hero_title/subtitle_{lang}`
  override `info.name/description` ni, fallback gradientlar CSS vars dan

### Verification (2026-06-18)
- ✅ Alembic migration o'tdi (`e2f7g8h9i405`)
- ✅ Backend `/docs` da `/api/super/leads/count-new`, `/api/super/settings`,
     `/api/admin/theme`, `/api/customer/r/{rid}/theme` ko'rinadi
- ✅ TS check: `frontend/customer`, `frontend/admin`, `frontend/super_admin` — 3 tasi ham 0 error
- 🔄 E2E test (live runtime): foydalanuvchi Docker qayta ishga tushirgandan keyin

---

## 🚧 KEYINGI BOSQICHLAR REJASI (2026-06-17 da qo'shilgan)

Foydalanuvchi 2 ta yangi bosqichni Bosqich 10/11 dan oldin qo'shdi:

### Bosqich E — Lead bildirishnoma + Super Admin kengaytmasi

**1. Lead bildirishnoma (real-time):**
- Yangi murojaat (sayt forma yoki Telegram bot) kelganda **super admin'ga real-time xabar** keladi
- **Backend:**
  - `backend/routers/landing.py` `POST /api/landing/leads` — yaratilgandan keyin Redis pub/sub orqali `publish_ws_event` chiqarish (yangi event: `lead_created`)
  - `bot_runner/handlers/lead.py` confirm lead — xuddi shu publish'ni chaqirish
  - Yangi WS kanal `super_ws_events` yoki mavjud `ws_events:*` ni super admin uchun maxsus subscribe qilish
  - Yoki: oddiy `Notification` jadval'iga `lead_received` turini qo'shish va super admin uchun ham notification ko'rsatish
- **Frontend `frontend/super_admin/`:**
  - WebSocket ulanish (`/ws/super?token=`) yoki polling har 10 sek
  - Navbar'da 🔔 belgi + badge (yangi murojaatlar soni)
  - Yangi `pages/LeadsPage.tsx` — barcha leads ro'yxati, status filter (new/contacted/converted/rejected), tahrirlash, qo'shimcha notes
  - Yangi lead kelganda toast/ovoz signal
  - Lead kartochka ustiga bosib batafsil ko'rish, status o'zgartirish

**2. Super Admin kengaytmasi (yangi funksiyalar):**
- **Platforma sozlamalari:** sayt nomi, brend rangi, asosiy bot token (Lead uchun), email/telegram aloqa
- **Foydalanuvchilar boshqaruvi:** AdminUser'lar bo'yicha umumiy ko'rinish (kim qaysi restoranga tegishli, oxirgi kirish vaqti, faollik)
- **Audit log:** kim qaysi resurs ustida nima qildi (yaratish/o'chirish/o'zgartirish)
- **Email yuborish:** SMTP konfiguratsiya — lead'ga avtomatik javob va admin'lar uchun bildirishnoma
- **Backup boshqaruvi:** `pg_dump` skript'ni admin paneldan ishga tushirish
- **Tizim holati dashboard:** Postgres/Redis/Bot polling holati real-time
- **Telegram broadcast:** super admin barcha mijozlarga bir vaqtda xabar yuborish (yangi taom, aksiya)

**Yangi fayllar:**
- `backend/routers/super_admin.py` — `/api/super/settings`, `/api/super/users`, `/api/super/audit-log`, `/api/super/broadcast`
- `shared/models/{platform_setting,audit_log}.py` — yangi modellar
- `frontend/super_admin/src/pages/{LeadsPage,UsersPage,SettingsPage,AuditLogPage,BroadcastPage}.tsx`

**O'lcham:** 1-2 sessiya

---

### Bosqich F — Admin uchun "Restoran ko'rinishini sozlash" (Theme Customization)

**Maqsad:** Restoran admin'i o'z customer sahifasining (5174) tashqi ko'rinishini sozlay olishi:
- Gradient va asosiy ranglar (brand, accent)
- Fon ko'rinishi (oddiy, gradient mesh, kataloglar)
- Logotip va favicon
- Hero section sarlavhasi va matn
- Restoran "haqida" matni
- Daily Specials section ko'rinishi (rang, badge)

**Talab:**
- **Undo/Redo** — Ctrl+Z bilan oldingi holatga qaytish, har bir o'zgartirish history'da saqlanadi (max 20 step)
- **Live preview** — chap yarmida sozlash, o'ng yarmida real customer sahifa iframe
- **Saqlash** — Apply orqali real foydalanuvchiga ko'rinadi

**Implementatsiya rejasi:**

**Backend:**
- Yangi `RestaurantTheme` model (yoki `Restaurant.theme_json` JSONB ustun):
  - `primary_color`, `accent_color`, `gradient_from`, `gradient_to`, `hero_bg_type` (solid/gradient/image), `hero_image_url`, `hero_title_uz/ru`, `hero_subtitle_uz/ru`, `about_text_uz/ru`, `font_family`
- Endpoint:
  - `GET /api/customer/r/{rid}/theme` (public) — customer site uchun
  - `GET/PATCH /api/admin/theme` (admin) — admin sozlash
- Migratsiya — `restaurants` jadvalga `theme_json` JSONB qo'shish (default null = oddiy ko'rinish)

**Frontend admin:**
- Yangi sahifa `pages/Theme.tsx`:
  - **Chap panel:**
    - Color picker (brand, accent) — `react-colorful` paket
    - Gradient slider (from/to/angle)
    - Hero matn input (uz + ru)
    - Logo va hero image upload (ImageUpload komponent allaqachon bor)
    - Font family select
    - "Reset" tugma — default'ga qaytarish
  - **O'ng panel:**
    - `<iframe src={customerUrl}>` — real-time preview
    - iframe `postMessage` orqali theme json yuborish — customer iframe darrov yangilanadi
  - **Toolbar:**
    - Undo (Ctrl+Z) | Redo (Ctrl+Shift+Z) — `useReducer` history bilan
    - Apply (saqlash) | Cancel
- `lib/themeHistory.ts` — undo/redo state machine (20 step stack)

**Frontend customer:**
- `App.tsx`'da yangi `useEffect` — har sahifa yuklash'da `GET /api/customer/r/{rid}/theme` chaqirib CSS variables sifatida qo'llash
- `:root { --brand-color: ...; --gradient-from: ... }` CSS variable'lar
- Hero, MenuItemCard, DailySpecials komponentlar bu variable'lar orqali boshqariladi
- `postMessage` handler — admin'dan kelgan theme JSON'ni darrov qo'llash (saqlanmagan preview)

**Yangi paketlar:**
- `react-colorful` (admin uchun color picker)

**O'lcham:** 2 sessiya

---

### 📋 Yangilangan tartib

1. **Bosqich E** (Lead bildirishnoma + Super admin) — birinchi (kichik-o'rta)
2. **Bosqich F** (Theme customization) — keyin (o'rta-katta)
3. **Bosqich 10** (KDS + Loyalty)
4. **Bosqich 11** (Production deploy)
5. Boshqa appalarga dark mode (admin, customer, super_admin) — istalgan paytda kichik ish

---

---

## ✅ BOSQICH 8 + LANDING PAGE — YAKUNLANDI (2026-06-17)

### Bosqich 8 — Analytics + Expenses + Profit
- `shared/schemas/analytics.py` — AnalyticsReport, ExpenseCreate/Update/Out
- `shared/services/analytics_service.py` — `build_report()` PostgreSQL `date_trunc`, `extract`
- Backend: `/admin/expenses` CRUD, `/admin/analytics/report?date_from=&date_to=`
- Frontend admin:
  - `pages/Expenses.tsx` — 7 toifa, rangli badge, CRUD
  - `pages/Analytics.tsx` — Recharts (LineChart, BarChart, PieChart), Top-10, foyda %, custom date range
  - Layout nav'da: Hisobotlar (BarChart3), Xarajatlar (Wallet)

### Landing page (yangi Vite app port 5175)
- **Backend:** `Lead` model + migratsiya `d1e6f7g8h304`, `backend/routers/landing.py`:
  - `POST /api/landing/leads` (public), `GET /api/landing/restaurants` (public, reyting bilan)
  - Super admin: `GET/PATCH/DELETE /api/super/leads`
- **Frontend** `frontend/landing/` (Vite + Tailwind + Framer Motion + react-query):
  - `Navbar` (sticky, til toggle uz/ru, mobil hamburger)
  - `Hero` (gradient mesh, animatsiyali emoji, stat counter)
  - `Features` (9 ta xususiyat, lucide ikonlar, hover effekt)
  - `HowItWorks` (3 qadam + bog'lovchi chiziq)
  - `Restaurants` (qora fon, restoranlar kartochkasi reyting bilan, customer URL'ga link)
  - `Pricing` (1 ta "Bepul Beta" plan, glow effekt)
  - `Contact` (forma + Telegram tugma, Framer Motion)
  - `Footer`
  - i18n: uz + ru (lib/i18n.ts ichida)
- **Bot Lead FSM** (`bot_runner/handlers/lead.py`):
  - `/start lead` deep-link orqali yoki "📩 Restoraningizni qo'shish" tugma
  - FSM: ism → telefon → restoran nomi → tasdiq → Lead saqlash
  - Telegram murojaat ham Lead jadvalga yoziladi (source=telegram_bot)
- Migratsiyalar:
  - `c9d5e6f7g203` — reviews_web_support
  - `d1e6f7g8h304` — leads (String columns, ENUM'siz)

### Holat (2026-06-17)
- DB head: `d1e6f7g8h304`
- 3 ta bot ishlayapti: @online_dasturxon_test_bot, @Musaffo_oshxonasi_bot, @hollandmenubot
- 5 ta sayt: backend (8000), admin (5173), customer (5174), super admin (5180), landing (5175)
- Reconcile loop bot uchun har 30 sek, ishonchli IPC + DB sync

---
> Maqsad: loyihaning umumiy maqsadi, hozirgi holati va keyingi qadamlarni bir joyda batafsil yozib qo'yish.

---

## 🚧 KEYINGI ISHLAR REJASI — UX yaxshilash + Landing + Avtomatlashtirish (2026-06-15)

Foydalanuvchi 2026-06-15 da quyidagi 4 ta yangi vazifani qo'shdi (Bosqich 8/10/11 dan oldin):

### A) Customer bildirishnomalar bug + ovoz (kichik — 1 sessiya)

**Muammo:** http://localhost:5174 da mijoz bildirishnomalarga ruxsat bersa ham xabar kelmayapti.

**Sabablar (taxmin):**
1. **Polling sahifa fokus yo'qotganda to'xtaydi** — `useQuery` default `refetchOnWindowFocus`/`refetchIntervalInBackground` ishlatilmagan
2. **Web Audio API beep** — birinchi user gesture bo'lmasa `AudioContext` `suspended` rejimda bo'ladi → ovoz chiqmaydi
3. **Notification API permission** — `default` holatda `requestPermission()` to'g'ri chaqirilayotganini tekshirish kerak
4. **prevStatus tracking** — agar polling to'xtab qaytsa, eski status `null` deb belgilanib transition aniqlanmasligi mumkin

**Yechim rejasi:**
- `frontend/customer/src/pages/OrderStatusPage.tsx`:
  - `useQuery` ga `refetchIntervalInBackground: true` qo'shish
  - polling intervalini 5 → 3 sek qisqartirish
  - `prevStatus` localStorage'ga saqlash (sahifa qayta ochilsa ham tracking saqlanadi)
- `frontend/customer/src/lib/notifications.ts`:
  - `AudioContext` ni birinchi user gesture'da unlock qilish (silent click handler `<html>` ga)
  - Beep o'rniga ham .mp3 fallback (data URI yoki kichik fayl)
  - `playSound()` chaqirilganda `AudioContext.state === 'suspended'` bo'lsa `resume()`
  - Vibration patterni boyitish
- `frontend/customer/src/pages/MenuPage.tsx`:
  - "Ruxsat berish" tugmasi bosilgach bittagina "test ovoz" chiqarish (foydalanuvchi tekshirishi uchun)

### B) Admin bildirishnomasi → ustiga bosish → o'sha sahifaga (kichik — 1 sessiya)

**Muammo:** http://localhost:5173 da NotificationBell dropdown'da bildirishnoma ko'rinadi, lekin ustiga bosib o'sha buyurtmaga/bron'ga o'tib bo'lmaydi.

**Yechim rejasi:**
- `frontend/admin/src/components/NotificationBell.tsx`:
  - Har bildirishnoma `notification_type` bo'yicha route'ga olib boradi:
    - `new_order` → `/orders?focus={order_id}`
    - `call_waiter`, `request_bill` → `/tables` yoki `/orders`
    - `reservation_request` → `/reservations?focus={reservation_id}`
    - `order_status_change` → `/orders?focus={order_id}`
  - Bosilganda `markAsRead(notif_id)` + `navigate(route)`
- `frontend/admin/src/pages/Orders.tsx` va `Reservations.tsx`:
  - `useSearchParams()` orqali `focus` parametrini olish
  - Mos kartochkani scroll qilish + highlight (ring-2 ring-brand-500 animatsiya 2 sek)
- Backend tomondan `notifications` jadvalida `related_order_id` va `related_reservation_id` borligini tekshirish (allaqachon bo'lishi mumkin)

### C) Landing page (o'rta — 1-2 sessiya)

**Maqsad:** Loyiha taqdimot sahifasi — restoran egalarini jalb qilish uchun.

**Tuzilma (`frontend/landing/` — yangi Vite app, port 5175 yoki 80):**
- Hero: "Restoran biznesini boshqarish endi oson" + CTA "Bepul sinab ko'ring"
- Xususiyatlar: 6-9 ta belgi (QR menyu, bron, bildirishnoma, otzivlar, statistika, ko'p tilli)
- Qanday ishlaydi: 3 ta qadam (skanlash → menyu → buyurtma)
- Tariff: bepul/standart/premium (hozir hammasini "bepul beta" qiling)
- Murojaat formasi (Telegram bot link yoki email)
- Footer

**Tech:** Vite + React + TS + Tailwind, oddiy statik sahifa (backend chaqirmaydi), responsive (mobil-first), animatsiyalar (Framer Motion yoki CSS).

### D) Avtomatlashtirish (katta — 2-3 sessiya, Bosqich 11 bilan birga)

**Maqsad:** Loyihani VPS'ga deploy qilish + avtomatik boshqaruv skriptlar.

**Komponentlar:**
- **docker-compose.prod.yml** — production version (volumes, restart policies, log limits)
- **Caddy reverse proxy** — avtomatik Let's Encrypt SSL, subdomain routing:
  - `app.onlinedasturxon.uz` → super admin
  - `admin.onlinedasturxon.uz` → admin
  - `<rest-slug>.onlinedasturxon.uz` → customer (slug DB'da kerak)
  - `api.onlinedasturxon.uz` → backend
- **Backup skript:** `scripts/backup.sh` har kuni `pg_dump` + uploads/ → S3 yoki Backblaze
- **CI/CD:** GitHub Actions — push → SSH → docker-compose pull + restart
- **Monitoring:** Uptime Kuma docker konteyner (5 daqiqada bir tekshirish)
- **Telegram bot xabarnomasi:** ishlamasa adminga xabar
- **Deploy hujjati:** README-DEPLOY.md to'liq qadamlar bilan
- **Subdomain qo'shish skripti:** Super admin yangi restoran yaratganda DNS A record avtomatik qo'shilishi (Cloudflare API bilan) — opsional

### 📋 Tavsiya etilgan tartib

1. **A + B birga** (kichik) — bug tuzatishlar bitta sessiya
2. **C** Landing page — alohida sessiya
3. **D** Avtomatlashtirish — Bosqich 11 (Production deploy) bilan birga, eng oxirida

---

## 🚧 OLDINGI REJALANGAN BOSQICHLAR

### Bosqich 8 — Analitika va moliya
- Haftalik/oylik/yillik tushum grafiklari
- Eng ko'p sotilgan taomlar Top-10
- Xarajatlar tizimi (`Expense` modeli bor)
- Foyda hisoblash, Excel/PDF eksport

### Bosqich 10 — Kitchen Display + Loyalty
- KDS — alohida sahifa oshpaz uchun (TV ekranda)
- Loyalty ballari (`BotUser.loyalty_points` bor)

---

## ✅ BOSQICH 5.9, 5.10, 7, 9 — YAKUNLANDI (2026-06-14)

Bir kechada 4 ta katta bosqich bajarildi (rejalashtirilgan tartibda):

### 🟢 Bosqich 5.9 — Daily Specials + Taom kartochkasi qayta dizayn

**Customer UI** (`frontend/customer/`):
- **`DailySpecials.tsx`** — MenuPage tepasida horizontal scroll carousel; `MenuItem.is_daily_special` flag bo'yicha filter; gradient kartochka, "Cheflar tanlovi" badge
- **`MenuItemCard.tsx`** qayta yozildi — vertical layout, katta rasm (aspect 4:3), rating badge yuqori-o'ng burchakda, click bilan sheet ochiladi
- **`MenuItemSheet.tsx`** — to'liq ekran modal/bottom-sheet (mobile drag handle), to'liq tavsif, narx, prep_minutes, qty controls + "Savatga qo'shish" CTA
- MenuPage layout: gorizontal `space-y-3` o'rniga `grid grid-cols-2 gap-3` (mobil-friendly)
- `index.css`'ga `scrollbar-none`, `line-clamp`, fade-in/slide-in animation keyframes qo'shildi
- i18n: `daily_specials_title`, `chef_choice`, `add_to_cart`

### 🟡 Bosqich 5.10 — Lokal rasm yuklash + Customer Hero

**Backend:**
- **`shared/models/restaurant_image.py`** — yangi model: `restaurant_id`, `url`, `caption`, `sort_order`, `image_type` (interior/exterior/food/team/other)
- **`backend/services/upload_service.py`** — `save_image()` UUID nomi bilan `/app/uploads/`, validatsiya (jpeg/png/webp/gif, max 5MB), `delete_image()` URL bo'yicha o'chirish
- Migratsiya `b8c4d5e6f102` — `restaurant_images` jadval
- `backend/main.py` — `app.mount("/uploads", StaticFiles(...))`, lifespan'da `ensure_upload_dir()`
- `docker-compose.yml`'ga `./uploads:/app/uploads` volume qo'shildi
- Yangi endpoint'lar `restaurant_admin.py`'da:
  - `POST /admin/upload/image` (multipart)
  - `GET/POST/PATCH/DELETE /admin/gallery`
- `GET /api/customer/r/{rid}/gallery` — public

**Frontend admin:**
- **`components/ImageUpload.tsx`** — drag-drop, preview, axios multipart upload
- **`pages/Gallery.tsx`** — yangi sahifa: grid view, type label, delete, qo'shish dialogi
- `pages/Menu.tsx` va `pages/Rooms.tsx`'da matn input o'rniga `<ImageUpload>` komponent
- Navigatsiyaga "Galereya" qo'shildi (Images icon)

**Frontend customer:**
- **`components/RestaurantHero.tsx`** — Header'dan keyin: gallery horizontal scroll (6 ta rasm), restoran nomi, "Ochiq/Yopiq" status (real-time `isOpen()` hisoblash), ish vaqti, telefon (tap-to-call), manzil
- MenuPage'ga `RestaurantHero` qo'shildi
- `fetchGallery(rid)` API helper

### 🔵 Bosqich 7 — Otzivlar tizimi

**Backend:**
- `shared/models/review.py` kengaytirildi: `menu_item_id` nullable (restoran umumiy otzivi uchun), `customer_telegram_id` nullable (web mijoz), `customer_name`, `is_hidden`
- Migratsiya `c9d5e6f7g203`
- **`shared/services/review_service.py`** — `recalculate_menu_item_rating()` (MenuItem.rating_avg/rating_count yangilash), `restaurant_rating_summary()`
- Customer endpoint'lar (`customer.py`):
  - `GET /r/{rid}/rating` — restoran umumiy reytingi
  - `GET /r/{rid}/reviews` — public ko'rish
  - `POST /r/{rid}/reviews` — yaratish (faqat COMPLETED buyurtma uchun, takror yo'q tekshirish)
- Admin endpoint'lar:
  - `GET /admin/reviews`, `GET /admin/reviews/summary`
  - `PATCH /admin/reviews/{id}` — is_hidden toggle (rating recalculate)
  - `DELETE /admin/reviews/{id}` (recalculate)

**Frontend customer:**
- **`components/ReviewWidget.tsx`** — 5 yulduzli interaktiv tanlov (hover effect), izoh maydoni, submit
- OrderStatusPage'da status `completed` bo'lganda widget ko'rinadi
- MenuItemCard'da rating badge (⭐ 4.7) — `rating_count > 0` bo'lsa
- `MenuItemPublic` schema'ga `rating_avg`/`rating_count` qo'shildi
- i18n: `rate_us_*`, `rate_thanks`, `rate_already`

**Frontend admin:**
- **`pages/Reviews.tsx`** — yangi sahifa: umumiy reyting katta ko'rinishi, otzivlar ro'yxati (5-yulduz, sana, taom nomi)

### 🟣 Bosqich 9 — Super Admin paneli (yangi Vite app)

**`frontend/super_admin/`** — alohida Vite + React 18 + TS + Tailwind app, **port 5180**:
- `main.tsx`, `App.tsx` (routing), `lib/api.ts` (axios + token), `lib/auth.tsx` (faqat super_admin role)
- **`components/Layout.tsx`** — sidebar navigation (Dashboard, Restoranlar), user info, logout
- **`pages/LoginPage.tsx`** — chiroyli gradient login (faqat super_admin rol tekshirish)
- **`pages/DashboardPage.tsx`** — 6 ta stat card (jami restoranlar, faollar, adminlar, jami buyurtma, bugungi buyurtma, bugungi tushum), sistema holati
- **`pages/RestaurantsPage.tsx`** — barcha restoranlar grid view, status badge, "Yoqish/To'xtatish" tugma, yangi restoran qo'shish dialog (admin bilan birga)
- **`pages/RestaurantDetailPage.tsx`** — restoran tafsiloti, statistika (orders, revenue), o'chirish (xavfli zona)

**Backend `super_admin.py`** kengaytirildi:
- Prefix `/api/super/restaurants` → `/api/super`
- Yangi endpoint'lar:
  - `GET /api/super/stats` — `PlatformStats` (total_restaurants, active, inactive, orders, revenue, admins)
  - `GET /api/super/restaurants/{id}/stats` — `RestaurantStats`
- Eski endpoint'lar tartibga keldi `GET /api/super/restaurants`, `GET/{id}`, `POST/PATCH/DELETE`

### Sinash holati (2026-06-14)
- Backend Docker'da ishlayapti, `/openapi.json` da 28+ yangi endpoint
- Migratsiyalar barchasi `c9d5e6f7g203` ga ko'tarildi
- Customer dev server `:5174` ishlayapti
- Admin dev server `:5173` ishlayapti
- Super admin dev server `:5180` ishlayapti
- Login: `superadmin / changeme123` → http://localhost:5180

---

## 🚧 OLDIN REJALASHTIRILGAN — Customer UX yaxshilash (rejalashtirilgan 2026-06-12)

Foydalanuvchi (2026-06-12) saytdagi customer UX'ni jonlantirish va mijoz ishonchini oshirish maqsadida 4 ta g'oyani tasdiqladi. Hammasini qilamiz, lekin kichikdan kattaga tartib bilan:

### 🟢 Bosqich 5.9 — Daily Specials + Taom kartochkasi yaxshilash (faqat frontend, oson)

**Maqsad:** menyu sahifani jonliroq qilish, taomlarni ko'rsatishni yaxshilash.

**A) Daily Specials section** (MenuPage tepasida):
- `MenuItem.is_daily_special` allaqachon backend'da bor (ishlatilmagan)
- MenuPage'da yuqorida **"⭐ Bugungi tavsiya"** alohida bo'limi
- Horizontal scroll carousel — kun taomlari katta kartochkalar (gradient fon, "Cheflar tanlovi" badge)
- Admin paneli Menu sahifada `is_daily_special` toggle (allaqachon API'da bor)

**B) Taom kartochkasi qayta dizayn:**
- Hozir: kichik 96×96 rasm, gorizontal kartochka
- Yangi: **katta vertical kartochka** rasmga e'tibor (16:9 yoki kvadrat 1:1, full width)
- Click qilingach **modal/sheet** ochiladi:
  - Katta rasm yuqorida
  - To'liq tavsif (description_uz/ru)
  - Tayyorlash vaqti badge (⏱ ~15 daq)
  - Achchiqlik darajasi 🌶 (yangi field — opcional, hozir skip)
  - Allergenlar 🥜🐟🥛 (yangi field — opcional, hozir skip)
  - Katta "Savatga qo'shish" tugma
- Mobil uchun bottom-sheet stilida (gestures)

**Kritik fayllar:**
- `frontend/customer/src/pages/MenuPage.tsx` — Daily Specials section qo'shish
- `frontend/customer/src/components/MenuItemCard.tsx` — qayta dizayn (vertical, katta rasm)
- `frontend/customer/src/components/MenuItemSheet.tsx` — YANGI (modal/bottom-sheet)
- `frontend/customer/src/lib/types.ts` — `MenuItem`'ga `description_uz/ru` allaqachon bor

**O'lcham:** ~1 sessiya

---

### 🟡 Bosqich 5.10 — Rasm yuklash + Bosh sahifa (gallery)

**Maqsad:** admin restoran rasmlarini yuklaydi, mijoz QR skan qilganda chiroyli kirish ekrani.

**A) Rasm yuklash (eski rejaning Cloudinary varianti):**
- **Variant tanlov:** Cloudinary unsigned upload (25 credit/oy bepul) yoki lokal `/uploads/` FastAPI StaticFiles
- Tavsiya: **lokal /uploads/** — oddiy, deploy oson, MVP uchun yetarli
- Backend `POST /api/admin/upload/image` endpoint — multipart/form-data → URL qaytaradi
- Frontend admin: Menu (MenuItem), Rooms, Restaurant settings, **Gallery** sahifalarida `<input type="file">` + preview
- Yangi model: **`RestaurantImage`** — `restaurant_id`, `url`, `caption`, `sort_order`, `type` (interior/exterior/food/team)

**B) Bosh sahifa (Landing) — yangi route `/r/{rid}`:**
- Mijoz QR skan qilganda (`/r/{rid}/t/{tableId}`) avval kirish ekrani chiqishi mumkin yoki to'g'ridan-to'g'ri menyu (qaror keyin)
- Variant 1: alohida `/r/{rid}/welcome?next=...` route — bir martalik
- Variant 2: MenuPage tepasida katta hero section (logo + gallery slider)
- **Hero blok:**
  - Restoran logo + nomi (large)
  - Ish vaqti + 🟢/🔴 status
  - Telefon va manzil
  - **"Bizning galereya"** — yangi `RestaurantImage`'lardan slider/swiper (lazy load)
  - Asosiy CTA: "Menyuni ko'rish"
- **"Bizning xususiyatlar"** — 3 ta belgi (chefning emoji + matn). Hozircha hard-coded restaurant settings'dan.

**Kritik fayllar:**
- `backend/services/upload_service.py` — YANGI (FastAPI StaticFiles + UUID)
- `backend/routers/restaurant_admin.py` — `POST /admin/upload/image`, `GET/POST/DELETE /admin/gallery`
- `backend/main.py` — `app.mount("/uploads", StaticFiles(directory="uploads"))`
- `shared/models/restaurant_image.py` — YANGI model
- Migratsiya — `restaurant_images` jadval
- `frontend/admin/src/pages/Gallery.tsx` — YANGI sahifa (CRUD)
- `frontend/customer/src/pages/MenuPage.tsx` — Hero section qo'shish

**O'lcham:** 1-2 sessiya

---

### 🔵 Bosqich 7 — Otzivlar tizimi (kengaytirilgan)

**Maqsad:** mijoz buyurtma yakunlangach reyting beradi, restoran va taomlarning reytingi sayt'da ko'rinadi.

**A) Backend:**
- `Review` modeli allaqachon DB'da (kishi `shared/models/review.py` ko'rgan)
- `MenuItem.rating_avg`/`rating_count` allaqachon ustun bor (ishlatilmagan)
- Yangi endpoint'lar:
  - `POST /api/customer/r/{rid}/orders/{order_id}/review` — buyurtma yakunlangandan keyin
  - `GET /api/customer/r/{rid}/reviews?menu_item_id=...` — public ko'rish
  - `GET /api/customer/r/{rid}/rating` — restoran umumiy reytingi
- Review yaratilgach `MenuItem.rating_avg`/`rating_count` recalculate

**B) Frontend customer:**
- **OrderStatusPage** — status `completed` bo'lganda yuqorida "Buyurtmangizni baholang" bo'limi (5 yulduz + qisqa otziv input)
- **MenuItemCard** — narx yonida ⭐ 4.7 (123) reyting badge
- **MenuPage hero** — restoran umumiy reytingi (⭐ 4.8 / 250 otziv)
- **MenuItemSheet** — modal ichida oxirgi 3-5 ta otziv ko'rsatish

**C) Frontend admin:**
- Yangi **Reviews** sahifa — barcha otzivlarni ko'rish, javob berish, yashirish

**Kritik fayllar:**
- `shared/models/review.py` — borligini tekshirish
- `backend/routers/customer.py` — review endpoint'lar
- `backend/routers/restaurant_admin.py` — admin review CRUD
- `frontend/customer/src/components/ReviewWidget.tsx` — YANGI
- `frontend/customer/src/components/RatingBadge.tsx` — YANGI
- `frontend/admin/src/pages/Reviews.tsx` — YANGI

**O'lcham:** 1-2 sessiya

---

### 📋 Tavsiya etilgan tartib

1. **Avval:** Bosqich 5.9 (eng oson, eng katta ko'zga ko'rinarli o'zgarish)
2. **So'ng:** Bosqich 5.10 (rasm yuklash + bosh sahifa — restoran o'z brendini ko'rsatishi)
3. **Keyin:** Bosqich 7 (otzivlar — boshqa ikkita yakunlangach, foydalanish ma'lumotlari to'planadi)
4. **Parallel mumkin:** Bosqich 9 (Super Admin paneli) — boshqa ishlardan mustaqil

---

## ✅ BOSQICH 5.8 — YAKUNLANDI (2026-06-12) — Customer Web App

**Katta arxitektura o'zgarishi:** mijozlar endi Telegram bot ichida emas, **saytdan** buyurtma beradi. Bot faqat **bron** uchun qoladi.

**Asosiy qarorlar:**
- Stol/xonada QR turadi → mijoz skan qiladi → `/r/{rid}/t/{table_id}` yoki `/r/{rid}/room/{room_id}` ochiladi
- Ro'yxatdan o'tish yo'q (ism + telefon kiritiladi buyurtma berishda)
- Bron qilgan mijoz QR skan qilsa avtomatik biriktiriladi (PIN saytda kiritilmaydi)
- Admin har stol VA har xona uchun QR ko'rsatib chiqarishi mumkin

**Bajarilgan ishlar:**

1. **DB + model:**
   - Migratsiya `a7b3c92e4f01` (head): `Order.customer_telegram_id` nullable + `Order.room_id` ustun
   - `shared/models/order.py` — `customer_telegram_id: int | None`, `room_id` qo'shildi

2. **Backend:**
   - **Yangi router** `backend/routers/customer.py` — `/api/customer/*` 8 ta public endpoint (auth siz):
     - `GET /r/{rid}/info` — restoran info
     - `GET /r/{rid}/menu` — aktiv kategoriyalar + items
     - `GET /r/{rid}/t/{table_id}/context` — stol holati + aktiv bron borligi
     - `GET /r/{rid}/room/{room_id}/context` — xona uchun
     - `POST /r/{rid}/orders` — yangi buyurtma (aktiv session topilsa avto-biriktiriladi)
     - `GET /r/{rid}/orders/{order_id}` — buyurtma holati (polling uchun)
     - `POST /r/{rid}/call-waiter` — ofitsiantni chaqirish
     - `POST /r/{rid}/request-bill` — hisob so'rash
   - **Yangi schemas** `shared/schemas/customer.py` — MenuPublicOut, PlaceContextOut, OrderCreateCustomer, OrderPublicOut, va h.k.
   - `backend/main.py` — customer router include
   - `backend/routers/restaurant_admin.py` PATCH order: `telegram_id is None` bo'lsa Telegram xabari yuborilmaydi. Order list/get/patch endi `room_id`/`room_name` ham qaytaradi. Xona statusi ham yangilanadi.
   - `shared/schemas/admin.py:OrderOut` — `room_id`, `room_name`, `customer_telegram_id: int | None`

3. **Bot tozalash (katta):**
   - **O'chirildi:** `bot_runner/handlers/menu.py`, `cart.py`, `checkout.py`, `pin.py`, `notifications.py`, `bot_runner/cart.py`, `bot_runner/events.py`
   - `bot_runner/runner.py` — router include'lar tozalandi, faqat `start` + `reservation`
   - `bot_runner/keyboards.py` qayta yozildi: `main_menu_kb` faqat "Bron qilish" + "Til"; menyu/cart/service_type/confirm keyboardlari olib tashlandi
   - `bot_runner/states.py` — faqat `ReservationFSM` qoldi (Checkout/Pin FSM o'chirildi)
   - `bot_runner/i18n.py` — menyu/savatcha/checkout/pin tarjimalari olib tashlandi; `start_greeting` "QR skan qilib saytda buyurtma bering" matniga o'zgartirildi; `reservation_approved` PIN o'rniga "QR skan qiling" yo'riqnomasiga ko'chirildi
   - `bot_runner/ipc.py` `reservation_approved` payload `place` parametri (eski `table` o'rniga)

4. **Frontend Customer (yangi):**
   - **`frontend/customer/`** to'liq yangi Vite + React 18 + TS + Tailwind + react-query + react-router (port 5174)
   - Proxy `/api` → backend:8000
   - Tuzilma: `src/pages/{MenuPage,CartPage,CheckoutPage,OrderStatusPage,NotFoundPage}.tsx`, `src/components/{Header,MenuItemCard,CartBar,Spinner,LanguageToggle}.tsx`, `src/lib/{api,cart,i18n,types}.ts`
   - **Cart localStorage'da** (`dasturxon_cart_{rid}_{placeId}` key)
   - i18n: ichki uz/ru lug'at (`MESSAGES` `lib/i18n.ts` da, react-i18next emas — soddalik uchun)
   - OrderStatusPage `refetchInterval: 5000` polling (completed/cancelled bo'lganda to'xtaydi)
   - Bronlangan stol/xona uchun "Bron qilingan: {name}" badge va checkout'da ism/telefon avto-to'ldirilishi

5. **Admin paneli — QR dialog:**
   - **Yangi komponent** `frontend/admin/src/components/QrDialog.tsx` — `qrcode` paketdan canvas + Yuklab olish (PNG) + Chop etish
   - `Tables.tsx` va `Rooms.tsx` har kartochkada "QR" tugmasi qo'shildi
   - `buildCustomerUrl(path)` helper — `VITE_CUSTOMER_BASE_URL` env'dan (default `http://localhost:5174`)
   - `frontend/admin/package.json` — `qrcode@1.5.4` + `@types/qrcode@1.5.5`
   - `frontend/admin/src/lib/api.ts:Order` interface yangilandi: `room_id`, `room_name`, `customer_telegram_id: number | null`

**Holat:** kodlar yozildi, restart va `npm install` qilish kerak. Migratsiya `alembic upgrade head` o'tkazilishi kerak.

**Sinash ssenariysi:**
1. `cd frontend/customer && npm install && npm run dev` (port 5174)
2. `cd frontend/admin && npm install && npm run dev` (qrcode paketi kerak)
3. `alembic upgrade head` — `a7b3c92e4f01` migratsiya
4. Backend va bot restart
5. Admin panelda Tables sahifa → biror stolga "QR" → URL ko'rinadi
6. URL'ni brauzerda ochish → menyu sahifa
7. 2 ta taom savatga qo'shish → Checkout → ism+telefon → tasdiqlash
8. Admin panel Orders sahifa → yangi buyurtma WS event orqali keladi
9. Status COOKING ga o'zgartirish → customer sahifada polling orqali yangilanadi
10. **Bron testi**: bot orqali bron → admin tasdiqlash → mijoz QR skan → "Bron qilingan" badge → buyurtma `reservation_id` bilan saqlanadi

---

## ✅ BOSQICH 5.7 — YAKUNLANDI (2026-06-12)

Xonalar (Rooms) tizimi qo'shildi. Bron endi xonaga ham qilinishi mumkin.

**Bajarilgan ishlar:**

1. **DB + model:**
   - `shared/models/room.py` — yangi `Room` modeli (`name`, `description`, `capacity`, `image_url`, `is_active`, `status`)
   - `Reservation.room_id`, `TableSession.room_id` ustunlar qo'shildi
   - `TableSession.table_id` endi nullable
   - Alembic migratsiya `fe10aac868fd` (table_status_enum re-create xatosini tuzatish uchun `create_type=False` ishlatildi, `postgresql.ENUM` orqali)
   - `shared/models/__init__.py` ga `Room` qo'shildi

2. **Backend:**
   - `shared/services/reservation_service.py`:
     - `approve_reservation` endi `room_id` qabul qiladi, `table_id` optional (kamida bittasi kerak)
     - Yangi `verify_room_pin` funksiyasi — mijoz `room_id`/`table_id` bilmaydi, PIN orqali aktiv sessiyalar orasidan mosini topadi
     - `end_session` ham xona uchun ishlaydi
     - WS event `room_status_changed` qo'shildi
   - `shared/schemas/room.py` — `RoomCreate`, `RoomUpdate`, `RoomOut`
   - `shared/schemas/reservation.py` — `ReservationApprove.room_id` qo'shildi, `ReservationOut.room_id`/`room_name`
   - `backend/routers/restaurant_admin.py`:
     - GET/POST/PATCH/DELETE `/admin/rooms` 4 ta yangi endpoint
     - Approve endpoint `room_id` ni service'ga uzatadi
     - `_reservation_to_out` `room_name` ham qaytaradi

3. **Bot:**
   - `bot_runner/handlers/pin.py` to'liq qayta yozildi — endi mijoz "PIN kiritish" tugmasini bosib PIN'ni yuboradi, `verify_room_pin` mosini topadi (xona yoki stol)
   - `bot_runner/keyboards.py` `main_menu_kb`:
     - has_session=False bo'lganda: "PIN kiritish" va "Bron qilish" tugmalari (menyu yashirin)
     - has_session=True bo'lganda: Menyu + Savatcha + Ofitsiantni chaqirish
   - `bot_runner/ipc.py` `reservation_approved` payloadda `place_label` qo'llaniladi (xona nomi yoki stol №), `reminder` action qo'shildi
   - `bot_runner/i18n.py` `reservation_approved` tarjimasi xona/stol uchun universal, `reservation_reminder` qo'shildi

4. **Frontend:**
   - `frontend/admin/src/pages/Rooms.tsx` — yangi CRUD sahifa (kartochkalar, rasm preview, edit modal)
   - `frontend/admin/src/lib/api.ts` — `Room` type, `Reservation.room_id`/`room_name`, `TableSession.room_id`
   - `frontend/admin/src/pages/Reservations.tsx` approve modali endi "Xona / Stol" tab orqali tanlash imkonini beradi (default xona)
   - `Reservation card`'da `room_name` ko'rsatiladi (yoki stol № fallback)
   - PIN modal endi xona nomi yoki stol № ko'rsatadi
   - `App.tsx` `/rooms` route, `Layout.tsx` nav'da "Xonalar" (DoorOpen ikon)
   - i18n: `rooms.*` to'plami + `reservations.room`/`choose_room`
   - Layout WS event handler `room_created`/`room_deleted`/`room_status_changed` ham invalidate qiladi

**Holat:** backend va bot restart qilindi, migratsiya o'tdi (`fe10aac868fd`), `/api/admin/rooms` Swagger'da ko'rinadi, frontend dev server hot-reload qildi.

**Sinash ssenariysi:**
1. Admin panelda Xonalar → 1-2 ta xona qo'shish
2. Bot orqali bron yuborish (oddiy flow)
3. Admin Bronlar sahifa → Tasdiqlash → Xona tanlash → PIN ko'rinadi va mijozga keladi
4. Mijoz botda "PIN kiritish" → 4 raqamli PIN → xona aniqlandi va menyu ochiladi

---

## ✅ BOSQICH 5.6 — YAKUNLANDI (2026-06-12)

Kichik xatolar to'plami: QR olib tashlash + tushum bug + mobil responsive.

**Bajarilgan ishlar:**

1. **QR soddalashtirish:**
   - `bot_runner/handlers/start.py` qayta yozildi — `deep_link=True` handler olib tashlandi, faqat oddiy `/start` qoldi
   - `frontend/admin/src/lib/api.ts` Table type'idan `qr_url` olib tashlandi
   - Stol-deep-link mantiqi olib tashlandi (`table_<uuid>`)
   - Bot endi har qanday `/start` da bir xil greeting + main_menu_kb qaytaradi

2. **Bugungi tushum bug'i:**
   - `backend/routers/restaurant_admin.py` dashboard endpoint: `today_revenue` mantiqini `created_at` o'rniga `completed_at >= today_start AND status = COMPLETED` ga o'zgartirildi
   - PATCH `/admin/orders/{id}` ga `publish_ws_event("order_status", ...)` qo'shildi (frontend qayta yuklaydi)
   - `frontend/admin/src/pages/Dashboard.tsx` `useState/useEffect` o'rniga `useQuery({ queryKey: ['dashboard'] })` ga ko'chirildi (WS event invalidate qiladi)
   - Layout WS handler `table_status_changed` ham ushlaydi (eski `table_status` bilan)

3. **Mobil moslashuv:**
   - `Layout.tsx` to'liq qayta yozildi: sidebar mobil ekranda yashirin + hamburger menu + overlay (lg:static, mobil: fixed slide-in)
   - Sticky top bar (mobile menu icon + app title + WS dot + NotificationBell)
   - Route o'zgarganda sidebar avtomatik yopiladi
   - Padding: `p-4 sm:p-6 lg:p-8`
   - Sahifa sarlavhalari: `text-2xl sm:text-3xl`
   - Dashboard grid: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`
   - Orders/Reservations/Tables: `flex-wrap gap-3` filterlar

**Holat:** backend va bot restart qilindi, ishga tushdi. Frontend dev server hot-reload qildi.

---

## 1. Loyiha maqsadi (bosh maqsad)

**QR Menyu** — bu O'zbekistondagi restoranlar uchun **ko'p ijarali (multi-tenant) raqamli xizmat platformasi**. Har bir restoran o'z brendi ostida:

- Telegram bot orqali mijozlarga xizmat ko'rsatadi
- O'z admin paneliga ega bo'lib, buyurtmalar, menyu, stollar/xonalar, hisobotlarni boshqaradi
- Bron qilish, PIN xavfsizligi, real-time bildirishnomalar bilan ishlaydi

Tepada **super admin** (loyiha egasi — siz) restoranlarni ulash/uzish, statistikani ko'rish, har bir restoranga alohida bot tokeni biriktirish imkoniga ega.

### Foydalanish ssenariysi (yangilangan, 2026-06-12)

1. Mijoz restoranga keladi → eshik oldida yoki kassa yonida bitta **umumiy QR** ko'radi (restoran QR'i)
2. QR'ni skan qiladi → Telegram bot ochiladi → "/start"
3. Botda 2 ta yo'l:
   - **Bron oldindan**: ekran orqali xona/sana/vaqt tanlab bron qiladi → admin tasdiqlaydi → mijozga PIN keladi
   - **Joyiga kelib**: bron qilingan xonaga keladi va botda PIN'ni kiritadi → buyurtma berish ochiladi
4. Mijoz xonadagi menyudan tanlaydi, savatchaga qo'shadi, buyurtma beradi
5. Admin panelda buyurtma ko'rinadi → tayyorlanadi → yakunlanadi → tushum hisobiga qo'shiladi

**Muhim qaror (2026-06-12):**
- **Stollar uchun QR yo'q.** QR butun restoran uchun bittagina (botga kirish vositasi xolos).
- Bron stolga emas, **xonaga** qilinadi. Har xonada bitta katta peshxon (stol shart emas).
- Stollar tushunchasi olib tashlanadi yoki keskin soddalashtiriladi — xonaga bog'lab qo'yiladi.

---

## 2. Texnologiya (qisqacha)

| Qatlam | Tanlov |
|---|---|
| Backend | FastAPI (Python 3.12) + SQLAlchemy 2.x async + Alembic |
| Bot | aiogram 3.x (multi-bot single process) |
| DB | PostgreSQL 16 |
| Cache/IPC/FSM | Redis 7 |
| Frontend | React 18 + TypeScript + Vite + Tailwind + shadcn/ui asosida qo'lda |
| State (frontend) | @tanstack/react-query |
| Real-time | WebSocket (FastAPI native) |
| Auth | JWT + bcrypt |
| Infra | Docker Compose (postgres, redis, backend, bot_runner) |

---

## 3. Boshlanishdan hozirgi holatgacha (qisqacha tarix)

Loyiha rejasi 11 ta bosqichga bo'lingan (`~/.claude/plans/stateful-cooking-parrot.md`).

### Bosqich 0 — Skelet va infratuzilma (DONE)
docker-compose, env, shared/config, shared/db, backend "hello", bot stub, alembic init.

### Bosqich 1 — DB va modellar (DONE)
7+ ta jadval, ENUM'lar, birinchi alembic, seed.

### Bosqich 2 — Auth + Super Admin asosiy CRUD (DONE)
Login, restoran qo'shish, bot tokeni `getMe` orqali validatsiya, Redis pub/sub `bot_commands` kanal.

### Bosqich 3 — Multi-bot runner (DONE)
`MultiBotRunner`, restart bardosh, `restaurant_ctx` middleware, i18n.

### Bosqich 4 — Bot foydalanuvchi oqimi (DONE)
`/start`, deep-link `table_<uuid>`, menyu, savatcha (Redis), buyurtma rasmiylashtirish, admin'ga xabar.

### Bosqich 5 — Restoran admin paneli (DONE)
Vite + React + TS + Tailwind, Login, Dashboard, Orders (status+prep), Menu CRUD, Tables, Settings, i18n.

### Bosqich 5.5 — Bron + PIN + Notifications + WebSocket + Scheduler (DONE, 2026-06-11)
Bosqich 6 (WebSocket) bilan birlashtirilib bajarildi.

**5.5.A — Database + Backend:**
- Yangi modellar: `Reservation`, `TableSession`, `Notification`
- Enum kengaytmalar: `TableStatus.PENDING_ORDER/DIRTY`, `OrderStatus.SCHEDULED`, `NotificationType` (5 ta tur)
- Migratsiya: `28a1b9c5d2e3_reservations_sessions_notifications.py`
- `Order` ga: `scheduled_for`, `reservation_id`, `table_session_id`
- `Restaurant` ga: `working_hours_open/close`, `reservation_advance_min_hours`
- 12 ta yangi admin endpoint (reservations + table-sessions + notifications)
- `shared/services/pin_service.py`, `shared/services/reservation_service.py`, `shared/services/notification_service.py`, `shared/services/redis_client.py` (singleton)

**5.5.B — Bot oqimi:**
- `bot_runner/handlers/reservation.py`, `pin.py`, `notifications.py`
- Yangi FSM: `ReservationFSM`, `PinFSM`
- IPC kanali: `reservation_responses` (backend → bot, admin approve/reject xabar)
- RESERVED stolga kelgan mijozga avtomatik PIN so'rash
- 3 marta noto'g'ri PIN → 5 daqiqa lock

**5.5.C — WebSocket + Frontend:**
- `backend/routers/ws.py` — ConnectionManager, Redis subscriber, `/ws/admin?token=` JWT auth
- `frontend/admin/src/lib/useWebSocket.ts` — auto-reconnect hook
- `frontend/admin/src/components/NotificationBell.tsx` — badge + dropdown + audio
- `frontend/admin/src/pages/Reservations.tsx` — pending/approve/reject + PIN ko'rsatish
- `frontend/admin/src/pages/Tables.tsx` — walk-in PIN + end_session
- `@tanstack/react-query` qo'shildi
- Vite WS proxy (`/ws` → backend)

**5.5.D — Scheduler:**
- `backend/services/scheduler.py` (APScheduler) 3 ta job:
  - `reservation_reminder` — har 5 daq, bron vaqtidan 30 daq oldin Telegram'ga eslatma
  - `session_expire` — har 2 daq, eskirgan sessiyalarni yopadi → DIRTY
  - `cleanup_notifications` — kuniga 1 marta, 30 kundan eski o'qilganlar o'chiriladi

### Hozirgi sinov ma'lumotlari
- Test restoran ID: `49cd7dac-f0da-488f-9587-97c55f5aaaf3`
- Admin login: `test_admin / test1234`
- Bot username: `@online_dasturxon_test_bot`
- Backend: http://localhost:8000 (Swagger: `/docs`)
- Frontend admin: http://localhost:5173
- DB head: `28a1b9c5d2e3`

---

## 4. Hozirgi holatda aniqlangan muammolar va istaklar

Foydalanuvchi 2026-06-12 kuni quyidagi xatolar va o'zgartirishlarni aytdi:

### A. QR kod tizimi soddalashtirish ⚠️
- Hozir: har stol uchun alohida QR (deep-link `table_<uuid>`) yaratilgan
- Kerak: faqat **bitta** QR — butun restoran uchun, botga kirish vositasi xolos
- Stollar/xonalarda QR yo'q

### B. Bron va PIN oqimi qaytadan o'ylash ⚠️
- Hozir: bron stolga qilinadi, PIN stolga bog'liq
- Kerak: bron **xonaga** qilinadi, mijoz xonaga kelib botda PIN'ni kiritadi
- Bot QR orqali bot ochilgan zahoti, foydalanuvchiga "Bron PIN'i bormi?" yoki "Bron qilmoqchimisiz?" tanlovi bo'ladi

### C. Taom rasmlari URL emas, fayl yuklash ⚠️
- Hozir: Menyu admin paneli `image_url` ni matn maydoniga kiritadi
- Kerak: admin to'g'ridan-to'g'ri rasm faylini tanlaydi va backend orqali yuklaydi
- Foydalanuvchi qarori: "Eng yaxshisi va bepuli" — Cloudinary `unsigned upload preset` (oyiga 25 credit bepul, MVP uchun yetarli). Cloudinary yo'q bo'lsa, lokal `/uploads/` papka fallback.

### D. Bugungi tushum bug'i ⚠️
- Hozir: Dashboard `today_revenue` faqat `created_at >= today_start AND status IN (COMPLETED, READY)` da hisoblanadi
- Bug: agar buyurtma kecha yaratilgan bo'lib bugun COMPLETED bo'lsa, u bugungi tushumga kirmaydi
- Bug: foydalanuvchi shikoyat qildi — "buyurtma yakunlangach bugungi tushumga qo'shilmayapti"
- Tahmin: `Order.completed_at` (yakunlanish vaqti) bo'yicha hisoblash kerak. Yoki/va backend qaytaradi-yu, frontend `dashboard` query'ni invalidate qilmaydi (cache). Tekshirish kerak.

### E. Mobil moslashuv ⚠️
- Hozir: admin panel desktop'da yaxshi ishlaydi, lekin mobil holati tekshirilmagan
- Layout `w-64` qattiq sidebar — mobil ekranda muammo bo'ladi
- Kerak: responsive (hamburger menu, kichik ekranlarda sidebar yopiladi)

### F. Xonalar (Rooms) — yangi entitet ⚠️ (eng katta o'zgarish)
- Hozir: faqat `Table` modeli bor
- Kerak: yangi `Room` modeli (har xona = 1 bron birligi, ichida bitta katta peshxon)
- Frontend: yangi "Xonalar" sahifa, admin xonalar qo'shadi/o'chiradi
- Bron oqimi xonaga bog'lanadi (Reservation.table_id → Reservation.room_id)
- Stollar to'liq olib tashlanadimi yoki ixtiyoriy qoladimi — qaror qabul qilish kerak

### G. Boshqa kichik xatolar
- Aniq deyilmagan — foydalanish davomida aniqlanadi

### H. Super admin paneli (Bosqich 9 — yana keyin)
- Hozir: faqat `backend/routers/super_admin.py` mavjud, frontend yo'q
- Foydalanuvchi: "keyingi bosqich super admin (men bo'laman)"
- Bosqich C/B/D/E/F yakunlangach navbat keladi

---

## 5. Keyingi qadamlar (yo'l xaritasi)

### Bosqich 5.6 — Soddalashtirish va xato tuzatish (oldindan)

#### 5.6.1 — QR soddalashtirish (kichik)
- Backend: stol-QR endpointlarini olib tashlash yoki to'xtatish
- Bot: `table_<uuid>` deep-link mantiqini olib tashlash (yoki bekor qilish)
- Frontend: Tables sahifasida QR yuklab olish tugmasi olib tashlanadi
- Bot start oqimi: deep-link parametrsiz oddiy `/start`

#### 5.6.2 — Bugungi tushum bug'ini tuzatish (kichik)
- `today_revenue` mantiqini `completed_at >= today_start AND status = COMPLETED` ga o'zgartirish
- Order PATCH endpoint COMPLETED qilganda WS event `dashboard_updated` yuborish (yoki front query invalidate)
- Layout WS handler'ga `order_status` → `dashboard` invalidate qo'shilgan (5.5.C da) — tekshirib chiqish

#### 5.6.3 — Mobil moslashuv (o'rta)
- Layout: `w-64 sidebar` → `lg:w-64` + hamburger menu (mobil)
- Sahifalarda grid breakpoint'larni qayta ko'rish (Reservations, Tables, Menu)
- Top bar: NotificationBell + hamburger
- Sinov: Chrome DevTools mobile viewport

### Bosqich 5.7 — Xonalar (Rooms) tizimi (katta)

#### 5.7.1 — DB + Backend
- Yangi model `shared/models/room.py`:
  - `id`, `restaurant_id`, `name`, `description`, `capacity` (sig'im), `image_url`, `is_active`
- `Reservation.room_id` qo'shish (table_id keyinroq olib tashlanadi)
- `TableSession.room_id` qo'shish (table_id keyinroq olib tashlanadi)
- Migratsiya
- Backend endpoint'lar: GET/POST/PATCH/DELETE `/admin/rooms`
- Bron approve mantiqi: stol o'rniga xona biriktiriladi
- Walk-in: xonaga PIN beriladi

#### 5.7.2 — Bot oqimi
- ReservationFSM xona tanlash bosqichi qo'shiladi (mavjud sana/vaqt'dan keyin)
- PIN kiritilganda → xona session ochiladi → buyurtma berish ochiladi

#### 5.7.3 — Frontend
- Yangi sahifa `Rooms.tsx` — admin xonalar CRUD
- Reservations va Tables sahifalari xonaga moslashtirish
- Tables sahifa nomi `Xonalar/Stollar` yoki butunlay olib tashlanadi (qaror)

### Bosqich 5.8 — Rasm yuklash (kichik-o'rta)

#### Variant A — Cloudinary (Recommended)
- `.env` ga `CLOUDINARY_*` qo'shish
- `backend/services/cloudinary_service.py` — upload helper
- Endpoint `POST /admin/upload/image` → URL qaytaradi
- Menyu va Xonalar sahifalarida `<input type="file">` + preview

#### Variant B (fallback) — Lokal `/uploads/`
- FastAPI `StaticFiles` mount `/uploads`
- Backend faylga UUID nomi bilan saqlaydi
- DB ga nisbiy path

### Bosqich 9 — Super Admin Paneli (mavjud rejada turibdi)
- Alohida Vite ilovasi `frontend/super_admin/`
- Login, Dashboard, Restaurants (qo'shish, suspend), Analytics, Logs
- Impersonate funksiyasi
- Foydalanuvchi (siz) shu yerdan butun platformani boshqarasiz

### Keyingi bosqichlar (oldingi rejada)
- Bosqich 7 — Reviews
- Bosqich 8 — Analytics + Expenses + Profit
- Bosqich 10 — Phase 3 (Kitchen Display, Loyalty, Daily Specials)
- Bosqich 11 — Polish + deployment hujjati

---

## 6. Ish tartibi (taklif)

Foydalanuvchi tasdiqlasa, men ishni shu tartibda boshlayman:

1. **5.6.1 + 5.6.2 + 5.6.3** birga (kichik xatolar to'plami) — 1 sessiya
2. **5.7 Xonalar** — 1-2 sessiya
3. **5.8 Rasm yuklash** — 1 sessiya
4. **Bosqich 9 Super Admin** — 1-2 sessiya
5. Qolgan bosqichlar oldingi reja bo'yicha

Har bosqichdan keyin sinov + memory yangilash + commit yo'q (loyiha git emas).

---

## 7. Texnik qarorlar yodda tutilishi kerak

- **Enum'lar lowercase value, UPPERCASE name** (`TableStatus.AVAILABLE = "available"`)
- **bcrypt to'g'ridan-to'g'ri** (passlib emas)
- **Multi-tenant**: har query `restaurant_id` filtr shart
- **Shared services** `shared/services/` da — backend va bot ikkalasi import qiladi
- **IPC kanallar**: `bot_commands`, `reservation_responses`, `ws_events:{rid}`
- **JWT in WS query param** (`/ws/admin?token=...`)
- **Redis singleton**: `shared/services/redis_client.py` `get_redis()`
- **Frontend state**: `@tanstack/react-query` — WS event keladi → `queryClient.invalidateQueries`

## 8. Tashqi bog'liqliklar (foydalanuvchidan kerak bo'lishi mumkin)

- Cloudinary akkaunt (cloud_name, api_key, api_secret) — 5.8 oldidan
- Yangi domen/SSL — production deployment uchun

---

## ✅ Bosqich G — Landing CMS to'liq kengaytma — YAKUNLANDI (2026-06-19)

Avval Landing CMS faqat key/value matnlar uchun edi. Foydalanuvchi bildirgan ehtiyojlar:
1. **Aloqa havolalari** — Contact/Footer'da Telegram link hardcoded → super admin Telegram/Instagram va kelajakda boshqa havolalarni qo'shadi
2. **Tariflar** — Pricing.tsx'da bitta hardcoded Beta plan → super admin Pro/Premium tariflarni xususiyatlar ro'yxati bilan kiritadi
3. **Landing bug fix** — vizual kichkina kamchiliklar

### Bajarilgan ishlar

**Backend:**
- `shared/models/platform_setting.py` — 2 yangi JSONB ustun: `landing_social_links: list`, `landing_tariffs: list`
- `backend/alembic/versions/h5i0j1k2l708_landing_structured.py` — migratsiya (server_default `'[]'`)
- `shared/schemas/platform.py` — `LandingSocialLink`, `LandingTariff`, `SocialPlatform` Literal. `LandingContentPublic`/`Admin`/`Update` kengaytirildi
- `shared/services/landing_content_service.py` — `get_default_social_links/tariffs`, `get_social_links/tariffs`, `set_social_links/tariffs` (DB bo'sh bo'lsa default'dan)
- `backend/data/landing_defaults.json` — `_default_social_links` (1 ta Telegram) + `_default_tariffs` (1 ta BETA) + eskirgan `footer_company` key olib tashlandi
- `backend/routers/super_admin.py` — `PATCH /landing/content` atomic: berilgan field saqlanadi (`overrides?`, `social_links?`, `tariffs?`). `GET` response'da defaults+overrides+social_links+tariffs+default_*'lar
- `backend/routers/landing.py` — `GET /content` response'iga `social_links` + `tariffs` qo'shildi (faqat `is_active=true`)

**Frontend landing (`/r/...` yo'q, marketing sayt):**
- `src/lib/types.ts` — `SocialPlatform`, `SocialLink`, `Tariff` tiplar
- `src/lib/api.ts` — `LandingContent` interfeysi yangilanadi
- `src/lib/socialIcon.ts` — **yangi** — platform → lucide ikonka mapping (Send/Instagram/Facebook/MessageCircle/Youtube/Mail/Phone/Globe/Link), brand rang mapping, `buildSocialHref` (mailto:/tel:/https:// avto-prefiks)
- `src/lib/i18n.ts` — `useLang()` endi `{lang, setLang, t, socialLinks, tariffs}` qaytaradi (filter is_active, sort order_idx). `footer_company` MESSAGES'dan olib tashlandi
- `src/components/Pricing.tsx` — **to'liq rewrite** — `tariffs.length === 1` → `max-w-md`, 2 → `max-w-4xl md:grid-cols-2`, 3+ → `lg:grid-cols-3`. `is_highlighted` → gradient ring + glow + brand border. Badge ko'rsatiladi (mavjud bo'lsa). Features map qilinadi, CTA cta_url'ga link
- `src/components/Contact.tsx` — `TELEGRAM_BOT_USERNAME` env'dan olib tashlandi. Birinchi telegram link CTA, qolganlari pastida row'da ko'rsatiladi (brand rangli pillaring)
- `src/components/Footer.tsx` — chap pastida ikonkalar row + aloqa ustunida 4 ta birinchi link nomi
- `src/components/Navbar.tsx` — `bg-white/43` → `bg-white/80` (Tailwind standart opacity), border `border-gray-200/50` (oldin `border-white/10`)

**Frontend super_admin:**
- `src/lib/api.ts` — `SocialPlatform`, `SocialLink`, `Tariff` tiplar
- `src/pages/LandingContentPage.tsx` — **3 tab'li** kontainer (Matnlar / Aloqa havolalari / Tariflar) — yengil refactor
- `src/pages/landing/TextsTab.tsx` — **yangi** — eski text editor (section tabs, qidiruv, UZ/RU input/textarea, per-row reset)
- `src/pages/landing/SocialLinksTab.tsx` — **yangi** — qator editor (platform dropdown, label uz/ru, URL, active toggle, ↑↓ tartib, dublikatlash, default'ga qaytarish)
- `src/pages/landing/TariffsTab.tsx` — **yangi** — karta editor (nom uz/ru, narx uz/ru, davriy uz/ru, badge uz/ru, features uz[] + ru[] qo'shish/o'chirish, CTA matn+url, is_highlighted toggle, is_active toggle, ↑↓, dublikat, o'chirish)

### Verification
- Migration: `docker compose exec backend alembic upgrade head` muvaffaqiyatli, `h5i0j1k2l708`
- TS check: super_admin — 0 error. Landing — faqat vite.config.ts'da pre-existing xato (`path`, `__dirname`) — bizning o'zgarishlardan emas
- API test: `curl http://localhost:8000/api/landing/content` — `social_links` (1 ta Telegram) + `tariffs` (1 ta BETA) qaytaradi (DB bo'sh, default'dan)

### Saytda foydalanish
1. Super admin → "Landing CMS" → "Aloqa havolalari" tab → Instagram qo'shish → URL → Saqlash
2. "Tariflar" tab → Yangi tarif (nom "Pro", narx "299 000 so'm", 8 ta features, badge "POPULAR", highlighted=true) → Saqlash
3. Landing portda (5175) yangilang → 2 ta tarif yonma-yon (Pro highlighted), footer'da Instagram ikonkasi paydo bo'ladi

---

## ✅ Bosqich H — iOS 26 Liquid Glass + Dark mode — YAKUNLANDI (2026-06-20)

Foydalanuvchi: "panellar yoqmayapti, landing har section bir ekran, dark/light mode kerak". Tanlovi: **iOS 26 Liquid Glass** dizayn til + Sun/Moon tugma + localStorage saqlash + desktop'da h-screen / mobile'da py-16.

### Arxitektura — yagona design system 3 loyihada

Bir xil HSL CSS vars har `frontend/{admin,super_admin,landing}/src/index.css`'da:
- `--bg`, `--bg-secondary`, `--surface`, `--surface-elevated`
- `--glass-bg`, `--glass-bg-strong`, `--glass-bg-subtle`, `--glass-border`
- iOS system colors: `--accent` (systemBlue #007AFF light / #0A84FF dark), `--accent-2` (systemIndigo), `--accent-3` (systemPurple), `--success` (#34C759), `--warning` (#FF9500), `--danger` (#FF3B30), `--pink` (#FF2D55)
- `--text`, `--text-secondary`, `--text-muted`
- `--border`, `--border-strong`
- `--radius-card` (1rem), `--radius-button` (0.75rem)

Bir xil utility classlar (`@layer components`):
- `.glass` (40px blur + 180% saturate), `.glass-strong` (60px+200%), `.glass-subtle` (20px+160%), `.glass-card` (glass+rounded-2xl+inset shadow)
- Super admin uchun qo'shimcha: `.btn-primary` (gradient + glow), `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.input-base`, `.card`

Tailwind config (`tailwind.config.js`) har 3 ga unified palette: `bg`, `surface`, `accent` (DEFAULT/2/3), `success/warning/danger/pink`, `text`, `border`, `border-strong`. Legacy `brand-500` saqlandi (eski kodga uyg'unlik) lekin `accent`'ga bog'langan.

### Dark/Light mode

**Yagona pattern (har 3 loyihada bir xil kod):**
- `src/lib/theme.tsx` (`super_admin`/`landing`) yoki `src/lib/themeMode.tsx` (`admin` — eski Restaurant `theme.ts` bilan konflikt qilmasin uchun) — `ThemeProvider`, `useTheme()`, FOUC-safe `getInitial()`
- `src/components/ThemeToggle.tsx` — glass Sun/Moon button
- localStorage key: `dasturxon_theme` (uchchala loyihada bir xil)
- Tizim sozlamasi (prefers-color-scheme) — dastlabki qiymat (foydalanuvchi tanlamagan bo'lsa)
- `<html>`'ga `class="dark"` qo'shiladi/olib tashlanadi
- **FOUC-free:** `index.html`'da inline script React mount oldidan `<html>`ga `.dark` qo'shadi

### Landing sections (har biri h-screen desktop'da)

Pattern: `relative min-h-screen lg:h-screen flex items-center py-16 lg:py-0 bg-bg overflow-hidden`
- **Hero** — allaqachon h-screen edi, glass FloatingItem'lar + accent ranglar
- **Features** — 9 ta xususiyatdan 6 ta'si ko'rsatiladi (h-screen'ga sig'sin), glass-card
- **HowItWorks** — bg-bg-secondary + gradient-mesh + glass step number
- **Restaurants** — glass-card restoran kartochkalar, accent rangli hover
- **Pricing** — dinamik tariflar `glass-card`, highlighted = ring-accent + glow-accent
- **Contact** — glass-card forma, bg-bg-secondary
- **Footer** — h-screen yo'q (qisqa), bg-bg-secondary, border-t

**Mobile (< lg):** har section `min-h-screen` lekin `py-16` — kontent uzunligicha scroll qiladi.

### Admin Layout (glass refactor)

- Sidebar — `glass-strong` (60px blur, 200% saturate), w-64, sticky
- Topbar — `glass` + sticky top
- NavLink active — `bg-accent/15 text-accent border border-accent/25` (eski `bg-primary text-primary-foreground` o'rniga — glass selection)
- Mesh gradient backdrop (radial accent/accent-2/accent-3 blob'lar)
- shadcn'ning `--primary` `--accent`'ga bog'langan, shu sababli barcha mavjud `<Button variant="default">`, `<Card>` avtomatik systemBlue palette'da

### Super admin Layout (admin IDENTIK pattern)

- Aynan shu glass-strong sidebar + glass topbar
- Shield ikonka + gradient-text "Super Admin"
- Logout — text-danger + bg-danger/10 hover
- LoginPage qayta yozildi: glass-card + mesh gradient + shadow-glow-accent ikonka
- Index.css'da legacy class adapter: `.dark .bg-white → bg-surface`, `.dark .text-gray-700 → text-text-secondary` va boshqa 20+ mapping — eski sahifa fayllarini qayta yozish shart emas, dark mode'da to'g'ri ko'rsatadi

### Bugfix/eslab qolinganlar

- Eski `frontend/landing/src/lib/theme.ts` (mahalliy state-based useTheme) o'chirildi
- Eski `App.tsx` Navbar'ga props yuborardi (lang/setLang/theme/toggle) — yangi'da Navbar to'g'ridan-to'g'ri `useLang()` + `useTheme()` ishlatadi
- Inline FOUC script `dasturxon_landing_theme` → `dasturxon_theme` (uniform key)

### Critical files

**Design tokens (× 3):**
- `frontend/{admin,super_admin,landing}/src/index.css` — to'liq qayta yozildi
- `frontend/{admin,super_admin,landing}/tailwind.config.js` — unified colors/radius/shadow

**Theme provider (× 3):**
- `frontend/landing/src/lib/theme.tsx` (yangi, eski `.ts` o'chirildi)
- `frontend/super_admin/src/lib/theme.tsx` (yangi)
- `frontend/admin/src/lib/themeMode.tsx` (yangi — `theme.ts` Restaurant theme bilan konflikt)
- `frontend/{admin,super_admin,landing}/src/components/ThemeToggle.tsx` (yangi)
- `frontend/{admin,super_admin,landing}/src/main.tsx` — `<ThemeProvider>` Provider'lar tepasiga
- `frontend/{admin,super_admin,landing}/index.html` — inline FOUC script

**Landing components:**
- `Hero.tsx`, `Features.tsx`, `HowItWorks.tsx`, `Restaurants.tsx`, `Pricing.tsx`, `Contact.tsx`, `Footer.tsx`, `Navbar.tsx` — h-screen wrap + glass-card + token ranglar
- `App.tsx` — soddalashdi (Provider main.tsx'ga, hook'lar Navbar ichida)

**Admin:**
- `Layout.tsx` — glass sidebar/topbar + ThemeToggle + mesh gradient

**Super admin:**
- `Layout.tsx` — to'liq qayta yozildi (admin pattern)
- `LoginPage.tsx` — glass-card + glow
- `DashboardPage.tsx` — StatCard `glass-card`
- `lib/api.ts` — types

### Verification
- TS check 3 loyihada: 0 error (faqat landing'da pre-existing vite.config.ts xato qoldi — bizning o'zgarishlardan emas)
- Theme toggle bossa `<html>`ga `.dark` qo'shiladi → instant rang o'zgarishi
- Reload — saqlanadi (localStorage)
- Tizim dark mode — birinchi marta avtomatik

### Foydalanish
1. **Landing** (5175) — yuqori o'ngda Moon ikonka → bos → dark mode. Har section scroll qilinganda to'liq ekran egallaydi (desktop).
2. **Admin** (5173) — topbar'da Sun/Moon. Sidebar glass effekt bilan, ikonka accent rangida.
3. **Super admin** (5180) — admin bilan aynan bir xil ko'rinish, faqat sarlavhada "Super Admin".
