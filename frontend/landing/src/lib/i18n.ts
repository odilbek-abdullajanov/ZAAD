import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Lang, SocialLink, Tariff } from './types'
import { fetchLandingContent } from './api'

const KEY = 'dasturxon_landing_lang'

type Dict = Record<string, { uz: string; ru: string }>

export const MESSAGES: Dict = {
  // Navbar
  nav_features: { uz: 'Xususiyatlar', ru: 'Возможности' },
  nav_how: { uz: 'Qanday ishlaydi', ru: 'Как работает' },
  nav_restaurants: { uz: 'Restoranlar', ru: 'Рестораны' },
  nav_pricing: { uz: 'Tariff', ru: 'Тарифы' },
  nav_contact: { uz: 'Murojaat', ru: 'Связаться' },
  nav_start: { uz: 'Bepul boshlash', ru: 'Начать бесплатно' },

  // Hero
  hero_badge: { uz: '🎉 Beta — bepul', ru: '🎉 Бета — бесплатно' },
  hero_title_1: { uz: 'Restoran biznesini', ru: 'Бизнес ресторана' },
  hero_title_2: { uz: 'raqamlashtirish', ru: 'на новом уровне' },
  hero_title_3: { uz: 'endi oson', ru: '' },
  hero_subtitle: {
    uz: "QR menyu, onlayn bron, mijozlar otzivlari, oshpaz ko'rsatuvi, moliyaviy hisobotlar — bitta platformada.",
    ru: 'QR-меню, бронирование, отзывы клиентов, кухня и финансовая аналитика — на одной платформе.',
  },
  hero_cta_primary: { uz: "Bepul boshlash", ru: 'Начать бесплатно' },
  hero_cta_secondary: { uz: "Demoni ko'rish", ru: 'Демо' },
  hero_stat_restaurants: { uz: 'Restoranlar', ru: 'Ресторанов' },
  hero_stat_orders: { uz: 'Buyurtmalar', ru: 'Заказов' },
  hero_stat_uptime: { uz: 'Bardosh', ru: 'Аптайм' },

  // Features
  features_title_1: { uz: 'Bitta platformada', ru: 'Всё на одной платформе' },
  features_title_2: { uz: 'butun restoran biznesi', ru: '' },
  features_subtitle: {
    uz: "Mijoz buyurtma berishidan tortib oshpaz ko'rsatuvi va kunlik tushum hisobotigacha.",
    ru: 'От заказа клиента до отчёта о выручке — всё автоматизировано.',
  },
  f1_title: { uz: 'QR menyu', ru: 'QR-меню' },
  f1_text: {
    uz: 'Stolda QR — mijoz skan qilib telefon brauzerida menyu ko‘radi. Hech qanday ilova talab qilinmaydi.',
    ru: 'QR на столе — клиент сканирует и видит меню в браузере. Никаких приложений.',
  },
  f2_title: { uz: 'Onlayn bron', ru: 'Онлайн-бронь' },
  f2_text: {
    uz: 'Telegram bot orqali stol/xona bronlash. Admin tasdiqlaganda mijozga avtomatik xabar.',
    ru: 'Бронирование столов через Telegram-бот. Автоматическое уведомление при подтверждении.',
  },
  f3_title: { uz: 'Otzivlar va reyting', ru: 'Отзывы и рейтинг' },
  f3_text: {
    uz: 'Mijoz buyurtmadan keyin 5 yulduzli baho qoldiradi. Reyting kelajakdagi mijozlarni jalb qiladi.',
    ru: 'Клиенты ставят оценки — рейтинг привлекает новых.',
  },
  f4_title: { uz: 'Bildirishnoma', ru: 'Уведомления' },
  f4_text: {
    uz: "Yangi buyurtma, ofitsiant chaqirig'i — admin paneliga real-time signal. Ovoz va vibro.",
    ru: 'Новые заказы и вызовы официанта — в реальном времени, со звуком.',
  },
  f5_title: { uz: 'Moliyaviy hisobot', ru: 'Финансовая аналитика' },
  f5_text: {
    uz: "Kunlik/oylik tushum, xarajatlar, foyda, eng band soatlar va eng ko'p sotilgan taomlar.",
    ru: 'Ежедневная выручка, расходы, прибыль, топ-блюда — графики и таблицы.',
  },
  f6_title: { uz: "Ko'p tilli", ru: 'Многоязычность' },
  f6_text: {
    uz: "Mijoz uchun ham, admin uchun ham o‘zbek va rus tillarini qo'llab-quvvatlaydi.",
    ru: 'Узбекский и русский для клиентов и админов одновременно.',
  },
  f7_title: { uz: 'Rasm yuklash', ru: 'Загрузка фото' },
  f7_text: {
    uz: "Taom, xona va restoran galereyasiga rasm yuklash — mijoz to'liq taqdimotni ko'radi.",
    ru: 'Загрузка фото блюд, залов и галереи ресторана — клиент видит всё.',
  },
  f8_title: { uz: 'Mobil moslashuv', ru: 'Мобильная версия' },
  f8_text: {
    uz: "Telefon va planshetda admin paneli a'lo darajada ishlaydi.",
    ru: 'Админ-панель отлично работает с телефона и планшета.',
  },
  f9_title: { uz: 'Xavfsizlik', ru: 'Безопасность' },
  f9_text: {
    uz: 'JWT autentifikatsiya, bcrypt parol shifrlash, har restoran uchun alohida bot va admin.',
    ru: 'JWT-аутентификация, bcrypt, изоляция ресторанов.',
  },

  // How it works
  how_title_1: { uz: '3 oddiy qadam', ru: '3 простых шага' },
  how_title_2: { uz: 'va siz tayyor', ru: 'и вы готовы' },
  how_subtitle: {
    uz: '15 daqiqada ulanib, restoran biznesi raqamlashtirishni boshlang.',
    ru: 'Подключитесь за 15 минут и оцифруйте ресторан.',
  },
  how_step_1_title: { uz: 'Murojaat', ru: 'Заявка' },
  how_step_1_text: {
    uz: "Sayt formasi yoki Telegram bot orqali murojaat qiling. Tezda bog'lanamiz.",
    ru: 'Оставьте заявку через форму или Telegram — мы свяжемся.',
  },
  how_step_2_title: { uz: 'Sozlash', ru: 'Настройка' },
  how_step_2_text: {
    uz: "Restoran admin paneli ochiladi: bot tokeni, stollar/xonalar, menyu kiritiladi.",
    ru: 'Открываем админ-панель: бот, столы, меню.',
  },
  how_step_3_title: { uz: 'Ishga tushish', ru: 'Запуск' },
  how_step_3_text: {
    uz: 'QR kodlar chop etiladi, stollarga qo‘yiladi — birinchi buyurtma keladi!',
    ru: 'Печатаете QR-коды, ставите на столы — первый заказ!',
  },

  // Restaurants
  restos_title_1: { uz: 'Bizning', ru: 'Наши' },
  restos_title_2: { uz: 'hamkorlar', ru: 'партнёры' },
  restos_subtitle: {
    uz: 'ZAAD platformasida ishlayotgan yetakchi restoranlar',
    ru: 'Рестораны, работающие на платформе ZAAD',
  },
  restos_visit: { uz: 'Menyuga o‘tish', ru: 'Перейти в меню' },
  restos_empty: { uz: 'Hozircha restoranlar yo‘q', ru: 'Пока ресторанов нет' },

  // Pricing
  pricing_title_1: { uz: 'Beta davrida', ru: 'В период беты' },
  pricing_title_2: { uz: 'butunlay bepul', ru: 'всё бесплатно' },
  pricing_subtitle: {
    uz: 'Hech qanday yashirin to‘lov, hech qanday kreditka talab qilinmaydi.',
    ru: 'Никаких скрытых платежей и карт.',
  },
  pricing_plan: { uz: 'Bepul Beta', ru: 'Бесплатная бета' },
  pricing_price: { uz: '0 so‘m', ru: '0 сум' },
  pricing_period: { uz: '/oy', ru: '/мес' },
  pricing_inc_1: { uz: 'Cheksiz buyurtmalar', ru: 'Безлимит заказов' },
  pricing_inc_2: { uz: 'Cheksiz stollar', ru: 'Безлимит столов' },
  pricing_inc_3: { uz: 'Telegram bot integratsiyasi', ru: 'Telegram-бот' },
  pricing_inc_4: { uz: 'Moliyaviy hisobotlar', ru: 'Финансовые отчёты' },
  pricing_inc_5: { uz: '24/7 qo‘llab-quvvatlash', ru: 'Поддержка 24/7' },
  pricing_inc_6: {
    uz: "Beta davri uchun barcha yangiliklar bepul",
    ru: 'Все обновления бесплатно',
  },
  pricing_cta: { uz: 'Boshlash', ru: 'Начать' },

  // Contact
  contact_title_1: { uz: 'Tayyor', ru: 'Готовы' },
  contact_title_2: { uz: 'boshlashga?', ru: 'начать?' },
  contact_subtitle: {
    uz: "Bir necha daqiqada formani to'ldiring — biz siz bilan bog'lanamiz.",
    ru: 'Заполните форму — мы свяжемся в кратчайшее время.',
  },
  contact_or: { uz: 'yoki', ru: 'или' },
  contact_telegram: { uz: 'Telegram orqali', ru: 'Через Telegram' },
  contact_name: { uz: 'Ismingiz', ru: 'Ваше имя' },
  contact_phone: { uz: 'Telefon raqamingiz', ru: 'Телефон' },
  contact_restaurant: {
    uz: 'Restoran nomi (ixtiyoriy)',
    ru: 'Название ресторана (необязательно)',
  },
  contact_message: {
    uz: 'Xabar (ixtiyoriy)',
    ru: 'Сообщение (необязательно)',
  },
  contact_submit: { uz: "Yuborish", ru: 'Отправить' },
  contact_submitting: { uz: "Yuborilmoqda...", ru: 'Отправляем...' },
  contact_success_title: {
    uz: 'Rahmat! 🎉',
    ru: 'Спасибо! 🎉',
  },
  contact_success_text: {
    uz: "Tez orada siz bilan bog'lanamiz.",
    ru: 'Скоро свяжемся с вами.',
  },
  contact_error: { uz: 'Xato yuz berdi', ru: 'Произошла ошибка' },
  contact_required: { uz: 'Majburiy maydon', ru: 'Обязательное поле' },

  // Announcement
  hero_top_announcement: {
    uz: '🚀 Yangi: ZAAD Smart QR & Telegram Web App 2.0 ishga tushirildi!',
    ru: '🚀 Новое: ZAAD Smart QR & Telegram Web App 2.0 официально запущены!',
  },

  // Testimonials
  testimonials_title_1: { uz: 'Restoran egalari', ru: 'Отзывы владельцев' },
  testimonials_title_2: { uz: 'biz haqimizda', ru: 'ресторанов' },
  testimonials_subtitle: {
    uz: "O'zbekistondagi 50+ dan ortiq yetakchi restoran va kafelarning muvaffaqiyat tajribasi.",
    ru: 'Опыт успешного использования в 50+ ресторанах и кафе по всему Узбекистану.',
  },

  // FAQ
  faq_title_1: { uz: 'Tez-tez beriladigan', ru: 'Часто задаваемые' },
  faq_title_2: { uz: 'savollarga javoblar', ru: 'вопросы' },
  faq_subtitle: {
    uz: "Platformaga ulanish, xavfsizlik va menyu sozlamalari haqida ma'lumotlar.",
    ru: 'Всё о подключении, безопасности и возможностях платформы.',
  },

  // Interactive Live Demo
  demo_title_1: { uz: 'Jonli interaktiv', ru: 'Интерактивный' },
  demo_title_2: { uz: 'tizim simulyatsiyasi', ru: 'симулятор системы' },
  demo_subtitle: {
    uz: "Mijoz menyudan taom tanlashi, ofitsiant chaqirishi va admin panelida buyurtma aks etishini real-vaqt rejimida sinab ko'ring.",
    ru: 'Попробуйте выбор блюд клиентом, вызов официанта и поступление заказа в админ-панель в реальном времени.',
  },

  // Footer
  footer_tagline: {
    uz: "Restoran biznesi uchun zamonaviy raqamli yechim",
    ru: 'Современная цифровая платформа для ресторанов',
  },
  footer_product: { uz: 'Mahsulot', ru: 'Продукт' },
  footer_contact: { uz: 'Aloqa', ru: 'Контакты' },
  footer_rights: {
    uz: '© 2026 ZAAD. Barcha huquqlar himoyalangan.',
    ru: '© 2026 ZAAD. Все права защищены.',
  },
}

export function getInitialLang(): Lang {
  try {
    const stored = localStorage.getItem(KEY) as Lang | null
    if (stored === 'uz' || stored === 'ru') return stored
  } catch {
    /* ignore */
  }
  if (
    typeof navigator !== 'undefined' &&
    navigator.language?.startsWith('ru')
  ) {
    return 'ru'
  }
  return 'uz'
}

export function useLang() {
  const [lang, setLangState] = useState<Lang>(() => getInitialLang())

  useEffect(() => {
    try {
      localStorage.setItem(KEY, lang)
    } catch {
      /* ignore */
    }
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => setLangState(l), [])

  // Super admin tomonidan boshqariladigan tarkib (defaults + overrides bilan birga)
  const { data: serverContent } = useQuery({
    queryKey: ['landing-content'],
    queryFn: fetchLandingContent,
    staleTime: 5 * 60_000,
  })

  const t = useCallback(
    (key: keyof typeof MESSAGES): string => {
      const server = serverContent?.texts?.[key as string]
      if (server) {
        const val = lang === 'uz' ? server.uz : server.ru
        if (val && val.trim()) return val
      }
      const entry = MESSAGES[key]
      return entry ? entry[lang] : (key as string)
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
