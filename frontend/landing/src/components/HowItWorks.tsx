import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles,
  MessageSquarePlus,
  Settings2,
  Rocket,
  CheckCircle2,
  ArrowRight,
  QrCode,
  Store,
  PhoneCall,
} from 'lucide-react'

export default function HowItWorks() {
  const [currentStep, setCurrentStep] = useState(0)

  const steps = [
    {
      id: 0,
      stepNumber: '01',
      title: 'Arizani qoldiring',
      duration: '1 daqiqa',
      desc: 'Sayt formasi yoki Telegram orqali murojaat qilasiz. Biz sizga moslashtirilgan admin tizimini darhol ochib beramiz.',
      badge: 'Tezkor boshlanish',
      badgeColor: 'bg-[#FFE4E1] text-[#292524]',
      icon: MessageSquarePlus,
      interactiveType: 'lead',
    },
    {
      id: 1,
      stepNumber: '02',
      title: 'Menyu va stollarni kiriting',
      duration: '15 daqiqa',
      desc: 'Restoran admin panelingizga taomlar rasmlari, narxlari, VIP xonalar va stollar soni 15 daqiqada kiritiladi.',
      badge: 'Qulay boshqaruv',
      badgeColor: 'bg-[#E8EFE8] text-[#292524]',
      icon: Settings2,
      interactiveType: 'menu',
    },
    {
      id: 2,
      stepNumber: '03',
      title: 'QR kodlarni stollarga qo‘ying',
      duration: 'Tayyor!',
      desc: 'Tayyor dizayndagi QR stendlarni chop etib stollarga joylashtirasiz — mijozlar birinchi buyurtmani berishga tayyor!',
      badge: 'Birinchi buyurtma',
      badgeColor: 'bg-[#EFEDF4] text-[#292524]',
      icon: Rocket,
      interactiveType: 'qr',
    },
  ]

  const active = steps[currentStep]

  return (
    <section id="how" className="py-20 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Background Soft Blob */}
      <div
        className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[600px] h-[500px] rounded-full bg-[#E8EFE8] opacity-40 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-10 sm:mb-14 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>Bosqichma-bosqich jarayon</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight leading-tight"
          >
            3 oddiy qadamda{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              ishga tushiring
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-sm sm:text-lg mt-3 font-normal max-w-md mx-auto"
          >
            Hech qanday murakkab serverlar yoki dasturchilar jamoasi talab qilinmaydi.
          </motion.p>
        </div>

        {/* ========================================================================= */}
        {/* INTERACTIVE STEPPER TABS (Horizontal on Mobile & Desktop) */}
        {/* ========================================================================= */}
        <div className="flex items-center justify-between max-w-2xl mx-auto mb-8 relative px-2">
          
          {/* Progress Connecting Line */}
          <div className="absolute top-1/2 left-8 right-8 h-1 bg-stone-200 -translate-y-1/2 z-0 rounded-full" />
          <motion.div
            className="absolute top-1/2 left-8 h-1 bg-[#FFB7B2] -translate-y-1/2 z-0 rounded-full transition-all duration-500"
            style={{
              width: `${(currentStep / (steps.length - 1)) * 88}%`,
            }}
          />

          {steps.map((s, idx) => {
            const isPassed = idx <= currentStep
            const isCurrent = idx === currentStep
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStep(idx)}
                className="relative z-10 flex flex-col items-center group focus:outline-none"
              >
                <div
                  className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center font-outfit text-sm font-bold transition-all duration-300 ${
                    isCurrent
                      ? 'bg-[#292524] text-white shadow-soft scale-110'
                      : isPassed
                      ? 'bg-[#FFB7B2] text-[#292524] shadow-soft-sm'
                      : 'bg-white border-2 border-stone-200 text-stone-400 hover:border-stone-400'
                  }`}
                >
                  {isPassed && !isCurrent ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <span>{s.stepNumber}</span>
                  )}
                </div>

                <span
                  className={`text-[11px] sm:text-xs font-medium mt-2 whitespace-nowrap transition-colors ${
                    isCurrent ? 'text-[#292524] font-semibold' : 'text-stone-500'
                  }`}
                >
                  {s.title.split(' ')[0]}
                </span>
              </button>
            )
          })}
        </div>

        {/* ========================================================================= */}
        {/* UNIFIED INTERACTIVE JOURNEY CARD */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-[2.5rem] p-6 sm:p-10 border border-stone-200/90 shadow-soft-xl max-w-4xl mx-auto overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
            >
              
              {/* Left Column: Details & Step Action (7 Cols) */}
              <div className="md:col-span-7 space-y-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${active.badgeColor}`}
                  >
                    {active.badge}
                  </span>
                  <span className="text-xs font-medium text-stone-400 flex items-center gap-1">
                    ⏱️ {active.duration}
                  </span>
                </div>

                <h3 className="font-outfit font-bold text-2xl sm:text-3xl text-[#292524] tracking-tight">
                  {active.stepNumber}. {active.title}
                </h3>

                <p className="text-[#78716C] text-sm sm:text-base leading-relaxed font-normal">
                  {active.desc}
                </p>

                {/* Next / Previous Controls */}
                <div className="pt-4 flex items-center gap-3">
                  {currentStep < steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep((prev) => prev + 1)}
                      className="px-6 py-3 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-xs sm:text-sm font-outfit font-semibold shadow-soft flex items-center gap-2 active:scale-95 transition-all"
                    >
                      <span>Keyingi qadam ({steps[currentStep + 1].stepNumber})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <a
                      href="#contact"
                      className="px-6 py-3 rounded-full bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] text-xs sm:text-sm font-outfit font-semibold shadow-soft flex items-center gap-2 active:scale-95 transition-all"
                    >
                      <span>Hoziroq Boshlash 🚀</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  )}

                  {currentStep > 0 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep((prev) => prev - 1)}
                      className="px-4 py-3 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium transition-all"
                    >
                      Ortga
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: Visual Simulation Widget (5 Cols) */}
              <div className="md:col-span-5">
                <div className="bg-stone-50 rounded-3xl p-5 border border-stone-200/80 shadow-soft-sm">
                  
                  {/* Step 1 Visual */}
                  {active.interactiveType === 'lead' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-stone-200/60 text-xs font-semibold text-stone-800">
                        <span className="flex items-center gap-1.5">
                          <PhoneCall className="w-3.5 h-3.5 text-[#FF857F]" />
                          Murojaat qabul qilindi
                        </span>
                        <span className="text-[10px] text-stone-600 font-bold">1 soniya</span>
                      </div>

                      <div className="p-3 bg-white rounded-2xl border border-stone-100 space-y-1.5 shadow-soft-sm">
                        <p className="text-[11px] text-stone-400">Restoran:</p>
                        <p className="text-xs font-bold text-[#292524]">Rayhon Milliy Taomlar</p>
                        <div className="flex items-center gap-1 text-[11px] text-stone-700 font-medium pt-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#FF857F]" />
                          <span>Admin tizim avtomatik ochildi</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-stone-500 text-center">
                        Bizning mutaxassis 5 daqiqada siz bilan bog‘lanadi.
                      </p>
                    </div>
                  )}

                  {/* Step 2 Visual */}
                  {active.interactiveType === 'menu' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-stone-200/60 text-xs font-semibold text-stone-800">
                        <span className="flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-stone-700" />
                          Admin Boshqaruv Paneli
                        </span>
                        <span className="text-[10px] text-stone-400">15 daqiqa</span>
                      </div>

                      <div className="space-y-2">
                        <div className="p-2.5 bg-white rounded-2xl border border-stone-100 flex items-center justify-between shadow-soft-sm">
                          <span className="text-xs font-medium text-stone-800">Taomlar menyusi</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E8EFE8] text-stone-700 font-bold">48 ta taom ✓</span>
                        </div>

                        <div className="p-2.5 bg-white rounded-2xl border border-stone-100 flex items-center justify-between shadow-soft-sm">
                          <span className="text-xs font-medium text-stone-800">Stollar & Xonalar</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E8EFE8] text-stone-700 font-bold">16 ta stol ✓</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-stone-500 text-center">
                        Barcha sozlamalar telefondan ham oson kiritiladi.
                      </p>
                    </div>
                  )}

                  {/* Step 3 Visual */}
                  {active.interactiveType === 'qr' && (
                    <div className="space-y-3 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-white border border-stone-200 flex items-center justify-center mx-auto shadow-soft-sm">
                        <QrCode className="w-9 h-9 text-[#292524]" />
                      </div>

                      <div>
                        <span className="text-xs font-bold text-[#292524] block">4-Stol QR Stendi</span>
                        <span className="text-[11px] text-[#292524] font-semibold mt-0.5 block">
                          🎉 Birinchi buyurtma keldi!
                        </span>
                      </div>

                      <div className="p-2.5 bg-[#E8EFE8] rounded-xl text-[11px] text-stone-800 font-medium">
                        Mijoz menyuni ko‘rib 2x Osh buyurtma berdi.
                      </div>
                    </div>
                  )}

                </div>
              </div>

            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </section>
  )
}
