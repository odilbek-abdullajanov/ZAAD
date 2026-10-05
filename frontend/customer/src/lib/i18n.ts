import { useCallback, useEffect, useState } from 'react'
import type { Lang } from './types'

const STORAGE_KEY = 'dasturxon_customer_lang'

type Dict = Record<string, { uz: string; ru: string }>

export const MESSAGES: Dict = {
  loading: { uz: 'Yuklanmoqda…', ru: 'Загрузка…' },
  error_generic: { uz: 'Xatolik yuz berdi', ru: 'Произошла ошибка' },
  not_found_title: { uz: 'Sahifa topilmadi', ru: 'Страница не найдена' },
  not_found_text: {
    uz: 'QR kod noto‘g‘ri yoki restoran o‘chirilgan.',
    ru: 'QR-код неверный или ресторан отключён.',
  },
  retry: { uz: 'Qayta urinish', ru: 'Повторить' },

  menu_title: { uz: 'Menyu', ru: 'Меню' },
  menu_empty: { uz: 'Menyu hozircha bo‘sh', ru: 'Меню пока пусто' },
  daily_special: { uz: 'Kun taomi', ru: 'Блюдо дня' },
  daily_specials_title: { uz: '⭐ Bugungi tavsiya', ru: '⭐ Рекомендация дня' },
  chef_choice: { uz: 'Cheflar tanlovi', ru: 'Выбор шефа' },
  add_to_cart: { uz: "Savatga qo‘shish", ru: 'Добавить в корзину' },

  reservation_badge: {
    uz: 'Bron qilingan: {name}',
    ru: 'Бронь оформлена: {name}',
  },

  cart_title: { uz: 'Savatcha', ru: 'Корзина' },
  cart_empty: {
    uz: 'Savatcha bo‘sh. Menyudan tanlang.',
    ru: 'Корзина пуста. Выберите что-нибудь.',
  },
  cart_subtotal: { uz: 'Jami:', ru: 'Итого:' },
  cart_count: { uz: 'Savatcha ({n}) · {sum} so‘m', ru: 'Корзина ({n}) · {sum} сум' },
  cart_clear: { uz: 'Tozalash', ru: 'Очистить' },
  checkout: { uz: 'Buyurtmani rasmiylashtirish', ru: 'Оформить заказ' },

  checkout_title: { uz: 'Buyurtmani tasdiqlash', ru: 'Подтверждение заказа' },
  checkout_name: { uz: 'Ismingiz', ru: 'Ваше имя' },
  checkout_phone: { uz: 'Telefon raqamingiz', ru: 'Номер телефона' },
  checkout_note: { uz: 'Izoh (ixtiyoriy)', ru: 'Комментарий (необязательно)' },
  checkout_place: { uz: 'Joy', ru: 'Место' },
  checkout_submit: { uz: 'Buyurtma berish', ru: 'Оформить' },
  checkout_submitting: { uz: 'Yuborilmoqda…', ru: 'Отправляем…' },
  checkout_name_required: { uz: 'Ismni kiriting', ru: 'Введите имя' },
  checkout_phone_required: { uz: 'Telefon raqamni kiriting', ru: 'Введите телефон' },

  status_title: { uz: 'Buyurtma holati', ru: 'Статус заказа' },
  status_pending: { uz: 'Qabul qilindi, kutilmoqda', ru: 'Принят, ожидает' },
  status_confirmed: { uz: 'Tasdiqlandi', ru: 'Подтверждён' },
  status_cooking: { uz: 'Tayyorlanmoqda', ru: 'Готовится' },
  status_ready: { uz: 'Tayyor!', ru: 'Готов!' },
  status_completed: { uz: 'Yakunlandi', ru: 'Завершён' },
  status_cancelled: { uz: 'Bekor qilindi', ru: 'Отменён' },
  status_scheduled: { uz: 'Rejalashtirildi', ru: 'Запланирован' },
  status_unknown: { uz: 'Holat noma’lum', ru: 'Статус неизвестен' },

  order_number_label: { uz: 'Buyurtma raqami', ru: 'Номер заказа' },
  prep_estimated: { uz: 'Tayyorlash: ~{n} daq.', ru: 'Приготовление: ~{n} мин.' },
  back_to_menu: { uz: 'Menyuga qaytish', ru: 'Вернуться в меню' },
  new_order: { uz: 'Yangi buyurtma', ru: 'Новый заказ' },
  order_finished_notice: {
    uz: 'Tashrifingiz uchun rahmat! Buyurtmangiz to‘liq hisob-kitob qilingan.',
    ru: 'Спасибо за визит! Ваш заказ полностью оплачен и закрыт.',
  },
  scan_qr_again_notice: {
    uz: 'Stolga yangi buyurtma berish uchun restorandagi QR-kodni qayta skanerlang.',
    ru: 'Для нового заказа за столом отсканируйте QR-код на столе повторно.',
  },
  view_restaurant_menu: {
    uz: 'Restoran bosh sahifasi (Menyu)',
    ru: 'Главная страница ресторана (Меню)',
  },

  call_waiter: { uz: 'Ofitsiantni chaqirish', ru: 'Позвать официанта' },
  request_bill: { uz: 'Hisob so‘rash', ru: 'Запросить счёт' },
  waiter_called: { uz: '✅ Ofitsiant chaqirildi', ru: '✅ Официант вызван' },
  bill_requested: { uz: '✅ Hisob so‘ralmoqda', ru: '✅ Запрос счёта отправлен' },
  waiter_bring_out: { uz: 'Ofitsiant olib kelsin', ru: 'Официант принесет' },
  bring_order_requested: { uz: '✅ Olib kelish so‘raldi', ru: '✅ Запрос на доставку отправлен' },

  notif_banner_title: {
    uz: 'Buyurtma tayyor bo‘lganda xabar olishni xohlaysizmi?',
    ru: 'Хотите получить уведомление, когда заказ будет готов?',
  },
  notif_banner_text: {
    uz: 'Brauzer bildirishnomalariga ruxsat bering — taom tayyor bo‘lishi bilan xabar beramiz.',
    ru: 'Разрешите уведомления — мы сообщим, как только блюдо будет готово.',
  },
  notif_allow: { uz: 'Ruxsat berish', ru: 'Разрешить' },
  notif_skip: { uz: 'Keyinroq', ru: 'Позже' },
  notif_denied: {
    uz: 'Bildirishnomalar bloklangan. Brauzer sozlamalaridan yoqing.',
    ru: 'Уведомления заблокированы. Включите их в настройках браузера.',
  },
  notif_ready_title: {
    uz: 'Buyurtmangiz tayyor!',
    ru: 'Ваш заказ готов!',
  },
  notif_ready_body: {
    uz: '#{n} raqamli buyurtmangiz tayyor.',
    ru: 'Заказ №{n} готов.',
  },

  rate_us_title: { uz: 'Buyurtmangizni baholang', ru: 'Оцените заказ' },
  rate_us_text: {
    uz: 'Sizning fikringiz biz uchun muhim.',
    ru: 'Ваше мнение важно для нас.',
  },
  rate_comment_placeholder: {
    uz: 'Izoh qoldiring (ixtiyoriy)…',
    ru: 'Оставьте комментарий (необязательно)…',
  },
  rate_submit: { uz: 'Yuborish', ru: 'Отправить' },
  rate_submitting: { uz: 'Yuborilmoqda…', ru: 'Отправляем…' },
  rate_thanks: {
    uz: 'Otzivingiz uchun rahmat! 💛',
    ru: 'Спасибо за отзыв! 💛',
  },
  rate_already: {
    uz: 'Otziv allaqachon qoldirilgan.',
    ru: 'Отзыв уже оставлен.',
  },
}

export function getInitialLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Lang | null
    if (stored === 'uz' || stored === 'ru') return stored
  } catch {
    /* ignore */
  }
  if (typeof navigator !== 'undefined' && navigator.language?.startsWith('ru')) {
    return 'ru'
  }
  return 'uz'
}

export function useLang() {
  const [lang, setLangState] = useState<Lang>(() => getInitialLang())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  const setLang = useCallback((l: Lang) => setLangState(l), [])

  const t = useCallback(
    (key: keyof typeof MESSAGES, vars?: Record<string, string | number>): string => {
      const entry = MESSAGES[key]
      let tpl = entry ? entry[lang] : key
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          tpl = tpl.replace(`{${k}}`, String(v))
        }
      }
      return tpl
    },
    [lang]
  )

  return { lang, setLang, t }
}

export function formatPrice(value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(num)) return '0'
  return num.toLocaleString('ru-RU').replace(/,/g, ' ')
}

export function pickName<T extends { name_uz: string; name_ru: string }>(
  item: T,
  lang: Lang
): string {
  return lang === 'ru' ? item.name_ru : item.name_uz
}

export function pickDescription<
  T extends { description_uz: string | null; description_ru: string | null }
>(item: T, lang: Lang): string | null {
  return lang === 'ru' ? item.description_ru : item.description_uz
}
