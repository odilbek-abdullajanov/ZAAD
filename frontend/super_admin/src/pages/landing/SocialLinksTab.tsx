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
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white/90 dark:bg-zinc-950/80 p-4 sm:p-5 rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm">
        <p className="text-xs text-slate-600 dark:text-zinc-400">
          Landing pastida (Footer va Contact) ko'rinadigan ijtimoiy tarmoq havolalari.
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
            Yangi Havola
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
          Havola yo'q. "Yangi havola" tugmasini bosing.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((link, idx) => (
            <div
              key={idx}
              className={`border rounded-2xl p-5 bg-white/90 dark:bg-zinc-950/80 shadow-sm transition-all ${
                link.is_active ? 'border-slate-200/90 dark:border-white/10' : 'border-slate-200/50 dark:border-white/5 opacity-60'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    Platforma
                  </label>
                  <select
                    value={link.platform}
                    onChange={(e) =>
                      update(idx, { platform: e.target.value as SocialPlatform })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
                  >
                    {PLATFORM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-white dark:bg-zinc-900 text-slate-900 dark:text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    🇺🇿 Nomi
                  </label>
                  <input
                    type="text"
                    value={link.label_uz}
                    onChange={(e) => update(idx, { label_uz: e.target.value })}
                    placeholder="Auto"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    🇷🇺 Nomi
                  </label>
                  <input
                    type="text"
                    value={link.label_ru}
                    onChange={(e) => update(idx, { label_ru: e.target.value })}
                    placeholder="Авто"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#10b981]"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    URL Havola
                  </label>
                  <input
                    type="text"
                    value={link.url}
                    onChange={(e) => update(idx, { url: e.target.value })}
                    placeholder="https://t.me/zaad_uz yoki @username"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#10b981]"
                  />
                </div>
                <div className="md:col-span-2 flex items-center gap-1.5 pt-5">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={link.is_active}
                      onChange={(e) => update(idx, { is_active: e.target.checked })}
                      className="w-4 h-4 accent-[#10b981]"
                    />
                    <span>Faol</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="ml-auto p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 transition"
                    title="Yuqoriga"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 transition"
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
