import { motion } from 'framer-motion'
import { ArrowRight, Bot, QrCode, CreditCard, UtensilsCrossed, ShieldCheck, PlusCircle, BarChart3, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Hero({ onOpenRegister }: Props) {
  const { t } = useLang()

  return (
    <section className="min-h-screen flex flex-col items-center justify-center pt-32 pb-20 px-6 relative z-10">
      <div className="text-center max-w-5xl mx-auto">
        
        {/* Top Status Pill */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-100/90 dark:bg-white/5 border border-slate-200 dark:border-white/10 backdrop-blur-md mb-8 hover:border-emerald-500/40 transition-colors shadow-sm"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 dark:bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]" />
          </span>
          <span className="text-xs font-medium text-slate-800 dark:text-emerald-100/90 tracking-wide font-manrope">
            {t('hero_top_announcement')}
          </span>
          <ArrowRight className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        </motion.div>

        {/* Hero Main Heading with Red Noir style adapted to Emerald & Multi-theme */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-3xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight sm:tracking-tighter font-manrope leading-[1.12] mb-6 sm:mb-8 text-slate-900 dark:text-white"
        >
          <span className="block text-slate-950 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/40">
            {t('hero_title_1')}
          </span>
          <span className="block text-slate-950 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/40">
            Aqlli{' '}
            <span className="text-[#10b981] inline-block relative font-bold">
              {t('hero_title_2')}
              <svg
                className="absolute w-full h-2.5 sm:h-3 -bottom-1.5 sm:-bottom-2 left-0 text-[#10b981] opacity-70"
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
              >
                <path d="M0 5 Q 50 10 100 5" stroke="currentColor" strokeWidth="2.5" fill="none" />
              </svg>
            </span>
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-sm sm:text-lg md:text-xl text-slate-600 dark:text-zinc-400 max-w-2xl mx-auto mb-8 sm:mb-12 leading-relaxed font-normal px-2"
        >
          {t('hero_subtitle')}
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-5 max-w-sm sm:max-w-none mx-auto w-full px-2"
        >
          {/* Iconic Shiny CTA Button with Emerald Conic Glow */}
          <button
            type="button"
            onClick={onOpenRegister}
            className="shiny-cta group inline-flex justify-center shadow-xl w-full sm:w-auto"
          >
            <span className="relative z-10 flex items-center justify-center gap-2 text-white font-semibold text-sm sm:text-base py-1 sm:py-0">
              <PlusCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[#10b981]" />
              <span>Yangi Oshxona Qo'shish</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-emerald-400" />
            </span>
          </button>

          {/* Secondary Button to Financial Analytics */}
          <a
            href="#analytics"
            className="group px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-white dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-300 font-medium hover:text-black dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all flex items-center justify-center gap-2.5 backdrop-blur-md shadow-sm dark:shadow-none text-xs sm:text-sm w-full sm:w-auto"
          >
            <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Moliyaviy Hisobotlar</span>
          </a>
        </motion.div>

        {/* Trust Badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.45 }}
          className="mt-8 sm:mt-14 flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[11px] sm:text-xs text-slate-600 dark:text-zinc-400 font-medium px-2"
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>100% Bepul Sinov</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/5">
            <QrCode className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Ilovasiz Ishlaydi</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/60 dark:bg-white/5 border border-slate-200/60 dark:border-white/5">
            <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Telegram Bot 2.0</span>
          </div>
        </motion.div>
      </div>

      {/* Integration Logos Strip */}
      <div className="w-full mt-24 border-y border-slate-200/80 dark:border-white/5 bg-white/60 dark:bg-white/[0.02] backdrop-blur-sm py-8 transition-colors">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center gap-6 md:gap-12">
          <p className="text-xs font-bold tracking-widest text-slate-500 dark:text-zinc-500 uppercase shrink-0">
            Integratsiya qilingan:
          </p>
          <div className="flex flex-wrap justify-center gap-6 sm:gap-10 md:gap-14 items-center w-full text-slate-700 dark:text-zinc-300 text-sm">
            <div className="flex items-center gap-2 font-manrope font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Telegram Bot 2.0
            </div>
            <div className="flex items-center gap-2 font-manrope font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Payme & Click
            </div>
            <div className="flex items-center gap-2 font-manrope font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> QR Instant Web
            </div>
            <div className="flex items-center gap-2 font-manrope font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <UtensilsCrossed className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> KDS Oshxona
            </div>
            <div className="flex items-center gap-2 font-manrope font-semibold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Uzum Pay
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
