import { Send, Instagram, Youtube } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Footer({ onOpenRegister }: Props) {
  const { t } = useLang()

  return (
    <footer className="bg-slate-100 dark:bg-black border-t border-slate-200 dark:border-zinc-900 pt-20 pb-10 relative overflow-hidden z-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 mb-20 relative z-10">
        
        {/* Brand info */}
        <div className="md:col-span-2 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 bg-[#10b981] rounded-sm rotate-45 shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
            <span className="text-2xl font-extrabold font-manrope tracking-wider text-slate-900 dark:text-white uppercase">
              ZAAD
            </span>
          </div>
          <p className="text-slate-600 dark:text-zinc-500 max-w-sm leading-relaxed text-sm">
            Restoran, kafe va choyxonalar uchun avtomatlashtirilgan raqamli boshqaruv, Smart QR menyu va Telegram Web App ekotizimi.
          </p>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Tizim normal holatda ishlamoqda</span>
          </div>
        </div>

        {/* Column 1: Platform */}
        <div>
          <h4 className="text-xs font-bold text-[#10b981] uppercase tracking-widest mb-6 font-mono">
            {t('footer_product')}
          </h4>
          <ul className="space-y-4 text-slate-600 dark:text-zinc-400 text-sm">
            <li>
              <a href="#features" className="hover:text-black dark:hover:text-white transition-colors">
                {t('nav_features')}
              </a>
            </li>
            <li>
              <a href="#analytics" className="hover:text-black dark:hover:text-white transition-colors">
                Moliyaviy Analitika
              </a>
            </li>
            <li>
              <a href="#how" className="hover:text-black dark:hover:text-white transition-colors">
                {t('nav_how')}
              </a>
            </li>
            <li>
              <a href="#pricing" className="hover:text-black dark:hover:text-white transition-colors">
                {t('nav_pricing')}
              </a>
            </li>
          </ul>
        </div>

        {/* Column 2: Administration & Onboarding */}
        <div>
          <h4 className="text-xs font-bold text-[#10b981] uppercase tracking-widest mb-6 font-mono">
            Boshqaruv
          </h4>
          <ul className="space-y-4 text-slate-600 dark:text-zinc-400 text-sm">
            <li>
              <button
                type="button"
                onClick={onOpenRegister}
                className="hover:text-emerald-600 dark:hover:text-emerald-400 text-left transition-colors font-semibold text-emerald-600 dark:text-emerald-500"
              >
                + Oshxona Qo'shish
              </button>
            </li>
            <li>
              <a href="/admin" className="hover:text-black dark:hover:text-white transition-colors">
                Restoran Admin
              </a>
            </li>
            <li>
              <a href="/super_admin" className="hover:text-black dark:hover:text-white transition-colors">
                Super Admin
              </a>
            </li>
            <li>
              <a href="https://t.me/zaad_admin" target="_blank" rel="noopener noreferrer" className="hover:text-black dark:hover:text-white transition-colors">
                Telegram Yordam
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-black dark:hover:text-white transition-colors">
                Savol-Javob (FAQ)
              </a>
            </li>
          </ul>
        </div>

      </div>

      {/* Massive Outlined Watermark Title */}
      <div className="flex justify-center items-center py-6 opacity-10 dark:opacity-20 pointer-events-none overflow-hidden">
        <h1 className="text-[14vw] leading-none font-extrabold font-manrope tracking-tighter text-stroke-dark dark:text-stroke select-none whitespace-nowrap text-slate-300 dark:text-transparent uppercase">
          ZAAD
        </h1>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-7xl mx-auto px-6 border-t border-slate-200 dark:border-zinc-900 pt-8 flex flex-col md:flex-row items-center justify-between text-slate-500 dark:text-zinc-500 text-xs gap-4">
        <p>© 2026 ZAAD. Barcha huquqlar himoyalangan.</p>
        
        <div className="flex items-center gap-6">
          <a
            href="https://t.me/zaad_admin"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Telegram</span>
          </a>
          <a href="#" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
            <Instagram className="w-3.5 h-3.5" />
            <span>Instagram</span>
          </a>
          <a href="#" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1.5">
            <Youtube className="w-3.5 h-3.5" />
            <span>YouTube</span>
          </a>
        </div>
      </div>
    </footer>
  )
}
