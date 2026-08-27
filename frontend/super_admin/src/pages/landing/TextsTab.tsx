import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, Save, Search, Sparkles } from 'lucide-react'
import { api } from '../../lib/api'

interface TextEntry {
  uz: string
  ru: string
}

const SECTION_LABELS: Record<string, string> = {
  navbar: 'Navigatsiya',
  hero: 'Hero (Asosiy banner)',
  features: 'Xususiyatlar',
  how: 'Qanday ishlaydi',
  restaurants: 'Restoranlar boʻlimi',
  pricing: 'Tariflar matnlari',
  contact: 'Murojaat formasi',
  footer: 'Footer (Pastki qism)',
}

function isMultiline(value: string): boolean {
  return value.length > 80 || value.includes('\n')
}

interface Props {
  defaults: Record<string, TextEntry>
  overrides: Record<string, TextEntry>
  sections: Record<string, string[]>
}

export default function TextsTab({ defaults, overrides, sections }: Props) {
  const qc = useQueryClient()
  const [drafts, setDrafts] = useState<Record<string, TextEntry>>({})
  const [search, setSearch] = useState('')
  const [activeSection, setActiveSection] = useState<string>('hero')
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    const merged: Record<string, TextEntry> = {}
    for (const [k, def] of Object.entries(defaults)) {
      const ovr = overrides[k]
      merged[k] = {
        uz: ovr?.uz?.trim() ? ovr.uz : def.uz,
        ru: ovr?.ru?.trim() ? ovr.ru : def.ru,
      }
    }
    setDrafts(merged)
  }, [defaults, overrides])

  const save = useMutation({
    mutationFn: async () => {
      const payload: Record<string, TextEntry> = {}
      for (const [k, val] of Object.entries(drafts)) {
        const def = defaults[k]
        if (!def) continue
        const uz = val.uz.trim() === def.uz.trim() ? '' : val.uz
        const ru = val.ru.trim() === def.ru.trim() ? '' : val.ru
        if (uz || ru) payload[k] = { uz, ru }
      }
      await api.patch('/super/landing/content', { texts: payload })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      setSavedMsg('Matnlar muvaffaqiyatli saqlandi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const resetAll = useMutation({
    mutationFn: async () => {
      await api.post('/super/landing/content/reset')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      setSavedMsg('Barcha matnlar asl holatiga qaytarildi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const overrideCount = useMemo(() => {
    let count = 0
    for (const [k, val] of Object.entries(drafts)) {
      const def = defaults[k]
      if (!def) continue
      if (val.uz.trim() !== def.uz.trim() || val.ru.trim() !== def.ru.trim()) {
        count++
      }
    }
    return count
  }, [drafts, defaults])

  const sectionKeys = Object.keys(sections)

  const visibleKeys = useMemo(() => {
    const s = search.trim().toLowerCase()
    if (s) {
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
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/90 dark:bg-zinc-950/80 p-4 sm:p-5 rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm">
        <p className="text-xs text-slate-600 dark:text-zinc-400">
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
              className="px-3.5 py-2 border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-500/20 text-xs font-bold transition flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Barchasini Asliga Qaytarish
            </button>
          )}
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="px-5 py-2.5 bg-[#10b981] hover:bg-emerald-400 text-black rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.35)] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-black" />
            {save.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </div>
      </div>

      {(savedMsg || overrideCount > 0) && (
        <div className="flex gap-3 flex-wrap">
          {savedMsg && (
            <div className="px-3.5 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ✓ {savedMsg}
            </div>
          )}
          {overrideCount > 0 && (
            <div className="px-3.5 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs font-bold text-amber-700 dark:text-amber-400">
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
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSection === sec && !search
                ? 'bg-[#10b981] text-black shadow-md font-black'
                : 'bg-white/80 dark:bg-zinc-900/80 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            {SECTION_LABELS[sec] ?? sec}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Kalit so'z yoki matn bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all shadow-sm"
        />
      </div>

      {/* Texts List */}
      <div className="space-y-3.5">
        {visibleKeys.length === 0 ? (
          <div className="text-center py-16 bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200 dark:border-white/10 text-slate-400 dark:text-zinc-500 text-xs font-mono">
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
                className={`border rounded-2xl p-5 bg-white/90 dark:bg-zinc-950/80 shadow-sm transition-all ${
                  isOverridden
                    ? 'border-amber-500/40 bg-amber-500/5 dark:bg-amber-950/10'
                    : 'border-slate-200/90 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <code className="text-xs font-mono text-slate-500 dark:text-zinc-400 font-bold">{key}</code>
                  {isOverridden && (
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((d) => ({
                          ...d,
                          [key]: { uz: def.uz, ru: def.ru },
                        }))
                      }
                      className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      Asliga qaytarish
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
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
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#10b981] transition-all resize-y"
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
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#10b981] transition-all"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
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
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#10b981] transition-all resize-y"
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
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#10b981] transition-all"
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
