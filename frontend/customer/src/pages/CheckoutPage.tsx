import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Sparkles, Ticket, Check, X, MapPin } from 'lucide-react'

import Header from '../components/Header'
import Spinner from '../components/Spinner'
import {
  createOrder,
  fetchLoyaltyBalance,
  fetchRestaurantInfo,
  fetchRoomContext,
  fetchTableContext,
  validatePromo,
} from '../lib/api'
import { useCart } from '../lib/cart'
import { formatPrice, pickName, useLang } from '../lib/i18n'

import { getTelegramUser, triggerHaptic } from '../lib/telegram'
import type { PlaceContext } from '../lib/types'

interface Props {
  placeType: 'table' | 'room' | 'general'
}

export default function CheckoutPage({ placeType }: Props) {
  const params = useParams()
  const navigate = useNavigate()
  const { lang, setLang, t } = useLang()

  const rid = params.rid as string
  const placeId = (placeType === 'table' ? params.tableId : placeType === 'room' ? params.roomId : 'online') as string

  const cart = useCart(rid, placeId)

  const contextQuery = useQuery({
    queryKey: ['context', rid, placeType, placeId],
    queryFn: () =>
      placeType === 'table'
        ? fetchTableContext(rid, placeId)
        : placeType === 'room'
        ? fetchRoomContext(rid, placeId)
        : Promise.resolve<PlaceContext>({
            place_type: 'general',
            place_id: 'online',
            place_label: 'Online / Telegram Buyurtma',
            status: 'available',
            has_active_session: false,
            session_id: null,
            reservation_id: null,
            reserved_customer_name: null,
            reserved_customer_phone: null,
          }),
    enabled: !!rid && (placeType === 'general' ? true : !!placeId),
  })

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [promoInput, setPromoInput] = useState('')
  const [promoApplied, setPromoApplied] = useState<{
    code: string
    discount: number
  } | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)

  const [useLoyalty, setUseLoyalty] = useState(false)
  const [redeemPoints, setRedeemPoints] = useState<number>(0)

  // Avtomatik to'ldirish: Telegram yoki bron qilingan mijoz ma'lumotlari
  useEffect(() => {
    const tgUser = getTelegramUser()
    if (tgUser && !name) {
      const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ')
      setName(fullName)
    }

    const ctx = contextQuery.data
    if (ctx) {
      if (ctx.reserved_customer_name && !name) setName(ctx.reserved_customer_name)
      if (ctx.reserved_customer_phone && !phone) setPhone(ctx.reserved_customer_phone)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextQuery.data])

  const loyaltyQuery = useQuery({
    queryKey: ['loyalty-balance', rid, phone],
    queryFn: () => fetchLoyaltyBalance(rid, phone.trim()),
    enabled: !!rid && phone.trim().length >= 4,
    staleTime: 30_000,
  })

  const promoCheck = useMutation({
    mutationFn: () => validatePromo(rid, promoInput.trim(), cart.total),
    onSuccess: (res) => {
      if (res.valid) {
        setPromoApplied({ code: res.code ?? promoInput.trim().toUpperCase(), discount: Number(res.discount_amount) })
        setPromoError(null)
      } else {
        setPromoApplied(null)
        setPromoError(res.reason ?? "Kod yaroqsiz")
      }
    },
    onError: (e: any) => {
      setPromoError(e?.response?.data?.detail ?? "Kod tekshirilmadi")
    },
  })

  const pointValue = Number(loyaltyQuery.data?.point_value_som ?? 100)
  const balance = loyaltyQuery.data?.points ?? 0
  const maxRedeemable = Math.floor(
    Math.max(0, cart.total - (promoApplied?.discount ?? 0)) / pointValue
  )
  const effectiveRedeem = useLoyalty
    ? Math.min(balance, maxRedeemable, redeemPoints || balance)
    : 0
  const loyaltyDiscount = effectiveRedeem * pointValue

  const totalAfterDiscount = Math.max(
    0,
    cart.total - (promoApplied?.discount ?? 0) - loyaltyDiscount
  )

  const restoInfoQuery = useQuery({
    queryKey: ['restaurant-info', rid],
    queryFn: () => fetchRestaurantInfo(rid),
    enabled: !!rid,
    staleTime: 60_000,
  })

  const [isLocating, setIsLocating] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'payme' | 'click' | 'uzum' | 'cash' | 'card'>('payme')

  const mutation = useMutation({
    mutationFn: (coords?: { lat?: number; lon?: number }) => {
      const body = {
        items: cart.items.map((l) => ({
          menu_item_id: l.menu_item_id,
          qty: l.qty,
        })),
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        payment_method: paymentMethod,
        note: note.trim() || undefined,
        promo_code: promoApplied?.code,
        redeem_points: effectiveRedeem > 0 ? effectiveRedeem : undefined,
        latitude: coords?.lat,
        longitude: coords?.lon,
        ...(placeType === 'table' ? { table_id: placeId } : placeType === 'room' ? { room_id: placeId } : {}),
      }
      return createOrder(rid, body)
    },
    onSuccess: (order) => {
      triggerHaptic('success')
      setTimeout(() => cart.clear(), 0)

      if (order.payment_url && (paymentMethod === 'payme' || paymentMethod === 'click' || paymentMethod === 'uzum')) {
        window.location.href = order.payment_url
        return
      }

      navigate(`/r/${rid}/orders/${order.id}`, { replace: true })
    },
    onError: (e: any) => {
      triggerHaptic('warning')
      const detail = e?.response?.data?.detail
      setError(typeof detail === 'string' ? detail : t('error_generic'))
    },
  })

  const goBack = () => {
    if (placeType === 'table') navigate(`/r/${rid}/t/${placeId}/cart`)
    else if (placeType === 'room') navigate(`/r/${rid}/room/${placeId}/cart`)
    else navigate(`/r/${rid}/cart`)
  }

  useEffect(() => {
    if (cart.items.length === 0 && !mutation.isSuccess && !mutation.isPending) {
      goBack()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.items.length, mutation.isSuccess, mutation.isPending])

  if (cart.items.length === 0 && !mutation.isSuccess) return null
  if (!contextQuery.data) return <Spinner label={t('loading')} />

  const ctx = contextQuery.data

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError(t('checkout_name_required'))
      return
    }
    if (!phone.trim()) {
      setError(t('checkout_phone_required'))
      return
    }

    const resto = restoInfoQuery.data
    // Check GPS geofence if enabled for table or room orders
    if (
      (placeType === 'table' || placeType === 'room') &&
      resto?.geo_restriction_enabled &&
      resto.latitude &&
      resto.longitude
    ) {
      if (!navigator.geolocation) {
        setError("Restoranning xavfsizlik talabiga ko'ra buyurtma berish faqat restoran hududida ruxsat etilgan, biroq qurilmangizda geolokatsiya qo'llab-quvvatlanmaydi.")
        return
      }

      setIsLocating(true)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false)
          const lat = pos.coords.latitude
          const lon = pos.coords.longitude

          // Haversine formula
          const R = 6371000 // Earth radius in meters
          const phi1 = (resto.latitude! * Math.PI) / 180
          const phi2 = (lat * Math.PI) / 180
          const deltaPhi = ((lat - resto.latitude!) * Math.PI) / 180
          const deltaLambda = ((lon - resto.longitude!) * Math.PI) / 180

          const a =
            Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2)
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
          const distMeters = Math.round(R * c)
          const maxAllowed = resto.geofence_radius_meters || 300

          if (distMeters > maxAllowed) {
            triggerHaptic('warning')
            setError(
              `Siz restorandan juda uzoqdasiz (~${distMeters} metr). Stolga QR orqali buyurtma berish faqat restoran hududida (maksimal ${maxAllowed} metr) amalga oshiriladi.`
            )
            return
          }

          mutation.mutate({ lat, lon })
        },
        (err) => {
          setIsLocating(false)
          console.warn('Geolocation error:', err)
          triggerHaptic('warning')
          setError(
            "Stolga uzoqdan soxta buyurtma tushishini oldini olish uchun joylashuvingizga (GPS) ruxsat bering. Brauzerda joylashuvni yoqing va qayta urinib ko'ring."
          )
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      )
      return
    }

    mutation.mutate({})
  }

  const inputStyle: React.CSSProperties = {
    background: 'var(--surface-card)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
  }

  return (
    <div
      className="min-h-screen pb-12 transition-colors"
      style={{ background: 'var(--page-bg, var(--surface-card, #ffffff))' }}
    >
      <Header
        title={t('checkout_title')}
        lang={lang}
        onLangChange={setLang}
        onBack={goBack}
      />

      <main className="mx-auto max-w-2xl px-4 py-4">
        <form onSubmit={submit} className="space-y-4">
          <div className="surface-card rounded-2xl p-4" style={{ border: '1px solid var(--border-color)' }}>
            <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>{t('checkout_place')}</p>
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{ctx.place_label}</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              {t('checkout_name')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition"
              style={inputStyle}
              placeholder="Ahmad"
              autoComplete="name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              {t('checkout_phone')}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:outline-none transition"
              style={inputStyle}
              placeholder="+998 90 123 45 67"
              autoComplete="tel"
              inputMode="tel"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              {t('checkout_note')}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:outline-none resize-none transition"
              style={inputStyle}
              placeholder="Masalan: achchiq bo'lmasin..."
            />
          </div>

          {/* Promo kod */}
          <div className="surface-card rounded-2xl p-4" style={{ border: '1px solid var(--border-color)' }}>
            <div className="flex items-center gap-2 mb-2">
              <Ticket className="w-4 h-4 text-brand-500" />
              <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Promo-kod
              </span>
            </div>
            {promoApplied ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-semibold text-emerald-600">
                    {promoApplied.code}
                  </span>
                  <span className="text-xs text-emerald-600">
                    (−{formatPrice(promoApplied.discount)} so'm)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPromoApplied(null)}
                  className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-500/20 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="KOD"
                  className="flex-1 px-4 py-2.5 rounded-xl uppercase text-sm font-semibold tracking-wider transition"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => promoCheck.mutate()}
                  disabled={!promoInput.trim() || promoCheck.isPending}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition active:scale-95 disabled:opacity-40"
                  style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
                >
                  {promoCheck.isPending ? '...' : "Qo'llash"}
                </button>
              </div>
            )}
            {promoError && (
              <p className="text-xs text-red-500 mt-2">{promoError}</p>
            )}
          </div>

          {/* Loyalty ballar */}
          {balance > 0 && (
            <div className="rounded-2xl p-4" style={{ background: 'rgba(var(--brand-rgb, 233,72,64), 0.06)', border: '1px solid rgba(var(--brand-rgb, 233,72,64), 0.12)' }}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Sizda {balance.toLocaleString()} ball bor
                </span>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  (1 ball = {pointValue} so'm)
                </span>
              </div>
              <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-primary)' }}>
                <input
                  type="checkbox"
                  checked={useLoyalty}
                  onChange={(e) => {
                    setUseLoyalty(e.target.checked)
                    if (e.target.checked && redeemPoints === 0) {
                      setRedeemPoints(Math.min(balance, maxRedeemable))
                    }
                  }}
                />
                Ballarni ishlatish
              </label>
              {useLoyalty && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={Math.min(balance, maxRedeemable)}
                    value={redeemPoints || ''}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    className="w-24 px-3 py-1.5 rounded-xl text-sm transition"
                    style={inputStyle}
                  />
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    = −{formatPrice(effectiveRedeem * pointValue)} so'm
                  </span>
                </div>
              )}
            </div>
          )}

          {/* To'lov usuli tanlash */}
          <div className="surface-card rounded-2xl p-4 space-y-3" style={{ border: '1px solid var(--border-color)' }}>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              To'lov usulini tanlang:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('payme')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  paymentMethod === 'payme'
                    ? 'border-[#00CCCC] bg-[#00CCCC]/10 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#00CCCC] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                  P
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>Payme</div>
                  <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>Ilova / Karta</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('click')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  paymentMethod === 'click'
                    ? 'border-[#008AE6] bg-[#008AE6]/10 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#008AE6] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                  C
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>Click</div>
                  <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>Click UP</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('uzum')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  paymentMethod === 'uzum'
                    ? 'border-[#7000FF] bg-[#7000FF]/10 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#7000FF] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                  U
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>Uzum Pay</div>
                  <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>Uzum Bank</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-emerald-500 bg-emerald-500/10 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-emerald-500 text-black flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                  💵
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>Naqd pul</div>
                  <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>Ofitsiantga</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  paymentMethod === 'card'
                    ? 'border-amber-500 bg-amber-500/10 font-bold shadow-sm'
                    : 'border-slate-200 dark:border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-amber-500 text-black flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                  💳
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>Terminal</div>
                  <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>Karta orqali</div>
                </div>
              </button>
            </div>
          </div>

          <div className="surface-card rounded-2xl shadow-sm border" style={{ overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            {cart.items.map((line) => (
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
            <div className="px-4 py-3 space-y-1.5 rounded-b-2xl" style={{ background: 'var(--surface-muted)' }}>
              <div className="flex items-center justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
                <span>Jami</span>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{formatPrice(cart.total)} so'm</span>
              </div>
              {promoApplied && (
                <div className="flex items-center justify-between text-sm text-emerald-500 font-medium">
                  <span>Promo ({promoApplied.code})</span>
                  <span>−{formatPrice(promoApplied.discount)} so'm</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex items-center justify-between text-sm text-amber-500 font-medium">
                  <span>Ballar ({effectiveRedeem})</span>
                  <span>−{formatPrice(loyaltyDiscount)} so'm</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
                <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>To'lov</span>
                <span className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>
                  {formatPrice(totalAfterDiscount)} so'm
                </span>
              </div>
            </div>
          </div>

          {restoInfoQuery.data?.geo_restriction_enabled && (placeType === 'table' || placeType === 'room') && (
            <div
              className="flex items-center gap-2.5 p-3 rounded-xl text-xs font-medium"
              style={{
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                color: 'var(--text-primary)',
              }}
            >
              <MapPin className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Restoran xavfsizligi: Buyurtma qabul qilinishi uchun restoran hududida (GPS) ekanligingiz tekshiriladi.
              </span>
            </div>
          )}

          {error && (
            <div className="text-red-500 text-sm rounded-xl px-4 py-3" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending || isLocating}
            className="w-full py-4 rounded-2xl disabled:opacity-40 font-bold text-base transition-all shadow-lg active:scale-98 flex items-center justify-center gap-2"
            style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
          >
            {isLocating ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Joylashuv tekshirilmoqda...</span>
              </>
            ) : mutation.isPending ? (
              t('checkout_submitting')
            ) : (
              t('checkout_submit')
            )}
          </button>
        </form>
      </main>
    </div>
  )
}
