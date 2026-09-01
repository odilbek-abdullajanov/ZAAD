import { useState, useRef, useEffect } from 'react'
import { Bell, ShoppingBag, BellRing, Receipt, Calendar, Sparkles } from 'lucide-react'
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

const NOTIF_ICONS: Record<string, any> = {
  new_order: ShoppingBag,
  order_status_change: ShoppingBag,
  call_waiter: BellRing,
  request_bill: Receipt,
  reservation_request: Calendar,
}

const NOTIF_COLORS: Record<string, { bg: string; text: string }> = {
  new_order: { bg: 'bg-[#FFE4E1] dark:bg-stone-800', text: 'text-[#292524] dark:text-[#FFB7B2]' },
  order_status_change: { bg: 'bg-stone-100 dark:bg-stone-800', text: 'text-[#292524] dark:text-stone-300' },
  call_waiter: { bg: 'bg-[#FFE4E1] dark:bg-stone-800', text: 'text-[#292524] dark:text-[#FFB7B2] animate-bounce' },
  request_bill: { bg: 'bg-stone-100 dark:bg-stone-800', text: 'text-[#292524] dark:text-stone-300' },
  reservation_request: { bg: 'bg-[#FFE4E1] dark:bg-stone-800', text: 'text-[#292524] dark:text-[#FFB7B2]' },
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
    queryFn: async () => (await api.get<NotificationCounts>('/admin/notifications/counts')).data,
    refetchInterval: 30000,
  })

  const { data: notifs = [] } = useQuery({
    queryKey: ['notifs', open],
    queryFn: async () =>
      (await api.get<Notification[]>('/admin/notifications', { params: { limit: 20 } })).data,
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
        old.map((n) => (n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n))
      )
      qc.setQueryData<NotificationCounts>(['notif-counts'], (old) =>
        old ? { ...old, unread: Math.max(0, old.unread - 1) } : { unread: 0, total: 0 }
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
      
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative p-2.5 rounded-2xl transition-all duration-300 border",
          open 
            ? "bg-[#FFE4E1] dark:bg-stone-800 border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] shadow-soft-sm" 
            : "hover:bg-black/5 dark:hover:bg-white/5 border-transparent text-[#78716C] dark:text-stone-400"
        )}
      >
        <Bell className={cn("h-5 w-5 transition-transform duration-300", open && "scale-105")} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-[#FF857F] text-white text-[9px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-soft-sm ring-2 ring-white dark:ring-stone-900 animate-pulse">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2.5 w-85 bg-white/95 dark:bg-[#24211E]/95 backdrop-blur-xl border border-stone-200/90 dark:border-stone-800 shadow-soft-xl rounded-[2rem] z-50 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-300 origin-top-right">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30">
            <div className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] flex items-center gap-1.5">
              <span>{t('notifications.title')}</span>
              {unread > 0 && (
                <span className="text-[10px] bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] px-2 py-0.5 rounded-full font-bold border border-[#FFB7B2]/40">
                  {unread} yangi
                </span>
              )}
            </div>
            <button
              onClick={() => markAllRead.mutate()}
              disabled={unread === 0}
              className="text-xs font-semibold text-[#292524] dark:text-[#FFB7B2] hover:opacity-85 disabled:opacity-40 transition-opacity"
            >
              {t('notifications.mark_all_read')}
            </button>
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800 custom-scrollbar">
            {notifs.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="w-12 h-12 bg-stone-50 dark:bg-stone-900 rounded-full flex items-center justify-center mx-auto mb-3 border border-stone-200 dark:border-stone-800">
                  <Sparkles className="w-5 h-5 text-stone-400 dark:text-stone-500" />
                </div>
                <p className="text-xs text-[#78716C] dark:text-stone-500 font-medium">
                  {t('notifications.empty')}
                </p>
              </div>
            ) : (
              notifs.map((n) => {
                const route = getNotificationRoute(n)
                const Icon = NOTIF_ICONS[n.type] || Sparkles
                const color = NOTIF_COLORS[n.type] || { bg: 'bg-stone-100', text: 'text-stone-500' }

                return (
                  <button
                    key={n.id}
                    onClick={() => {
                      if (!n.is_read) markRead.mutate(n.id)
                      if (route) {
                        setOpen(false)
                        navigate(route)
                      }
                    }}
                    className={cn(
                      'w-full text-left p-3.5 flex gap-3 items-start transition-all hover:bg-stone-50 dark:hover:bg-stone-900/50',
                      !n.is_read ? 'bg-[#FFE4E1]/10 dark:bg-stone-900/40' : 'opacity-75'
                    )}
                  >
                    {/* Icon container */}
                    <div className={cn("w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border border-stone-200/60 dark:border-stone-700", color.bg)}>
                      <Icon className={cn("w-4.5 h-4.5", color.text)} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className={cn("text-xs leading-normal truncate", !n.is_read ? "font-bold text-[#292524] dark:text-[#FDFCF8]" : "font-medium text-[#78716C] dark:text-stone-400")}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#FF857F] shrink-0" />
                        )}
                      </div>
                      
                      {n.body && (
                        <p className="text-[11px] text-[#78716C] dark:text-stone-400 truncate mt-0.5 leading-relaxed font-medium">
                          {n.body}
                        </p>
                      )}

                      <p className="text-[10px] text-stone-400 dark:text-stone-500 mt-1 font-semibold">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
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
