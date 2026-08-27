import { useMemo } from 'react'
import { Clock, Minus, Plus, Sparkles, Star, Utensils } from 'lucide-react'
import type { Lang, MenuItem } from '../lib/types'
import type { LayoutConfig } from '../lib/theme'
import { formatPrice, pickDescription, pickName } from '../lib/i18n'

interface Props {
  item: MenuItem
  lang: Lang
  qty: number
  onAdd: () => void
  onInc: () => void
  onDec: () => void
  onOpenSheet?: () => void
  rating?: { avg: number; count: number } | null
  layout: LayoutConfig
  index: number
}

export default function MenuItemCard({
  item,
  lang,
  qty,
  onAdd,
  onInc,
  onDec,
  onOpenSheet,
  rating,
  layout,
  index,
}: Props) {
  const name = pickName(item, lang)
  const description = pickDescription(item, lang)
  const style = layout.cardStyle

  const staggerClass = useMemo(() => {
    const idx = (index % 10) + 1
    return `stagger-${idx}`
  }, [index])

  const radiusClass = `radius-${layout.borderRadius}`
  const shadowClass = `shadow-card-${layout.cardShadow}`
  const hoverClass = 'shadow-card-hover hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200'

  // Shared add/qty buttons
  const addButton = (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onAdd() }}
      className="w-8 h-8 rounded-xl flex items-center justify-center active:scale-[0.9] transition shadow-sm"
      style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
    >
      <Plus className="w-4 h-4 stroke-[2.5]" />
    </button>
  )

  const qtyControls = (
    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2">
      <button type="button" onClick={onDec} className="w-7 h-7 rounded-lg flex items-center justify-center active:scale-[0.9] transition" style={{ background: 'var(--surface-muted)', color: 'var(--text-primary)' }}><Minus className="w-3.5 h-3.5" /></button>
      <span className="font-bold text-xs min-w-[14px] text-center" style={{ color: 'var(--text-primary)' }}>{qty}</span>
      <button type="button" onClick={onInc} className="w-7 h-7 rounded-lg flex items-center justify-center active:scale-[0.9] transition shadow-sm" style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}><Plus className="w-3.5 h-3.5" /></button>
    </div>
  )

  // ===== Minimal: just name + price =====
  if (style === 'minimal') {
    return (
      <div
        onClick={onOpenSheet}
        className={`surface-card ${radiusClass} ${shadowClass} ${hoverClass} overflow-hidden cursor-pointer animate-in fade-in-up ${staggerClass} flex flex-col`}
      >
        <div className="p-3.5 flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-xs sm:text-sm leading-tight truncate flex-1" style={{ color: 'var(--text-primary)' }}>{name}</h3>
            {item.is_daily_special && <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />}
          </div>
          <span className="font-extrabold text-xs sm:text-sm" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>{formatPrice(item.price)} so'm</span>
        </div>
      </div>
    )
  }

  // ===== Rounded: extra round corners, softer look =====
  if (style === 'rounded') {
    return (
      <div
        onClick={onOpenSheet}
        className={`surface-card ${radiusClass} ${shadowClass} ${hoverClass} overflow-hidden cursor-pointer animate-in fade-in-up ${staggerClass} flex flex-col`}
      >
        <div className="relative">
          {item.image_url ? (
            <img src={item.image_url} alt={name} loading="lazy" className={`w-full aspect-[4/3] object-cover`} />
          ) : (
            <div className="w-full aspect-[4/3] flex items-center justify-center" style={{ background: 'var(--surface-muted)' }}>
              <Utensils className="w-7 h-7 stroke-[1.5]" style={{ color: 'var(--text-tertiary)' }} />
            </div>
          )}
          {item.is_daily_special && (
            <div className="absolute top-2 left-2 inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-amber-500 text-white font-bold shadow-sm">
              <Sparkles className="w-2.5 h-2.5" /> Maxsus
            </div>
          )}
        </div>
        <div className="p-3.5 flex flex-col flex-1 gap-1.5">
          <h3 className="font-bold text-xs sm:text-sm leading-tight line-clamp-1" style={{ color: 'var(--text-primary)' }}>{name}</h3>
          {description && <p className="text-[10px] line-clamp-1 leading-normal" style={{ color: 'var(--text-secondary)' }}>{description}</p>}
          <div className="flex items-center justify-between mt-1">
            <span className="font-extrabold text-xs sm:text-sm" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>{formatPrice(item.price)} so'm</span>
            {qty === 0 ? addButton : qtyControls}
          </div>
        </div>
      </div>
    )
  }

  // ===== Horizontal: image left, details right =====
  if (style === 'horizontal') {
    return (
      <div
        onClick={onOpenSheet}
        className={`surface-card ${radiusClass} ${shadowClass} ${hoverClass} overflow-hidden cursor-pointer animate-in fade-in-up ${staggerClass} flex`}
      >
        {item.image_url ? (
          <img src={item.image_url} alt={name} loading="lazy" className="w-24 h-24 sm:w-28 sm:h-28 object-cover flex-shrink-0" />
        ) : (
          <div className="w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center flex-shrink-0" style={{ background: 'var(--surface-muted)' }}>
            <Utensils className="w-6 h-6 stroke-[1.5]" style={{ color: 'var(--text-tertiary)' }} />
          </div>
        )}
        <div className="p-3.5 flex flex-col flex-1 min-w-0 justify-between">
          <div>
            <div className="flex items-start gap-1">
              <h3 className="font-bold text-xs sm:text-sm leading-tight truncate" style={{ color: 'var(--text-primary)' }}>{name}</h3>
              {item.is_daily_special && <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />}
            </div>
            {description && <p className="text-[10px] line-clamp-1 leading-normal mt-0.5" style={{ color: 'var(--text-secondary)' }}>{description}</p>}
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="font-extrabold text-xs sm:text-sm" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>{formatPrice(item.price)} so'm</span>
            {qty === 0 ? addButton : qtyControls}
          </div>
        </div>
      </div>
    )
  }

  // ===== Glass: Apple VisionOS Liquid Glass Card =====
  if (style === 'glass') {
    return (
      <div
        onClick={onOpenSheet}
        className={`liquid-glass-card overflow-hidden cursor-pointer animate-in fade-in-up ${staggerClass} flex flex-col transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]`}
        style={{ border: '1.2px solid var(--glass-border, rgba(255,255,255,0.4))' }}
      >
        <div className="relative overflow-hidden">
          {item.image_url ? (
            <img src={item.image_url} alt={name} loading="lazy" className="w-full aspect-[4/3] object-cover transition-transform duration-500 hover:scale-105" />
          ) : (
            <div className="w-full aspect-[4/3] flex items-center justify-center bg-white/20 backdrop-blur-md">
              <Utensils className="w-8 h-8 stroke-[1.5]" style={{ color: 'var(--text-tertiary)' }} />
            </div>
          )}
          {/* Top specular shine overlay on image */}
          <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />

          {item.is_daily_special && (
            <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full liquid-glass-pill font-bold shadow-sm" style={{ color: 'var(--text-primary)' }}>
              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" /> {lang === 'uz' ? 'Maxsus' : 'Особый'}
            </div>
          )}
          {rating && rating.count > 0 && (
            <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full liquid-glass-pill font-bold shadow-sm" style={{ color: 'var(--text-primary)' }}>
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {rating.avg.toFixed(1)}
            </div>
          )}
        </div>

        <div className="p-4 flex flex-col flex-1 min-w-0">
          <h3 className="font-extrabold text-sm sm:text-base leading-tight line-clamp-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>{name}</h3>
          {description && <p className="text-[11px] line-clamp-2 mt-1.5 flex-1 leading-relaxed font-medium" style={{ color: 'var(--text-secondary)' }}>{description}</p>}
          {item.prep_minutes && (
            <div className="flex items-center gap-1.5 text-[10px] mt-2 font-semibold" style={{ color: 'var(--text-tertiary)' }}>
              <Clock className="w-3 h-3" /> ~{item.prep_minutes} {lang === 'uz' ? 'daq.' : 'мин.'}
            </div>
          )}
          <div className="flex items-center justify-between mt-3 pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <span className="font-black text-sm sm:text-base tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {formatPrice(item.price)} <span className="text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>so'm</span>
            </span>
            {qty === 0 ? (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onAdd() }}
                className="w-8 h-8 rounded-full flex items-center justify-center shadow-md active:scale-90 transition"
                style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            ) : (
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 px-2 py-1 rounded-full border shadow-sm" style={{ background: 'var(--surface-muted)', borderColor: 'var(--border-color)' }}>
                <button type="button" onClick={onDec} className="w-6 h-6 rounded-full flex items-center justify-center active:scale-90 transition" style={{ background: 'var(--surface-card)', color: 'var(--text-primary)' }}><Minus className="w-3 h-3 stroke-[2.5]" /></button>
                <span className="font-black text-xs min-w-[14px] text-center" style={{ color: 'var(--text-primary)' }}>{qty}</span>
                <button type="button" onClick={onInc} className="w-6 h-6 rounded-full flex items-center justify-center active:scale-90 transition shadow-sm" style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}><Plus className="w-3 h-3 stroke-[2.5]" /></button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ===== Expanded (default): premium version =====
  return (
    <div
      onClick={onOpenSheet}
      className={`surface-card ${radiusClass} ${shadowClass} ${hoverClass} overflow-hidden cursor-pointer animate-in fade-in-up ${staggerClass} flex flex-col`}
    >
      <div className="relative">
        {item.image_url ? (
          <img src={item.image_url} alt={name} loading="lazy" className={`w-full aspect-[4/3] object-cover`} />
        ) : (
          <div className="w-full aspect-[4/3] flex items-center justify-center" style={{ background: 'var(--surface-muted)' }}>
            <Utensils className="w-7 h-7 stroke-[1.5]" style={{ color: 'var(--text-tertiary)' }} />
          </div>
        )}
        {item.is_daily_special && (
          <div className="absolute top-2 left-2 inline-flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-amber-500 text-white font-bold shadow-md">
            <Sparkles className="w-2.5 h-2.5" /> {lang === 'uz' ? 'Maxsus' : 'Особый'}
          </div>
        )}
        {rating && rating.count > 0 && (
          <div className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[9px] px-2 py-0.5 rounded-full font-bold shadow-md" style={{ background: 'var(--surface-card)', color: 'var(--text-primary)' }}>
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {rating.avg.toFixed(1)}
          </div>
        )}
      </div>
      <div className="p-3.5 flex flex-col flex-1 min-w-0">
        <h3 className="font-bold text-xs sm:text-sm leading-tight line-clamp-1" style={{ color: 'var(--text-primary)' }}>{name}</h3>
        {description && <p className="text-[10px] line-clamp-2 mt-1.5 flex-1 leading-normal" style={{ color: 'var(--text-secondary)' }}>{description}</p>}
        {item.prep_minutes && (
          <div className="flex items-center gap-1 text-[10px] mt-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>
            <Clock className="w-3 h-3" /> ~{item.prep_minutes} {lang === 'uz' ? 'daq.' : 'мин.'}
          </div>
        )}
        <div className="flex items-center justify-between mt-2.5">
          <span className="font-extrabold text-xs sm:text-sm" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>{formatPrice(item.price)} so'm</span>
          {qty === 0 ? addButton : qtyControls}
        </div>
      </div>
    </div>
  )
}
