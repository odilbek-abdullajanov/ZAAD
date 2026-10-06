import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: (planId: string) => void
}

export default function Pricing({ onOpenRegister }: Props) {
  const { lang, t, tariffs } = useLang()
  const [activeMobileIndex, setActiveMobileIndex] = useState(1) // Pro Restoran as default
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const plans = [
    {
      id: 'starter',
      name: 'START',
      subtitle:
        lang === 'ru'
          ? 'Для небольших кофеен, фаст-фуда и отдельных точек'
          : (lang === 'en'
              ? 'For small cafes, fast food & starter spots'
              : 'Kichik kafelar, fast-food va alohida maskanlar'),
      price: '199,000',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? '14 дней бесплатно' : (lang === 'en' ? '14 Days Free' : '14 kun bepul'),
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features:
        lang === 'ru'
          ? [
              'Безлимитные столики и веб QR-меню',
              'POS-касса и печать чеков',
              'Фискальные чеки ГНК/ОФД (1% кешбэк)',
              'Вызов официанта со стола',
              'Ежедневные отчёты о продажах',
            ]
          : (lang === 'en'
              ? [
                  'Unlimited tables & web QR menu',
                  'POS cashier & receipt printing',
                  'Uzbekistan Soliq/OFD fiscal receipts (1% cashback)',
                  'Call waiter button on table',
                  'Daily sales & revenue reports',
                ]
              : [
                  'Cheksiz stollar va interaktiv QR menyu',
                  'POS kassa va chek chiqarish',
                  'O‘zbekiston DSQ/OFD fiskal chek (1% keshbek)',
                  'Ofitsiantni stolga chaqirish',
                  'Kunlik savdo hisobotlari',
                ]),
      btnText: lang === 'ru' ? '14 дней бесплатно ⚡' : (lang === 'en' ? '14 Days Free ⚡' : '14 kun bepul boshlash ⚡'),
      btnStyle: 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
    },
    {
      id: 'pro',
      name: 'BUSINESS',
      subtitle:
        lang === 'ru'
          ? 'Для ресторанов и чайхан: KDS кухня и Telegram-бот официантов'
          : (lang === 'en'
              ? 'For restaurants & teahouses: Kitchen KDS & Waiter Bot'
              : 'Restoran va choyxonalar: Oshpaz KDS va Ofitsiant boti'),
      price: '399,000',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? 'Хит продаж ⭐' : (lang === 'en' ? 'Most Popular ⭐' : 'Eng ommabop ⭐'),
      badgeColor: 'bg-[#FFB7B2] text-[#292524]',
      isPopular: true,
      features:
        lang === 'ru'
          ? [
              'Все возможности тарифа START',
              'Экран кухни KDS (Kitchen Display System)',
              'Telegram-бот 2.0 для официантов (пуш заказов)',
              'Офлайн-режим (работа без интернета)',
              'Роли персонала (кассир, официант, повар)',
              'Приоритетная поддержка 24/7',
            ]
          : (lang === 'en'
              ? [
                  'Everything in START plan',
                  'Kitchen touchscreen KDS display',
                  'Waiter Telegram Bot 2.0 (instant alerts)',
                  'Offline mode (works without internet)',
                  'Staff roles (cashier, waiter, chef)',
                  '24/7 priority live assistance',
                ]
              : [
                  'START tarifidagi barcha imkoniyatlar',
                  'Oshpaz KDS ekrani (Kitchen Display System)',
                  'Ofitsiant Telegram Bot 2.0 (yangi buyurtma push)',
                  'Offline rejim (internetsiz ishlash & zaxira)',
                  'Xodimlar rollari (kassa, ofitsiant, oshpaz)',
                  '24/7 ustuvor texnik ko‘mak',
                ]),
      btnText: lang === 'ru' ? 'Подключить Business 🚀' : (lang === 'en' ? 'Get Business 🚀' : 'Business Ulanish 🚀'),
      btnStyle: 'bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] shadow-soft',
    },
    {
      id: 'enterprise',
      name: 'PREMIUM',
      subtitle:
        lang === 'ru'
          ? 'VIP-кабинеты, бронирование, склад и выездная настройка'
          : (lang === 'en'
              ? 'VIP dining rooms, table booking, inventory & white-glove setup'
              : 'VIP kabinetlar, bron kalendari, ombor va joyida o‘rnatish'),
      price: '699,000',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? 'VIP & Сети 👑' : (lang === 'en' ? 'VIP & Chains 👑' : 'VIP & Tarmoq 👑'),
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features:
        lang === 'ru'
          ? [
              'Все возможности тарифа BUSINESS',
              'Управление VIP-залами и депозитами',
              'Календарь бронирования столов',
              'Складской учёт и технологические карты',
              'Единый центр филиалов и расширенная аналитика',
              'Персональный менеджер и выездная настройка под ключ',
            ]
          : (lang === 'en'
              ? [
                  'Everything in BUSINESS plan',
                  'VIP private rooms & deposit management',
                  'Table booking calendar',
                  'Inventory warehouse & cost recipe cards',
                  'Unified multi-branch console & deep analytics',
                  'Personal account manager & white-glove on-site setup',
                ]
              : [
                  'BUSINESS tarifidagi barcha imkoniyatlar',
                  'VIP xonalar va depozit hisob-kitobi',
                  'Bron qilish kalendari',
                  'Ombor hisobi va texnologik xaritalar',
                  'Filiallar yagona markazi va kengaytirilgan tahlil',
                  'Shaxsiy menejer va restoranda 1 soatda o‘rnatib berish',
                ]),
      btnText: lang === 'ru' ? 'Подключить Premium 👑' : (lang === 'en' ? 'Get Premium 👑' : 'Premium Ulanish 👑'),
      btnStyle: 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
    },
  ]

  const effectivePlans = tariffs && tariffs.length > 0
    ? tariffs.map((item) => {
        const isRu = lang === 'ru'
        const isEn = lang === 'en'
        const fallback = plans.find((p) => p.id === item.id)

        const name = (isRu
          ? (item.name_ru || fallback?.name || item.name_uz)
          : (isEn
              ? (item.name_en || fallback?.name || item.name_uz)
              : (item.name_uz || fallback?.name))) || ''

        const price = (isRu
          ? (item.price_ru || fallback?.price || item.price_uz)
          : (isEn
              ? (item.price_en || fallback?.price || item.price_uz)
              : (item.price_uz || fallback?.price))) || ''

        const period = (isRu
          ? (item.period_ru || fallback?.period || item.period_uz)
          : (isEn
              ? (item.period_en || fallback?.period || item.period_uz)
              : (item.period_uz || fallback?.period))) || ''

        const badge = (isRu
          ? (item.badge_ru || fallback?.badge || item.badge_uz)
          : (isEn
              ? (item.badge_en || fallback?.badge || item.badge_uz)
              : (item.badge_uz || fallback?.badge))) || ''

        const features = isRu
          ? (item.features_ru && item.features_ru.length > 0 ? item.features_ru : (fallback?.features || item.features_uz || []))
          : (isEn
              ? (item.features_en && item.features_en.length > 0 ? item.features_en : (fallback?.features || item.features_uz || []))
              : (item.features_uz && item.features_uz.length > 0 ? item.features_uz : (fallback?.features || [])))

        const isHighlighted = !!item.is_highlighted
        const btnText = (isRu
          ? (item.cta_text_ru || 'Подключить ⚡')
          : (isEn ? (item.cta_text_en || fallback?.btnText || 'Get Started ⚡') : (item.cta_text_uz || 'Ulanish ⚡'))) || ''

        return {
          id: item.id,
          name,
          subtitle: fallback?.subtitle || '',
          price,
          period,
          badge,
          badgeColor: isHighlighted ? 'bg-[#FFB7B2] text-[#292524]' : 'bg-stone-100 text-stone-700',
          isPopular: isHighlighted,
          features,
          btnText,
          btnStyle: isHighlighted
            ? 'bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] shadow-soft'
            : 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
        }
      })
    : plans

  const handleSelectMobileTab = (index: number) => {
    setActiveMobileIndex(index)
    if (scrollContainerRef.current) {
      const cardWidth = 320
      scrollContainerRef.current.scrollTo({
        left: index * cardWidth,
        behavior: 'smooth',
      })
    }
  }

  return (
    <section id="pricing" className="py-20 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Background Soft Gradients */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] rounded-full bg-[#FFE4E1] opacity-35 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-10 sm:mb-16 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>{t('pricing_badge')}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            {t('pricing_title_1')}{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              {t('pricing_title_2')}
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-sm sm:text-lg mt-3 font-normal max-w-md mx-auto"
          >
            {t('pricing_subtitle')}
          </motion.p>

          {/* Mobile Plan Switcher Tabs */}
          <div className="md:hidden mt-6 flex items-center justify-center gap-1.5 p-1 rounded-full bg-white border border-stone-200/90 shadow-soft-sm max-w-xs mx-auto">
            {effectivePlans.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectMobileTab(idx)}
                className={`flex-1 py-2 px-2 rounded-full text-xs font-medium transition-all ${
                  activeMobileIndex === idx
                    ? 'bg-[#292524] text-white font-semibold shadow-soft-sm'
                    : 'text-[#78716C] hover:text-[#292524]'
                }`}
              >
                {(p.name || '').split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* White-Glove Onboarding: Pilot Restoranlar uchun Maxsus Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-10 sm:mb-12 p-6 sm:p-8 rounded-[2rem] bg-gradient-to-r from-[#292524] via-[#3a3532] to-[#292524] text-white shadow-soft-xl relative overflow-hidden border border-stone-800"
        >
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#FFB7B2]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFB7B2]/20 border border-[#FFB7B2]/40 text-[#FFB7B2] text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
                <span>{lang === 'ru' ? 'Специальная пилотная программа' : (lang === 'en' ? 'Special Pilot Program' : 'Maxsus Pilot Dasturi')}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-ping" />
              </div>
              <h3 className="font-outfit text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white">
                {lang === 'ru'
                  ? 'Первые 5 пилотных ресторанов в Ташкенте: 30 дней бесплатно'
                  : (lang === 'en'
                      ? 'First 5 Pilot Restaurants in Tashkent: 30 Days Free'
                      : 'Toshkentdagi Ilk 5 ta Pilot Restoran uchun: 30 Kun Mutlaqo Bepul!')}
              </h3>
              <p className="text-xs sm:text-sm text-stone-300 font-normal leading-relaxed">
                {lang === 'ru'
                  ? 'Мы сами приедем в ваше заведение, установим QR-стикеры на все столы, обучим официантов и кассиров за 1 час. Никаких скрытых платежей, никакого дорогого оборудования.'
                  : (lang === 'en'
                      ? 'We will come to your venue, set up QR stickers on every table, and train your staff in 1 hour. No hidden fees, no expensive hardware required.'
                      : 'Mutaxassisimiz restoraningizga borib stollarga QR stikerlarni o‘rnatadi, ofitsiant va kassirlarni 1 soatda to‘liq o‘rgatadi. Nolinchi xarajat, zamonaviy avtomatlashtirish!')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenRegister?.('pro')}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] font-outfit font-bold text-xs sm:text-sm shadow-soft transition-all active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{lang === 'ru' ? 'Подать заявку на Пилот 🚀' : (lang === 'en' ? 'Apply for Pilot 🚀' : 'Pilot dasturiga a’zo bo‘lish 🚀')}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Pricing Cards Grid (Desktop: 3 cols, Mobile: Swipe carousel) */}
        <div
          ref={scrollContainerRef}
          className="flex md:grid md:grid-cols-3 gap-6 overflow-x-auto md:overflow-visible pb-6 md:pb-0 px-2 md:px-0 snap-x snap-mandatory no-scrollbar"
        >
          {effectivePlans.map((plan, index) => {
            const isHighlighted = plan.isPopular
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className={`w-[85vw] sm:w-[320px] md:w-auto flex-shrink-0 md:flex-shrink rounded-[2.5rem] p-7 sm:p-8 flex flex-col justify-between relative transition-all duration-300 snap-center ${
                  isHighlighted
                    ? 'bg-white border-2 border-[#FFB7B2] shadow-soft-xl scale-100 md:scale-105 z-20'
                    : 'bg-white/90 border border-stone-200/80 shadow-soft hover:shadow-soft-lg'
                }`}
              >
                {isHighlighted && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#FFB7B2] text-[#292524] text-xs font-bold shadow-soft flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{plan.badge}</span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-outfit font-bold text-xl text-[#292524]">
                      {plan.name}
                    </h3>
                    {!isHighlighted && (
                      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${plan.badgeColor}`}>
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#78716C] leading-relaxed mb-6 font-normal min-h-[32px]">
                    {plan.subtitle}
                  </p>

                  <div className="flex items-baseline gap-1.5 mb-8 pb-6 border-b border-stone-100">
                    <span className="font-outfit text-4xl sm:text-5xl font-extrabold text-[#292524] tracking-tight">
                      {plan.price}
                    </span>
                    <span className="text-xs sm:text-sm text-[#78716C] font-medium">
                      {plan.period}
                    </span>
                  </div>

                  <ul className="space-y-3.5 mb-8">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-700">
                        <div className="w-4 h-4 rounded-full bg-[#E8EFE8] flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5 text-[#292524]" />
                        </div>
                        <span className="leading-tight">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenRegister?.(plan.id)}
                  className={`w-full py-3.5 rounded-full text-xs sm:text-sm font-outfit font-semibold transition-all active:scale-95 text-center ${plan.btnStyle}`}
                >
                  {plan.btnText}
                </button>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
