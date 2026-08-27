import type { Lang } from '../lib/types'
import type { LayoutConfig } from '../lib/theme'
import { pickName } from '../lib/i18n'

interface Category {
  id: string
  name_uz: string
  name_ru: string
}

interface Props {
  categories: Category[]
  activeId: string | null
  onSelect: (id: string) => void
  lang: Lang
  layout: LayoutConfig
}

export default function CategoryNav({ categories, activeId, onSelect, lang, layout }: Props) {
  if (categories.length === 0) return null
  const style = layout.categoryStyle

  if (style === 'pill' || style === 'tab') {
    return (
      <div className="cat-pill flex gap-2.5 overflow-x-auto px-4 py-1.5 scrollbar-none">
        {categories.map((cat) => {
          const isActive = activeId === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.id)}
              className={`cat-btn px-4 py-2 text-xs font-black tracking-tight rounded-full transition-all duration-200 ${
                isActive ? 'shadow-md scale-105' : 'hover:opacity-90'
              }`}
              style={{
                background: isActive ? 'var(--brand-color, #0ea5e9)' : 'var(--surface-card, rgba(255,255,255,0.7))',
                color: isActive ? 'var(--brand-contrast-text, #ffffff)' : 'var(--text-primary)',
                border: `1px solid ${isActive ? 'var(--brand-color, #0ea5e9)' : 'var(--border-color)'}`,
              }}
            >
              {pickName(cat, lang)}
            </button>
          )
        })}
      </div>
    )
  }

  if (style === 'scroll') {
    return (
      <div className="cat-scroll flex gap-4 overflow-x-auto px-4 pb-0.5 scrollbar-none" style={{ borderBottom: '1px solid var(--border-color)' }}>
        {categories.map((cat) => {
          const isActive = activeId === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.id)}
              className={`whitespace-nowrap text-xs font-extrabold tracking-wider uppercase pb-2 border-b-[2.5px] transition-all duration-200 ${
                isActive ? 'shadow-sm' : 'border-transparent hover:opacity-80'
              }`}
              style={
                isActive
                  ? { color: 'var(--brand-color-text, var(--brand-color, #0284c7))', borderColor: 'var(--brand-color, #0ea5e9)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {pickName(cat, lang)}
            </button>
          )
        })}
      </div>
    )
  }

  if (style === 'dropdown') {
    return (
      <div className="px-4 cat-dropdown">
        <select
          value={activeId ?? ''}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl text-xs font-bold focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 focus:outline-none transition"
          style={{ background: 'var(--surface-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>{pickName(cat, lang)}</option>
          ))}
        </select>
      </div>
    )
  }

  if (style === 'accordion') {
    return null // accordion handles sections in MenuPage
  }

  // Default: tab style
  return (
    <div className="flex gap-4 overflow-x-auto px-4 pb-0.5 scrollbar-none" style={{ borderBottom: '1px solid var(--border-color)' }}>
      {categories.map((cat) => {
        const isActive = activeId === cat.id
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`whitespace-nowrap text-xs font-extrabold tracking-wider uppercase pb-2.5 border-b-[2.5px] transition-all duration-200 ${
              isActive ? 'shadow-sm' : 'border-transparent hover:opacity-80'
            }`}
            style={
              isActive
                ? { color: 'var(--brand-color-text, var(--brand-color, #0284c7))', borderColor: 'var(--brand-color, #0ea5e9)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            {pickName(cat, lang)}
          </button>
        )
      })}
    </div>
  )
}
