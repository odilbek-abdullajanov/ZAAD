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
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Global Telegram Broadcast</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Telegram Broadcast
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Barcha restoranlarning bot foydalanuvchilariga ommaviy xabar yuborish
          </p>
        </div>
      </div>

      {/* Warning Alert */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-soft-sm">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold">Diqqat:</strong> Ushbu xabar tanlangan barcha restoranlarning mijozlar botiga Telegram orqali yuboriladi. Jarayonni bekor qilib bo'lmaydi.
        </div>
      </div>

      {/* Form Container */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 space-y-5 shadow-soft-sm">
        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Xabar Matni (UZ) *
          </label>
          <textarea
            value={textUz}
            onChange={(e) => setTextUz(e.target.value)}
            rows={5}
            placeholder="Hurmatli mijoz, yaqinlashib kelayotgan bayramingiz bilan! ..."
            className="w-full p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-none font-outfit"
          />
          <div className="flex justify-between items-center text-xs text-[#78716C] dark:text-[#A8A29E] mt-1">
            <span>Telegram formati (HTML / Markdown) qo'llab-quvvatlanadi</span>
            <span>{textUz.length} / 4000 belgi</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
            Rus Tilida (Ixtiyoriy)
          </label>
          <textarea
            value={textRu}
            onChange={(e) => setTextRu(e.target.value)}
            rows={4}
            placeholder="Уважаемый клиент! ..."
            className="w-full p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-none font-outfit"
          />
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1">
            Bo'sh qoldirilsa, barcha mijozlarga UZ matn yuboriladi
          </p>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-2.5">
            Qabul Qiluvchi Restoranlar
          </label>
          <div className="space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer bg-stone-50 dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800">
              <input
                type="checkbox"
                checked={allRestaurants}
                onChange={(e) => setAllRestaurants(e.target.checked)}
                className="w-4 h-4 accent-[#FFB7B2]"
              />
              <span className="text-xs font-bold text-[#292524] dark:text-white">
                Barcha faol restoranlar ({activeRestaurants.length} ta)
              </span>
            </label>

            {!allRestaurants && (
              <div className="border border-stone-200 dark:border-stone-800 rounded-2xl p-3.5 space-y-1.5 max-h-56 overflow-y-auto bg-stone-50 dark:bg-stone-900/60">
                {activeRestaurants.map((r) => (
                  <label
                    key={r.id}
                    className="flex items-center gap-2.5 cursor-pointer p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedRids.includes(r.id)}
                      onChange={() => toggleRestaurant(r.id)}
                      className="w-4 h-4 accent-[#FFB7B2]"
                    />
                    <span className="text-xs font-medium text-[#292524] dark:text-stone-200">{r.name}</span>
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
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs sm:text-sm tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
          >
            <Send className="w-4 h-4" />
            <span>{send.isPending ? 'Yuborilmoqda...' : 'Xabarni Tarqatish'}</span>
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-[#E8EFE8] dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl p-5 flex items-start gap-3.5 shadow-soft-sm">
          <CheckCircle2 className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8]">Muvaffaqiyatli Yuborildi! 🎉</p>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
              {result.queued} ta foydalanuvchiga ({result.restaurants} ta restoran botlari orqali) xabar yetkazish navbatiga qo'yildi.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
