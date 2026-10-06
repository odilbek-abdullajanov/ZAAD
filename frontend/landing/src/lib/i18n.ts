import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Lang, SocialLink, Tariff } from './types'
import { fetchLandingContent } from './api'

const KEY = 'dasturxon_landing_lang'

type Dict = Record<string, { uz: string; ru: string; en: string }>

export const MESSAGES: Dict = {
  // Navbar
  nav_features: { uz: 'Xususiyatlar', ru: 'Возможности', en: 'Features' },
  nav_reports: { uz: 'Hisobotlar', ru: 'Отчёты', en: 'Reports' },
  nav_how: { uz: 'Jarayon', ru: 'Как работает', en: 'How it works' },
  nav_testimonials: { uz: 'Sharhlar', ru: 'Отзывы', en: 'Reviews' },
  nav_pricing: { uz: 'Tariflar', ru: 'Тарифы', en: 'Pricing' },
  nav_faq: { uz: 'FAQ', ru: 'FAQ', en: 'FAQ' },
  nav_contact: { uz: 'Bog‘lanish', ru: 'Контакты', en: 'Contact' },
  nav_start: { uz: 'Ro‘yxatdan o‘tish', ru: 'Регистрация', en: 'Register' },
  nav_admin_login: { uz: 'Kirish', ru: 'Войти', en: 'Login' },

  // Hero
  hero_badge: {
    uz: 'ZAAD Smart QR & Telegram WebApp 2.0',
    ru: 'ZAAD Smart QR & Telegram WebApp 2.0',
    en: 'ZAAD Smart QR & Telegram WebApp 2.0',
  },
  hero_title_1: {
    uz: 'Restoran boshqaruvi endi',
    ru: 'Управление рестораном стало',
    en: 'Restaurant management is now',
  },
  hero_cursive: {
    uz: 'xotirjam',
    ru: 'спокойным',
    en: 'seamless',
  },
  hero_title_2: {
    uz: 'va qulay.',
    ru: 'и лёгким.',
    en: 'and effortless.',
  },
  hero_subtitle: {
    uz: 'Smart QR menyu, Telegram bot orqali xona va stol bronlash hamda oshxona boshqaruvi — barchasi bitta osoyishta raqamli dasturxonda.',
    ru: 'Умное QR-меню, бронирование залов и столиков через Telegram-бот и управление кухней — всё в одной спокойной цифровой системе.',
    en: 'Smart QR menu, table & room reservations via Telegram bot, and kitchen display system — all in one serene digital ecosystem.',
  },
  hero_cta_primary: {
    uz: 'Ro‘yxatdan o‘tish',
    ru: 'Регистрация',
    en: 'Register',
  },
  hero_cta_secondary: {
    uz: 'Imkoniyatlarni ko‘rish',
    ru: 'Смотреть возможности',
    en: 'Explore Features',
  },
  hero_feature_pill_1: { uz: '3 daqiqada ishga tushirish', ru: 'Запуск за 3 минуты', en: 'Launch in 3 mins' },
  hero_feature_pill_2: { uz: '14 kunlik bepul sinov', ru: '14 дней бесплатно', en: '14-day free trial' },
  hero_feature_pill_3: { uz: 'Ilova yuklab olish shart emas', ru: 'Без скачивания приложений', en: 'No app download needed' },

  // Scenario Scroll
  scenario_badge: { uz: 'Raqamli oqim', ru: 'Цифровой процесс', en: 'Digital Flow' },
  scenario_title_1: { uz: 'Mijoz stolidan', ru: 'От столика гостя', en: 'From guest table' },
  scenario_title_2: { uz: 'oshxona displeyigacha', ru: 'до дисплея кухни', en: 'to kitchen display' },
  scenario_subtitle: {
    uz: 'Mehmon buyurtma bergandan to hisob to‘languniga qadar jarayon qanday ishlaydi.',
    ru: 'Как протекает процесс от момента заказа гостя до финального закрытия чека.',
    en: 'How the seamless experience unfolds from guest order to final bill payment.',
  },
  scenario_step_1_title: { uz: '1. QR menyuni ochish', ru: '1. Открытие QR-меню', en: '1. Open QR Menu' },
  scenario_step_1_desc: {
    uz: 'Mijoz kamerani stol ustidagi QR kodga qaratadi — menyu fotosuratlar va narxlar bilan ilovasiz ochiladi.',
    ru: 'Гость наводит камеру на QR-код на столе — меню с фото и ценами открывается без установки приложений.',
    en: 'Guest scans the QR code on table — the photo-rich interactive menu loads instantly in browser without apps.',
  },
  scenario_step_2_title: { uz: '2. Buyurtma va ofitsiant chaqirish', ru: '2. Заказ и вызов официанта', en: '2. Ordering & Call Waiter' },
  scenario_step_2_desc: {
    uz: 'Mijoz taomlarni tanlaydi, izoh yozadi yoki bir bosishda ofitsiant va hisob-kitobni chaqiradi.',
    ru: 'Гость выбирает блюда, оставляет пожелания или в один клик вызывает официанта и просит счёт.',
    en: 'Guest selects dishes, customizes instructions, or calls waiter and requests bill in one tap.',
  },
  scenario_step_3_title: { uz: '3. Oshxona KDS ekrani', ru: '3. Экран кухни KDS', en: '3. Kitchen KDS Screen' },
  scenario_step_3_desc: {
    uz: 'Oshpazlar buyurtmani tayyorlash vaqt taymeri va stol raqami bilan bir zumda ko‘radi.',
    ru: 'Повара мгновенно видят заказы с таймером готовности и номером стола на кухонном экране.',
    en: 'Chefs instantly view incoming orders with live preparation countdowns and table numbers.',
  },
  scenario_step_4_title: { uz: '4. Tezkor hisobot va tahlil', ru: '4. Отчёты и аналитика', en: '4. Live Insights & Analytics' },
  scenario_step_4_desc: {
    uz: 'Restoran egasi va boshqaruvchisi kunlik tushum, eng ommabop taomlar va ofitsiantlar tezligini kuzatadi.',
    ru: 'Владелец ресторана отслеживает дневную выручку, топ блюд и скорость работы официантов.',
    en: 'Owner tracks real-time revenue, top selling dishes, and waiter performance metrics from any device.',
  },

  // Financial Reports / Analytics
  fin_badge: { uz: 'Boshqaruv va Moliya', ru: 'Финансы и Аналитика', en: 'Financial Analytics' },
  fin_title_1: { uz: 'Har bir so‘m va buyurtma', ru: 'Каждый сум и заказ', en: 'Every sum and order' },
  fin_title_2: { uz: 'to‘liq nazoratingizda', ru: 'под вашим контролем', en: 'under your full control' },
  fin_subtitle: {
    uz: 'Kunlik tushum, xarajatlar, o‘rtacha chek va eng gavjum soatlarni professional grafiklarda kuzating.',
    ru: 'Отслеживайте ежедневную выручку, средний чек, популярные часы и прибыль на наглядных графиках.',
    en: 'Track daily turnover, average checks, peak hours, and net profits with interactive visual dashboards.',
  },
  fin_card_revenue: { uz: 'Bugungi tushum', ru: 'Выручка сегодня', en: "Today's Revenue" },
  fin_card_orders: { uz: 'Buyurtmalar soni', ru: 'Количество заказов', en: 'Total Orders' },
  fin_card_avg_check: { uz: 'O‘rtacha chek', ru: 'Средний чек', en: 'Average Check' },
  fin_card_active_tables: { uz: 'Band stollar', ru: 'Занятые столы', en: 'Active Tables' },
  fin_tab_hourly: { uz: 'Soatbay oqim', ru: 'Почасовой трафик', en: 'Hourly Traffic' },
  fin_tab_top_dishes: { uz: 'Top taomlar', ru: 'Топ-блюда', en: 'Top Dishes' },
  fin_tab_waiters: { uz: 'Ofitsiantlar faoliyati', ru: 'Работа официантов', en: 'Waiter Stats' },

  // Features
  features_badge: { uz: 'Tizim imkoniyatlari', ru: 'Возможности системы', en: 'Platform Capabilities' },
  features_title_1: { uz: 'Bitta platformada', ru: 'Всё на одной платформе', en: 'All-in-one platform for' },
  features_title_2: { uz: 'butun restoran biznesi', ru: 'для вашего ресторана', en: 'your restaurant business' },
  features_subtitle: {
    uz: 'Mijoz buyurtma berishidan tortib oshpaz ko‘rsatuvi va kunlik tushum hisobotigacha — to‘liq avtomatlashtirilgan.',
    ru: 'От заказа гостя до экрана кухни и финансовой отчётности — полная автоматизация без лишних сложностей.',
    en: 'From guest mobile order to kitchen display and revenue reporting — completely streamlined.',
  },
  f1_title: { uz: 'Smart QR Menyu', ru: 'Умное QR-меню', en: 'Smart QR Menu' },
  f1_text: {
    uz: 'Stolda QR kod — mijoz skan qilib telefon brauzerida go‘zal fotosuratli menyuni ko‘radi. Ilova talab qilinmaydi.',
    ru: 'QR на столе — гость сканирует и видит красивое меню с фото прямо в браузере телефона без приложений.',
    en: 'Table QR code — guests scan and view a rich photo menu directly in mobile browser without installing apps.',
  },
  f2_title: { uz: 'Telegram Bot & Bronlash', ru: 'Telegram-бот и Бронь', en: 'Telegram Bot & Booking' },
  f2_text: {
    uz: 'Telegram orqali stol va xonalarni 24/7 onlayn bronlash. Tasdiqlanganda mijozga avtomatik xabar yuboriladi.',
    ru: 'Круглосуточное бронирование столиков и залов через Telegram-бот с мгновенным подтверждением.',
    en: '24/7 online table and VIP room bookings via branded Telegram bot with instant guest notifications.',
  },
  f3_title: { uz: 'Oshxona Displeyi (KDS)', ru: 'Экран кухни (KDS)', en: 'Kitchen Display (KDS)' },
  f3_text: {
    uz: 'Oshpazlar uchun interaktiv ekran: buyurtmalar ketma-ketligi, tayyorlash vaqti va stol raqamlari.',
    ru: 'Интерактивный экран для поваров: таймеры готовности, состав блюд и номера столов.',
    en: 'Interactive kitchen display: order queues, preparation countdown timers, and table routing.',
  },
  f4_title: { uz: 'Ovozli Bildirishnomalar', ru: 'Звуковые уведомления', en: 'Real-time Sound Alerts' },
  f4_text: {
    uz: 'Yangi buyurtma, ofitsiant chaqirig‘i va to‘lov so‘rovi admin panelida ovozli va vizual signal bilan yangraydi.',
    ru: 'Новый заказ, вызов официанта или запрос счёта мгновенно звучат в админ-панели.',
    en: 'New orders, waiter calls, and bill requests trigger instant audible and visual alerts in admin panel.',
  },
  f5_title: { uz: 'Moliyaviy Hisobotlar', ru: 'Финансовая аналитика', en: 'Financial Analytics' },
  f5_text: {
    uz: 'Kunlik/oylik tushum, xarajatlar, sof foyda, eng ko‘p sotilgan taomlar va ofitsiantlar reytingi.',
    ru: 'Ежедневная и месячная выручка, расходы, чистая прибыль, топ блюд и статистика персонала.',
    en: 'Daily and monthly revenue, expenses, net profit margins, bestseller items, and staff performance.',
  },
  f6_title: { uz: 'Ko‘p Tilli Tizim', ru: 'Многоязычность', en: 'Multi-Language System' },
  f6_text: {
    uz: 'Mijoz va admin paneli uchun o‘zbek, rus va ingliz tillari to‘liq qo‘llab-quvvatlanadi.',
    ru: 'Полная поддержка узбекского, русского и английского языков для гостей и персонала.',
    en: 'Complete support for Uzbek, Russian, and English across guest menus and administration portals.',
  },
  f7_title: { uz: 'Ofitsiant Chaqirish & Hisob', ru: 'Вызов официанта и Счёт', en: 'Call Waiter & Bill' },
  f7_text: {
    uz: 'Mijoz stolida qo‘l ko‘tarib kutib o‘tirmaydi — 1 tugma bilan ofitsiantni chaqiradi yoki hisob so‘raydi.',
    ru: 'Гостю не нужно звать официанта через весь зал — вызов и запрос счёта происходят в 1 клик.',
    en: 'No more waving hands across the dining room — guests call staff or request the bill in a single tap.',
  },
  f8_title: { uz: 'Mobil Moslashuv', ru: 'Мобильная адаптация', en: 'Mobile Optimized' },
  f8_text: {
    uz: 'Admin va KDS paneli telefon, planshet va sensorli ekranlarda qulay va tezkor ishlaydi.',
    ru: 'Админ-панель и экран кухни безупречно работают на любых смартфонах, планшетах и POS-моноблоках.',
    en: 'Admin and KDS consoles run flawlessly on smartphones, tablets, iPads, and POS touchscreens.',
  },
  f9_title: { uz: 'Xavfsizlik va Tezlik', ru: 'Безопасность и Скорость', en: 'High Security & Speed' },
  f9_text: {
    uz: 'JWT autentifikatsiya, shifrlangan ma’lumotlar bazasi va har bir restoran uchun alohida xavfsiz tizim.',
    ru: 'JWT-авторизация, защищённое шифрование данных и полная изоляция каждого ресторана.',
    en: 'Enterprise-grade JWT authorization, data encryption, and isolated cloud multi-tenancy.',
  },

  // How it works
  how_badge: { uz: 'Oddiy va Qulay', ru: 'Просто и Быстро', en: 'Simple & Fast' },
  how_title_1: { uz: '3 oddiy qadamda', ru: '3 простых шага', en: 'In 3 simple steps' },
  how_title_2: { uz: 'to‘liq ishga tushiring', ru: 'до полного запуска', en: 'launch completely' },
  how_subtitle: {
    uz: 'Murakkab o‘rnatishlarsiz, 15 daqiqa ichida restoraningizni raqamli ekotizimga ulang.',
    ru: 'Без сложного оборудования и монтажа — подключите ресторан к системе за 15 минут.',
    en: 'No complex hardware or installations — get your restaurant live in just 15 minutes.',
  },
  how_step_1_title: { uz: '1. Ro‘yxatdan o‘tish', ru: '1. Регистрация', en: '1. Sign Up' },
  how_step_1_text: {
    uz: 'Saytda 1 daqiqada ro‘yxatdan o‘ting va restoraningiz uchun shaxsiy admin panelga kiring.',
    ru: 'Зарегистрируйтесь за 1 минуту на сайте и получите доступ к персональной панели управления.',
    en: 'Sign up in 1 minute on our website and access your personalized restaurant dashboard.',
  },
  how_step_2_title: { uz: '2. Menyu va stollarni kiritish', ru: '2. Меню и столики', en: '2. Add Menu & Tables' },
  how_step_2_text: {
    uz: 'Taomlar va stollarni kiriting. Smart avto-tarjima funksiyasi orqali bir zumda to‘ldiring.',
    ru: 'Добавьте блюда, цены и столики. Функция авто-перевода мгновенно заполнит языковые версии.',
    en: 'Input dishes, pricing, and table layout. Auto-translation fills multilingual fields instantly.',
  },
  how_step_3_title: { uz: '3. QR kodlarni stollarga qo‘yish', ru: '3. Размещение QR-кодов', en: '3. Place QR Codes' },
  how_step_3_text: {
    uz: 'Tayyor go‘zal QR kodlarni chop etib stollarga joylashtiring — buyurtmalar qabul qilishni boshlang!',
    ru: 'Распечатайте готовые стильные QR-коды для столиков и принимайте первые заказы!',
    en: 'Print beautifully designed table QR standees and start receiving instant live orders!',
  },

  // Testimonials
  testimonials_badge: { uz: 'Mijozlarimiz fikri', ru: 'Отзывы клиентов', en: 'Testimonials' },
  testimonials_title_1: { uz: 'Restoran egalari', ru: 'Отзывы владельцев', en: 'What restaurant owners' },
  testimonials_title_2: { uz: 'biz haqimizda', ru: 'ресторанов', en: 'say about ZAAD' },
  testimonials_subtitle: {
    uz: 'O‘zbekistondagi yetakchi restoran va kafelar nima uchun aynan ZAAD tizimini tanlamoqda.',
    ru: 'Почему ведущие рестораны и кафе Узбекистана выбирают именно платформу ZAAD.',
    en: 'Why leading restaurants and cafes across Uzbekistan trust ZAAD for their operations.',
  },

  // Pricing
  pricing_badge: { uz: 'Shaffof narxlar', ru: 'Прозрачные тарифы', en: 'Transparent Pricing' },
  pricing_title_1: { uz: 'Restoraningiz uchun', ru: 'Идеальные тарифы для', en: 'Flexible plans for' },
  pricing_title_2: { uz: 'qulay tariflar', ru: 'вашего бизнеса', en: 'your restaurant' },
  pricing_subtitle: {
    uz: 'Har qanday o‘lchamdagi kafe va restoranlar uchun moslashuvchan narxlar. 14 kun bepul sinab ko‘ring.',
    ru: 'Гибкие тарифные планы для заведений любого масштаба. Попробуйте 14 дней бесплатно.',
    en: 'Tailored pricing for cafes and restaurants of all sizes. Start with a 14-day free trial.',
  },
  pricing_monthly: { uz: 'Oylik to‘lov', ru: 'Ежемесячно', en: 'Monthly billing' },
  pricing_annual: { uz: 'Yillik (2 oy bepul)', ru: 'Годовой (-20%)', en: 'Annual (2 months free)' },
  pricing_popular_badge: { uz: 'Eng ommabop', ru: 'Популярный', en: 'Most Popular' },

  // FAQ
  faq_badge: { uz: 'Savol-Javoblar', ru: 'Вопросы и Ответы', en: 'FAQ' },
  faq_title_1: { uz: 'Tez-tez beriladigan', ru: 'Часто задаваемые', en: 'Frequently asked' },
  faq_title_2: { uz: 'savollarga javoblar', ru: 'вопросы', en: 'questions' },
  faq_subtitle: {
    uz: 'Platformaga ulanish, xavfsizlik va menyu sozlamalari haqida barcha kerakli ma’lumotlar.',
    ru: 'Всё о подключении, безопасности, QR-кодах и настройках платформы.',
    en: 'Everything you need to know about setup, table QR codes, security, and hardware support.',
  },

  // Contact
  contact_badge: { uz: 'Biz bilan bog‘lanish', ru: 'Свяжитесь с нами', en: 'Get in Touch' },
  contact_title_1: { uz: 'Savollaringiz bormi?', ru: 'Остались вопросы?', en: 'Have questions?' },
  contact_title_2: { uz: 'Biz sizga yordam beramiz', ru: 'Мы поможем вам', en: 'We are here to help' },
  contact_subtitle: {
    uz: 'Formani to‘ldiring yoki Telegram orqali yozing — mutaxassisimiz 15 daqiqada siz bilan bog‘lanadi.',
    ru: 'Заполните форму или напишите в Telegram — наш специалист свяжется с вами в течение 15 минут.',
    en: 'Fill out the form or message us on Telegram — our product specialist will reach out in 15 minutes.',
  },
  contact_name: { uz: 'Ismingiz', ru: 'Ваше имя', en: 'Your Name' },
  contact_phone: { uz: 'Telefon raqamingiz', ru: 'Номер телефона', en: 'Phone Number' },
  contact_restaurant: { uz: 'Restoran yoki kafe nomi', ru: 'Название заведения', en: 'Restaurant Name' },
  contact_message: { uz: 'Xabaringiz (ixtiyoriy)', ru: 'Сообщение (необязательно)', en: 'Your Message (optional)' },
  contact_submit: { uz: 'Murojaat yuborish', ru: 'Отправить заявку', en: 'Send Message' },
  contact_submitting: { uz: 'Yuborilmoqda...', ru: 'Отправка...', en: 'Sending...' },
  contact_success_title: { uz: 'Rahmat! Murojaatingiz qabul qilindi 🎉', ru: 'Спасибо! Ваша заявка принята 🎉', en: 'Thank you! Request received 🎉' },
  contact_success_text: { uz: 'Mutaxassisimiz tez orada siz bilan bog‘lanadi.', ru: 'Наш специалист свяжется с вами в ближайшее время.', en: 'Our team will contact you shortly.' },
  contact_error: { uz: 'Xatolik yuz berdi. Iltimos qaytadan urinib ko‘ring.', ru: 'Произошла ошибка. Пожалуйста, попробуйте снова.', en: 'An error occurred. Please try again.' },

  // Register Modal
  register_title: { uz: 'Restoranni ro‘yxatdan o‘tkazish', ru: 'Регистрация ресторана', en: 'Register Your Restaurant' },
  register_subtitle: {
    uz: '1 daqiqada hisob yarating va 14 kun bepul sinov muddatidan foydalaning.',
    ru: 'Создайте аккаунт за 1 минуту и получите 14 дней бесплатного пробного периода.',
    en: 'Create an account in 1 minute and enjoy a 14-day free trial.',
  },
  register_rest_name: { uz: 'Restoran yoki kafe nomi', ru: 'Название ресторана', en: 'Restaurant Name' },
  register_phone: { uz: 'Telefon raqami (Login sifatida)', ru: 'Телефон (логин)', en: 'Phone Number (Login)' },
  register_username: { uz: 'Admin taxallusi (Username)', ru: 'Логин администратора', en: 'Admin Username' },
  register_password: { uz: 'Xavfsiz parol', ru: 'Пароль', en: 'Password' },
  register_bot_token: { uz: 'Telegram Bot API Token', ru: 'API токен Telegram бота', en: 'Telegram Bot API Token' },
  register_bot_token_help: {
    uz: '@BotFather orqali yaratilgan bot tokeni',
    ru: 'Токен бота, полученный через @BotFather',
    en: 'Bot token obtained from @BotFather',
  },
  register_owner_telegram_id: { uz: 'Oshxona egasining Telegram ID raqami', ru: 'Telegram ID владельца ресторана', en: "Restaurant Owner's Telegram User ID" },
  register_owner_telegram_id_help: {
    uz: '@userinfobot orqali aniqlanadigan raqamli ID',
    ru: 'Числовой ID, определяемый через @userinfobot',
    en: 'Numeric ID obtained from @userinfobot',
  },
  register_tariff: { uz: 'Tanlangan tarif', ru: 'Выбранный тариф', en: 'Selected Plan' },
  register_submit: { uz: 'Ro‘yxatdan o‘tish va Boshlash', ru: 'Зарегистрироваться и Начать', en: 'Register & Get Started' },
  register_submitting: { uz: 'Ro‘yxatdan o‘tkazilmoqda...', ru: 'Регистрация...', en: 'Registering...' },
  register_success_title: { uz: 'Tabriklaymiz! 🎉', ru: 'Поздравляем! 🎉', en: 'Congratulations! 🎉' },
  register_success_subtitle: {
    uz: 'Restoraningiz muvaffaqiyatli ro‘yxatdan o‘tdi va Telegram botingiz shu zahotiyoq ishga tushirildi! Endi admin panelga o‘tib menyuni sozlang.',
    ru: 'Ваш ресторан успешно зарегистрирован, и ваш Telegram бот мгновенно запущен! Перейдите в админ-панель для настройки меню.',
    en: 'Your restaurant has been registered successfully, and your Telegram bot is live immediately! Proceed to the admin panel to set up your menu.',
  },
  register_bot_live_badge: { uz: 'Telegram Bot Ishga Tushdi!', ru: 'Telegram бот запущен!', en: 'Telegram Bot is Live!' },
  register_open_bot: { uz: 'Telegram Botni ochish', ru: 'Открыть Telegram бота', en: 'Open Telegram Bot' },
  register_step_1: { uz: 'Restoran', ru: 'Заведение', en: 'Restaurant' },
  register_step_2: { uz: 'Admin hisobi', ru: 'Аккаунт', en: 'Admin' },
  register_step_3: { uz: 'Telegram Bot', ru: 'Telegram-бот', en: 'Telegram Bot' },
  register_owner_name: { uz: 'Egasi / Rahbar ismi', ru: 'Имя владельца / администратора', en: 'Owner / Manager Name' },
  register_address: { uz: 'Shahar / Manzil (ixtiyoriy)', ru: 'Город / Адрес (необязательно)', en: 'City / Address (optional)' },
  register_next: { uz: 'Davom etish ➔', ru: 'Продолжить ➔', en: 'Continue ➔' },
  register_back: { uz: 'Orqaga', ru: 'Назад', en: 'Back' },
  register_skip_bot: { uz: 'Keyinroq sozlamalardan ulayman — Hozir boshlash ➔', ru: 'Подключу позже в настройках — Начать ➔', en: 'Connect later in Settings — Get Started ➔' },
  register_bot_optional_badge: { uz: 'Ixtiyoriy qadam', ru: 'Необязательный шаг', en: 'Optional step' },
  register_bot_optional_desc: {
    uz: 'Telegram botni hozir ulashingiz yoki ro‘yxatdan o‘tgach, boshqaruv panelining «Sozlamalar» bo‘limidan istalgan paytda kiritishingiz mumkin.',
    ru: 'Вы можете подключить Telegram-бота прямо сейчас или сделать это позже в настройках панели управления.',
    en: 'You can connect your Telegram bot right now or add it later anytime from the Admin Settings.',
  },
  register_now_with_bot: { uz: 'Bot bilan ro‘yxatdan o‘tish', ru: 'Зарегистрироваться с ботом', en: 'Register with Bot' },
  register_success_no_bot_hint: {
    uz: '💡 Eslatma: Ofitsiantlar buyurtma olishi va Telegram hisobotlarini faollashtirish uchun botingizni boshqaruv panelining «Sozlamalar» bo‘limidan ulab oling.',
    ru: '💡 Напоминание: Для получения заказов официантами и Telegram-отчётов подключите бота в разделе «Настройки».',
    en: '💡 Reminder: To enable waiter orders and daily Telegram reports, connect your bot anytime in Admin Settings.',
  },
  register_bot_enter_toggle: { uz: 'Yoki hozir Bot Token kiritish', ru: 'Или ввести токен бота сейчас', en: 'Or enter Bot Token now' },
  register_go_admin: { uz: 'Admin panelga o‘tish ➔', ru: 'Перейти в админ-панель ➔', en: 'Go to Admin Panel ➔' },

  // Footer
  footer_tagline: {
    uz: 'Restoran biznesi uchun zamonaviy va osoyishta raqamli boshqaruv ekotizimi.',
    ru: 'Современная и удобная цифровая экосистема для ресторанного бизнеса.',
    en: 'Modern, serene digital ecosystem for smart restaurant management.',
  },
  footer_product: { uz: 'Mahsulot', ru: 'Продукт', en: 'Product' },
  footer_contact: { uz: 'Aloqa', ru: 'Контакты', en: 'Contact' },
  footer_rights: {
    uz: '© 2026 ZAAD SaaS. Barcha huquqlar himoyalangan.',
    ru: '© 2026 ZAAD SaaS. Все права защищены.',
    en: '© 2026 ZAAD SaaS. All rights reserved.',
  },

  // Additional sections and keys
  nav_restaurants: { uz: 'Restoranlar', ru: 'Рестораны', en: 'Restaurants' },
  hero_title_3: { uz: 'endi oson', ru: 'теперь просто', en: 'made simple' },
  hero_stat_restaurants: { uz: 'Restoranlar', ru: 'Ресторанов', en: 'Restaurants' },
  hero_stat_orders: { uz: 'Buyurtmalar', ru: 'Заказов', en: 'Orders' },
  hero_stat_uptime: { uz: 'Bardosh', ru: 'Аптайм', en: 'Uptime' },
  restos_title_1: { uz: 'Bizning', ru: 'Наши', en: 'Our' },
  restos_title_2: { uz: 'hamkorlar', ru: 'партнёры', en: 'Partners' },
  restos_subtitle: {
    uz: 'ZAAD platformasida ishlayotgan yetakchi restoranlar',
    ru: 'Рестораны, работающие на платформе ZAAD',
    en: 'Leading restaurants operating on the ZAAD platform',
  },
  restos_visit: { uz: 'Menyuga o‘tish', ru: 'Перейти в меню', en: 'View Menu' },
  restos_empty: { uz: 'Hozircha restoranlar yo‘q', ru: 'Пока ресторанов нет', en: 'No restaurants yet' },
  pricing_plan: { uz: 'Bepul Beta', ru: 'Бесплатная бета', en: 'Free Beta' },
  pricing_price: { uz: '0 so‘m', ru: '0 сум', en: '0 UZS' },
  pricing_period: { uz: '/oy', ru: '/мес', en: '/mo' },
  pricing_inc_1: { uz: 'Cheksiz buyurtmalar', ru: 'Безлимит заказов', en: 'Unlimited orders' },
  pricing_inc_2: { uz: 'Cheksiz stollar', ru: 'Безлимит столов', en: 'Unlimited tables' },
  pricing_inc_3: { uz: 'Telegram bot integratsiyasi', ru: 'Telegram-бот', en: 'Telegram bot integration' },
  pricing_inc_4: { uz: 'Moliyaviy hisobotlar', ru: 'Финансовые отчёты', en: 'Financial reports' },
  pricing_inc_5: { uz: '24/7 qo‘llab-quvvatlash', ru: 'Поддержка 24/7', en: '24/7 Support' },
  pricing_inc_6: { uz: 'Beta davri uchun barcha yangiliklar bepul', ru: 'Все обновления бесплатно', en: 'All beta updates included' },
  pricing_cta: { uz: 'Boshlash', ru: 'Начать', en: 'Get Started' },
  contact_or: { uz: 'yoki', ru: 'или', en: 'or' },
  contact_telegram: { uz: 'Telegram orqali', ru: 'Через Telegram', en: 'Via Telegram' },
  contact_required: { uz: 'Majburiy maydon', ru: 'Обязательное поле', en: 'Required field' },

  // CEO & Founder Spotlight
  nav_ceo: { uz: 'CEO / Asoschi', ru: 'CEO / Основатель', en: 'CEO / Founder' },
  founder_badge: { uz: 'Loyiha Asoschisi & Bosh Me’mor', ru: 'Основатель и Главный Архитектор', en: 'Founder & Chief Architect' },
  founder_title_1: { uz: 'ZAAD — Zamonaviy restoran biznesi va', ru: 'ZAAD — Современный ресторанный бизнес и', en: 'ZAAD — Modern Restaurant Operations &' },
  founder_title_2: { uz: 'Aqlli avtomatlashtirish uyg‘unligi', ru: 'сила умной автоматизации', en: 'Intelligent Automation Combined' },
  founder_desc: {
    uz: 'Men Odiljon Abdullajonov — ZAAD platformasining asoschisiman. Ko‘plab restoranlarda buyurtmalarning kechikishi, ofitsiantlarning adashishi va qog‘oz cheklar chalkashligi sababli mehmonlar kutib qoladi. ZAAD — bu muammoni to‘liq hal qiladi: stoldan bir zumda QR buyurtma berish, oshxona sensor ekrani (KDS), tezkor POS kassa va ofitsiant Telegram boti orqali xizmat ko‘rsatishni 2 barobar tezlashtiradi va inson omilisiz xatosiz boshqaruvni ta’minlaydi.',
    ru: 'Я Одилжон Абдуллажонов — основатель платформы ZAAD. В ресторанах медленный приём заказов, человеческие ошибки и путаница с чеками создают задержки и потерю прибыли. ZAAD решает эту проблему под ключ: единая система из умного QR-меню, кухонного экрана KDS, кассового POS и Telegram-бота ускоряет обслуживание в 2 раза и обеспечивает 100% точность работы.',
    en: 'I am Odiljon Abdullajonov — founder of ZAAD. In busy restaurants, slow order taking, waiter confusion, and paper check chaos cause long wait times and lost revenue. ZAAD solves this completely: instant table QR ordering, kitchen display system (KDS), high-speed cloud POS, and waiter Telegram bot double service speed with zero mistakes.',
  },
  founder_cta: { uz: 'ZAAD haqida batafsil', ru: 'Подробнее о ZAAD', en: 'About ZAAD' },
  founder_role: { uz: 'Asoschi & CEO', ru: 'Основатель и CEO', en: 'Founder & CEO' },
  founder_age_badge: { uz: 'AI Architect & Builder', ru: 'AI Architect & Builder', en: 'AI Architect & Builder' },

  // Dedicated CEO Page (/ceo)
  ceo_page_title: { uz: 'Odiljon Abdullajonov — ZAAD Asoschisi & Bosh Me’mori', ru: 'Одилжон Абдуллажонов — Основатель и Главный Архитектор ZAAD', en: 'Odiljon Abdullajonov — Founder & Chief Architect of ZAAD' },
  ceo_hero_name: { uz: 'Odiljon Abdullajonov', ru: 'Одилжон Абдуллажонов', en: 'Odiljon Abdullajonov' },
  ceo_hero_tagline: { uz: '18 yoshli AI Engineer & Visionary Builder', ru: '18-летний AI Engineer и Visionary Builder', en: '18-year-old AI Engineer & Visionary Builder' },
  ceo_status: { uz: 'Ambitsiyali AI loyihalar va innovatsiyalar uchun doim tayyor', ru: 'Всегда готов к амбициозным проектам и инновациям', en: 'Always ready for ambitious AI ventures & breakthrough software' },
  ceo_quote: {
    uz: '“AI bilan imkonsiz narsaning o‘zi yo‘q — g‘oyadan tayyor keng qamrovli mahsulotgacha bor-yo‘g‘i bir necha qadam.”',
    ru: '«С искусственным интеллектом нет ничего невозможного — от сырой идеи до масштабного продукта всего несколько шагов.»',
    en: '“With AI, nothing is impossible — from a raw vision to a scalable, full-scale ecosystem is just a few decisive steps.”',
  },
  ceo_bio: {
    uz: '18 yoshdaman. Zamonaviy sun’iy intellekt texnologiyalari va agentik dasturlash yordamida har qanday murakkab dasturiy ta’minot, SaaS tizimlari, mobil web-ilovalar va avtomatlashtirilgan platformalarni noldan yarataman. ZAAD — bu cheksiz imkoniyatlarning faqatgina bitta yorqin isboti.',
    ru: 'Мне 18 лет. С помощью новейших технологий искусственного интеллекта и агентной разработки я проектирую и создаю любое сложное программное обеспечение, SaaS-платформы, веб-приложения и системы автоматизации с нуля. ZAAD — одно из ярких доказательств этих возможностей.',
    en: 'I am 18 years old. Armed with advanced AI workflows and agentic engineering, I architect and build enterprise-grade software, SaaS suites, web apps, and autonomous systems from scratch. ZAAD is just one living proof of what is possible.',
  },
  ceo_back_home: { uz: 'Bosh sahifaga qaytish', ru: 'На главную страницу', en: 'Back to Home' },
  ceo_stats_age: { uz: '18 Yosh', ru: '18 Лет', en: '18 Years Old' },
  ceo_stats_age_sub: { uz: 'Kreativ energiya va g‘oya', ru: 'Энергия и свежие идеи', en: 'Fresh vision & drive' },
  ceo_stats_speed: { uz: '10x Tezlik', ru: '10x Скорость', en: '10x Build Speed' },
  ceo_stats_speed_sub: { uz: 'AI Agentlar ko‘magida', ru: 'С помощью AI-агентов', en: 'Powered by AI Agents' },
  ceo_stats_scope: { uz: 'Fullstack', ru: 'Fullstack', en: 'Fullstack' },
  ceo_stats_scope_sub: { uz: 'Arxitekturadan dizayngacha', ru: 'От архитектуры до UI', en: 'Architecture to UI' },
  ceo_stat_label_age: { uz: 'Yosh', ru: 'Возраст', en: 'Age' },
  ceo_stat_label_speed: { uz: 'Unumdorlik', ru: 'Продуктивность', en: 'Velocity' },
  ceo_stat_label_scope: { uz: 'Qamrov', ru: 'Охват', en: 'Scope' },
  ceo_cta_title: {
    uz: 'Ambitsiyali g‘oyalarni birgalikda amalga oshiramiz',
    ru: 'Реализуем амбициозные идеи вместе',
    en: 'Let’s build ambitious ideas together',
  },
  ceo_cta_sub: {
    uz: 'AI agentlar, SaaS yoki maxsus platformalar yaratish bo‘yicha to‘g‘ridan-to‘g‘ri murojaat qiling',
    ru: 'Свяжитесь напрямую для создания AI-агентов, SaaS или заказных платформ',
    en: 'Reach out directly for custom AI agents, SaaS products, or next-gen platforms',
  },
  ceo_footer_copy: {
    uz: 'ZAAD.uz © 2026 · Odiljon Abdullajonov — Barcha huquqlar himoyalangan.',
    ru: 'ZAAD.uz © 2026 · Одилжон Абдуллажонов — Все права защищены.',
    en: 'ZAAD.uz © 2026 · Odiljon Abdullajonov — All rights reserved.',
  },
  ceo_terminal_title: { uz: 'AI Studio — Jonli jarayon', ru: 'AI Studio — Живой процесс', en: 'AI Studio — Live Workflow' },
  ceo_btn_telegram: { uz: 'Telegram orqali bog‘lanish', ru: 'Написать в Telegram', en: 'Chat on Telegram' },
  ceo_btn_instagram: { uz: 'Instagram profil', ru: 'Профиль Instagram', en: 'Instagram Profile' },
}

export function getInitialLang(): Lang {
  try {
    const stored = localStorage.getItem(KEY) as Lang | null
    if (stored === 'uz' || stored === 'ru' || stored === 'en') return stored
  } catch {
    /* ignore */
  }
  if (typeof navigator !== 'undefined') {
    if (navigator.language?.startsWith('ru')) return 'ru'
    if (navigator.language?.startsWith('en')) return 'en'
  }
  return 'uz'
}

let globalLang: Lang = getInitialLang()
const listeners = new Set<() => void>()

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
}

export function setGlobalLang(newLang: Lang) {
  if (globalLang !== newLang) {
    globalLang = newLang
    try {
      localStorage.setItem(KEY, newLang)
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLang
    }
    emitChange()
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

function getSnapshot(): Lang {
  return globalLang
}

function getServerSnapshot(): Lang {
  return 'uz'
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setLang = useCallback((l: Lang) => {
    setGlobalLang(l)
  }, [])

  const { data: serverContent } = useQuery({
    queryKey: ['landing-content'],
    queryFn: fetchLandingContent,
    staleTime: 5 * 60_000,
  })

  const t = useCallback(
    (key: keyof typeof MESSAGES): string => {
      const server = serverContent?.texts?.[key as string]
      if (server) {
        if (lang === 'uz' && server.uz?.trim()) return server.uz
        if (lang === 'ru' && server.ru?.trim()) return server.ru
        if (lang === 'en' && server.en?.trim()) return server.en
      }
      const entry = MESSAGES[key]
      if (entry) {
        if (lang === 'uz' && entry.uz?.trim()) return entry.uz
        if (lang === 'ru' && entry.ru?.trim()) return entry.ru
        if (lang === 'en' && entry.en?.trim()) return entry.en
      }
      if (server) {
        if (lang === 'en') {
          return server.en?.trim() || entry?.en?.trim() || server.uz?.trim() || (key as string)
        }
        return (lang === 'uz' ? server.uz : server.ru) || (key as string)
      }
      return (key as string)
    },
    [lang, serverContent]
  )

  const socialLinks = useMemo<SocialLink[]>(() => {
    const items = serverContent?.social_links ?? []
    return [...items]
      .filter((x) => x.is_active)
      .sort((a, b) => a.order_idx - b.order_idx)
  }, [serverContent])

  const tariffs = useMemo<Tariff[]>(() => {
    const items = serverContent?.tariffs ?? []
    return [...items]
      .filter((x) => x.is_active)
      .sort((a, b) => a.order_idx - b.order_idx)
  }, [serverContent])

  return { lang, setLang, t, socialLinks, tariffs }
}
