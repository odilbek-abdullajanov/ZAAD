import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, Save, Search } from 'lucide-react'
import { api } from '../../lib/api'

interface TextEntry {
  uz: string
  ru: string
}

interface TextsTabProps {
  defaults: Record<string, TextEntry>
  overrides: Record<string, TextEntry>
  sections: Record<string, string[]>
}

const SECTION_LABELS: Record<string, string> = {
  hero: 'Bosh qism (Hero)',
  features: 'Imkoniyatlar',
  experience: 'Tajriba & Statistika',
  advantages: 'Afzalliklar',
  steps: '3 Qadam',
  faq: 'Ko‘p So‘raladigan Savollar',
  footer: 'Footer & Yakun',
  contact: 'Murojaat Formasi',
}

export default function TextsTab({
  defaults,
  overrides,
  sections,
}: TextsTabProps) {
  const qc = useQueryClient()
  const [drafts, setDrafts] = useState<Record<string, TextEntry>>(() => {
    const init: Record<string, TextEntry> = {}
    for (const [k, v] of Object.entries(defaults)) {
      init[k] = {
        uz: overrides[k]?.uz ?? v.uz,
        ru: overrides[k]?.ru ?? v.ru,
      }
    }
    return init
  })

  const [activeSection, setActiveSection] = useState<string>('hero')
  const [search, setSearch] = useState('')
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const sectionKeys = useMemo(() => Object.keys(sections), [sections])

  const overrideCount = useMemo(() => {
    let count = 0
    for (const [k, def] of Object.entries(defaults)) {
      const d = drafts[k]
      if (!d) continue
      if (d.uz.trim() !== def.uz.trim() || d.ru.trim() !== def.ru.trim()) {
        count++
      }
    }
    return count
  }, [defaults, drafts])

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, TextEntry> = {}
      for (const [k, def] of Object.entries(defaults)) {
        const d = drafts[k]
        if (!d) continue
        if (d.uz.trim() !== def.uz.trim() || d.ru.trim() !== def.ru.trim()) {
          payload[k] = { uz: d.uz.trim(), ru: d.ru.trim() }
        }
      }
      await api.put('/super/landing/texts', { texts: payload })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      setSavedMsg('Matnlar muvaffaqiyatli saqlandi!')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const resetAll = useMutation({
    mutationFn: async () => {
      await api.post('/super/landing/texts/reset', {})
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      const r: Record<string, TextEntry> = {}
      for (const [k, v] of Object.entries(defaults)) {
        r[k] = { uz: v.uz, ru: v.ru }
      }
      setDrafts(r)
      setSavedMsg('Barcha matnlar asl holatiga qaytarildi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const isMultiline = (text: string) => text.includes('\n') || text.length > 80

  const visibleKeys = useMemo(() => {
    if (search.trim()) {
      const s = search.toLowerCase()
      return Object.keys(defaults).filter((k) => {
        const d = drafts[k] ?? defaults[k]
        return (
          k.toLowerCase().includes(s) ||
          d.uz.toLowerCase().includes(s) ||
          d.ru.toLowerCase().includes(s)
        )
      })
    }
    return sections[activeSection] ?? []
  }, [search, activeSection, sections, defaults, drafts])

  return (
    <div className="space-y-5 font-outfit">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/95 dark:bg-[#24211E]/95 p-4 sm:p-5 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
          Standart matnlarni o'zgartiring. Bo'sh qoldirsangiz asl matn saqlanadi.
        </p>
        <div className="flex items-center gap-2">
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Barcha o'zgartirishlarni bekor qilib, asl matnga qaytmoqchimisiz?"))
                  resetAll.mutate()
              }}
              disabled={resetAll.isPending}
              className="px-3.5 py-2 border border-rose-200 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 rounded-2xl hover:bg-rose-100 text-xs font-bold transition flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Barchasini Asliga Qaytarish
            </button>
          )}
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="px-5 py-2.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] rounded-2xl text-xs font-bold tracking-wide flex items-center gap-2 shadow-soft active:scale-95 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {save.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </div>
      </div>

      {(savedMsg || overrideCount > 0) && (
        <div className="flex gap-3 flex-wrap">
          {savedMsg && (
            <div className="px-3.5 py-2 bg-[#E8EFE8] border border-stone-200 dark:border-stone-700 rounded-2xl text-xs font-bold text-[#292524] dark:text-stone-300">
              ✓ {savedMsg}
            </div>
          )}
          {overrideCount > 0 && (
            <div className="px-3.5 py-2 bg-[#FFE4E1] border border-[#FFB7B2]/40 rounded-2xl text-xs font-bold text-[#292524]">
              {overrideCount} ta matn maydoni o'zgartirilgan
            </div>
          )}
        </div>
      )}

      {/* Sections Pill Filter */}
      <div className="flex gap-2 flex-wrap">
        {sectionKeys.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => {
              setActiveSection(sec)
              setSearch('')
            }}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition-all ${
              activeSection === sec && !search
                ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                : 'bg-white/80 dark:bg-stone-900/80 text-[#78716C] dark:text-[#A8A29E] border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            {SECTION_LABELS[sec] ?? sec}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Kalit so'z yoki matn bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/95 dark:bg-[#24211E]/95 border border-stone-200/90 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white placeholder-stone-400 dark:placeholder-stone-600 text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all shadow-soft-sm font-outfit"
        />
      </div>

      {/* Texts List */}
      <div className="space-y-3.5">
        {visibleKeys.length === 0 ? (
          <div className="text-center py-16 bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-stone-200 dark:border-stone-800 text-stone-400 text-xs">
            Mos matn topilmadi
          </div>
        ) : (
          visibleKeys.map((key) => {
            const def = defaults[key]
            if (!def) return null
            const draft = drafts[key] ?? { uz: '', ru: '' }
            const isOverridden =
              draft.uz.trim() !== def.uz.trim() || draft.ru.trim() !== def.ru.trim()
            const ml = isMultiline(def.uz) || isMultiline(def.ru)
            return (
              <div
                key={key}
                className={`border rounded-[1.75rem] p-5 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm transition-all ${
                  isOverridden
                    ? 'border-[#FFB7B2] bg-[#FFE4E1]/10'
                    : 'border-stone-200/90 dark:border-stone-800'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <code className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{key}</code>
                  {isOverridden && (
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((d) => ({
                          ...d,
                          [key]: { uz: def.uz, ru: def.ru },
                        }))
                      }
                      className="text-xs font-bold text-[#FF857F] hover:underline"
                    >
                      Asliga qaytarish
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
                      🇺🇿 O'zbekcha
                    </label>
                    {ml ? (
                      <textarea
                        value={draft.uz}
                        onChange={(e) =>
                          setDrafts((d) => ({
                            ...d,
                            [key]: { ...draft, uz: e.target.value },
                          }))
                        }
                        rows={3}
                        className="w-full px-4 py-2.5 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-y font-outfit"
                      />
                    ) : (
                      <input
                        type="text"
                        value={draft.uz}
                        onChange={(e) =>
                          setDrafts((d) => ({
                            ...d,
                            [key]: { ...draft, uz: e.target.value },
                          }))
                        }
                        className="w-full px-4 py-2.5 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
                      🇷🇺 Ruscha
                    </label>
                    {ml ? (
                      <textarea
                        value={draft.ru}
                        onChange={(e) =>
                          setDrafts((d) => ({
                            ...d,
                            [key]: { ...draft, ru: e.target.value },
                          }))
                        }
                        rows={3}
                        className="w-full px-4 py-2.5 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-y font-outfit"
                      />
                    ) : (
                      <input
                        type="text"
                        value={draft.ru}
                        onChange={(e) =>
                          setDrafts((d) => ({
                            ...d,
                            [key]: { ...draft, ru: e.target.value },
                          }))
                        }
                        className="w-full px-4 py-2.5 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                      />
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
