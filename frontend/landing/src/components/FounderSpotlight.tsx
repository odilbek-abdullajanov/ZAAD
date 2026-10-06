import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sparkles, ArrowRight, Send, Instagram, ShieldCheck, Code2, Zap } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function FounderSpotlight() {
  const { t } = useLang()

  return (
    <section id="founder" className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden z-10">
      <div className="max-w-5xl mx-auto">
        
        {/* Section Heading Badge */}
        <div className="flex flex-col items-center text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE4E1]/80 border border-[#FFB7B2]/70 text-[#292524] text-xs font-semibold uppercase tracking-wider mb-4 shadow-soft-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#292524]" />
            <span>{t('founder_badge')}</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-outfit font-extrabold text-[#292524] tracking-tight max-w-2xl leading-tight">
            {t('founder_title_1')}{' '}
            <span className="relative inline-block text-[#292524]">
              <span className="relative z-10">{t('founder_title_2')}</span>
              <span className="absolute bottom-1.5 left-0 w-full h-3 bg-[#FFB7B2]/40 -rotate-1 rounded-sm -z-0" />
            </span>
          </h2>
        </div>

        {/* Master Showcase Card (Solid Opaque White) */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-[32px] border border-stone-200/90 shadow-soft-lg p-6 sm:p-10 overflow-hidden"
          style={{ backgroundColor: '#FFFFFF' }}
        >
          {/* Ambient Inner Lighting */}
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FFE4E1]/50 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#E8EFE8]/40 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left: Founder Portrait Frame */}
            <div className="lg:col-span-5 flex flex-col items-center sm:items-start">
              <div className="relative group">
                {/* Glowing Aura */}
                <div className="absolute -inset-2 bg-gradient-to-tr from-[#FFB7B2]/40 via-[#FFE4E1]/60 to-[#E8EFE8]/50 rounded-[28px] blur-md opacity-75 group-hover:opacity-100 transition-opacity" />
                
                <div className="relative w-64 sm:w-72 aspect-[4/5] rounded-[24px] overflow-hidden border-2 border-white shadow-soft-lg bg-stone-100">
                  <img
                    src="/images/odiljon.jpg"
                    alt="Odiljon Abdullajonov — ZAAD Founder & CEO"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  
                  {/* Subtle Gradient Shade at bottom */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#292524]/80 via-transparent to-transparent opacity-80" />
                  
                  {/* Floating Pill on image */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{t('founder_age_badge')}</span>
                    </div>
                    <div className="font-outfit font-bold text-lg leading-snug">
                      Odiljon Abdullajonov
                    </div>
                    <div className="text-xs text-stone-300 font-medium">
                      {t('founder_role')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verified badge note */}
              <div className="mt-4 flex items-center gap-2 text-xs text-[#78716C]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>ZAAD.UZ arxitekturasi va AI tizimlari muallifi</span>
              </div>
            </div>

            {/* Right: Vision Story & Action */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E8EFE8] text-stone-700 text-xs font-semibold">
                  <Zap className="w-3 h-3 text-emerald-600" />
                  Yaxlit Restoran Ekotizimi
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFE4E1] text-[#292524] text-xs font-semibold">
                  <Code2 className="w-3 h-3 text-[#FF857F]" />
                  AI Architect & Builder
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-xs font-medium">
                  Next-Gen Automation
                </span>
              </div>

              <blockquote className="text-lg sm:text-xl font-outfit text-[#292524] font-medium leading-relaxed">
                "{t('founder_desc')}"
              </blockquote>

              {/* Hand-drawn style note */}
              <div className="pt-1">
                <p className="font-reenie text-2xl text-stone-800 -rotate-1 select-none">
                  ~ Restoraningiz xatosiz, osoyishta va 2 barobar tezroq ishlaydi!
                </p>
              </div>

              {/* Actions & Social Channels */}
              <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  to="/ceo"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#292524] text-white hover:bg-[#3d3835] text-sm font-outfit font-semibold transition-all shadow-soft hover:shadow-soft-lg group active:scale-95"
                >
                  <span>{t('founder_cta')}</span>
                  <ArrowRight className="w-4 h-4 text-[#FFB7B2] group-hover:translate-x-1 transition-transform" />
                </Link>

                <div className="flex items-center justify-center gap-2.5">
                  <a
                    href="https://t.me/adil_ksa"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-stone-50 hover:bg-white border border-stone-200 text-xs font-semibold text-[#292524] hover:text-[#292524] hover:border-[#FFB7B2] transition-all shadow-soft-sm hover:shadow-soft"
                    title="Telegram @adil_ksa"
                  >
                    <Send className="w-3.5 h-3.5 text-[#292524]" />
                    <span>@adil_ksa</span>
                  </a>

                  <a
                    href="https://instagram.com/7odilxan"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-stone-50 hover:bg-white border border-stone-200 text-xs font-semibold text-[#292524] hover:text-[#292524] hover:border-[#FFB7B2] transition-all shadow-soft-sm hover:shadow-soft"
                    title="Instagram @7odilxan"
                  >
                    <Instagram className="w-3.5 h-3.5 text-pink-600" />
                    <span>@7odilxan</span>
                  </a>
                </div>
              </div>

            </div>

          </div>
        </motion.div>

      </div>
    </section>
  )
}
