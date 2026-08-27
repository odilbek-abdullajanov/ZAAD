import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { api, type Tariff } from '../../lib/api'

interface Props {
  initial: Tariff[]
  defaults: Tariff[]
}

function makeBlank(idx: number): Tariff {
  return {
    id: `tariff_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name_uz: '',
    name_ru: '',
    price_uz: '',
    price_ru: '',
    period_uz: '/oy',
    period_ru: '/мес',
    badge_uz: '',
    badge_ru: '',
    features_uz: [],
    features_ru: [],
    cta_text_uz: 'Boshlash',
    cta_text_ru: 'Начать',
    cta_url: '#contact',
    is_highlighted: false,
    is_active: true,
    order_idx: idx,
  }
}

function TariffEditor({
  tariff,
  idx,
  total,
  onChange,
  onRemove,
  onMove,
  onDuplicate,
}: {
  tariff: Tariff
  idx: number
  total: number
  onChange: (patch: Partial<Tariff>) => void
  onRemove: () => void
  onMove: (dir: -1 | 1) => void
  onDuplicate: () => void
}) {
  const updateFeature = (lang: 'uz' | 'ru', i: number, value: string) => {
    const key = lang === 'uz' ? 'features_uz' : 'features_ru'
    const list = [...tariff[key]]
    list[i] = value
    onChange({ [key]: list } as Partial<Tariff>)
  }
  const addFeature = (lang: 'uz' | 'ru') => {
    const key = lang === 'uz' ? 'features_uz' : 'features_ru'
    onChange({ [key]: [...tariff[key], ''] } as Partial<Tariff>)
  }
  const removeFeature = (lang: 'uz' | 'ru', i: number) => {
    const key = lang === 'uz' ? 'features_uz' : 'features_ru'
    onChange({ [key]: tariff[key].filter((_, j) => j !== i) } as Partial<Tariff>)
  }

  return (
    <div
      className={`border rounded-3xl p-6 sm:p-7 bg-white/90 dark:bg-zinc-950/80 shadow-sm transition-all ${
        tariff.is_highlighted
          ? 'border-[#10b981] ring-1 ring-[#10b981]/30 dark:shadow-[0_0_30px_rgba(16,185,129,0.1)]'
          : 'border-slate-200/90 dark:border-white/10'
      } ${tariff.is_active ? '' : 'opacity-50'}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          {tariff.is_highlighted && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] px-2.5 py-1 rounded-full">
              <Sparkles className="w-3 h-3" />
              <span>Tavsiya etiladi</span>
            </span>
          )}
          <code className="text-xs font-mono text-slate-400 dark:text-zinc-500 font-bold">{tariff.id}</code>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={idx === 0}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 transition"
            title="Yuqoriga"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={idx === total - 1}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 transition"
            title="Pastga"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            title="Nusxa olish"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm('Ushbu tarifni oʻchirib tashlaymizmi?')) onRemove()
            }}
            className="p-1.5 text-rose-500 hover:text-rose-700 transition"
            title="O'chirish"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nom + narx */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇺🇿 Nomi
          </label>
          <input
            type="text"
            value={tariff.name_uz}
            onChange={(e) => onChange({ name_uz: e.target.value })}
            placeholder="Standard"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇷🇺 Nomi
          </label>
          <input
            type="text"
            value={tariff.name_ru}
            onChange={(e) => onChange({ name_ru: e.target.value })}
            placeholder="Стандарт"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇺🇿 Narx
          </label>
          <input
            type="text"
            value={tariff.price_uz}
            onChange={(e) => onChange({ price_uz: e.target.value })}
            placeholder="299 000 so'm"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇷🇺 Narx
          </label>
          <input
            type="text"
            value={tariff.price_ru}
            onChange={(e) => onChange({ price_ru: e.target.value })}
            placeholder="299 000 сум"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇺🇿 Davriylik
          </label>
          <input
            type="text"
            value={tariff.period_uz}
            onChange={(e) => onChange({ period_uz: e.target.value })}
            placeholder="/oy"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇷🇺 Davriylik
          </label>
          <input
            type="text"
            value={tariff.period_ru}
            onChange={(e) => onChange({ period_ru: e.target.value })}
            placeholder="/мес"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇺🇿 Belgisi (badge)
          </label>
          <input
            type="text"
            value={tariff.badge_uz}
            onChange={(e) => onChange({ badge_uz: e.target.value })}
            placeholder="POPULAR / XIT"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇷🇺 Belgisi (badge)
          </label>
          <input
            type="text"
            value={tariff.badge_ru}
            onChange={(e) => onChange({ badge_ru: e.target.value })}
            placeholder="ХИТ"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
        {(['uz', 'ru'] as const).map((lang) => {
          const featItems = lang === 'uz' ? tariff.features_uz : tariff.features_ru
          return (
            <div key={lang} className="bg-slate-50 dark:bg-zinc-900/60 p-4 rounded-2xl border border-slate-200/60 dark:border-white/5">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400">
                  {lang === 'uz' ? "🇺🇿 Xususiyatlar Ro'yxati" : '🇷🇺 Xususiyatlar Ro\'yxati'}
                </label>
                <button
                  type="button"
                  onClick={() => addFeature(lang)}
                  className="text-xs font-mono font-bold text-[#10b981] hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Qo'shish
                </button>
              </div>
              <div className="space-y-2">
                {featItems.length === 0 && (
                  <div className="text-xs text-slate-400 dark:text-zinc-500 italic py-2">
                    Xususiyatlar kiritilmagan
                  </div>
                )}
                {featItems.map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={f}
                      onChange={(e) => updateFeature(lang, i, e.target.value)}
                      placeholder="Cheksiz taomlar, Telegram bot..."
                      className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
                    />
                    <button
                      type="button"
                      onClick={() => removeFeature(lang, i)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* CTA + flags */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-5">
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇺🇿 CTA Tugma Matni
          </label>
          <input
            type="text"
            value={tariff.cta_text_uz}
            onChange={(e) => onChange({ cta_text_uz: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            🇷🇺 CTA Tugma Matni
          </label>
          <input
            type="text"
            value={tariff.cta_text_ru}
            onChange={(e) => onChange({ cta_text_ru: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
          />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
            CTA Havolasi (URL)
          </label>
          <input
            type="text"
            value={tariff.cta_url}
            onChange={(e) => onChange({ cta_url: e.target.value })}
            placeholder="#contact"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#10b981]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 mt-5 pt-4 border-t border-slate-100 dark:border-white/5">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={tariff.is_highlighted}
            onChange={(e) => onChange({ is_highlighted: e.target.checked })}
            className="w-4 h-4 accent-[#10b981]"
          />
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span>Tavsiya etilgan (ramkali va yashil ajratilgan)</span>
        </label>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={tariff.is_active}
            onChange={(e) => onChange({ is_active: e.target.checked })}
            className="w-4 h-4 accent-[#10b981]"
          />
          <span>Faol (Saytda ko'rsatiladi)</span>
        </label>
      </div>
    </div>
  )
}

export default function TariffsTab({ initial, defaults }: Props) {
  const qc = useQueryClient()
  const [items, setItems] = useState<Tariff[]>([])
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    setItems(initial.map((x, i) => ({ ...x, order_idx: i })))
  }, [initial])

  const save = useMutation({
    mutationFn: async () => {
      const payload = items.map((x, i) => ({ ...x, order_idx: i }))
      await api.patch('/super/landing/content', { tariffs: payload })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      setSavedMsg('Tariflar saqlandi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const update = (idx: number, patch: Partial<Tariff>) => {
    setItems((arr) => arr.map((x, i) => (i === idx ? { ...x, ...patch } : x)))
  }
  const remove = (idx: number) => {
    setItems((arr) => arr.filter((_, i) => i !== idx))
  }
  const move = (idx: number, dir: -1 | 1) => {
    setItems((arr) => {
      const j = idx + dir
      if (j < 0 || j >= arr.length) return arr
      const copy = [...arr]
      ;[copy[idx], copy[j]] = [copy[j], copy[idx]]
      return copy
    })
  }
  const add = () => {
    setItems((arr) => [...arr, makeBlank(arr.length)])
  }
  const duplicate = (idx: number) => {
    setItems((arr) => {
      const src = arr[idx]
      const copy = [...arr]
      copy.splice(idx + 1, 0, {
        ...src,
        id: `tariff_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name_uz: `${src.name_uz} (nusxa)`,
        name_ru: `${src.name_ru} (копия)`,
        is_highlighted: false,
      })
      return copy
    })
  }
  const resetToDefaults = () => {
    if (confirm('Standart tariflarga qaytamizmi?')) {
      setItems(defaults.map((x, i) => ({ ...x, order_idx: i })))
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/90 dark:bg-zinc-950/80 p-4 sm:p-5 rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm">
        <p className="text-xs text-slate-600 dark:text-zinc-400">
          Landing'dagi narxlar va tarif paketlari. Faqat <b>faol</b> tariflar saytda koʻrinadi.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetToDefaults}
            className="px-3.5 py-2 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-bold text-slate-700 dark:text-zinc-300 transition"
          >
            Default'ga Qaytarish
          </button>
          <button
            type="button"
            onClick={add}
            className="px-3.5 py-2 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-bold text-slate-700 dark:text-zinc-300 transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#10b981]" />
            Yangi Tarif
          </button>
          <button
            type="button"
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="px-5 py-2 bg-[#10b981] hover:bg-emerald-400 text-black rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.35)] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-black" />
            {save.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="px-3.5 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-block">
          ✓ {savedMsg}
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-16 bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-dashed border-slate-200 dark:border-white/10 text-slate-400 dark:text-zinc-500 text-xs font-mono">
          Tarif mavjud emas. "Yangi tarif" tugmasini bosing.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((t, idx) => (
            <TariffEditor
              key={t.id}
              tariff={t}
              idx={idx}
              total={items.length}
              onChange={(patch) => update(idx, patch)}
              onRemove={() => remove(idx)}
              onMove={(dir) => move(idx, dir)}
              onDuplicate={() => duplicate(idx)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
