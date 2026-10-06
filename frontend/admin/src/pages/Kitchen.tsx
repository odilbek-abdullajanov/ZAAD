import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ChefHat,
  Clock,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  CheckCircle2,
  ArrowRight,
  Flame,
  Utensils,
  Sparkles,
  RefreshCw,
  Truck,
} from 'lucide-react'
import { UzumTezkorLogo, YandexEatsLogo } from '@/components/BrandLogos'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface KdsOrderItem {
  name_uz?: string
  name_ru?: string
  qty: number
}

export interface KdsOrder {
  id: string
  order_number: number
  table_number?: number | null
  room_name?: string | null
  service_type?: 'dine_in' | 'takeaway' | 'delivery'
  delivery_metadata?: {
    provider?: string
    external_order_id?: string
    courier_name?: string
    courier_phone?: string
    delivery_address?: string
  } | null
  status: 'confirmed' | 'cooking' | 'ready'
  prep_minutes?: number | null
  note?: string | null
  created_at: string
  items: KdsOrderItem[]
}

const COLUMNS: {
  status: KdsOrder['status']
  title: string
  icon: string
  badgeBg: string
}[] = [
  {
    status: 'confirmed',
    title: 'Yangi Buyurtmalar',
    icon: '⚡',
    badgeBg: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40 dark:bg-stone-800 dark:text-[#FFB7B2]',
  },
  {
    status: 'cooking',
    title: 'Tayyorlanmoqda',
    icon: '🍳',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
  },
  {
    status: 'ready',
    title: 'Tayyor (Olib ketish)',
    icon: '🛎️',
    badgeBg: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:bg-stone-800 dark:text-[#FDFCF8]',
  },
]

function useElapsed(startISO: string) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(id)
  }, [])
  const start = new Date(startISO).getTime()
  const mins = Math.max(0, Math.floor((now - start) / 60000))
  return mins
}

function OrderCard({
  order,
  onAdvance,
  loading,
}: {
  order: KdsOrder
  onAdvance: () => void
  loading: boolean
}) {
  const elapsed = useElapsed(order.created_at)
  
  const isDelivery = order.service_type === 'delivery' || !!order.delivery_metadata
  const deliveryProvider = order.delivery_metadata?.provider || (isDelivery ? 'internal' : null)
  const externalId = order.delivery_metadata?.external_order_id

  let place =
    order.table_number != null
      ? `Stol #${order.table_number}`
      : order.room_name
      ? `VIP: ${order.room_name}`
      : 'Online Buyurtma'

  if (isDelivery) {
    if (deliveryProvider === 'uzum_tezkor') {
      place = `Uzum Tezkor ${externalId ? `#${externalId}` : ''}`
    } else if (deliveryProvider === 'yandex_eats') {
      place = `Yandex Eats ${externalId ? `#${externalId}` : ''}`
    } else {
      place = `Yetkazib Berish ${externalId ? `#${externalId}` : ''}`
    }
  }

  const overdue =
    order.prep_minutes != null && elapsed > order.prep_minutes && order.status !== 'ready'
  const isUrgent = elapsed > 20 && order.status !== 'ready'

  return (
    <div
      className={cn(
        'p-5 rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border transition-all duration-300 space-y-4 shadow-soft-sm hover:shadow-soft-md',
        isDelivery && deliveryProvider === 'uzum_tezkor' && 'border-purple-200/80 dark:border-purple-900/50',
        isDelivery && deliveryProvider === 'yandex_eats' && 'border-yellow-200/80 dark:border-yellow-900/50',
        (overdue || isUrgent) &&
          'border-rose-300 dark:border-rose-700/60 bg-rose-50/30 dark:bg-rose-950/20'
      )}
    >
      {/* Card Header: Order # + Table/Delivery + Timer */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-[#292524] dark:text-[#FDFCF8] leading-tight">
              #{order.order_number}
            </span>
            {isDelivery && (
              <span className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1",
                deliveryProvider === 'uzum_tezkor' && "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300",
                deliveryProvider === 'yandex_eats' && "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/70 dark:text-yellow-300",
                deliveryProvider === 'internal' && "bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2]"
              )}>
                {deliveryProvider === 'uzum_tezkor' ? (
                  <>
                    <UzumTezkorLogo className="w-3 h-3 rounded-sm p-0.5" />
                    <span>Uzum</span>
                  </>
                ) : deliveryProvider === 'yandex_eats' ? (
                  <>
                    <YandexEatsLogo className="w-3 h-3 rounded-sm p-0.5" />
                    <span>Yandex</span>
                  </>
                ) : (
                  <>
                    <Truck className="w-3 h-3" />
                    <span>Dostavka</span>
                  </>
                )}
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-[#292524] dark:text-[#FFB7B2] uppercase tracking-wide mt-0.5">
            {place}
          </div>
        </div>

        <div
          className={cn(
            'text-xs px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 border',
            isUrgent || overdue
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border-rose-200 animate-pulse font-bold'
              : elapsed > 10
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200'
              : 'bg-stone-100 text-[#78716C] dark:bg-stone-800 dark:text-stone-300 border-stone-200 dark:border-stone-700'
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{elapsed} daq</span>
          {order.prep_minutes ? <span className="opacity-60">/ {order.prep_minutes}m</span> : null}
        </div>
      </div>

      {/* Delivery Destination info if present */}
      {isDelivery && order.delivery_metadata?.delivery_address && (
        <div className="text-xs px-3 py-2 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 text-purple-900 dark:text-purple-200 font-medium">
          <span className="font-bold">📍 Manzil: </span>
          <span className="truncate">{order.delivery_metadata.delivery_address}</span>
        </div>
      )}

      {/* Items List */}
      <ul className="text-xs space-y-2 font-medium">
        {order.items.map((it, i) => (
          <li
            key={i}
            className="flex justify-between items-center gap-3 p-2.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-800"
          >
            <span className="truncate font-bold text-[#292524] dark:text-stone-100 text-sm">
              {it.name_uz || it.name_ru}
            </span>
            <span className="font-bold px-2.5 py-1 rounded-xl bg-[#FFE4E1] text-[#292524] text-xs shrink-0">
              x{it.qty}
            </span>
          </li>
        ))}
      </ul>

      {/* Special Note */}
      {order.note && (
        <div className="text-xs p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-semibold flex items-center gap-2">
          <span>📝</span>
          <span className="truncate">{order.note}</span>
        </div>
      )}

      {/* Action Button */}
      <Button
        onClick={onAdvance}
        disabled={loading}
        className={cn(
          'w-full py-4 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-soft transition-all duration-200 active:scale-98',
          order.status === 'confirmed' &&
            'bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524]',
          order.status === 'cooking' &&
            'bg-amber-500 hover:bg-amber-600 text-black',
          order.status === 'ready' &&
            'bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524]'
        )}
      >
        {order.status === 'confirmed' && (
          <>
            <ChefHat className="w-4 h-4 mr-2" />
            Tayyorlashni Boshlash 🍳
          </>
        )}
        {order.status === 'cooking' && (
          <>
            <ArrowRight className="w-4 h-4 mr-2" />
            Tayyor Deb Belgilash 🛎️
          </>
        )}
        {order.status === 'ready' && (
          <>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Mijozga Yetkazildi ✓
          </>
        )}
      </Button>
    </div>
  )
}

export function KitchenPage() {
  const qc = useQueryClient()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const prevIdsRef = useRef<Set<string>>(new Set())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const { data = [], refetch, isRefetching } = useQuery<KdsOrder[]>({
    queryKey: ['kitchen-orders'],
    queryFn: async () => (await api.get<KdsOrder[]>('/admin/kitchen/orders')).data,
    refetchInterval: 6000,
    refetchIntervalInBackground: true,
  })

  const advance = useMutation({
    mutationFn: async (id: string) =>
      (await api.post<KdsOrder>(`/admin/kitchen/orders/${id}/advance`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['kitchen-orders'] }),
  })

  useEffect(() => {
    if (!data) return
    const newIds = new Set(data.map((o) => o.id))
    const prev = prevIdsRef.current
    const hasNew = data.some((o) => !prev.has(o.id))
    if (prev.size > 0 && hasNew && soundEnabled) {
      try {
        audioRef.current?.play().catch(() => {})
      } catch {}
    }
    prevIdsRef.current = newIds
  }, [data, soundEnabled])

  const grouped = useMemo(() => {
    const g: Record<KdsOrder['status'], KdsOrder[]> = {
      confirmed: [],
      cooking: [],
      ready: [],
    }
    for (const o of data ?? []) {
      if (o.status in g) g[o.status].push(o)
    }
    return g
  }, [data])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {})
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {})
    }
  }

  const totalActive = (grouped.confirmed?.length || 0) + (grouped.cooking?.length || 0)

  return (
    <div className="space-y-6 w-full font-outfit pb-24">

      <audio
        ref={audioRef}
        src="data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="
        preload="auto"
      />

      {/* Top Header Card Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFE4E1] text-[#292524] flex items-center justify-center shadow-soft-sm font-bold shrink-0">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#292524] dark:text-[#FDFCF8]">
                Oshxona Ekrani (KDS)
              </h1>
              {totalActive > 0 && (
                <span className="px-3 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] text-xs font-bold border border-[#FFB7B2]/40 animate-pulse">
                  {totalActive} ta faol
                </span>
              )}
            </div>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium mt-0.5">
              ZAAD Real-vaqtli Oshpaz Boshqaruv Tizimi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="rounded-2xl border-stone-200 dark:border-stone-800 text-xs font-semibold gap-1.5"
            title={soundEnabled ? "Ovozni o'chirish" : "Ovozni yoqish"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" /> : <VolumeX className="w-4 h-4 text-stone-400" />}
            <span className="hidden sm:inline">{soundEnabled ? "Ovoz: Yoqiq" : "Ovoz: O'chiq"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="rounded-2xl border-stone-200 dark:border-stone-800 text-xs font-semibold gap-1.5"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Kichraytirish" : "To'liq Ekran"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="rounded-2xl bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] hover:bg-[#3d3835] text-xs font-bold gap-1.5 shadow-soft"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefetching && 'animate-spin')} />
            <span>Yangilash</span>
          </Button>
        </div>
      </div>

      {/* 3 Status Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {COLUMNS.map((col) => {
          const list = grouped[col.status] || []
          return (
            <div
              key={col.status}
              className="rounded-[2.5rem] p-5 sm:p-6 space-y-4 min-h-[520px] border border-stone-200/90 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/70 shadow-soft-sm"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-2 pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <span className="text-base">{col.icon}</span>
                  <h2 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] uppercase tracking-wider">
                    {col.title}
                  </h2>
                </div>
                <span className={cn('px-3 py-1 rounded-full text-xs font-bold border', col.badgeBg)}>
                  {list.length}
                </span>
              </div>

              {/* Cards List */}
              <div className="space-y-4">
                {list.length === 0 ? (
                  <div className="text-center py-20 text-xs text-[#78716C] dark:text-stone-400 font-semibold bg-white/50 dark:bg-[#24211E]/50 rounded-2xl border border-dashed border-stone-200 dark:border-stone-800">
                    Hozircha buyurtma yo'q
                  </div>
                ) : (
                  list.map((o) => (
                    <OrderCard
                      key={o.id}
                      order={o}
                      loading={advance.isPending}
                      onAdvance={() => advance.mutate(o.id)}
                    />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
