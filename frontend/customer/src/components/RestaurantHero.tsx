import { Clock, MapPin, Phone, Utensils } from 'lucide-react'
import type { GalleryImage, Lang, RestaurantInfo, RestaurantTheme } from '../lib/types'
import type { LayoutConfig } from '../lib/theme'

interface Props {
  info: RestaurantInfo
  gallery: GalleryImage[]
  lang: Lang
  placeLabel: string
  theme?: RestaurantTheme
  layout: LayoutConfig
}

function isOpen(open: string, close: string): boolean {
  try {
    const now = new Date()
    const cur = now.getHours() * 60 + now.getMinutes()
    const [oh, om] = open.split(':').map(Number)
    const [ch, cm] = close.split(':').map(Number)
    const o = oh * 60 + om
    const c = ch * 60 + cm
    if (c > o) return cur >= o && cur < c
    return cur >= o || cur < c
  } catch { return true }
}

function pickText(uz: string | null | undefined, ru: string | null | undefined, lang: Lang): string | null {
  const val = lang === 'uz' ? uz ?? ru : ru ?? uz
  return val && val.trim() ? val : null
}

export default function RestaurantHero({
  info, gallery, lang, placeLabel, theme, layout,
}: Props) {
  const open = isOpen(info.working_hours_open, info.working_hours_close)
  const heroImages = gallery.slice(0, 6)
  const style = layout.heroStyle

  const themeTitle = pickText(theme?.hero_title_uz, theme?.hero_title_ru, lang)
  const themeSubtitle = pickText(theme?.hero_subtitle_uz, theme?.hero_subtitle_ru, lang)
  const heroImageUrl = theme?.hero_image_url ?? null
  const title = themeTitle ?? info.name
  const subtitle = themeSubtitle ?? info.description

  const statusBadge = (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${
      open
        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
        : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${open ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
      {open ? (lang === 'uz' ? 'Ochiq' : 'Открыто') : (lang === 'uz' ? 'Yopiq' : 'Закрыто')}
    </span>
  )

  const infoRow = (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
      <div className="flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 flex-shrink-0 text-brand-500" />
        <span>{info.working_hours_open}–{info.working_hours_close}</span>
      </div>
      {info.phone && (
        <a href={`tel:${info.phone}`} className="flex items-center gap-1.5 hover:underline transition text-brand-500">
          <Phone className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">{info.phone}</span>
        </a>
      )}
      {info.address && (
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-brand-500" />
          <span className="truncate">{info.address}</span>
        </div>
      )}
    </div>
  )

  const renderImage = () => {
    if (heroImageUrl) {
      return <img src={heroImageUrl} alt={title} className="w-full h-full object-cover" />
    }
    if (heroImages.length > 0) {
      return (
        <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory scrollbar-none h-full">
          {heroImages.map((img) => (
            <div key={img.id} className="snap-start flex-shrink-0 w-full h-full min-h-[200px]">
              <img src={img.url} alt={img.caption ?? ''} loading="lazy" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )
    }
    if (info.logo_url) {
      return (
        <div className="w-full h-full min-h-[200px] flex items-center justify-center" style={{ background: 'var(--surface-muted)' }}>
          <img src={info.logo_url} alt={title} className="max-h-24 object-contain" />
        </div>
      )
    }
    return (
      <div className="w-full h-full min-h-[200px] flex items-center justify-center" style={{ background: `linear-gradient(135deg, var(--brand-color, #e94840), var(--accent-color, #f59e0b))` }}>
        <Utensils className="w-12 h-12 text-white/40" />
      </div>
    )
  }

  // Minimal: just name + status badge
  if (style === 'minimal') {
    return (
      <section className="mx-auto max-w-2xl px-4 mt-4">
        <div className="text-center surface-card rounded-2xl p-5 shadow-sm">
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h1>
          {subtitle && <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
          <div className="flex items-center justify-center gap-2 mt-3.5">
            {statusBadge}
            <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
              <MapPin className="w-3.5 h-3.5 text-brand-500" /> {placeLabel}
            </span>
          </div>
        </div>
      </section>
    )
  }

  // Compact: horizontal card with small image
  if (style === 'compact') {
    return (
      <section className="mx-auto max-w-2xl px-4 mt-4">
        <div className="flex gap-4 surface-card rounded-2xl p-4 shadow-sm">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0" style={{ background: 'var(--surface-muted)' }}>
            {heroImageUrl ? (
              <img src={heroImageUrl} alt="" className="w-full h-full object-cover" />
            ) : info.logo_url ? (
              <img src={info.logo_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-brand-500">
                <Utensils className="w-8 h-8 text-white/50" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-base sm:text-lg truncate" style={{ color: 'var(--text-primary)' }}>{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm line-clamp-1 mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
            <div className="flex items-center gap-2 mt-2">
              {statusBadge}
              <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                <MapPin className="w-3.5 h-3.5 text-brand-500" /> {placeLabel}
              </span>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // Split: image left, info right (desktop)
  if (style === 'split') {
    return (
      <section className="mx-auto max-w-2xl px-4 mt-4">
        <div className="flex flex-col sm:flex-row surface-card rounded-2xl overflow-hidden shadow-sm">
          <div className="sm:w-1/2 h-48 sm:h-auto" style={{ background: 'var(--surface-muted)' }}>
            {renderImage()}
          </div>
          <div className="p-4 sm:w-1/2 flex flex-col justify-center">
            <h1 className="text-lg sm:text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
            <div className="flex items-center gap-2 mt-3">
              {statusBadge}
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>{placeLabel}</span>
            </div>
            {infoRow}
          </div>
        </div>
      </section>
    )
  }

  // Overlay: text over full image
  if (style === 'overlay') {
    return (
      <section className="hero-overlay mx-auto max-w-2xl px-4 mt-4">
        <div className="relative h-56 sm:h-72 rounded-2xl overflow-hidden" style={{ background: 'var(--surface-muted)' }}>
          {heroImageUrl ? (
            <img src={heroImageUrl} alt={title} className="w-full h-full object-cover" />
          ) : heroImages.length > 0 ? (
            <img src={heroImages[0].url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, var(--brand-color, #e94840), var(--accent-color, #f59e0b))` }}>
              <Utensils className="w-14 h-14 text-white/40" />
            </div>
          )}
          <div className="hero-content p-4" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.75))' }}>
            <h1 className="text-white text-lg sm:text-xl font-bold">{title}</h1>
            {subtitle && <p className="text-white/80 text-xs sm:text-sm mt-1">{subtitle}</p>}
            <div className="flex items-center gap-2.5 mt-2.5">
              {statusBadge}
              <span className="text-xs text-white/70 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-500" /> {placeLabel}
              </span>
            </div>
          </div>
        </div>
      </section>
    )
  }

  // Full (default): large hero with gallery
  return (
    <section className="mx-auto max-w-2xl px-4 mt-4">
      <div className="surface-card rounded-2xl overflow-hidden shadow-sm">
        {heroImageUrl ? (
          <div className="w-full aspect-[16/9]" style={{ background: 'var(--surface-muted)' }}>
            <img src={heroImageUrl} alt={title} className="w-full h-full object-cover" />
          </div>
        ) : heroImages.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory scrollbar-none">
            {heroImages.map((img) => (
              <div key={img.id} className="snap-start flex-shrink-0 w-full aspect-[16/9]" style={{ background: 'var(--surface-muted)' }}>
                <img src={img.url} alt={img.caption ?? ''} loading="lazy" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        ) : info.logo_url ? (
          <div className="w-full aspect-[16/9] flex items-center justify-center" style={{ background: 'var(--surface-muted)' }}>
            <img src={info.logo_url} alt={title} className="max-h-32 object-contain" />
          </div>
        ) : (
          <div className="w-full aspect-[16/9] flex items-center justify-center" style={{ background: 'linear-gradient(135deg, var(--brand-color, #e94840), var(--accent-color, #f59e0b))' }}>
            <Utensils className="w-14 h-14 text-white/40" />
          </div>
        )}

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>{title}</h1>
              {subtitle && <p className="text-xs sm:text-sm mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
            </div>
            {statusBadge}
          </div>
          {infoRow}
          <div className="mt-3.5 inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-bold" style={{ background: 'rgba(var(--brand-rgb, 14, 165, 233), 0.1)', color: 'var(--brand-color-text, var(--text-primary))' }}>
            <MapPin className="w-3.5 h-3.5" /> {placeLabel}
          </div>
        </div>
      </div>
    </section>
  )
}
