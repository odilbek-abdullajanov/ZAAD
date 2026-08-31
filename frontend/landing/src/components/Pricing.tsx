import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Sparkles, ChevronLeft, ChevronRight, Zap } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: (planId: string) => void
}

export default function Pricing({ onOpenRegister }: Props) {
  const { t } = useLang()
  const [activeMobileIndex, setActiveMobileIndex] = useState(1) // Pro Restoran as default
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      subtitle: 'Kichik kafelar va yakka tartibdagi shohobchalar',
      price: '0',
      period: 'so‘m / oy',
      badge: 'Bepul Boshlash',
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features: [
        '10 tagacha stol uchun QR menyu',
        'Mobil veb-menyu (ilova talab qilinmaydi)',
        'Kunlik sotuv hisobotlari',
        'Standart texnik qo‘llab-quvvatlash',
      ],
      btnText: 'Bepul Boshlash',
      btnStyle: 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
    },
    {
      id: 'pro',
      name: 'Pro Restoran',
      subtitle: 'To‘liq avtomatlashtirishni xohlovchi restoran va choyxonalar',
      price: '290,000',
      period: 'so‘m / oy',
      badge: 'Tavsiya etiladi ⭐',
      badgeColor: 'bg-[#FFB7B2] text-[#292524]',
      isPopular: true,
      features: [
        'Cheksiz stollar va VIP xonalar',
        'Telegram Bot 2.0 orqali bronlash',
        'Oshpaz KDS ekrani va ofitsiant chaqiruvi',
        'Batafsil moliyaviy grafiklar va eksport',
        '24/7 ustuvor texnik ko‘mak',
      ],
      btnText: 'Pro Ulanish ⚡',
      btnStyle: 'bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] shadow-soft',
    },
    {
      id: 'enterprise',
      name: 'Tarmoq (Enterprise)',
      subtitle: 'Ko‘p filialli restoranlar va yirik umumiy ovqatlanish tarmoqlari',
      price: '890,000',
      period: 'so‘m / oy',
      badge: 'Franshiza',
      badgeColor: 'bg-stone-100 text-stone-700',
      isPopular: false,
      features: [
        'Barcha filiallar yagona markazdan',
        'Maxsus brend Telegram bot',
        'API va 1C / iiko integratsiya',
        'Shaxsiy hisob menejeri',
      ],
      btnText: 'Menejer bilan bog‘lanish',
      btnStyle: 'bg-stone-100 hover:bg-stone-200 text-[#292524]',
    },
  ]

  const handleSelectMobileTab = (index: number) => {
    setActiveMobileIndex(index)
    if (scrollContainerRef.current) {
      const cardWidth = 320 // approx card width + gap
      scrollContainerRef.current.scrollTo({
        left: index * cardWidth,
        behavior: 'smooth',
      })
    }
  }

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const scrollLeft = scrollContainerRef.current.scrollLeft
      const cardWidth = scrollContainerRef.current.offsetWidth * 0.8
      const newIndex = Math.round(scrollLeft / cardWidth)
      if (newIndex >= 0 && newIndex < plans.length && newIndex !== activeMobileIndex) {
        setActiveMobileIndex(newIndex)
      }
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
            <span>Shaffof tariflar</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            Har qanday restoran uchun{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              qulay
            </span>{' '}
            rejalar
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-sm sm:text-lg mt-3 font-normal max-w-md mx-auto"
          >
            Hech qanday yashirin to‘lovlar yo‘q. Sinov davrida butunlay bepul boshlang.
          </motion.p>

          {/* Mobile Plan Switcher Tabs */}
          <div className="md:hidden mt-6 flex items-center justify-center gap-1.5 p-1 rounded-full bg-white border border-stone-200/90 shadow-soft-sm max-w-xs mx-auto">
            {plans.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectMobileTab(idx)}
                className={`flex-1 py-2 px-2 rounded-full text-xs font-medium transition-all ${
                  activeMobileIndex === idx
                    ? 'bg-[#292524] text-white font-semibold shadow-soft-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {p.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MOBILE HORIZONTAL SWIPE CAROUSEL (< md) */}
        {/* ========================================================================= */}
        <div className="md:hidden relative">
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-4 px-2 -mx-2"
          >
            {plans.map((plan, index) => (
              <div
                key={plan.id}
                className={`w-[85vw] max-w-[330px] flex-shrink-0 snap-center bg-white rounded-[2.2rem] p-7 border transition-all duration-300 flex flex-col justify-between ${
                  plan.isPopular
                    ? 'border-2 border-[#FFB7B2] shadow-soft-xl relative'
                    : 'border-stone-200/90 shadow-soft'
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#FFB7B2] text-[#292524] text-[10px] font-black uppercase tracking-widest px-3.5 py-0.5 rounded-full shadow-sm">
                    TAVSIYA ETILADI
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold font-outfit text-[#292524]">{plan.name}</h3>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${plan.badgeColor}`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p className="text-[#78716C] text-xs mb-5 leading-relaxed min-h-[34px]">
                    {plan.subtitle}
                  </p>

                  <div className="mb-6 flex items-baseline gap-1.5 pb-4 border-b border-stone-100">
                    <span className="text-3xl font-extrabold font-outfit text-[#292524]">
                      {plan.price}
                    </span>
                    <span className="text-xs text-stone-500 font-medium">{plan.period}</span>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs text-stone-700">
                        <Check className="w-4 h-4 text-[#FF857F] flex-shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenRegister?.(plan.id)}
                  className={`w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all active:scale-95 text-center ${plan.btnStyle}`}
                >
                  {plan.btnText}
                </button>
              </div>
            ))}
          </div>

          {/* Mobile Carousel Indicators */}
          <div className="flex justify-center items-center gap-2 mt-4">
            {plans.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectMobileTab(idx)}
                className={`h-2 rounded-full transition-all ${
                  activeMobileIndex === idx ? 'w-6 bg-[#292524]' : 'w-2 bg-stone-300'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* DESKTOP 3-COLUMNS GRID (>= md) */}
        {/* ========================================================================= */}
        <div className="hidden md:grid md:grid-cols-3 gap-6 lg:gap-8 items-stretch max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`bg-white rounded-[2.5rem] p-8 border transition-all duration-300 flex flex-col justify-between ${
                plan.isPopular
                  ? 'border-2 border-[#FFB7B2] shadow-soft-xl relative md:-translate-y-3 z-10'
                  : 'border-stone-200/90 shadow-soft hover:shadow-soft-lg'
              }`}
            >
              {plan.isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#FFB7B2] text-[#292524] text-[11px] font-bold uppercase tracking-widest px-4 py-1 rounded-full shadow-sm">
                  TAVSIYA ETILADI
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold font-outfit text-[#292524]">{plan.name}</h3>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${plan.badgeColor}`}
                  >
                    {plan.badge}
                  </span>
                </div>

                <p className="text-[#78716C] text-sm mb-6 leading-relaxed min-h-[40px]">
                  {plan.subtitle}
                </p>

                <div className="mb-8 flex items-baseline gap-1.5 pb-4 border-b border-stone-100">
                  <span className="text-4xl font-extrabold font-outfit text-[#292524]">
                    {plan.price}
                  </span>
                  <span className="text-sm text-stone-500 font-medium">{plan.period}</span>
                </div>

                <ul className="space-y-3.5 mb-8">
                  {plan.features.map((feat, i) => (
                    <li
                      key={i}
                      className={`flex items-start gap-3 text-sm ${
                        plan.isPopular ? 'text-stone-800 font-medium' : 'text-stone-700'
                      }`}
                    >
                      <Check className="w-4 h-4 text-[#FF857F] flex-shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id === 'enterprise' ? (
                <a
                  href="#contact"
                  className="w-full py-3.5 rounded-full bg-stone-100 hover:bg-stone-200 text-[#292524] text-xs font-semibold uppercase tracking-wider transition-all text-center block shadow-soft-sm"
                >
                  {plan.btnText}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenRegister?.(plan.id)}
                  className={`w-full py-4 rounded-full text-xs font-bold uppercase tracking-wider transition-all active:scale-95 text-center ${plan.btnStyle}`}
                >
                  {plan.btnText}
                </button>
              )}
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  )
}
