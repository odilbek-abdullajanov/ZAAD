import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Clock,
  ChefHat,
  ArrowRight,
  CheckCircle2,
  Flame,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Store,
  Layers
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface OrderItem {
  menu_item_id: string
  name_uz: string
  name_ru: string
  price: string
  qty: number
}

interface KdsOrder {
  id: string
  order_number: number
  status: 'confirmed' | 'cooking' | 'ready'
  items: OrderItem[]
  total_amount: string
  prep_minutes: number | null
  note: string | null
  customer_name: string | null
  table_id: string | null
  room_id: string | null
  table_number: number | null
  room_name: string | null
  created_at: string
  confirmed_at: string | null
  ready_at: string | null
}

const COLUMNS: {
  status: KdsOrder['status']
  title: string
  icon: string
  headerBg: string
  badgeBg: string
  borderAccent: string
}[] = [
  {
    status: 'confirmed',
    title: 'Yangi Buyurtmalar',
    icon: '⚡',
    headerBg: 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300',
    badgeBg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    borderAccent: 'border-blue-200 dark:border-blue-900/60',
  },
  {
    status: 'cooking',
    title: 'Tayyorlanmoqda',
    icon: '🍳',
    headerBg: 'bg-amber-50/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
    badgeBg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    borderAccent: 'border-amber-200 dark:border-amber-900/60',
  },
  {
    status: 'ready',
    title: 'Tayyor (Olib ketish)',
    icon: '🛎️',
    headerBg: 'bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    borderAccent: 'border-emerald-200 dark:border-emerald-900/60',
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
  const place =
    order.table_number != null
      ? `Stol #${order.table_number}`
      : order.room_name
      ? `VIP: ${order.room_name}`
      : 'Online Buyurtma'

  const overdue =
    order.prep_minutes != null && elapsed > order.prep_minutes && order.status !== 'ready'
  const isUrgent = elapsed > 20 && order.status !== 'ready'

  return (
    <div
      className={cn(
        'p-5 rounded-3xl bg-white dark:bg-zinc-900 border transition-all duration-300 space-y-4 shadow-sm hover:shadow-md',
        overdue || isUrgent
          ? 'border-rose-300 dark:border-rose-700/60 bg-rose-50/30 dark:bg-rose-950/20 ring-2 ring-rose-400/20'
          : 'border-slate-200/90 dark:border-zinc-800'
      )}
    >
      {/* Card Header: Order # + Table + Timer */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-zinc-800">
        <div>
          <div className="text-2xl font-black font-manrope text-slate-900 dark:text-white leading-tight">
            #{order.order_number}
          </div>
          <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide mt-0.5">
            {place}
          </div>
        </div>

        <div
          className={cn(
            'text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 border',
            isUrgent || overdue
              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse font-black'
              : elapsed > 10
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{elapsed} daq</span>
          {order.prep_minutes ? <span className="opacity-60">/ {order.prep_minutes}m</span> : null}
        </div>
      </div>

      {/* Items List */}
      <ul className="text-xs space-y-2 font-medium">
        {order.items.map((it, i) => (
          <li
            key={i}
            className="flex justify-between items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/40"
          >
            <span className="truncate font-bold text-slate-800 dark:text-zinc-100 text-sm">
              {it.name_uz || it.name_ru}
            </span>
            <span className="font-black px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs shrink-0 border border-emerald-500/20">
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
          'w-full py-4 rounded-2xl text-xs font-black uppercase tracking-wider shadow-sm transition-all duration-200 active:scale-98',
          order.status === 'confirmed' &&
            'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20',
          order.status === 'cooking' &&
            'bg-amber-500 hover:bg-amber-600 text-black shadow-amber-500/20',
          order.status === 'ready' &&
            'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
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
    <div className="space-y-6 max-w-7xl mx-auto font-inter">
      <audio
        ref={audioRef}
        src="data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="
        preload="auto"
      />

      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-black flex items-center justify-center shadow-lg shadow-emerald-500/20 font-bold shrink-0">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black font-manrope text-slate-900 dark:text-white">
                Oshxona Ekrani (KDS)
              </h1>
              {totalActive > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black border border-emerald-300 dark:border-emerald-800 animate-pulse">
                  {totalActive} ta faol
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
              ZAAD Real-vaqtli Oshpaz Boshqaruv Tizimi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="rounded-xl border-slate-200 dark:border-zinc-800 text-xs font-bold gap-1.5"
            title={soundEnabled ? "Ovozni o'chirish" : "Ovozni yoqish"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span className="hidden sm:inline">{soundEnabled ? "Ovoz: Yoqiq" : "Ovoz: O'chiq"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
            className="rounded-xl border-slate-200 dark:border-zinc-800 text-xs font-bold gap-1.5"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Kichraytirish" : "To'liq Ekran"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="rounded-xl bg-slate-900 text-white dark:bg-white dark:text-black hover:bg-slate-800 text-xs font-bold gap-1.5"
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
              className={cn(
                'rounded-3xl p-4 sm:p-5 space-y-4 min-h-[520px] border transition-all duration-200 bg-slate-100/70 dark:bg-zinc-950/70 shadow-sm',
                col.borderAccent
              )}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-2 pb-3 border-b border-slate-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="text-base">{col.icon}</span>
                  <h2 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                    {col.title}
                  </h2>
                </div>
                <span className={cn('px-3 py-1 rounded-full text-xs font-black border', col.badgeBg)}>
                  {list.length}
                </span>
              </div>

              {/* Cards List */}
              <div className="space-y-4">
                {list.length === 0 ? (
                  <div className="text-center py-20 text-xs text-slate-400 dark:text-zinc-500 font-semibold bg-white/50 dark:bg-zinc-900/50 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800">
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
