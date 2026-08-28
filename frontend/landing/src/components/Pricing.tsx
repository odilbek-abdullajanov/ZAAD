import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: (planId: string) => void
}

export default function Pricing({ onOpenRegister }: Props) {
  const { t } = useLang()

  return (
    <section id="pricing" className="py-28 px-4 sm:px-6 bg-black relative border-t border-white/5 z-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SHAFFOF VA MOSLASHUVCHAN</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white font-manrope mb-4">
            {t('pricing_title_1')}{' '}
            <span className="text-[#10b981]">{t('pricing_title_2')}</span>
          </h2>
          <p className="text-zinc-400 font-light text-sm sm:text-base">
            {t('pricing_subtitle')}
          </p>
        </div>

        {/* 3 Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch max-w-6xl mx-auto">
          
          {/* 1. Starter Plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="p-7 sm:p-8 border border-zinc-800/90 bg-[#080808] hover:border-zinc-700 transition-all rounded-3xl flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-bold font-manrope text-white mb-2">Boshlang'ich (Starter)</h3>
              <p className="text-zinc-400 text-xs sm:text-sm mb-8 h-10 leading-relaxed">
                Kichik kafelar va yakka tartibdagi shohobchalar uchun.
              </p>
              
              <div className="mb-8 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white font-manrope tracking-tight">0</span>
                <span className="text-zinc-400 text-sm font-medium">so'm / oy</span>
              </div>

              <ul className="space-y-3.5 mb-8">
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>10 tagacha stollar uchun QR menyu</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Mobil veb-menyu (ilova talab qilinmaydi)</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Kunlik hisobotlar</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Standart mijozlar yordami</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onOpenRegister?.('starter')}
              className="w-full py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700/60 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all text-center block shadow-sm"
            >
              BEPUL BOSHLASH
            </button>
          </motion.div>

          {/* 2. Pro Plan (Recommended - Emerald Glow) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative p-7 sm:p-8 border-2 border-[#10b981] bg-[#090909] shadow-[0_0_40px_rgba(16,185,129,0.12)] rounded-3xl flex flex-col justify-between md:-translate-y-2 z-10"
          >
            {/* Top pill badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#10b981] text-black text-[10px] font-black uppercase tracking-widest px-4 py-1 rounded-full shadow-lg">
              TAVSIYA ETILADI
            </div>

            <div>
              <h3 className="text-xl font-bold font-manrope text-white mb-2">Pro Restoran</h3>
              <p className="text-zinc-400 text-xs sm:text-sm mb-8 h-10 leading-relaxed">
                To'liq avtomatlashtirishni xohlovchi restoran va choyxonalar.
              </p>

              <div className="mb-8 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white font-manrope tracking-tight">290,000</span>
                <span className="text-zinc-400 text-sm font-medium">so'm / oy</span>
              </div>

              <ul className="space-y-3.5 mb-8">
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Cheksiz stollar va xonalar</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Telegram Bot 2.0 orqali bron qilish</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Oshpaz KDS ekrani va ofitsiant chaqiruvi</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Batafsil moliyaviy analitika va grafiklar</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>24/7 ustuvor texnik ko'mak</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onOpenRegister?.('pro')}
              className="w-full py-3.5 px-4 bg-[#10b981] hover:bg-emerald-400 text-black font-black rounded-2xl text-xs uppercase tracking-wider transition-all text-center block shadow-[0_0_25px_rgba(16,185,129,0.35)]"
            >
              PRO ULANISH 🚀
            </button>
          </motion.div>

          {/* 3. Network / Enterprise Plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="p-7 sm:p-8 border border-zinc-800/90 bg-[#080808] hover:border-zinc-700 transition-all rounded-3xl flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-bold font-manrope text-white mb-2">Tarmoq (Enterprise)</h3>
              <p className="text-zinc-400 text-xs sm:text-sm mb-8 h-10 leading-relaxed">
                Ko'p filialli restoranlar va franshiza tarmoqlari uchun.
              </p>

              <div className="mb-8 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white font-manrope tracking-tight">890,000</span>
                <span className="text-zinc-400 text-sm font-medium">so'm / oy</span>
              </div>

              <ul className="space-y-3.5 mb-8">
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Barcha filiallar yagona boshqaruvda</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Maxsus brendlangan Telegram bot</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>API integratsiya (1C, iiko, R-Keeper)</span>
                </li>
                <li className="flex items-center gap-3 text-xs sm:text-sm text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Shaxsiy hisob menejeri</span>
                </li>
              </ul>
            </div>

            <a
              href="#contact"
              className="w-full py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700/60 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all text-center block shadow-sm"
            >
              MENEJER BILAN BOG'LANISH
            </a>
          </motion.div>

        </div>
      </div>
    </section>
  )
}
