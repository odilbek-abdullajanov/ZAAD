import { ChevronLeft, ShoppingCart } from 'lucide-react'
import type { Lang } from '../lib/types'
import type { LayoutConfig } from '../lib/theme'
import LanguageToggle from './LanguageToggle'

interface Props {
  title: string
  subtitle?: string
  logoUrl?: string | null
  lang: Lang
  onLangChange: (l: Lang) => void
  onBack?: () => void
  layout?: LayoutConfig
  cartCount?: number
  onCartClick?: () => void
}

const CART_BADGE =
  'absolute -top-1.5 -right-1.5 bg-brand-500 text-white text-[10px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center cart-badge-pop shadow-md shadow-brand-500/20'

export default function Header({
  title,
  subtitle,
  logoUrl,
  lang,
  onLangChange,
  onBack,
  layout,
  cartCount = 0,
  onCartClick,
}: Props) {
  const hs = layout?.headerStyle || 'classic'

  const variantClass = (() => {
    switch (hs) {
      case 'glass': return 'sticky top-0 z-20 px-3 pt-2.5 pb-1'
      case 'compact': return 'sticky top-0 z-20 py-2'
      case 'minimal': return 'sticky top-0 z-20 bg-transparent border-none'
      case 'branded': return 'sticky top-0 z-20 header-branded shadow-sm'
      default: return 'sticky top-0 z-20 header-classic'
    }
  })()

  // Apply surface-card background for non-glass/minimal variants
  const bgStyle: React.CSSProperties = hs === 'glass' || hs === 'minimal'
    ? {}
    : { background: `color-mix(in srgb, var(--surface-card, #fff) 92%, transparent)`, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }

  const renderLogo = () => {
    if (onBack) {
      return (
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 rounded-full transition"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>
      )
    }
    if (hs === 'minimal') return null
    if (logoUrl) {
      return <img src={logoUrl} alt="" className="w-9 h-9 rounded-xl object-cover flex-shrink-0" style={{ border: `1px solid var(--border-color)` }} />
    }
    return (
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-xs uppercase tracking-widest shadow-sm"
        style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
      >
        {title.substring(0, 2)}
      </div>
    )
  }

  return (
    <header className={variantClass} style={bgStyle}>
      <div className={`mx-auto max-w-2xl flex items-center gap-3 ${hs === 'glass' ? 'liquid-glass-pill px-4 py-2' : 'px-4 py-3'}`}>
        {renderLogo()}
        {hs !== 'minimal' && (
          <div className="flex-1 min-w-0">
            {hs === 'branded' ? (
              <h1 className="font-extrabold text-base text-center tracking-tight" style={{ color: 'var(--text-primary)' }}>{title}</h1>
            ) : (
              <>
                <h1 className="font-extrabold text-[15px] leading-tight truncate tracking-tight" style={{ color: 'var(--text-primary)' }}>{title}</h1>
                {subtitle && <p className="text-[10px] font-bold tracking-wide mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
              </>
            )}
          </div>
        )}
        {hs === 'minimal' && <div className="flex-1" />}
        <div className="flex items-center gap-1.5">
          {cartCount > 0 && onCartClick && (
            <button
              type="button"
              onClick={onCartClick}
              className="relative p-2 rounded-full transition hover:bg-white/40 active:scale-95"
              style={{ color: 'var(--text-primary)' }}
            >
              <ShoppingCart className="w-5 h-5 stroke-[2]" />
              <span
                className="absolute -top-1.5 -right-1.5 text-[10px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center cart-badge-pop shadow-md"
                style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
              >
                {cartCount}
              </span>
            </button>
          )}
          <LanguageToggle lang={lang} onChange={onLangChange} />
        </div>
      </div>
    </header>
  )
}
