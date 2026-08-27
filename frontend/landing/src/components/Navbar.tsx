import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ArrowRight } from 'lucide-react'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'

interface Props {
  lang: Lang
  setLang: (l: Lang) => void
}

export default function Navbar({ lang, setLang }: Props) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)

  const links = [
    { href: '#features', label: t('nav_features') },
    { href: '#analytics', label: 'Hisobotlar' },
    { href: '#how', label: t('nav_how') },
    { href: '#restaurants', label: t('nav_restaurants') },
    { href: '#pricing', label: t('nav_pricing') },
    { href: '#faq', label: 'FAQ' },
  ]

  return (
    <header className="fixed top-0 left-0 w-full z-50 pt-4 px-4 sm:px-6 pointer-events-none">
      <nav className="max-w-5xl mx-auto flex items-center justify-between bg-white/85 dark:bg-black/80 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 rounded-full px-5 sm:px-7 py-3 shadow-xl dark:shadow-2xl pointer-events-auto transition-colors duration-300">
        
        {/* Brand Logo */}
        <a href="#" className="flex items-center gap-2.5 shrink-0 group whitespace-nowrap">
          <div className="w-5 h-5 bg-[#10b981] rounded-sm rotate-45 group-hover:rotate-90 transition-transform duration-300 shadow-[0_0_15px_rgba(16,185,129,0.6)] shrink-0" />
          <span className="font-manrope font-extrabold text-lg tracking-wider text-slate-900 dark:text-white uppercase group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
            ZAAD
          </span>
        </a>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-6 lg:gap-8">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs sm:text-sm font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Right Actions: Lang + Kirish */}
        <div className="flex items-center gap-3 shrink-0">
          
          {/* Language Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                lang === 'uz'
                  ? 'bg-[#10b981] text-black font-extrabold shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                lang === 'ru'
                  ? 'bg-[#10b981] text-black font-extrabold shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              RU
            </button>
          </div>

          {/* Admin Login Button */}
          <a
            href="/admin"
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-900 dark:text-white text-xs font-bold transition-all border border-slate-200 dark:border-white/10 whitespace-nowrap shadow-sm"
          >
            <span>Kirish</span>
            <ArrowRight className="w-3 h-3 text-emerald-500" />
          </a>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="md:hidden p-1.5 rounded-full text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition shrink-0"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden max-w-5xl mx-auto mt-2 bg-white/95 dark:bg-black/90 backdrop-blur-2xl border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-2xl pointer-events-auto space-y-2 text-slate-900 dark:text-white"
          >
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                {link.label}
              </a>
            ))}

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
              <a
                href="/admin"
                className="text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-emerald-500"
              >
                Admin Panelga Kirish
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
