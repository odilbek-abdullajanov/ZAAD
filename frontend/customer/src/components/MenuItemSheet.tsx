import { useEffect, useState } from 'react'
import { Clock, Minus, Plus, Sparkles, Utensils, X } from 'lucide-react'
import type { Lang, MenuItem } from '../lib/types'
import { formatPrice, pickDescription, pickName } from '../lib/i18n'

interface Props {
  item: MenuItem | null
  lang: Lang
  qty: number
  onClose: () => void
  onAdd: () => void
  onInc: () => void
  onDec: () => void
}

export default function MenuItemSheet({
  item,
  lang,
  qty,
  onClose,
  onAdd,
  onInc,
  onDec,
}: Props) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (item) {
      requestAnimationFrame(() => setShow(true))
    } else {
      setShow(false)
    }
  }, [item])

  useEffect(() => {
    if (!item) return
    const orig = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShow(false); setTimeout(onClose, 300) }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = orig
      window.removeEventListener('keydown', handleKey)
    }
  }, [item, onClose])

  if (!item) return null

  const name = pickName(item, lang)
  const description = pickDescription(item, lang)

  const handleClose = () => {
    setShow(false)
    setTimeout(onClose, 300)
  }

  return (
    <>
      <div className="sheet-overlay" onClick={handleClose} style={{ opacity: show ? 1 : 0, transition: 'opacity 0.25s ease' }} />
      <div className="sheet-panel" style={{ transform: show ? 'translateY(0)' : 'translateY(100%)', transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        <div className="sheet-drag-handle" />

        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full shadow-md flex items-center justify-center transition"
          style={{ background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto max-h-[80vh]">
          {item.image_url ? (
            <div className="relative w-full aspect-[4/3]" style={{ background: 'var(--surface-muted)' }}>
              <img src={item.image_url} alt={name} className="w-full h-full object-cover" />
              {item.is_daily_special && (
                <div className="absolute top-3 left-3 inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-amber-500 text-white font-semibold shadow-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === 'uz' ? 'Cheflar tanlovi' : 'Выбор шеф-повара'}
                </div>
              )}
            </div>
          ) : (
            <div className="w-full aspect-[4/3] flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(var(--brand-rgb, 233,72,64),0.1), rgba(var(--brand-rgb, 233,72,64),0.2))' }}>
              <Utensils className="w-16 h-16" style={{ color: 'var(--text-tertiary)' }} />
            </div>
          )}

          <div className="p-5 space-y-4" style={{ animation: show ? 'fadeInUp 0.4s ease-out' : 'none' }}>
            <div>
              <h2 className="text-xl font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>{name}</h2>
              <p className="text-2xl font-extrabold mt-1" style={{ color: 'var(--brand-color-text, var(--text-primary))' }}>
                {formatPrice(item.price)} so'm
              </p>
            </div>

            {item.prep_minutes && (
              <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-medium" style={{ background: 'var(--surface-muted)', color: 'var(--text-secondary)' }}>
                <Clock className="w-3.5 h-3.5" />
                {lang === 'uz' ? `Tayyorlash: ~${item.prep_minutes} daq.` : `Готовится: ~${item.prep_minutes} мин.`}
              </div>
            )}

            {description && (
              <div>
                <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'uz' ? 'Tavsif' : 'Описание'}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{description}</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4" style={{ borderTop: '1px solid var(--border-color)', background: 'var(--surface-card)' }}>
          {qty === 0 ? (
            <button
              type="button"
              onClick={() => { onAdd(); handleClose() }}
              className="w-full py-3.5 rounded-2xl font-bold transition flex items-center justify-center gap-2 shadow-md active:scale-98"
              style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
            >
              <Plus className="w-5 h-5" />
              {lang === 'uz' ? "Savatga qo'shish" : 'Добавить в корзину'}
            </button>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-full p-1" style={{ background: 'var(--surface-muted)' }}>
                <button type="button" onClick={onDec} className="w-10 h-10 rounded-full shadow-sm flex items-center justify-center" style={{ background: 'var(--surface-card)', color: 'var(--text-primary)' }}>
                  <Minus className="w-5 h-5" />
                </button>
                <span className="font-bold text-lg min-w-[28px] text-center" style={{ color: 'var(--text-primary)' }}>{qty}</span>
                <button type="button" onClick={onInc} className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm" style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}>
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-3 rounded-2xl font-bold transition shadow-md active:scale-98"
                style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
              >
                {lang === 'uz' ? 'Davom etish' : 'Продолжить'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
