import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ArrowUpRight } from 'lucide-react'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'
import { getAdminUrl } from '../lib/urls'

interface Props {
  lang: Lang
  setLang: (l: Lang) => void
  onOpenRegister?: () => void
}

export default function Navbar({ lang, setLang, onOpenRegister }: Props) {
  const { t } = useLang()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navLinks = [
    { href: '#features', label: t('nav_features') || 'Imkoniyatlar' },
    { href: '#analytics', label: 'Hisobotlar' },
    { href: '#how', label: t('nav_how') || 'Qanday ishlaydi' },
    { href: '#testimonials', label: 'Sharhlar' },
    { href: '#pricing', label: t('nav_pricing') || 'Tariflar' },
    { href: '#faq', label: 'FAQ' },
  ]

  const adminUrl = getAdminUrl()

  return (
    <header className="fixed top-4 left-0 right-0 z-40 flex justify-center pointer-events-none px-4">
      <nav className="w-full max-w-4xl bg-white/70 backdrop-blur-[20px] border border-stone-200/80 rounded-full px-4 sm:px-6 py-2.5 shadow-soft flex items-center justify-between pointer-events-auto transition-all">
        
        {/* Brand Logo with Coral Circular Badge */}
        <a href="#" className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 rounded-full bg-[#FFB7B2] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <span className="w-2 h-2 rounded-full bg-white block" />
          </div>
          <span className="font-outfit font-bold text-lg tracking-tight text-[#292524]">
            ZAAD
          </span>
        </a>

        {/* Desktop Links (14px Outfit Medium) */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[14px] font-outfit font-medium text-[#78716C] hover:text-[#292524] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Right Action: Language Switcher + Dark Stone Pill CTA */}
        <div className="flex items-center gap-2.5">
          {/* Subtle Language Pill */}
          <div className="flex items-center bg-stone-100/90 rounded-full p-0.5 border border-stone-200/60">
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`text-xs font-medium px-2.5 py-1 rounded-full transition-all ${
                lang === 'uz'
                  ? 'bg-white text-[#292524] shadow-soft-sm font-semibold'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`text-xs font-medium px-2.5 py-1 rounded-full transition-all ${
                lang === 'ru'
                  ? 'bg-white text-[#292524] shadow-soft-sm font-semibold'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              RU
            </button>
          </div>

          {/* Dark Stone Pill CTA Button */}
          <a
            href={adminUrl}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-[13px] font-outfit font-medium transition-all shadow-soft-sm hover:shadow-soft active:scale-95"
          >
            <span>Kirish</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-stone-300" />
          </a>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-full text-[#292524] hover:bg-stone-100 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            className="absolute top-16 left-4 right-4 bg-white/95 backdrop-blur-[24px] border border-stone-200 rounded-3xl p-5 shadow-soft-lg pointer-events-auto space-y-3 md:hidden z-50"
          >
            <div className="flex flex-col space-y-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-[15px] font-outfit font-medium text-[#292524] hover:bg-stone-50 rounded-2xl transition"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenRegister?.()
                }}
                className="w-full py-3 rounded-full bg-[#FFB7B2] text-[#292524] text-sm font-semibold text-center shadow-soft"
              >
                Bepul sinab ko‘rish
              </button>
              <a
                href={adminUrl}
                className="w-full py-2.5 rounded-full bg-[#292524] text-white text-sm font-medium text-center"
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
