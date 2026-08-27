import { Sparkles, Plus, Minus, Utensils } from 'lucide-react'
import type { Lang, MenuItem } from '../lib/types'
import { formatPrice, pickName, useLang } from '../lib/i18n'

interface Props {
  items: MenuItem[]
  lang: Lang
  qtyOf: (id: string) => number
  onAdd: (item: MenuItem) => void
  onInc: (id: string) => void
  onDec: (id: string) => void
  onOpenSheet: (item: MenuItem) => void
}

export default function DailySpecials({
  items,
  lang,
  qtyOf,
  onAdd,
  onInc,
  onDec,
  onOpenSheet,
}: Props) {
  const { t } = useLang()
  if (items.length === 0) return null

  return (
    <section className="mt-4 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{t('daily_specials_title')}</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x snap-mandatory scrollbar-none">
          {items.map((item, i) => {
            const qty = qtyOf(item.id)
            return (
              <div
                key={item.id}
                onClick={() => onOpenSheet(item)}
                className={`snap-start flex-shrink-0 w-56 rounded-2xl overflow-hidden cursor-pointer hover:shadow-md transition animate-in fade-in-up stagger-${Math.min(i + 1, 10)}`}
                style={{
                  background: 'rgba(var(--brand-rgb, 233,72,64), 0.06)',
                  border: '1px solid rgba(var(--brand-rgb, 233,72,64), 0.12)',
                }}
              >
                {item.image_url ? (
                  <img src={item.image_url} alt={pickName(item, lang)} loading="lazy" className="w-full h-32 object-cover" />
                ) : (
                  <div className="w-full h-32 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, rgba(var(--brand-rgb, 233,72,64),0.1), rgba(var(--brand-rgb, 233,72,64),0.2))' }}>
                    <Utensils className="w-10 h-10" style={{ color: 'var(--text-tertiary)' }} />
                  </div>
                )}
                <div className="p-3">
                  <div className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-white font-semibold mb-1.5">
                    <Sparkles className="w-3 h-3" />
                    {t('chef_choice')}
                  </div>
                  <h3 className="font-semibold text-sm leading-tight line-clamp-1" style={{ color: 'var(--text-primary)' }}>{pickName(item, lang)}</h3>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-bold text-sm" style={{ color: 'var(--brand-color, #e94840)' }}>{formatPrice(item.price)}</span>
                    {qty === 0 ? (
                      <button type="button" onClick={(e) => { e.stopPropagation(); onAdd(item) }}
                        className="w-8 h-8 rounded-full flex items-center justify-center transition text-white" style={{ background: 'var(--brand-color, #e94840)' }}>
                        <Plus className="w-4 h-4" />
                      </button>
                    ) : (
                      <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                        <button type="button" onClick={() => onDec(item.id)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}><Minus className="w-3.5 h-3.5" /></button>
                        <span className="font-semibold text-sm min-w-[16px] text-center" style={{ color: 'var(--text-primary)' }}>{qty}</span>
                        <button type="button" onClick={() => onInc(item.id)} className="w-7 h-7 rounded-full text-white flex items-center justify-center" style={{ background: 'var(--brand-color, #e94840)' }}><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
