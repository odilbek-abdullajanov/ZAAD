import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCircle2, ChefHat, Clock, Receipt, XCircle } from 'lucide-react'

import Header from '../components/Header'
import Spinner from '../components/Spinner'
import ReviewWidget from '../components/ReviewWidget'
import SpinWheel from '../components/SpinWheel'
import { callWaiter, fetchOrder, requestBill, fetchRestaurantInfo, bringOrder } from '../lib/api'
import { useRestaurantTheme } from '../lib/theme'
import { MESSAGES, formatPrice, pickName, useLang } from '../lib/i18n'
import {
  clearPrevStatus,
  getPrevStatus,
  notifyOrderReady,
  setPrevStatus,
} from '../lib/notifications'
import { clearCartStorage } from '../lib/cart'
import type { OrderStatus } from '../lib/types'

type MsgKey = keyof typeof MESSAGES

const STATUS_KEYS: Record<OrderStatus, MsgKey> = {
  pending: 'status_pending',
  confirmed: 'status_confirmed',
  cooking: 'status_cooking',
  ready: 'status_ready',
  completed: 'status_completed',
  cancelled: 'status_cancelled',
  scheduled: 'status_scheduled',
}

const STATUS_COLORS: Record<OrderStatus, { bg: string; border: string; icon: string }> = {
  pending:   { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: '#f59e0b' },
  confirmed: { bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.2)', icon: '#3b82f6' },
  cooking:   { bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)', icon: '#f97316' },
  ready:     { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', icon: '#10b981' },
  completed: { bg: 'var(--surface-muted)',   border: 'var(--border-color)',   icon: 'var(--text-tertiary)' },
  cancelled: { bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.2)',   icon: '#ef4444' },
  scheduled: { bg: 'rgba(139,92,246,0.08)',  border: 'rgba(139,92,246,0.2)',  icon: '#8b5cf6' },
}

const STATUS_ICONS: Record<OrderStatus, ReactNode> = {
  pending: <Clock className="w-5 h-5" />,
  confirmed: <CheckCircle2 className="w-5 h-5" />,
  cooking: <ChefHat className="w-5 h-5" />,
  ready: <CheckCircle2 className="w-5 h-5" />,
  completed: <CheckCircle2 className="w-5 h-5" />,
  cancelled: <XCircle className="w-5 h-5" />,
  scheduled: <Clock className="w-5 h-5" />,
}

export default function OrderStatusPage() {
  const params = useParams()
  const navigate = useNavigate()
  const { lang, setLang, t } = useLang()
  const [toast, setToast] = useState<string | null>(null)

  const rid = params.rid as string
  const orderId = params.orderId as string

  const orderQuery = useQuery({
    queryKey: ['order', rid, orderId],
    queryFn: () => fetchOrder(rid, orderId),
    enabled: !!rid && !!orderId,
    refetchInterval: (q) => {
      const status = q.state.data?.status
      if (status === 'completed' || status === 'cancelled') return false
      return 3000
    },
    // Tab fonida bo'lsa ham polling davom etadi (mijoz boshqa tab ochsa)
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  })

  const infoQuery = useQuery({
    queryKey: ['info', rid],
    queryFn: () => fetchRestaurantInfo(rid),
    enabled: !!rid,
  })

  const { theme } = useRestaurantTheme(rid)

  const order = orderQuery.data

  // READY statusiga birinchi marta o'tganda — bildirishnoma + ovoz + vibrate.
  // prevStatus localStorage'da saqlanadi — sahifa qayta yuklansa ham takror trigger qilmaymiz.
  useEffect(() => {
    if (!order) return
    const prev = getPrevStatus(orderId)
    if (prev !== order.status) {
      // Faqat ready'ga transition qilganda xabar yuboramiz
      if (prev !== null && prev !== 'ready' && order.status === 'ready') {
        notifyOrderReady(
          order.order_number,
          t('notif_ready_body', { n: order.order_number })
        )
      }
      setPrevStatus(orderId, order.status)
      // Buyurtma yakunlangan/bekor — tracking tozalaymiz
      if (order.status === 'completed' || order.status === 'cancelled') {
        if (order.table_id) clearCartStorage(rid, order.table_id)
        if (order.room_id) clearCartStorage(rid, order.room_id)
        // 1 daqiqa keyin tozalaymiz, agar reyting qoldirsa kerak bo'lmasin
        setTimeout(() => clearPrevStatus(orderId), 60000)
      }
    }
  }, [order, orderId, rid, t])

  const queryClient = useQueryClient()
  const [bringRequested, setBringRequested] = useState(false)

  const bringOrderMut = useMutation({
    mutationFn: () => bringOrder(rid, orderId),
    onSuccess: () => {
      setToast(t('bring_order_requested'))
      setBringRequested(true)
      // Invalidate order query to show delivery fee line item instantly
      queryClient.invalidateQueries({ queryKey: ['order', rid, orderId] })
      setTimeout(() => setToast(null), 2500)
    },
  })

  const callWaiterMut = useMutation({
    mutationFn: () =>
      callWaiter(rid, {
        ...(order?.table_id ? { table_id: order.table_id } : {}),
        ...(order?.room_id ? { room_id: order.room_id } : {}),
      }),
    onSuccess: () => {
      setToast(t('waiter_called'))
      setTimeout(() => setToast(null), 2500)
    },
  })

  const requestBillMut = useMutation({
    mutationFn: () =>
      requestBill(rid, {
        ...(order?.table_id ? { table_id: order.table_id } : {}),
        ...(order?.room_id ? { room_id: order.room_id } : {}),
      }),
    onSuccess: () => {
      setToast(t('bill_requested'))
      setTimeout(() => setToast(null), 2500)
    },
  })

  const waiterBringOutText = useMemo(() => {
    let base = t('waiter_bring_out')
    if (theme) {
      const val = lang === 'uz' ? theme.waiter_bring_out_text_uz : theme.waiter_bring_out_text_ru
      if (val && val.trim()) base = val
    }
    if (theme?.waiter_bring_out_fee && theme.waiter_bring_out_fee > 0) {
      base += ` (+${formatPrice(theme.waiter_bring_out_fee)} so'm)`
    }
    return base
  }, [theme, lang, t])


  const statusLabel = useMemo(() => {
    if (!order) return ''
    const key: MsgKey = STATUS_KEYS[order.status] ?? 'status_unknown'
    return t(key)
  }, [order, t])

  if (!order) return <Spinner label={t('loading')} />

  const isFinal = order.status === 'completed' || order.status === 'cancelled'
  const colors = STATUS_COLORS[order.status]

  return (
    <div
      className="min-h-screen pb-12 transition-colors"
      style={{ background: 'var(--page-bg, var(--surface-card, #ffffff))' }}
    >
      <Header
        title={t('status_title')}
        lang={lang}
        onLangChange={setLang}
      />

      <main className="mx-auto max-w-2xl px-4 py-4 space-y-4">
        <div
          className="rounded-2xl p-5"
          style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full" style={{ background: 'var(--surface-muted)', color: colors.icon }}>
              {STATUS_ICONS[order.status]}
            </div>
            <div className="flex-1">
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('order_number_label')}</p>
              <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>#{order.order_number}</p>
            </div>
          </div>
          <p className="mt-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{statusLabel}</p>
          {order.status === 'cooking' && order.prep_minutes && (
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {t('prep_estimated', { n: order.prep_minutes })}
            </p>
          )}
        </div>

        {/* To'lov holati & To'lov tugmasi */}
        <div className="surface-card rounded-2xl p-4 border" style={{ border: '1px solid var(--border-color)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>To'lov turi:</span>
              <span className="text-xs uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800" style={{ color: 'var(--text-secondary)' }}>
                {order.payment_method || 'Naqd'}
              </span>
            </div>
            {order.is_paid ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> To'langan
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <Clock className="w-3.5 h-3.5" /> To'lov kutilmoqda
              </span>
            )}
          </div>

          {!order.is_paid && order.payment_url && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5">
              <a
                href={order.payment_url}
                className="w-full py-3 px-4 rounded-xl font-bold text-sm text-center flex items-center justify-center gap-2 transition shadow-md active:scale-98 bg-gradient-to-r from-[#00CCCC] via-[#008AE6] to-[#7000FF] text-white"
              >
                <span>💳 To'lovni amalga oshirish ({formatPrice(order.total_amount)} so'm)</span>
              </a>
            </div>
          )}
        </div>

        {/* Omad Charxi - waiting game (not shown if order is cancelled or completed, and only if enabled) */}
        {!isFinal && theme?.spin_wheel_enabled !== false && (
          <SpinWheel 
            orderId={order.id} 
            restaurantName={infoQuery.data?.name || 'Restoran'} 
            theme={theme}
          />
        )}

        <div className="surface-card rounded-2xl shadow-sm border" style={{ overflow: 'hidden', border: '1px solid var(--border-color)' }}>
          {order.items.map((line) => (
            <div
              key={line.menu_item_id}
              className="flex items-center justify-between px-4 py-3"
              style={{ borderBottom: '1px solid var(--border-color)' }}
            >
              <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                {pickName(line, lang)} × {line.qty}
              </span>
              <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {formatPrice(Number(line.price) * line.qty)} so'm
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-3.5 rounded-b-2xl" style={{ background: 'var(--surface-muted)' }}>
            <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{t('cart_subtotal')}</span>
            <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>
              {formatPrice(order.total_amount)} so'm
            </span>
          </div>
        </div>

        {!isFinal && order.status === 'ready' && theme?.waiter_bring_out_enabled !== false && (
          <button
            type="button"
            onClick={() => bringOrderMut.mutate()}
            disabled={bringOrderMut.isPending || bringRequested}
            className="w-full py-4 rounded-2xl font-bold transition flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 active:scale-98"
            style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
          >
            <Bell className="w-5 h-5" />
            {waiterBringOutText}
          </button>
        )}

        {!isFinal && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => callWaiterMut.mutate()}
              disabled={callWaiterMut.isPending}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold transition active:scale-95 shadow-sm"
              style={{ background: 'var(--surface-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            >
              <Bell className="w-4 h-4" />
              {t('call_waiter')}
            </button>
            <button
              type="button"
              onClick={() => requestBillMut.mutate()}
              disabled={requestBillMut.isPending}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold transition active:scale-95 shadow-sm"
              style={{ background: 'var(--surface-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            >
              <Receipt className="w-4 h-4" />
              {t('request_bill')}
            </button>
          </div>
        )}

        {order.status === 'completed' && (
          <ReviewWidget
            rid={rid}
            orderId={order.id}
            customerName={order.customer_name}
          />
        )}

        {isFinal && (
          <div className="space-y-3 pt-1">
            {order.status === 'completed' && (
              <div
                className="p-4 rounded-2xl text-center space-y-1 shadow-sm"
                style={{ background: 'var(--surface-card, #ffffff)', border: '1px solid var(--border-color, #e5e7eb)' }}
              >
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {t('order_finished_notice')}
                </p>
                {(order.table_id || order.room_id) && (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t('scan_qr_again_notice')}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate(`/r/${rid}`)}
              className="w-full py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all active:scale-98 flex items-center justify-center gap-2"
              style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
            >
              {t('view_restaurant_menu')}
            </button>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 inset-x-0 z-40 flex justify-center px-4">
          <div className="text-sm px-5 py-3 rounded-full shadow-lg" style={{ background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
