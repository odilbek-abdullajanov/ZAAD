import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Megaphone, Send, AlertTriangle, Building2 } from 'lucide-react'
import { api, type BroadcastResult, type Restaurant } from '../lib/api'

export default function BroadcastPage() {
  const [textUz, setTextUz] = useState('')
  const [textRu, setTextRu] = useState('')
  const [selectedRids, setSelectedRids] = useState<string[]>([])
  const [allRestaurants, setAllRestaurants] = useState(true)
  const [result, setResult] = useState<BroadcastResult | null>(null)

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants'],
    queryFn: async () =>
      (await api.get<Restaurant[]>('/super/restaurants')).data,
  })

  const activeRestaurants = restaurants.filter((r) => r.status === 'active')

  const send = useMutation({
    mutationFn: async () => {
      const body: Record<string, unknown> = {
        text_uz: textUz.trim(),
        text_ru: textRu.trim() || textUz.trim(),
      }
      if (!allRestaurants && selectedRids.length > 0) {
        body.restaurant_ids = selectedRids
      }
      const { data } = await api.post<BroadcastResult>(
        '/super/broadcast',
        body
      )
      return data
    },
    onSuccess: (data) => {
      setResult(data)
      setTextUz('')
      setTextRu('')
    },
  })

  const toggleRestaurant = (id: string) => {
    setSelectedRids((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id]
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Megaphone className="w-3.5 h-3.5" />
            <span>GLOBAL TELEGRAM BROADCAST</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Telegram Broadcast
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Barcha restoranlarning bot foydalanuvchilariga ommaviy xabar yuborish
          </p>
        </div>
      </div>

      {/* Warning Alert */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-xs font-medium text-amber-800 dark:text-amber-300 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold font-manrope">Diqqat:</strong> Ushbu xabar tanlangan barcha restoranlarning mijozlar botiga Telegram orqali yuboriladi. Jarayonni bekor qilib bo'lmaydi.
        </div>
      </div>

      {/* Form Container */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 sm:p-8 space-y-5 shadow-sm">
        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Xabar Matni (UZ) *
          </label>
          <textarea
            value={textUz}
            onChange={(e) => setTextUz(e.target.value)}
            rows={5}
            placeholder="Hurmatli mijoz, yaqinlashib kelayotgan bayramingiz bilan! ..."
            className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all resize-none"
          />
          <div className="flex justify-between items-center text-xs font-mono text-slate-400 dark:text-zinc-500 mt-1">
            <span>Telegram formati (HTML / Markdown) qo'llab-quvvatlanadi</span>
            <span>{textUz.length} / 4000 belgi</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
            Rus Tilida (Ixtiyoriy)
          </label>
          <textarea
            value={textRu}
            onChange={(e) => setTextRu(e.target.value)}
            rows={4}
            placeholder="Уважаемый клиент! ..."
            className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all resize-none"
          />
          <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 font-mono">
            Bo'sh qoldirilsa, barcha mijozlarga UZ matn yuboriladi
          </p>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-2.5">
            Qabul Qiluvchi Restoranlar
          </label>
          <div className="space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer bg-slate-50 dark:bg-zinc-900/70 p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/5">
              <input
                type="checkbox"
                checked={allRestaurants}
                onChange={(e) => setAllRestaurants(e.target.checked)}
                className="w-4 h-4 accent-[#10b981]"
              />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Barcha faol restoranlar ({activeRestaurants.length} ta)
              </span>
            </label>

            {!allRestaurants && (
              <div className="border border-slate-200 dark:border-white/10 rounded-2xl p-3.5 space-y-1.5 max-h-56 overflow-y-auto bg-slate-50 dark:bg-zinc-900/40">
                {activeRestaurants.map((r) => (
                  <label
                    key={r.id}
                    className="flex items-center gap-2.5 cursor-pointer p-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedRids.includes(r.id)}
                      onChange={() => toggleRestaurant(r.id)}
                      className="w-4 h-4 accent-[#10b981]"
                    />
                    <span className="text-xs font-medium text-slate-800 dark:text-zinc-200">{r.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pt-3">
          <button
            type="button"
            onClick={() => {
              if (
                confirm(
                  `Xabar yuborilsinmi? ${
                    allRestaurants
                      ? 'Barcha faol restoranlar'
                      : `${selectedRids.length} ta tanlangan restoran`
                  } mijozlariga yuboriladi.`
                )
              )
                send.mutate()
            }}
            disabled={
              send.isPending ||
              !textUz.trim() ||
              (!allRestaurants && selectedRids.length === 0)
            }
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
          >
            <Send className="w-4 h-4" />
            <span>{send.isPending ? 'Yuborilmoqda...' : 'Xabarni Tarqatish'}</span>
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 flex items-start gap-3.5">
          <CheckCircle2 className="w-5 h-5 text-[#10b981] shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold font-manrope text-sm text-slate-900 dark:text-white">Muvaffaqiyatli Yuborildi! 🎉</p>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5 font-mono">
              {result.queued} ta foydalanuvchiga ({result.restaurants} ta restoran botlari orqali) xabar yetkazish navbatiga qo'yildi.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
