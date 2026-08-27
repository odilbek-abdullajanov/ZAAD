import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Pricing({ onOpenRegister }: Props) {
  const { t } = useLang()

  return (
    <section id="pricing" className="py-32 px-6 bg-slate-50/70 dark:bg-black relative border-t border-slate-200/80 dark:border-white/5 z-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-20 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SHAFFOF VA MOSLASHUVCHAN</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-semibold text-slate-900 dark:text-white font-manrope mb-4">
            {t('pricing_title_1')}{' '}
            <span className="text-[#10b981]">{t('pricing_title_2')}</span>
          </h2>
          <p className="text-slate-600 dark:text-zinc-400 font-light">
            {t('pricing_subtitle')}
          </p>
        </div>

        {/* 3 Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          
          {/* Starter Plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="p-8 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black hover:border-slate-300 dark:hover:border-zinc-700 transition-all rounded-2xl flex flex-col justify-between shadow-lg dark:shadow-none"
          >
            <div>
              <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white mb-2">Boshlang'ich (Starter)</h3>
              <p className="text-slate-500 dark:text-zinc-500 text-sm mb-8 h-10">
                Kichik kafelar va yakka tartibdagi shohobchalar uchun.
              </p>
              
              <div className="mb-8 flex items-baseline gap-1">
                <span className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white font-manrope">0</span>
                <span className="text-slate-500 dark:text-zinc-500 text-sm">so'm / oy</span>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>10 tagacha stollar uchun QR menyu</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Mobil veb-menyu (ilova talab qilinmaydi)</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Kunlik hisobotlar</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Standart mijozlar yordami</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onOpenRegister}
              className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-center block"
            >
              Bepul Boshlash
            </button>
          </motion.div>

          {/* Pro Plan (Recommended - Emerald Glow) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative p-8 border-2 border-[#10b981] bg-white dark:bg-zinc-950 shadow-[0_10px_35px_rgba(16,185,129,0.15)] rounded-2xl flex flex-col justify-between md:-translate-y-2 z-10"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#10b981] text-black text-[10px] font-extrabold uppercase tracking-widest px-3.5 py-1 rounded-full shadow-md">
              Tavsiya etiladi
            </div>

            <div>
              <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white mb-2">Pro Restoran</h3>
              <p className="text-slate-600 dark:text-zinc-400 text-sm mb-8 h-10">
                To'liq avtomatlashtirishni xohlovchi restoran va choyxonalar.
              </p>

              <div className="mb-8 flex items-baseline gap-1.5">
                <span className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white font-manrope">290,000</span>
                <span className="text-slate-500 dark:text-zinc-500 text-sm">so'm / oy</span>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3 text-sm text-slate-800 dark:text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Cheksiz stollar va xonalar</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-800 dark:text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Telegram Bot 2.0 orqali bron qilish</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-800 dark:text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Oshpaz KDS ekrani va ofitsiant chaqiruvi</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-800 dark:text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Batafsil moliyaviy analitika va grafiklar</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-800 dark:text-zinc-200">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>24/7 ustuvor texnik ko'mak</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onOpenRegister}
              className="w-full py-3.5 px-4 bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all text-center block shadow-[0_0_20px_rgba(16,185,129,0.4)]"
            >
              Pro Ulanish 🚀
            </button>
          </motion.div>

          {/* Network / Enterprise Plan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="p-8 border border-slate-200 dark:border-zinc-800 bg-white dark:bg-black hover:border-slate-300 dark:hover:border-zinc-700 transition-all rounded-2xl flex flex-col justify-between shadow-lg dark:shadow-none"
          >
            <div>
              <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white mb-2">Tarmoq (Enterprise)</h3>
              <p className="text-slate-500 dark:text-zinc-500 text-sm mb-8 h-10">
                Ko'p filialli restoranlar va franshiza tarmoqlari uchun.
              </p>

              <div className="mb-8 flex items-baseline gap-1.5">
                <span className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white font-manrope">890,000</span>
                <span className="text-slate-500 dark:text-zinc-500 text-sm">so'm / oy</span>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Barcha filiallar yagona boshqaruvda</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Maxsus brendlangan Telegram bot</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>API integratsiya (1C, iiko, R-Keeper)</span>
                </li>
                <li className="flex items-center gap-3 text-sm text-slate-700 dark:text-zinc-300">
                  <Check className="w-4 h-4 text-[#10b981] flex-shrink-0" />
                  <span>Shaxsiy hisob menejeri</span>
                </li>
              </ul>
            </div>

            <a
              href="#contact"
              className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold uppercase tracking-wider transition-all text-center block"
            >
              Menejer bilan Bog'lanish
            </a>
          </motion.div>

        </div>
      </div>
    </section>
  )
}
