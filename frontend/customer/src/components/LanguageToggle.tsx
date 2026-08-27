import type { Lang } from '../lib/types'

interface Props {
  lang: Lang
  onChange: (lang: Lang) => void
}

export default function LanguageToggle({ lang, onChange }: Props) {
  return (
    <div className="inline-flex rounded-full p-0.5 text-[10px] font-bold" style={{ background: 'var(--surface-muted)', border: '1px solid var(--border-subtle)' }}>
      <button
        type="button"
        onClick={() => onChange('uz')}
        className={`px-3 py-1 rounded-full transition-all duration-200 ${
          lang === 'uz' ? 'shadow-sm font-extrabold' : ''
        }`}
        style={
          lang === 'uz'
            ? { background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }
            : { color: 'var(--text-secondary)' }
        }
      >
        UZ
      </button>
      <button
        type="button"
        onClick={() => onChange('ru')}
        className={`px-3 py-1 rounded-full transition-all duration-200 ${
          lang === 'ru' ? 'shadow-sm font-extrabold' : ''
        }`}
        style={
          lang === 'ru'
            ? { background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }
            : { color: 'var(--text-secondary)' }
        }
      >
        RU
      </button>
    </div>
  )
}
