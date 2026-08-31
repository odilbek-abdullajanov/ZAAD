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
      className={`border rounded-[2rem] p-6 sm:p-7 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm transition-all ${
        tariff.is_highlighted
          ? 'border-[#FFB7B2] ring-2 ring-[#FFB7B2]/30 shadow-soft-md'
          : 'border-stone-200/90 dark:border-stone-800'
      } ${tariff.is_active ? '' : 'opacity-50'}`}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          {tariff.is_highlighted && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#FFE4E1] dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] border border-[#FFB7B2]/40 px-3 py-1 rounded-full shadow-soft-sm">
              <Sparkles className="w-3 h-3 text-[#FF857F]" />
              <span>Tavsiya etiladi</span>
            </span>
          )}
          <code className="text-xs text-[#78716C] dark:text-[#A8A29E] font-semibold">{tariff.id}</code>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={idx === 0}
            className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition"
            title="Yuqoriga"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={idx === total - 1}
            className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition"
            title="Pastga"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white transition"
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
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇺🇿 Nomi
          </label>
          <input
            type="text"
            value={tariff.name_uz}
            onChange={(e) => onChange({ name_uz: e.target.value })}
            placeholder="Standard"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇷🇺 Nomi
          </label>
          <input
            type="text"
            value={tariff.name_ru}
            onChange={(e) => onChange({ name_ru: e.target.value })}
            placeholder="Стандарт"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇺🇿 Narx
          </label>
          <input
            type="text"
            value={tariff.price_uz}
            onChange={(e) => onChange({ price_uz: e.target.value })}
            placeholder="299 000 so'm"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇷🇺 Narx
          </label>
          <input
            type="text"
            value={tariff.price_ru}
            onChange={(e) => onChange({ price_ru: e.target.value })}
            placeholder="299 000 сум"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇺🇿 Davriylik
          </label>
          <input
            type="text"
            value={tariff.period_uz}
            onChange={(e) => onChange({ period_uz: e.target.value })}
            placeholder="/oy"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇷🇺 Davriylik
          </label>
          <input
            type="text"
            value={tariff.period_ru}
            onChange={(e) => onChange({ period_ru: e.target.value })}
            placeholder="/мес"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇺🇿 Belgisi (badge)
          </label>
          <input
            type="text"
            value={tariff.badge_uz}
            onChange={(e) => onChange({ badge_uz: e.target.value })}
            placeholder="POPULAR / XIT"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇷🇺 Belgisi (badge)
          </label>
          <input
            type="text"
            value={tariff.badge_ru}
            onChange={(e) => onChange({ badge_ru: e.target.value })}
            placeholder="ХИТ"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
        {(['uz', 'ru'] as const).map((lang) => {
          const featItems = lang === 'uz' ? tariff.features_uz : tariff.features_ru
          return (
            <div key={lang} className="bg-stone-50 dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                  {lang === 'uz' ? "🇺🇿 Xususiyatlar Ro'yxati" : '🇷🇺 Xususiyatlar Ro\'yxati'}
                </label>
                <button
                  type="button"
                  onClick={() => addFeature(lang)}
                  className="text-xs font-bold text-[#FF857F] hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Qo'shish
                </button>
              </div>
              <div className="space-y-2">
                {featItems.length === 0 && (
                  <div className="text-xs text-stone-400 dark:text-stone-500 italic py-2">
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
                      className="flex-1 px-3.5 py-2 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
                    />
                    <button
                      type="button"
                      onClick={() => removeFeature(lang, i)}
                      className="p-1.5 text-stone-400 hover:text-rose-500 transition"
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
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇺🇿 CTA Tugma Matni
          </label>
          <input
            type="text"
            value={tariff.cta_text_uz}
            onChange={(e) => onChange({ cta_text_uz: e.target.value })}
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            🇷🇺 CTA Tugma Matni
          </label>
          <input
            type="text"
            value={tariff.cta_text_ru}
            onChange={(e) => onChange({ cta_text_ru: e.target.value })}
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
            CTA Havolasi (URL)
          </label>
          <input
            type="text"
            value={tariff.cta_url}
            onChange={(e) => onChange({ cta_url: e.target.value })}
            placeholder="#contact"
            className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white font-mono focus:outline-none focus:border-[#FFB7B2]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 mt-5 pt-4 border-t border-stone-100 dark:border-stone-800">
        <label className="flex items-center gap-2 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] cursor-pointer">
          <input
            type="checkbox"
            checked={tariff.is_highlighted}
            onChange={(e) => onChange({ is_highlighted: e.target.checked })}
            className="w-4 h-4 accent-[#FFB7B2]"
          />
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span>Tavsiya etilgan (ramkali va yorqin ajratilgan)</span>
        </label>
        <label className="flex items-center gap-2 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] cursor-pointer">
          <input
            type="checkbox"
            checked={tariff.is_active}
            onChange={(e) => onChange({ is_active: e.target.checked })}
            className="w-4 h-4 accent-[#FFB7B2]"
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
    <div className="space-y-5 font-outfit">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/95 dark:bg-[#24211E]/95 p-4 sm:p-5 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
          Landing'dagi narxlar va tarif paketlari. Faqat <b>faol</b> tariflar saytda koʻrinadi.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetToDefaults}
            className="px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-2xl hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] transition"
          >
            Default'ga Qaytarish
          </button>
          <button
            type="button"
            onClick={add}
            className="px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-2xl bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] transition flex items-center gap-1.5 shadow-soft-sm"
          >
            <Plus className="w-4 h-4 text-[#FF857F]" />
            Yangi Tarif
          </button>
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

      {savedMsg && (
        <div className="px-3.5 py-2 bg-[#E8EFE8] border border-stone-200 dark:border-stone-700 rounded-2xl text-xs font-bold text-[#292524] dark:text-stone-300 inline-block">
          ✓ {savedMsg}
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-16 bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-dashed border-stone-200 dark:border-stone-800 text-stone-400 text-xs font-medium">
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
