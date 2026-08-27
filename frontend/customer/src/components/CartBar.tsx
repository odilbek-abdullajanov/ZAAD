import { useState } from 'react'
import { ShoppingCart, X } from 'lucide-react'
import type { LayoutConfig } from '../lib/theme'

interface Props {
  count: number
  total: number
  label: string
  onClick: () => void
  layout: LayoutConfig
}

export default function CartBar({ count, total, label, onClick, layout }: Props) {
  const [prevCount, setPrevCount] = useState(count)
  const [justPopped, setJustPopped] = useState(false)

  if (count !== prevCount) {
    setPrevCount(count)
    if (count > prevCount) {
      setJustPopped(true)
      setTimeout(() => setJustPopped(false), 400)
    }
  }

  const totalStr = `${total.toLocaleString('ru-RU').replace(/,/g, ' ')} so'm`
  const style = layout.cartStyle

  // FAB — floating action button (circular)
  if (style === 'fab') {
    if (count === 0) return null
    return (
      <button
        type="button"
        onClick={onClick}
        className="cart-fab flex items-center justify-center"
      >
        <div className="relative w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-white" style={{ background: 'var(--brand-color, #e94840)' }}>
          <ShoppingCart className="w-6 h-6" />
          <span className={`absolute -top-1 -right-1 text-xs font-bold rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center ${justPopped ? 'cart-badge-pop' : ''}`} style={{ background: 'var(--surface-card, white)', color: 'var(--brand-color, #e94840)' }}>
            {count}
          </span>
        </div>
      </button>
    )
  }

  // Slide panel
  if (style === 'slide_panel') {
    const [open, setOpen] = useState(false)
    if (count === 0) return null
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cart-fab flex items-center justify-center"
        >
          <div className="relative w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-white" style={{ background: 'var(--brand-color, #e94840)' }}>
            <ShoppingCart className="w-6 h-6" />
            <span className={`absolute -top-1 -right-1 text-xs font-bold rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center ${justPopped ? 'cart-badge-pop' : ''}`} style={{ background: 'var(--surface-card, white)', color: 'var(--brand-color, #e94840)' }}>
              {count}
            </span>
          </div>
        </button>

        {open && (
          <>
            <div className="cart-slide-overlay" onClick={() => setOpen(false)} />
            <div className="cart-slide-panel" style={{ background: 'var(--surface-card, white)' }}>
              <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{label}</span>
                <button type="button" onClick={() => setOpen(false)} className="p-1 rounded-full transition" style={{ color: 'var(--text-secondary)' }}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                {count} {label.toLowerCase()}
              </div>
              <div className="p-4" style={{ borderTop: '1px solid var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => { setOpen(false); onClick() }}
                  className="w-full py-3.5 rounded-2xl text-white font-semibold transition"
                  style={{ background: 'var(--brand-color, #e94840)' }}
                >
                  {totalStr} — {label}
                </button>
              </div>
            </div>
          </>
        )}
      </>
    )
  }

  // Default: bottom bar
  if (count === 0) return null
  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 pb-safe">
      <div className="mx-auto max-w-2xl px-4 pb-4">
        <button
          type="button"
          onClick={onClick}
          className={`w-full flex items-center justify-between gap-3 px-5 py-3.5 liquid-glass-pill transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${justPopped ? 'animate-in fade-in-scale' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md">
              <ShoppingCart className="w-5 h-5" />
              <span className={`absolute -top-1.5 -right-1.5 text-[10px] font-black rounded-full min-w-[20px] h-5 px-1 bg-amber-500 text-slate-950 flex items-center justify-center shadow-sm ${justPopped ? 'cart-badge-pop' : ''}`}>
                {count}
              </span>
            </div>
            <span className="font-extrabold text-sm text-slate-900 tracking-tight">{label}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-black text-sm text-slate-900 bg-white/60 px-3.5 py-1.5 rounded-full border border-white/80 shadow-sm">{totalStr}</span>
          </div>
        </button>
      </div>
    </div>
  )
}
