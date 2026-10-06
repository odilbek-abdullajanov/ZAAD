import { Link } from 'react-router-dom'
import { Send, Instagram, ArrowUpRight } from 'lucide-react'
import { useLang } from '../lib/i18n'
import { getAdminUrl, getSuperAdminUrl } from '../lib/urls'
import { ZaadBadge } from './ZaadLogo'

interface Props {
  onOpenRegister?: () => void
}

export default function Footer({ onOpenRegister }: Props) {
  const { lang, t } = useLang()
  const adminUrl = getAdminUrl()
  const superAdminUrl = getSuperAdminUrl()

  return (
    <footer className="bg-white border-t border-stone-200/80 pt-20 pb-12 relative overflow-hidden z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-16">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <ZaadBadge size="sm" variant="coral-dark" />
              <span className="font-outfit font-bold text-xl tracking-tight text-[#292524]">
                ZAAD
              </span>
            </div>

            <p className="text-sm font-outfit text-[#78716C] max-w-sm leading-relaxed">
              {t('footer_tagline')}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">
              {t('footer_product')}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#78716C]">
              <li><a href="#features" className="hover:text-[#292524] transition-colors">{t('nav_features')}</a></li>
              <li><a href="#analytics" className="hover:text-[#292524] transition-colors">{t('nav_reports')}</a></li>
              <li><a href="#how" className="hover:text-[#292524] transition-colors">{t('nav_how')}</a></li>
              <li><a href="#testimonials" className="hover:text-[#292524] transition-colors">{t('testimonials_badge')}</a></li>
              <li><a href="#pricing" className="hover:text-[#292524] transition-colors">{t('nav_pricing')}</a></li>
              <li><a href="#faq" className="hover:text-[#292524] transition-colors">{t('faq_badge')}</a></li>
            </ul>
          </div>

          {/* Management Links */}
          <div>
            <h4 className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">
              {t('footer_contact')}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#78716C]">
              <li>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="text-stone-800 font-semibold hover:text-[#FF857F] transition-colors flex items-center gap-1 text-left"
                >
                  <span>+ {t('hero_cta_primary')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </li>
              <li>
                <Link to="/ceo" className="hover:text-[#292524] transition-colors flex items-center gap-1">
                  <span>Odiljon Abdullajonov (CEO)</span>
                </Link>
              </li>
              <li>
                <a href={adminUrl} className="hover:text-[#292524] transition-colors">
                  {t('nav_admin_login')}
                </a>
              </li>
              <li>
                <a href={superAdminUrl} className="hover:text-[#292524] transition-colors">
                  Super Admin
                </a>
              </li>
              <li>
                <a
                  href="https://t.me/adil_ksa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#292524] transition-colors flex items-center gap-1"
                >
                  <Send className="w-3 h-3 text-[#FFB7B2]" />
                  <span>Telegram: @adil_ksa</span>
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Minimal Outlined Watermark */}
        <div className="flex justify-center items-center py-6 opacity-10 pointer-events-none select-none">
          <h1 className="text-[15vw] leading-none font-bold font-outfit tracking-tighter text-stone-300">
            ZAAD
          </h1>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <p>{t('footer_rights')}</p>

          <div className="flex items-center gap-6">
            <a
              href="https://t.me/adil_ksa"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#292524] transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-[#FF857F]" />
              <span>Telegram: @adil_ksa</span>
            </a>
            <a
              href="https://instagram.com/7odilxan"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#292524] transition-colors flex items-center gap-1.5"
            >
              <Instagram className="w-3.5 h-3.5 text-pink-600" />
              <span>Instagram: @7odilxan</span>
            </a>
          </div>
        </div>

      </div>
    </footer>
  )
}
