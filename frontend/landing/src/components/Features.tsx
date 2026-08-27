import { motion } from 'framer-motion'
import {
  QrCode,
  Bot,
  BellRing,
  BarChart3,
  ArrowRight,
  Zap,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function Features() {
  const { t } = useLang()

  return (
    <section id="features" className="py-16 sm:py-32 px-4 sm:px-6 relative z-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="mb-10 sm:mb-20 text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-3 sm:mb-4"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>BENTO OPERATING SYSTEM</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight font-manrope mb-4 sm:mb-6 leading-tight"
          >
            {t('features_title_1')} <br className="hidden sm:inline" />
            <span className="text-[#10b981]">{t('features_title_2') || 'Zamonaviy Restoran Operatsion Tizimi'}</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-sm sm:text-lg text-slate-600 dark:text-zinc-400 font-light leading-relaxed max-w-2xl mx-auto px-2"
          >
            {t('features_subtitle')}
          </motion.p>
        </div>

        {/* Bento Grid layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-auto">
          
          {/* Main Feature Card (2 cols, 2 rows) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-2 lg:row-span-2 group relative overflow-hidden p-6 sm:p-10 border border-slate-200 dark:border-white/10 bg-gradient-to-b from-white to-slate-50/90 dark:from-zinc-900/60 dark:to-black hover:border-emerald-500/40 transition-all duration-500 rounded-2xl flex flex-col justify-between shadow-xl dark:shadow-none"
          >
            <div className="relative z-10">
              <div className="mb-4 sm:mb-6 inline-flex p-2.5 sm:p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#10b981]">
                <QrCode className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h3 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white font-manrope mb-3 sm:mb-4 tracking-tight">
                {t('f1_title')} — Instant Web Menyu
              </h3>
              <p className="text-slate-600 dark:text-zinc-400 text-base sm:text-lg leading-relaxed mb-6">
                {t('f1_text')}
              </p>
              
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10 text-xs font-mono text-slate-700 dark:text-zinc-300">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Real-vaqtda narxlar va taom qoldig'ini sinxronlash</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Mijozlar uchun ko'p tilli interfeys (UZ / RU)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>HD rasm va tarkibiy ma'lumotlar bilan qulay katalog</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-8 flex items-center justify-between opacity-90 group-hover:opacity-100 transition-opacity">
              <span className="text-xs font-mono text-[#10b981] uppercase tracking-wider font-bold">
                EXPLORE FEATURE
              </span>
              <ArrowRight className="w-4 h-4 text-[#10b981] group-hover:translate-x-1 transition-transform" />
            </div>

            {/* Hover radial glow effect */}
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 pointer-events-none"
              style={{ background: 'radial-gradient(circle at top right, #10b981, transparent 70%)' }}
            />
          </motion.div>

          {/* Feature 2: Telegram Bot & Stol Bronlash (2 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 group relative overflow-hidden p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-black hover:border-emerald-500/30 transition-all rounded-2xl flex flex-col justify-between shadow-lg dark:shadow-none"
          >
            <div className="relative z-10">
              <div className="mb-4 inline-flex p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 dark:text-blue-400">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-semibold text-slate-900 dark:text-white font-manrope mb-2">
                {t('f2_title')} (Telegram Bot 2.0)
              </h3>
              <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed">
                {t('f2_text')}
              </p>
            </div>

            <div className="relative z-10 pt-4 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-zinc-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
              <span>TELEGRAM WEBHOOK V2</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>

            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none"
              style={{ background: 'radial-gradient(circle at top right, #3b82f6, transparent 70%)' }}
            />
          </motion.div>

          {/* Feature 3: Oshxona KDS va Ofitsiant Bildirishnomalari (1 col) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="group relative overflow-hidden p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-black hover:border-emerald-500/30 transition-all rounded-2xl flex flex-col justify-between shadow-lg dark:shadow-none"
          >
            <div className="relative z-10">
              <div className="mb-4 inline-flex p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 dark:text-amber-400">
                <BellRing className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white font-manrope mb-2">
                {t('f4_title')} & KDS
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                {t('f4_text')}
              </p>
            </div>
            
            <div className="pt-4 text-[11px] font-mono text-slate-500 dark:text-zinc-500 group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors flex items-center justify-between">
              <span>REAL-TIME AUDIO</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </motion.div>

          {/* Feature 4: Moliyaviy Analitika va Tushumlar (1 col) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="group relative overflow-hidden p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-black hover:border-emerald-500/30 transition-all rounded-2xl flex flex-col justify-between shadow-lg dark:shadow-none"
          >
            <div className="relative z-10">
              <div className="mb-4 inline-flex p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-500 dark:text-purple-400">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white font-manrope mb-2">
                {t('f5_title')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                {t('f5_text')}
              </p>
            </div>

            <div className="pt-4 text-[11px] font-mono text-slate-500 dark:text-zinc-500 group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors flex items-center justify-between">
              <span>PROFIT METRICS</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  )
}
