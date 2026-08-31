import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Plus, Save, Trash2, RotateCcw } from 'lucide-react'
import { api, type SocialLink, type SocialPlatform } from '../../lib/api'

const PLATFORM_OPTIONS: { value: SocialPlatform; label: string }[] = [
  { value: 'telegram', label: 'Telegram' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Telefon' },
  { value: 'website', label: 'Veb-sayt' },
  { value: 'custom', label: 'Boshqa' },
]

interface Props {
  initial: SocialLink[]
  defaults: SocialLink[]
}

function makeBlank(idx: number): SocialLink {
  return {
    platform: 'instagram',
    label_uz: '',
    label_ru: '',
    url: '',
    is_active: true,
    order_idx: idx,
  }
}

export default function SocialLinksTab({ initial, defaults }: Props) {
  const qc = useQueryClient()
  const [items, setItems] = useState<SocialLink[]>([])
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    setItems(initial.map((x, i) => ({ ...x, order_idx: i })))
  }, [initial])

  const save = useMutation({
    mutationFn: async () => {
      const payload = items.map((x, i) => ({ ...x, order_idx: i }))
      await api.patch('/super/landing/content', { social_links: payload })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing-content-admin'] })
      qc.invalidateQueries({ queryKey: ['landing-content'] })
      setSavedMsg('Aloqa havolalari saqlandi')
      setTimeout(() => setSavedMsg(null), 3000)
    },
  })

  const update = (idx: number, patch: Partial<SocialLink>) => {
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
  const resetToDefaults = () => {
    if (confirm('Standart havolalarga qaytamizmi?')) {
      setItems(defaults.map((x, i) => ({ ...x, order_idx: i })))
    }
  }

  return (
    <div className="space-y-5 font-outfit">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/95 dark:bg-[#24211E]/95 p-4 sm:p-5 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm">
        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
          Landing pastida (Footer va Contact) ko'rinadigan ijtimoiy tarmoq havolalari.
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
            Yangi Havola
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
          Havola yo'q. "Yangi havola" tugmasini bosing.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((link, idx) => (
            <div
              key={idx}
              className={`border rounded-[1.75rem] p-5 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm transition-all ${
                link.is_active ? 'border-stone-200/90 dark:border-stone-800' : 'border-stone-200/50 dark:border-stone-800/40 opacity-60'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    Platforma
                  </label>
                  <select
                    value={link.platform}
                    onChange={(e) =>
                      update(idx, { platform: e.target.value as SocialPlatform })
                    }
                    className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
                  >
                    {PLATFORM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-white dark:bg-stone-900 text-[#292524] dark:text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    🇺🇿 Nomi
                  </label>
                  <input
                    type="text"
                    value={link.label_uz}
                    onChange={(e) => update(idx, { label_uz: e.target.value })}
                    placeholder="Auto"
                    className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    🇷🇺 Nomi
                  </label>
                  <input
                    type="text"
                    value={link.label_ru}
                    onChange={(e) => update(idx, { label_ru: e.target.value })}
                    placeholder="Авто"
                    className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white focus:outline-none focus:border-[#FFB7B2]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    URL Havola
                  </label>
                  <input
                    type="text"
                    value={link.url}
                    onChange={(e) => update(idx, { url: e.target.value })}
                    placeholder="https://t.me/zaad_uz yoki @username"
                    className="w-full px-3.5 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl text-xs text-[#292524] dark:text-white font-mono focus:outline-none focus:border-[#FFB7B2]"
                  />
                </div>
                <div className="md:col-span-2 flex items-center gap-1.5 pt-5">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">
                    <input
                      type="checkbox"
                      checked={link.is_active}
                      onChange={(e) => update(idx, { is_active: e.target.checked })}
                      className="w-4 h-4 accent-[#FFB7B2]"
                    />
                    <span>Faol</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="ml-auto p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition"
                    title="Yuqoriga"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-30 transition"
                    title="Pastga"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Ushbu havolani oʻchirishni xohlaysizmi?')) remove(idx)
                    }}
                    className="p-1.5 text-rose-500 hover:text-rose-700 transition"
                    title="O'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
