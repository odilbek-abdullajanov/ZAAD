import { motion } from 'framer-motion'
import { Clock } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function ScenarioScroll() {
  const { lang, t } = useLang()

  const scenarios = [
    {
      time: '12:45 PM',
      tag: lang === 'ru' ? 'QR-меню' : (lang === 'en' ? 'QR Menu' : 'QR Menyu'),
      text: lang === 'ru'
        ? 'Гость сканировал QR-код на 4-м столе и оформил заказ'
        : (lang === 'en'
            ? 'Guest scanned Table 4 QR code and placed instant order'
            : 'Mijoz 4-stol QR kodini skanerlab buyurtma berdi'),
      accentHover: 'group-hover:text-[#FF857F]',
    },
    {
      time: '01:10 PM',
      tag: lang === 'ru' ? 'Экран KDS' : (lang === 'en' ? 'Kitchen KDS' : 'Oshxona KDS'),
      text: lang === 'ru'
        ? 'Повар отметил готовность блюда на кухонном мониторе'
        : (lang === 'en'
            ? 'Chef marked dish ready on the interactive kitchen screen'
            : 'Oshpaz KDS ekranida taom tayyorligini bildirdi'),
      accentHover: 'group-hover:text-[#059669]',
    },
    {
      time: '02:30 PM',
      tag: lang === 'ru' ? 'Быстрая оплата' : (lang === 'en' ? 'Quick Pay' : 'Tezkor To‘lov'),
      text: lang === 'ru'
        ? 'Гость оплатил счёт со стола в 1 клик'
        : (lang === 'en'
            ? 'Guest paid the bill directly from the table in 1 tap'
            : 'Mijoz stoldan tezkor to‘lov qildi'),
      accentHover: 'group-hover:text-[#6366F1]',
    },
    {
      time: '06:15 PM',
      tag: lang === 'ru' ? 'Telegram-бот' : (lang === 'en' ? 'Telegram Bot' : 'Telegram Bot'),
      text: lang === 'ru'
        ? 'Через Telegram-бот забронирован VIP-зал на 8 гостей'
        : (lang === 'en'
            ? 'VIP room reserved for 8 guests via Telegram Bot'
            : 'Telegram bot orqali VIP xona 8 kishiga bron qilindi'),
      accentHover: 'group-hover:text-[#0284C7]',
    },
    {
      time: '08:40 PM',
      tag: lang === 'ru' ? 'Вызов официанта' : (lang === 'en' ? 'Waiter Call' : 'Ofitsiant Tizimi'),
      text: lang === 'ru'
        ? 'Официант принял вызов со стола за 5 секунд'
        : (lang === 'en'
            ? 'Waiter accepted table assistance call within 5 seconds'
            : 'Ofitsiant stoldan chaqiruv signalini 5 soniyada qabul qildi'),
      accentHover: 'group-hover:text-[#D97706]',
    },
    {
      time: '11:00 PM',
      tag: lang === 'ru' ? 'Аналитика' : (lang === 'en' ? 'Analytics' : 'Hisobotlar'),
      text: lang === 'ru'
        ? 'Автоматически сформирован отчёт о выручке и топ-блюдах'
        : (lang === 'en'
            ? 'Daily revenue breakdown & top bestseller report generated'
            : 'Kunlik tushum va ommabop taomlar hisoboti tayyorlandi'),
      accentHover: 'group-hover:text-[#FF857F]',
    },
  ]

  return (
    <section className="py-16 sm:py-24 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Section Header */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200/80 text-xs font-medium text-[#78716C] mb-3">
              <Clock className="w-3.5 h-3.5 text-[#FFB7B2]" />
              <span>{t('scenario_badge')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-normal text-[#292524] tracking-tight">
              {t('scenario_title_1')}{' '}
              <span className="font-reenie text-4xl sm:text-6xl text-[#292524]">
                {t('scenario_title_2')}
              </span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#78716C] max-w-xs font-normal">
            {t('scenario_subtitle')}
          </p>
        </div>
      </div>

      {/* Horizontal Scroll Container */}
      <div className="relative w-full">
        <div className="absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-[#FDFCF8] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-[#FDFCF8] to-transparent z-10 pointer-events-none" />

        <div className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-4 px-4 sm:px-8 snap-x snap-mandatory">
          {scenarios.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.08 }}
              className="w-[288px] h-[160px] flex-shrink-0 bg-white rounded-3xl p-5 border border-stone-200/80 shadow-soft hover:shadow-soft-lg transition-all duration-300 flex flex-col justify-between group cursor-default snap-start"
            >
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-outfit text-stone-400 font-medium tracking-tight">
                  {item.time}
                </span>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200/60">
                  {item.tag}
                </span>
              </div>

              <p
                className={`text-[16px] sm:text-[17px] font-outfit font-medium text-stone-800 leading-snug tracking-tight transition-colors duration-300 ${item.accentHover}`}
              >
                {item.text}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

    </section>
  )
}
