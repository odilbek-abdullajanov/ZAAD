import { motion } from 'framer-motion'
import { ArrowRight, QrCode, Bot, Sparkles, ShieldCheck } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Hero({ onOpenRegister }: Props) {
  const { t } = useLang()

  return (
    <section className="relative min-h-[92vh] flex flex-col items-center justify-center pt-36 pb-20 px-4 sm:px-6 overflow-hidden">
      
      {/* Two Large Blurred Background Blobs (#FFE4E1 and #E6E6FA at 60% opacity) */}
      <div
        className="absolute top-12 left-1/2 -translate-x-[65%] w-[420px] sm:w-[620px] h-[420px] sm:h-[620px] rounded-full bg-[#FFE4E1] opacity-60 blur-[110px] pointer-events-none animate-float-slow"
        aria-hidden="true"
      />
      <div
        className="absolute top-28 left-1/2 translate-x-[5%] w-[380px] sm:w-[580px] h-[380px] sm:h-[580px] rounded-full bg-[#E6E6FA] opacity-60 blur-[120px] pointer-events-none animate-float-delayed"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center">
        
        {/* Soft Announcement Pill */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border border-stone-200/80 shadow-soft-sm text-xs font-medium text-[#78716C] mb-8 hover:border-[#FFB7B2] transition-colors"
        >
          <span className="w-2 h-2 rounded-full bg-[#FFB7B2] animate-pulse" />
          <span>ZAAD Smart QR & Telegram WebApp 2.0</span>
          <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
        </motion.div>

        {/* 72px Outfit Headline with Reenie Beanie Cursive Accent */}
        <motion.h1
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="font-outfit text-4xl sm:text-6xl md:text-[72px] lg:text-[80px] font-medium text-[#292524] tracking-tight leading-[1.08] mb-6 max-w-3xl"
        >
          Restoran boshqaruvi endi{' '}
          <span className="font-reenie text-6xl sm:text-8xl md:text-[92px] text-[#292524] font-normal inline-block relative -rotate-2 -my-2">
            xotirjam
          </span>{' '}
          va qulay.
        </motion.h1>

        {/* Sub-headline (max-width 500px) */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-[#78716C] text-base sm:text-lg md:text-[19px] leading-relaxed max-w-[500px] mx-auto mb-10 font-normal"
        >
          Smart QR menyu, Telegram bot orqali xona va stol bronlash hamda oshxona boshqaruvi — barchasi bitta osoyishta raqamli dasturxonda.
        </motion.p>

        {/* Dual CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto"
        >
          {/* Primary Pill in Coral #FFB7B2 with Soft Shadow */}
          <button
            type="button"
            onClick={onOpenRegister}
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] font-outfit font-semibold text-[15px] shadow-soft hover:shadow-soft-lg active:scale-95 transition-all flex items-center justify-center gap-2 group"
          >
            <span>Bepul boshlash</span>
            <ArrowRight className="w-4 h-4 text-[#292524] group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Secondary Pill in White with 1px stone-200 border */}
          <a
            href="#analytics"
            className="w-full sm:w-auto px-7 py-4 rounded-full bg-white hover:bg-stone-50 border border-stone-200 text-[#292524] font-outfit font-medium text-[15px] shadow-soft-sm hover:shadow-soft active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <span>Hisobotlarni ko‘rish</span>
          </a>
        </motion.div>

        {/* Trust Badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.45 }}
          className="mt-14 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-[#78716C] font-medium"
        >
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 border border-stone-200/70 shadow-soft-sm">
            <QrCode className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>Ilova o‘rnatish shart emas</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 border border-stone-200/70 shadow-soft-sm">
            <Bot className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>Telegram Bot integratsiyasi</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 border border-stone-200/70 shadow-soft-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>15 daqiqada sozlash</span>
          </div>
        </motion.div>

      </div>
    </section>
  )
}
