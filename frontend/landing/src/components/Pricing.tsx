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
      name: 'Starter',
      subtitle:
        lang === 'ru'
          ? 'Для небольших кофеен и стартовых заведений'
          : (lang === 'en'
              ? 'For small cafes and starter dining spots'
              : 'Kichik kafelar va yakka tartibdagi shohobchalar'),
      price: '0',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? 'Бесплатный старт' : (lang === 'en' ? 'Free Start' : 'Bepul Boshlash'),
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features:
        lang === 'ru'
          ? [
              'QR-меню до 10 столиков',
              'Мобильное веб-меню без приложений',
              'Базовые отчёты о продажах',
              'Стандартная техподдержка',
            ]
          : (lang === 'en'
              ? [
                  'QR menu for up to 10 tables',
                  'Interactive mobile web menu',
                  'Basic sales reports',
                  'Standard technical support',
                ]
              : [
                  '10 tagacha stol uchun QR menyu',
                  'Mobil veb-menyu (ilova talab qilinmaydi)',
                  'Kunlik sotuv hisobotlari',
                  'Standart texnik qo‘llab-quvvatlash',
                ]),
      btnText: lang === 'ru' ? 'Регистрация' : (lang === 'en' ? 'Register' : 'Ro‘yxatdan o‘tish'),
      btnStyle: 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
    },
    {
      id: 'pro',
      name: 'Pro Restoran',
      subtitle:
        lang === 'ru'
          ? 'Для ресторанов и чайхан, стремящихся к полной автоматизации'
          : (lang === 'en'
              ? 'For fast-growing restaurants and cafes seeking full automation'
              : 'To‘liq avtomatlashtirishni xohlovchi restoran va choyxonalar'),
      price: '290,000',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? 'Рекомендуется ⭐' : (lang === 'en' ? 'Recommended ⭐' : 'Tavsiya etiladi ⭐'),
      badgeColor: 'bg-[#FFB7B2] text-[#292524]',
      isPopular: true,
      features:
        lang === 'ru'
          ? [
              'Безлимитные столы и VIP-залы',
              'Бронирование через Telegram-бот',
              'Экран кухни KDS и вызов официанта',
              'Подробные графики и экспорт отчётов',
              'Приоритетная поддержка 24/7',
            ]
          : (lang === 'en'
              ? [
                  'Unlimited tables and VIP dining rooms',
                  'Table bookings via Telegram Bot',
                  'Kitchen KDS display & waiter call',
                  'Financial dashboards & Excel exports',
                  '24/7 priority live assistance',
                ]
              : [
                  'Cheksiz stollar va VIP xonalar',
                  'Telegram Bot 2.0 orqali bronlash',
                  'Oshpaz KDS ekrani va ofitsiant chaqiruvi',
                  'Batafsil moliyaviy grafiklar va eksport',
                  '24/7 ustuvor texnik ko‘mak',
                ]),
      btnText: lang === 'ru' ? 'Подключить Pro ⚡' : (lang === 'en' ? 'Get Pro ⚡' : 'Pro Ulanish ⚡'),
      btnStyle: 'bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] shadow-soft',
    },
    {
      id: 'enterprise',
      name: lang === 'ru' ? 'Сеть (Enterprise)' : (lang === 'en' ? 'Chain (Enterprise)' : 'Tarmoq (Enterprise)'),
      subtitle:
        lang === 'ru'
          ? 'Для ресторанных сетей и крупных франшиз'
          : (lang === 'en'
              ? 'For multi-branch restaurant networks & large franchises'
              : 'Ko‘p filialli restoranlar va yirik umumiy ovqatlanish tarmoqlari'),
      price: '890,000',
      period: lang === 'ru' ? 'сум / мес' : (lang === 'en' ? 'UZS / mo' : 'so‘m / oy'),
      badge: lang === 'ru' ? 'Франшиза' : (lang === 'en' ? 'Franchise' : 'Franshiza'),
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features:
        lang === 'ru'
          ? [
              'Единый центр управления филиалами',
              'Индивидуальный брендированный бот',
              'Интеграция с 1С / iiko / R-Keeper',
              'Персональный аккаунт-менеджер',
            ]
          : (lang === 'en'
              ? [
                  'Multi-branch unified management console',
                  'Custom white-label Telegram Bot',
                  '1C / iiko / POS API integration',
                  'Dedicated personal account manager',
                ]
              : [
                  'Barcha filiallar yagona markazdan',
                  'Maxsus brend Telegram bot',
                  'API va 1C / iiko integratsiya',
                  'Shaxsiy hisob menejeri',
                ]),
      btnText: lang === 'ru' ? 'Связаться с нами' : (lang === 'en' ? 'Contact Sales' : 'Menejer bilan bog‘lanish'),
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
