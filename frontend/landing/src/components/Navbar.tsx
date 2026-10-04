import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ArrowUpRight, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'
import { getAdminUrl } from '../lib/urls'
import { ZaadBadge } from './ZaadLogo'

interface Props {
  lang: Lang
  setLang: (l: Lang) => void
  onOpenRegister?: () => void
}

export default function Navbar({ lang, setLang, onOpenRegister }: Props) {
  const { t } = useLang()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navLinks = [
    { href: '#features', label: t('nav_features'), isRoute: false },
    { href: '#analytics', label: t('nav_reports'), isRoute: false },
    { href: '#how', label: t('nav_how'), isRoute: false },
    { href: '#testimonials', label: t('nav_testimonials'), isRoute: false },
    { href: '#pricing', label: t('nav_pricing'), isRoute: false },
    { href: '#faq', label: t('nav_faq'), isRoute: false },
  ]

  const adminUrl = getAdminUrl()

  return (
    <header className="fixed top-4 left-0 right-0 z-40 flex justify-center pointer-events-none px-3 sm:px-6">
      <nav className="w-full max-w-5xl bg-white/85 backdrop-blur-[24px] border border-stone-200/90 rounded-full px-4 sm:px-6 py-2.5 shadow-soft flex items-center justify-between pointer-events-auto transition-all">
        
        {/* Brand Logo with Coral Badge & Spacing */}
        <a href="#" className="flex items-center gap-2.5 group mr-4 sm:mr-8 shrink-0">
          <ZaadBadge size="sm" variant="coral-dark" className="group-hover:scale-105 transition-transform" />
          <span className="font-outfit font-extrabold text-xl tracking-tight text-[#292524]">
            ZAAD
          </span>
        </a>

        {/* Desktop Links with No Wrapping and Perfect Spacing */}
        <div className="hidden lg:flex items-center gap-6 xl:gap-7">
          {navLinks.map((link) =>
            link.isRoute ? (
              <Link
                key={link.href}
                to={link.href}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE4E1]/80 hover:bg-[#FFE4E1] border border-[#FFB7B2]/70 text-[13px] font-outfit font-semibold text-[#292524] transition-all shadow-soft-sm hover:scale-105"
              >
                <Sparkles className="w-3 h-3 text-[#292524]" />
                <span>{link.label}</span>
              </Link>
            ) : (
              <a
                key={link.href}
                href={link.href}
                className="text-[13.5px] font-outfit font-medium text-[#78716C] hover:text-[#292524] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            )
          )}
        </div>

        {/* Right Actions: Segmented Language Switcher + Dark Stone Pill CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Segmented Language Switcher (UZ | RU | EN) with Instant Switching */}
          <div className="flex items-center bg-stone-100/90 rounded-full p-1 border border-stone-200/70 shadow-soft-sm">
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={`text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full transition-all duration-200 ${
                lang === 'uz'
                  ? 'bg-white text-[#292524] shadow-soft-sm scale-[1.03]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={`text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full transition-all duration-200 ${
                lang === 'ru'
                  ? 'bg-white text-[#292524] shadow-soft-sm scale-[1.03]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full transition-all duration-200 ${
                lang === 'en'
                  ? 'bg-white text-[#292524] shadow-soft-sm scale-[1.03]'
                  : 'text-[#78716C] hover:text-[#292524]'
              }`}
            >
              EN
            </button>
          </div>

          {/* Dark Stone CTA Button (Non-breaking, crisp) */}
          <a
            href={adminUrl}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-[13px] font-outfit font-medium transition-all shadow-soft hover:shadow-soft-md active:scale-95 whitespace-nowrap shrink-0"
          >
            <span>{t('nav_admin_login')}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-stone-300" />
          </a>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-full text-[#292524] hover:bg-stone-100 transition"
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
            className="absolute top-16 left-3 right-3 bg-white/95 backdrop-blur-[24px] border border-stone-200 rounded-3xl p-5 shadow-soft-lg pointer-events-auto space-y-4 lg:hidden z-50"
          >
            <div className="flex flex-col space-y-1.5">
              {navLinks.map((link) =>
                link.isRoute ? (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 text-[15px] font-outfit font-semibold text-[#292524] bg-[#FFE4E1]/50 hover:bg-[#FFE4E1] rounded-2xl transition border border-[#FFB7B2]/50"
                  >
                    <span>{link.label}</span>
                    <Sparkles className="w-4 h-4 text-[#292524]" />
                  </Link>
                ) : (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 text-[15px] font-outfit font-medium text-[#292524] hover:bg-stone-50 rounded-2xl transition"
                  >
                    {link.label}
                  </a>
                )
              )}
            </div>

            <div className="pt-3 border-t border-stone-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenRegister?.()
                }}
                className="w-full py-3.5 rounded-full bg-[#FFB7B2] text-[#292524] text-sm font-bold text-center shadow-soft active:scale-98 transition"
              >
                {t('nav_start')}
              </button>
              <a
                href={adminUrl}
                className="w-full py-3 rounded-full bg-[#292524] text-white text-sm font-medium text-center hover:bg-[#3d3835] transition"
              >
                {t('nav_admin_login')}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
