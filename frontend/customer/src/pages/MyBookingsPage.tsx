import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock3,
  XCircle,
  FileCheck,
  Upload,
  Phone,
  Store,
  ChevronRight,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { fetchMyBookings, submitReceipt, type ReservationResponse } from '../lib/api'
import { useLang } from '../lib/i18n'
import CustomerNavTabs from '../components/CustomerNavTabs'
import Header from '../components/Header'

export default function MyBookingsPage() {
  const { rid } = useParams<{ rid: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { lang, setLang } = useLang()
  const qc = useQueryClient()

  const [phone, setPhone] = useState<string>(() => localStorage.getItem('zaad_customer_phone') || '')
  const [activeReceiptModalRes, setActiveReceiptModalRes] = useState<ReservationResponse | null>(null)
  const [receiptUrl, setReceiptUrl] = useState<string>('')
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null)

  // Get telegram user ID if in WebApp
  const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user
  const telegramId = tgUser?.id || undefined

  const { data: bookings = [], isLoading, refetch } = useQuery({
    queryKey: ['my-bookings', rid, phone, telegramId],
    queryFn: () => fetchMyBookings(rid!, { phone: phone || undefined, telegram_id: telegramId }),
    enabled: !!rid && (!!phone || !!telegramId),
  })

  useEffect(() => {
    if (phone) {
      localStorage.setItem('zaad_customer_phone', phone)
    }
  }, [phone])

  const receiptMutation = useMutation({
    mutationFn: async ({ resId, url }: { resId: string; url: string }) => {
      await submitReceipt(rid!, resId, url)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] })
      setReceiptMsg(
        lang === 'ru'
          ? 'Чек успешно отправлен администратору!'
          : 'To‘lov cheki adminga yuborildi!'
      )
      setTimeout(() => {
        setActiveReceiptModalRes(null)
        setReceiptUrl('')
        setReceiptMsg(null)
      }, 1500)
    },
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Подтверждено' : 'Tasdiqlandi'}</span>
          </span>
        )
      case 'cancelled':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Отменено' : 'Bekor qilindi'}</span>
          </span>
        )
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-stone-800 text-stone-300 border border-stone-700 text-xs font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{lang === 'ru' ? 'Завершено' : 'Yakunlandi'}</span>
          </span>
        )
      default:
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold flex items-center gap-1">
            <Clock3 className="w-3.5 h-3.5 animate-pulse" />
            <span>{lang === 'ru' ? 'Ожидает подтверждения' : 'Kutilmoqda'}</span>
          </span>
        )
    }
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 pb-28 selection:bg-brand-500 selection:text-white">
      <Header
        title={lang === 'ru' ? 'Мои бронирования' : 'Mening Bronlarim'}
        subtitle={lang === 'ru' ? 'История и статус броней' : 'Bronlar tarixi va holati'}
        lang={lang}
        onLangChange={setLang}
      />
      <CustomerNavTabs />

      <div className="max-w-xl mx-auto px-4 py-5 space-y-6">
        
        {/* Phone Lookup Card if not Telegram WebApp or no bookings */}
        {!telegramId && (
          <div className="p-4 bg-stone-900 border border-stone-800 rounded-3xl space-y-2">
            <label className="text-xs font-bold text-stone-300 block">
              {lang === 'ru' ? 'Номер телефона для поиска' : 'Bronlarni ko‘rish uchun telefon raqamingiz'}
            </label>
            <div className="flex gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="flex-1 bg-stone-950 border border-stone-800 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 font-mono"
              />
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-2xl shadow-soft"
              >
                {lang === 'ru' ? 'Найти' : 'Qidirish'}
              </button>
            </div>
          </div>
        )}

        {/* Bookings List */}
        {isLoading ? (
          <div className="py-16 text-center text-stone-500 text-xs">
            <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mx-auto mb-3" />
            <span>Yuklanmoqda...</span>
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center bg-stone-900/60 border border-stone-800 rounded-[2.5rem] space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-stone-800 flex items-center justify-center mx-auto text-stone-500">
              <Calendar className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">
                {lang === 'ru' ? 'У вас пока нет активных броней' : 'Hozircha faol bronlaringiz yo‘q'}
              </h3>
              <p className="text-xs text-stone-400 mt-1 max-w-xs mx-auto">
                {lang === 'ru'
                  ? 'Забронируйте столик или VIP-зал прямо сейчас'
                  : 'O‘zingizga qulay vaqtda stol yoki VIP xonani band qiling'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/r/${rid}/book`)}
              className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-2xl shadow-soft inline-flex items-center gap-1.5 transition"
            >
              <span>{lang === 'ru' ? 'Забронировать стол 🚀' : 'Stol bron qilish 🚀'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((resv) => {
              const resvDate = new Date(resv.reserved_for)
              return (
                <div
                  key={resv.id}
                  className="p-5 bg-stone-900/90 border border-stone-800 rounded-3xl space-y-4 shadow-soft-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-stone-500 block uppercase">
                        Bron #{resv.id.substring(0, 8)}
                      </span>
                      <h3 className="font-extrabold text-base text-white mt-0.5">
                        {resv.room_name ? `🏢 ${resv.room_name}` : resv.table_number ? `🍽 Stol #${resv.table_number}` : '🏢 VIP Xona'}
                      </h3>
                    </div>
                    {getStatusBadge(resv.status)}
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-2 p-3 bg-stone-950/80 border border-stone-800/80 rounded-2xl text-xs">
                    <div className="flex items-center gap-2 text-stone-300">
                      <Calendar className="w-4 h-4 text-brand-400" />
                      <span>
                        {resvDate.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-stone-300">
                      <Clock className="w-4 h-4 text-brand-400" />
                      <span>{resvDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    <div className="flex items-center gap-2 text-stone-300">
                      <Users className="w-4 h-4 text-brand-400" />
                      <span>{resv.people_count} {lang === 'ru' ? 'гостей' : 'kishi'}</span>
                    </div>

                    <div className="flex items-center gap-2 text-stone-300">
                      <Phone className="w-4 h-4 text-brand-400" />
                      <span className="truncate">{resv.customer_phone}</span>
                    </div>
                  </div>

                  {/* Pre-order Dishes */}
                  {resv.pre_order_items && resv.pre_order_items.length > 0 && (
                    <div className="p-3 bg-stone-950/50 border border-stone-800/60 rounded-2xl space-y-1.5">
                      <span className="text-[11px] font-bold text-stone-400 block">
                        🍲 {lang === 'ru' ? 'Заказанные блюда к столу:' : 'Dasturxonga buyurtma qilingan taomlar:'}
                      </span>
                      <div className="space-y-1 text-xs text-stone-300">
                        {resv.pre_order_items.map((it, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{lang === 'ru' && it.name_ru ? it.name_ru : it.name_uz} × {it.qty}</span>
                            <span className="text-stone-400 font-mono">
                              {(Number(it.price) * it.qty).toLocaleString()} so‘m
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Receipt & Payment Status */}
                  <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
                    {resv.receipt_url ? (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                        <FileCheck className="w-4 h-4" />
                        <span>{lang === 'ru' ? 'Чек прикреплен' : 'To‘lov cheki yuklangan'}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveReceiptModalRes(resv)}
                        className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-brand-300 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{lang === 'ru' ? 'Прикрепить чек оплаты' : 'To‘lov chekini yuklash'}</span>
                      </button>
                    )}

                    <a
                      href={`https://t.me/zaad_admin`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-stone-400 hover:text-white transition"
                    >
                      Admin bilan bog‘lanish →
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Receipt Upload Dialog */}
        {activeReceiptModalRes && (
          <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-soft-xl animate-in zoom-in-95 duration-200">
              <div>
                <h3 className="font-extrabold text-base text-white">
                  {lang === 'ru' ? 'Прикрепить чек оплаты' : 'To‘lov chekini yuborish'}
                </h3>
                <p className="text-xs text-stone-400 mt-1">
                  Bron #{activeReceiptModalRes.id.substring(0, 8)} uchun to‘lov chekining havolasi (yoki rasm linki)ni kiriting.
                </p>
              </div>

              {receiptMsg && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs font-bold text-emerald-400">
                  {receiptMsg}
                </div>
              )}

              <input
                type="text"
                value={receiptUrl}
                onChange={(e) => setReceiptUrl(e.target.value)}
                placeholder="https://... yoki chek rasmi havolasi"
                className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 font-mono"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveReceiptModalRes(null)}
                  className="flex-1 py-3 bg-stone-800 text-stone-300 font-bold text-xs rounded-xl"
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  disabled={!receiptUrl.trim() || receiptMutation.isPending}
                  onClick={() =>
                    receiptMutation.mutate({
                      resId: activeReceiptModalRes.id,
                      url: receiptUrl.trim(),
                    })
                  }
                  className="flex-1 py-3 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-soft"
                >
                  {receiptMutation.isPending ? 'Yuborilmoqda...' : 'Yuborish'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
