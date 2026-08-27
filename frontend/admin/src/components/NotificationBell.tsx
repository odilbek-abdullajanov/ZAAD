import { useState, useRef, useEffect, useMemo } from 'react'
import { Bell, ShoppingBag, BellRing, Receipt, Calendar, Sparkles } from 'lucide-react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { api, Notification, NotificationCounts } from '@/lib/api'
import { Button } from '@/components/ui/button'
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
  new_order: { bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-500' },
  order_status_change: { bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-500' },
  call_waiter: { bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-500 animate-bounce' },
  request_bill: { bg: 'bg-purple-500/10 dark:bg-purple-500/20', text: 'text-purple-500' },
  reservation_request: { bg: 'bg-pink-500/10 dark:bg-pink-500/20', text: 'text-pink-500' },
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
    refetchInterval: 30000, // check every 30s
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
    onSuccess: () => {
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
    <div className="relative" ref={ref}>
      <audio ref={audioRef} src={audioBeep} preload="auto" />
      
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "relative p-2.5 rounded-2xl transition-all duration-300 border",
          open 
            ? "bg-accent/15 border-accent/20 text-accent shadow-inner" 
            : "hover:bg-black/5 dark:hover:bg-white/5 border-transparent text-gray-600 dark:text-gray-400"
        )}
      >
        <Bell className={cn("h-5 w-5 transition-transform duration-300", open && "scale-105")} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-[0_0_8px_rgba(239,68,68,0.5)] ring-2 ring-white dark:ring-zinc-900 animate-pulse">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2.5 w-85 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl border border-gray-200/50 dark:border-zinc-800/50 shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] rounded-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-300 origin-top-right">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100 dark:border-zinc-800/50 bg-gray-50/50 dark:bg-zinc-900/30">
            <div className="font-bold text-sm text-gray-800 dark:text-text flex items-center gap-1.5">
              <span>{t('notifications.title')}</span>
              {unread > 0 && (
                <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-bold">
                  {unread} yangi
                </span>
              )}
            </div>
            <button
              onClick={() => markAllRead.mutate()}
              disabled={unread === 0}
              className="text-xs font-semibold text-accent hover:opacity-85 disabled:opacity-40 transition-opacity"
            >
              {t('notifications.mark_all_read')}
            </button>
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-gray-100/60 dark:divide-zinc-900/60 custom-scrollbar">
            {notifs.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="w-12 h-12 bg-gray-50 dark:bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-3 border border-gray-100 dark:border-zinc-800/40">
                  <Sparkles className="w-5 h-5 text-gray-400 dark:text-zinc-500" />
                </div>
                <p className="text-xs text-gray-400 dark:text-zinc-500 font-medium">
                  {t('notifications.empty')}
                </p>
              </div>
            ) : (
              notifs.map((n) => {
                const route = getNotificationRoute(n)
                const Icon = NOTIF_ICONS[n.type] || Sparkles
                const color = NOTIF_COLORS[n.type] || { bg: 'bg-gray-100', text: 'text-gray-500' }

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
                      'w-full text-left p-3.5 flex gap-3 items-start transition-all hover:bg-gray-50/50 dark:hover:bg-zinc-900/30 hover:translate-x-0.5',
                      !n.is_read ? 'bg-accent/[0.03] dark:bg-accent/[0.01]' : 'opacity-75'
                    )}
                  >
                    {/* Icon container */}
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-transparent", color.bg)}>
                      <Icon className={cn("w-4.5 h-4.5", color.text)} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className={cn("text-xs leading-normal truncate", !n.is_read ? "font-bold text-gray-800 dark:text-text" : "font-semibold text-gray-500 dark:text-text-muted")}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0 shadow-[0_0_6px_var(--accent-color)]" />
                        )}
                      </div>
                      
                      {n.body && (
                        <p className="text-[11px] text-gray-400 dark:text-zinc-500 truncate mt-0.5 leading-relaxed font-medium">
                          {n.body}
                        </p>
                      )}

                      <p className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1 font-semibold">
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
