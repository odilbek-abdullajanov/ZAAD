import { useState, useRef, useEffect } from 'react'
import {
  Bell,
  ShoppingBag,
  BellRing,
  Receipt,
  Calendar,
  Sparkles,
  CheckCheck,
  Clock,
} from 'lucide-react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { api, Notification, NotificationCounts } from '@/lib/api'
import { cn } from '@/lib/utils'

interface NotificationBellProps {
  onEvent?: () => void
  ringSignal?: number
}

const audioBeep =
  'data:audio/wav;base64,UklGRiQEAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAEAAAAAP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A'

function getNotificationRoute(n: Notification): string | null {
  switch (n.type) {
    case 'new_order':
    case 'order_status_change':
      return n.related_order_id
        ? `/orders?focus=${n.related_order_id}`
        : '/orders'
    case 'reservation_request':
      return n.related_reservation_id
        ? `/reservations?focus=${n.related_reservation_id}`
        : '/reservations'
    case 'call_waiter':
    case 'request_bill':
      if (n.related_order_id) return `/orders?focus=${n.related_order_id}`
      if (n.related_table_id) return `/tables?focus=${n.related_table_id}`
      return '/tables'
    default:
      return null
  }
}

const NOTIF_CONFIG: Record<
  string,
  {
    icon: any
    label: string
    bg: string
    text: string
    badgeBg: string
  }
> = {
  call_waiter: {
    icon: BellRing,
    label: 'Ofitsiant',
    bg: 'bg-[#FFE4E1] dark:bg-rose-950/40 border-[#FFB7B2]/50 dark:border-rose-800/40',
    text: 'text-[#292524] dark:text-[#FFB7B2]',
    badgeBg: 'bg-[#FFE4E1] text-[#292524] dark:bg-rose-950/40 dark:text-[#FFB7B2]',
  },
  request_bill: {
    icon: Receipt,
    label: 'Hisob',
    bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/40',
    text: 'text-amber-800 dark:text-amber-300',
    badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
  },
  new_order: {
    icon: ShoppingBag,
    label: 'Buyurtma',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/40',
    text: 'text-emerald-800 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  order_status_change: {
    icon: Clock,
    label: 'Holat',
    bg: 'bg-stone-100 dark:bg-stone-800 border-stone-200/80 dark:border-stone-700',
    text: 'text-stone-700 dark:text-stone-300',
    badgeBg: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  },
  reservation_request: {
    icon: Calendar,
    label: 'Bron',
    bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/40',
    text: 'text-sky-800 dark:text-sky-300',
    badgeBg: 'bg-sky-100 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300',
  },
}

// Strips emojis and cleans excessive whitespace
function sanitizeText(text: string | null | undefined): string {
  if (!text) return ''
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Formats prices like "103000 so'm" into readable "103 000 so'm"
function formatMoneyInText(text: string): string {
  return text.replace(/(\d{4,})(?=\s*so['`ʻ]m)/gi, (match) => {
    return Number(match).toLocaleString('uz-UZ').replace(/,/g, ' ')
  })
}

// Human-friendly date formatting in Uzbek
function formatNotificationTime(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return dateStr

    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMinutes = Math.floor(diffMs / 60000)

    if (diffMinutes < 1) return 'Hozirgina'
    if (diffMinutes < 60) return `${diffMinutes} daq. oldin`

    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const timeStr = `${hours}:${minutes}`

    const isToday = date.toDateString() === now.toDateString()
    if (isToday) return `Bugun, ${timeStr}`

    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) {
      return `Kecha, ${timeStr}`
    }

    const monthsUz = [
      'yan',
      'fev',
      'mar',
      'apr',
      'may',
      'iyn',
      'iyl',
      'avg',
      'sen',
      'okt',
      'noy',
      'dek',
    ]
    const day = date.getDate()
    const month = monthsUz[date.getMonth()]
    return `${day}-${month}, ${timeStr}`
  } catch {
    return dateStr
  }
}

export function NotificationBell({ ringSignal = 0 }: NotificationBellProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const qc = useQueryClient()

  const { data: counts } = useQuery({
    queryKey: ['notif-counts'],
    queryFn: async () =>
      (await api.get<NotificationCounts>('/admin/notifications/counts')).data,
    refetchInterval: 30000,
  })

  const { data: notifs = [] } = useQuery({
    queryKey: ['notifs', open],
    queryFn: async () =>
      (
        await api.get<Notification[]>('/admin/notifications', {
          params: { limit: 20 },
        })
      ).data,
    enabled: open,
  })

  const markAllRead = useMutation({
    mutationFn: async () => {
      await api.post('/admin/notifications/mark-all-read')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notif-counts'] })
      qc.invalidateQueries({ queryKey: ['notifs'] })
    },
  })

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/admin/notifications/${id}/read`)
    },
    onMutate: async (id: string) => {
      qc.setQueryData<Notification[]>(['notifs', open], (old = []) =>
        old.map((n) =>
          n.id === id
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      )
      qc.setQueryData<NotificationCounts>(['notif-counts'], (old) =>
        old
          ? { ...old, unread: Math.max(0, old.unread - 1) }
          : { unread: 0, total: 0 }
      )
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['notif-counts'] })
      qc.invalidateQueries({ queryKey: ['notifs'] })
    },
  })

  useEffect(() => {
    if (ringSignal > 0) {
      try {
        audioRef.current?.play().catch(() => {})
      } catch {
        // ignore
      }
    }
  }, [ringSignal])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  const unread = counts?.unread ?? 0

  return (
    <div className="relative font-outfit" ref={ref}>
      <audio ref={audioRef} src={audioBeep} preload="auto" />

      {/* Bell Trigger Button - Non-bouncing, calm, clean */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Bildirishnomalar"
        className={cn(
          'relative p-2.5 rounded-2xl transition-all duration-200 border',
          open
            ? 'bg-[#FFE4E1] dark:bg-stone-800 border-[#FFB7B2]/60 text-[#292524] dark:text-[#FFB7B2] shadow-sm'
            : 'hover:bg-stone-100 dark:hover:bg-stone-800/60 border-transparent text-stone-600 dark:text-stone-300'
        )}
      >
        <Bell className="h-5 w-5 text-current" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-[#FF857F] text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-sm ring-2 ring-white dark:ring-stone-900 pointer-events-none">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown Container - Fully Opaque Solid White, Spacious */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2.5 w-[390px] sm:w-[430px] max-w-[calc(100vw-24px)] rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl z-50 overflow-hidden origin-top-right transition-all font-sans"
          style={{ backgroundColor: '#FFFFFF' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-100 dark:border-stone-800 bg-[#FAF9F5] dark:bg-stone-900/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-stone-200/60 dark:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-300 shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] font-outfit truncate">
                  Bildirishnomalar
                </h3>
                {unread > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/40 whitespace-nowrap shrink-0">
                    {unread} ta yangi
                  </span>
                )}
              </div>
            </div>

            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-[#292524] hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5 text-stone-500" />
                <span>Barchasini o'qish</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/80 custom-scrollbar">
            {notifs.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="w-12 h-12 bg-stone-50 dark:bg-stone-900 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-stone-200/60 dark:border-stone-800">
                  <Sparkles className="w-5 h-5 text-stone-400 dark:text-stone-500" />
                </div>
                <p className="text-xs text-stone-500 font-semibold">
                  {t('notifications.empty') || "Hozircha bildirishnomalar yo'q"}
                </p>
              </div>
            ) : (
              notifs.map((n) => {
                const route = getNotificationRoute(n)
                const config = NOTIF_CONFIG[n.type] || {
                  icon: Sparkles,
                  label: 'Xabar',
                  bg: 'bg-stone-100 dark:bg-stone-800 border-stone-200',
                  text: 'text-stone-600 dark:text-stone-300',
                  badgeBg: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
                }
                const Icon = config.icon
                const cleanTitle = sanitizeText(n.title)
                const cleanBody = formatMoneyInText(sanitizeText(n.body))
                const timeStr = formatNotificationTime(n.created_at)

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (!n.is_read) markRead.mutate(n.id)
                      setOpen(false)
                      if (route) {
                        navigate(route)
                      }
                    }}
                    className={cn(
                      'w-full text-left p-3.5 flex gap-3 items-start transition-colors',
                      !n.is_read
                        ? 'bg-[#FFF9F8] dark:bg-stone-900/60 hover:bg-[#FFF3F1] dark:hover:bg-stone-900'
                        : 'bg-white dark:bg-[#1E1B18] hover:bg-stone-50/80 dark:hover:bg-stone-900/40'
                    )}
                  >
                    {/* Icon container - Completely Steady (No bounce/pulse) */}
                    <div
                      className={cn(
                        'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border mt-0.5',
                        config.bg
                      )}
                    >
                      <Icon className={cn('w-4.5 h-4.5', config.text)} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4
                          className={cn(
                            'text-xs leading-snug break-words',
                            !n.is_read
                              ? 'font-bold text-[#292524] dark:text-[#FDFCF8]'
                              : 'font-semibold text-stone-700 dark:text-stone-300'
                          )}
                        >
                          {cleanTitle}
                        </h4>
                        <span className="text-[10px] text-stone-400 dark:text-stone-500 shrink-0 font-medium whitespace-nowrap mt-0.5">
                          {timeStr}
                        </span>
                      </div>

                      {cleanBody && (
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 leading-relaxed font-normal break-words">
                          {cleanBody}
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2 py-0.5 rounded-md border border-stone-200/50 dark:border-stone-700/50',
                            config.badgeBg
                          )}
                        >
                          {config.label}
                        </span>
                        {!n.is_read && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Yangi
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

