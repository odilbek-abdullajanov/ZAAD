import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Plus,
  Minus,
  Utensils,
  User,
  Phone,
  FileText,
  BookmarkCheck,
  ChevronRight,
  X,
  Sparkles,
} from 'lucide-react'
import {
  fetchBookingOptions,
  fetchMenu,
  fetchMyBookings,
  createReservation,
  type BookingRoom,
  type BookingTable,
} from '../lib/api'
import { useLang } from '../lib/i18n'
import { triggerHaptic } from '../lib/telegram'

export default function ReservationPage() {
  const { rid } = useParams<{ rid: string }>()
  const navigate = useNavigate()
  const { lang, setLang } = useLang()

  // Foydalanuvchi "➕ Yangi stol bron qilish" tugmasini bosganmi yoki ro'yxatdami?
  const [isCreating, setIsCreating] = useState(false)

  // Wizard qadami: 1 = Qachon? 2 = Taomlar 3 = Tasdiqlash 4 = Qabul qilindi
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  // ── 1-Qadam: Sana, Vaqt, Mehmonlar & Eslatma ──
  const [dateOffset, setDateOffset] = useState<number>(0) // 0 = bugun, 1 = ertaga...
  const [selectedTime, setSelectedTime] = useState<string>('18:00')
  const [peopleCount, setPeopleCount] = useState<number>(4)
  const [reminderMinutes, setReminderMinutes] = useState<number>(60)

  // ── 2-Qadam: Taomlar kerakmi? ──
  const [wantsFood, setWantsFood] = useState<boolean>(false)
  const [preOrderItems, setPreOrderItems] = useState<
    Record<string, { id: string; name_uz: string; name_ru?: string; price: number; qty: number }>
  >({})
  const [preparationTiming, setPreparationTiming] = useState<'ready_on_arrival' | 'cook_on_arrival'>('ready_on_arrival')

  // ── 3-Qadam: Ism, Telefon, Izoh ──
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('+998 ')
  const [note, setNote] = useState<string>('')

  // ── 4-Qadam: Natija ──
  const [createdReservation, setCreatedReservation] = useState<any | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Telegram WebApp foydalanuvchi ma'lumotlarini avtomatik olish
  const tgUser = useMemo(() => {
    try {
      return (window as any).Telegram?.WebApp?.initDataUnsafe?.user || null
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    if (tgUser) {
      const full = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ')
      if (full) setCustomerName(full)
    }
  }, [tgUser])

  // Ma'lumotlarni yuklash
  const bookingQuery = useQuery({
    queryKey: ['booking-options', rid],
    queryFn: () => fetchBookingOptions(rid!),
    enabled: !!rid,
  })

  const menuQuery = useQuery({
    queryKey: ['menu', rid],
    queryFn: () => fetchMenu(rid!),
    enabled: !!rid,
  })

  const myBookingsQuery = useQuery({
    queryKey: ['my-bookings', rid, tgUser?.id],
    queryFn: () => fetchMyBookings(rid!, { telegram_id: tgUser?.id }),
    enabled: !!rid,
  })

  const data = bookingQuery.data
  const myBookings = myBookingsQuery.data || []

  // Qulay sanalar ro'yxati (oddiy va katta yozuvda)
  const dateList = useMemo(() => {
    const list = []
    const now = new Date()
    for (let i = 0; i < 5; i++) {
      const d = new Date(now)
      d.setDate(now.getDate() + i)
      const dayName =
        i === 0
          ? 'Bugun'
          : i === 1
          ? 'Ertaga'
          : i === 2
          ? 'Indinga'
          : d.toLocaleDateString('uz-UZ', { weekday: 'short' })
      const dateStr = d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' })
      list.push({ offset: i, date: d, title: dayName, sub: dateStr })
    }
    return list
  }, [])

  // Asosiy qulay vaqtlar
  const mainTimes = ['12:00', '13:00', '14:00', '18:00', '19:00', '20:00', '21:00', '22:00']

  // Taomlar narxi hisobi
  const preOrderTotal = useMemo(() => {
    return Object.values(preOrderItems).reduce((sum, it) => sum + it.price * it.qty, 0)
  }, [preOrderItems])

  const addDish = (dish: { id: string; name_uz: string; price: number }) => {
    triggerHaptic('light')
    setPreOrderItems((prev) => {
      const cur = prev[dish.id]
      if (cur) return { ...prev, [dish.id]: { ...cur, qty: cur.qty + 1 } }
      return { ...prev, [dish.id]: { ...dish, qty: 1 } }
    })
  }

  const removeDish = (id: string) => {
    triggerHaptic('light')
    setPreOrderItems((prev) => {
      const cur = prev[id]
      if (!cur) return prev
      if (cur.qty <= 1) {
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: { ...cur, qty: cur.qty - 1 } }
    })
  }

  // Bron qilishni yuborish
  const handleSubmit = async () => {
    if (!customerName.trim()) {
      setErrorMsg('Iltimos, ismingizni kiriting')
      return
    }
    if (customerPhone.replace(/\D/g, '').length < 9) {
      setErrorMsg('Iltimos, telefon raqamingizni to‘liq kiriting')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    triggerHaptic('medium')

    try {
      const targetDate = new Date(dateList[dateOffset].date)
      const [h, m] = selectedTime.split(':').map(Number)
      targetDate.setHours(h, m, 0, 0)

      const preOrderList = wantsFood
        ? Object.values(preOrderItems).map((it) => ({
            menu_item_id: it.id,
            name_uz: it.name_uz,
            price: String(it.price),
            qty: it.qty,
          }))
        : null

      const res = await createReservation(rid!, {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_telegram_id: tgUser?.id || null,
        people_count: peopleCount,
        reserved_for: targetDate.toISOString(),
        duration_minutes: 120,
        note: note.trim() || null,
        language: lang as 'uz' | 'ru',
        pre_order_items: preOrderList,
        pre_order_total: wantsFood ? preOrderTotal : 0,
        preparation_timing: wantsFood ? preparationTiming : 'ready_on_arrival',
        reminder_minutes_before: reminderMinutes,
      })

      setCreatedReservation(res)
      setStep(4)
      myBookingsQuery.refetch()
      triggerHaptic('success')
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.detail || 'Bron qilishda xatolik yuz berdi. Qaytadan urinib ko‘ring.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-stone-900 pb-20 font-sans select-none">
      {/* ─── NATIVE TELEGRAM TOP HEADER (OQ, TOZA, SODDA) ─── */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 py-3 shadow-xs">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (isCreating && step > 1) {
                setStep((s) => (s - 1) as any)
              } else if (isCreating) {
                setIsCreating(false)
              } else {
                navigate(`/r/${rid}`)
              }
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isCreating ? 'Ortga' : 'Menyu'}</span>
          </button>

          <h1 className="text-sm font-black text-stone-900 truncate">
            {data?.restaurant_name || 'Stol Bron Qilish'}
          </h1>

          <button
            type="button"
            onClick={() => setLang(lang === 'uz' ? 'ru' : 'uz')}
            className="px-2 py-1 rounded-lg bg-stone-100 text-[11px] font-bold text-stone-700 border border-stone-200"
          >
            {lang === 'uz' ? '🇷🇺 RU' : '🇺🇿 UZ'}
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* ========================================================
            1. KIRGANDA: SODDA VA TUSHUNARLI BOSHLANG'ICH EKRAN
            "➕ Yangi stol bron qilish" tugmasi bilan
            ======================================================== */}
        {!isCreating && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Katta Yagona Harakat Kartochkasi */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-sky-50 text-sky-600 mx-auto flex items-center justify-center text-3xl shadow-inner">
                🍽️
              </div>

              <div>
                <h2 className="text-lg font-black text-stone-900 leading-tight">
                  Stol band qilish
                </h2>
                <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto leading-relaxed">
                  O‘zingizga qulay vaqtni tanlang, xohlasangiz stoldagi taomlarni oldindan belgilang.
                </p>
              </div>

              {/* BITTGINA KATTA + BRON QILISH TUGMASI */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium')
                  setStep(1)
                  setIsCreating(true)
                }}
                className="w-full py-4 px-6 rounded-2xl bg-sky-500 hover:bg-sky-600 active:scale-[0.98] text-white font-extrabold text-base shadow-md flex items-center justify-center gap-2.5 transition-all"
              >
                <Plus className="w-5 h-5 stroke-[3]" />
                <span>Yangi stol bron qilish</span>
              </button>

              {/* 3 ta qisqa tushuntirish */}
              <div className="pt-2 border-t border-stone-100 grid grid-cols-3 gap-2 text-center text-[11px] text-stone-500">
                <div>
                  <span className="block text-base mb-0.5">⚡</span>
                  <span className="font-semibold text-stone-700">1 daqiqada</span>
                </div>
                <div>
                  <span className="block text-base mb-0.5">🍲</span>
                  <span className="font-semibold text-stone-700">Taom bilan</span>
                </div>
                <div>
                  <span className="block text-base mb-0.5">✅</span>
                  <span className="font-semibold text-stone-700">Tasdiqlanadi</span>
                </div>
              </div>
            </div>

            {/* Avvalgi Bronlar (agar mavjud bo'lsa) */}
            {myBookings.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-black text-stone-700">
                    Sizning buyurtmalaringiz:
                  </span>
                  <span className="text-[11px] text-stone-400">
                    {myBookings.length} ta bron
                  </span>
                </div>

                {myBookings.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-stone-900">
                          {new Date(b.reserved_for).toLocaleDateString('uz-UZ', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="text-[10px] text-stone-500 font-bold">
                          • {b.people_count} kishi
                        </span>
                      </div>
                      <span className="text-[11px] text-stone-500 block mt-0.5">
                        {b.table_number ? `Stol #${b.table_number}` : 'Stol ajratilmoqda'}
                        {b.pre_order_items?.length ? ` • ${b.pre_order_items.length} taom` : ''}
                      </span>
                    </div>

                    <span
                      className={`text-[11px] font-black px-2.5 py-1 rounded-xl border ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : b.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {b.status === 'confirmed'
                        ? 'Tasdiqlangan'
                        : b.status === 'pending'
                        ? 'Kutilmoqda'
                        : 'Yakunlangan'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            2. TARTIBLI VA IXCHAM BRON FORMASI (QARI INSONLARGA HAM QULAY)
            ======================================================== */}
        {isCreating && step !== 4 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Bosqich ko'rsatkichi (Sodda 3 ta tab) */}
            <div className="flex items-center justify-between p-1 bg-stone-200/70 rounded-2xl text-xs font-bold">
              <div
                className={`flex-1 py-1.5 text-center rounded-xl transition-all ${
                  step === 1 ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                }`}
              >
                1. Qachon?
              </div>
              <div
                className={`flex-1 py-1.5 text-center rounded-xl transition-all ${
                  step === 2 ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                }`}
              >
                2. Taomlar
              </div>
              <div
                className={`flex-1 py-1.5 text-center rounded-xl transition-all ${
                  step === 3 ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
                }`}
              >
                3. Tasdiqlash
              </div>
            </div>

            {/* ─── 1-QADAM: QACHON VA NECHA KISHI? ─── */}
            {step === 1 && (
              <div className="space-y-4">
                {/* 1. Qaysi kuni? */}
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-2">
                  <label className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-sky-500" />
                    <span>Qaysi kuni borasiz?</span>
                  </label>

                  <div className="grid grid-cols-3 gap-2">
                    {dateList.slice(0, 3).map((d) => (
                      <button
                        key={d.offset}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light')
                          setDateOffset(d.offset)
                        }}
                        className={`py-3 px-2 rounded-2xl border text-center transition-all active:scale-95 ${
                          dateOffset === d.offset
                            ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        <span className="text-xs font-black block">{d.title}</span>
                        <span className="text-[11px] opacity-80 block mt-0.5">{d.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Soat nechida? */}
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-2">
                  <label className="text-xs font-black text-stone-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-500" />
                      <span>Soat nechida?</span>
                    </span>
                    <span className="text-xs font-black text-sky-600">{selectedTime} da</span>
                  </label>

                  <div className="grid grid-cols-4 gap-2">
                    {mainTimes.map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light')
                          setSelectedTime(time)
                        }}
                        className={`py-2.5 rounded-xl border text-xs font-bold transition-all active:scale-95 ${
                          selectedTime === time
                            ? 'bg-sky-500 text-white border-sky-500 shadow-xs'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Necha kishi? */}
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-stone-800 block flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-emerald-500" />
                      <span>Necha kishi bo‘lasiz?</span>
                    </span>
                    <span className="text-[11px] text-stone-400">Kattalar va bolalar</span>
                  </div>

                  <div className="flex items-center gap-3 bg-stone-100 p-1.5 rounded-2xl border border-stone-200">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light')
                        setPeopleCount((p) => Math.max(1, p - 1))
                      }}
                      className="w-9 h-9 rounded-xl bg-white text-stone-900 flex items-center justify-center font-black shadow-xs active:scale-95"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-base font-black text-stone-900 min-w-[32px] text-center">
                      {peopleCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light')
                        setPeopleCount((p) => Math.min(30, p + 1))
                      }}
                      className="w-9 h-9 rounded-xl bg-white text-stone-900 flex items-center justify-center font-black shadow-xs active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 4. Eslatma */}
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs flex items-center justify-between">
                  <div className="pr-2">
                    <span className="text-xs font-black text-stone-800 block">
                      Telegram bot eslatsinmi?
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Tashrifingizdan 1 soat oldin bot xabar beradi
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setReminderMinutes((prev) => (prev > 0 ? 0 : 60))
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all ${
                      reminderMinutes > 0
                        ? 'bg-sky-50 text-sky-700 border-sky-300'
                        : 'bg-stone-100 text-stone-400 border-stone-200'
                    }`}
                  >
                    {reminderMinutes > 0 ? '✓ Ha (1 soat oldin)' : 'Kerak emas'}
                  </button>
                </div>

                {/* Keyingi Qadam Tugmasi */}
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium')
                    setStep(2)
                  }}
                  className="w-full py-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  <span>Davom etish: Taomlar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ─── 2-QADAM: TAOMLAR KERAKMI? (IXTIYORIY VA SODDA) ─── */}
            {step === 2 && (
              <div className="space-y-4">
                {/* 2 ta oddiy tanlov */}
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-3">
                  <label className="text-xs font-black text-stone-800 block">
                    Stolda taomlar bo‘lishini xohlaysizmi?
                  </label>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light')
                        setWantsFood(false)
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        !wantsFood
                          ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-xs'
                          : 'bg-stone-50 border-stone-200 text-stone-600'
                      }`}
                    >
                      <span className="text-base block mb-1">❌</span>
                      <span className="text-xs font-black block">Faqat stol</span>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        Borganda tanlaymiz
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light')
                        setWantsFood(true)
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        wantsFood
                          ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-xs'
                          : 'bg-stone-50 border-stone-200 text-stone-600'
                      }`}
                    >
                      <span className="text-base block mb-1">🍲</span>
                      <span className="text-xs font-black block">Taom tanlash</span>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        Dasturxon tayyorlansin
                      </span>
                    </button>
                  </div>
                </div>

                {/* Agar taom tanlashni xohlasa: */}
                {wantsFood && (
                  <div className="space-y-4">
                    {/* Borganimda tayyor bo'lsin vs Keyin pishirilsin */}
                    <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-2.5">
                      <label className="text-xs font-black text-stone-800 block">
                        Taomlar qanday tortilsin?
                      </label>

                      <div className="grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light')
                            setPreparationTiming('ready_on_arrival')
                          }}
                          className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                            preparationTiming === 'ready_on_arrival'
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs'
                              : 'bg-stone-50 border-stone-200 text-stone-600'
                          }`}
                        >
                          <span className="text-xl">🍽️</span>
                          <div className="text-xs">
                            <span className="font-extrabold block text-emerald-800">
                              Borganimda stolda tayyor tursin
                            </span>
                            <span className="text-[11px] text-stone-500">
                              Kelishingizga issiq taomlar tortib qo‘yiladi
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light')
                            setPreparationTiming('cook_on_arrival')
                          }}
                          className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                            preparationTiming === 'cook_on_arrival'
                              ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-xs'
                              : 'bg-stone-50 border-stone-200 text-stone-600'
                          }`}
                        >
                          <span className="text-xl">⏳</span>
                          <div className="text-xs">
                            <span className="font-extrabold block text-amber-800">
                              Borganimdan keyin pishirilsin
                            </span>
                            <span className="text-[11px] text-stone-500">
                              Yetib borganingizdan so‘ng yangi pishiriladi
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Menyu ro'yxati (oddiy va qulay) */}
                    <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-2">
                      <div className="flex items-center justify-between pb-1 border-b border-stone-100">
                        <span className="text-xs font-black text-stone-800">
                          Menyudan taom qo‘shing:
                        </span>
                        {preOrderTotal > 0 && (
                          <span className="text-xs font-black text-emerald-600">
                            Jami: {preOrderTotal.toLocaleString()} so‘m
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {(!menuQuery.data?.categories || menuQuery.data.categories.length === 0) ? (
                          <p className="text-xs text-stone-400 py-3 text-center">
                            Restoranda taomlar ro'yxati hozircha bo'sh.
                          </p>
                        ) : (
                          menuQuery.data.categories.flatMap((c) => c.items).slice(0, 10).map((item) => {
                            const qty = preOrderItems[item.id]?.qty || 0
                            return (
                              <div
                                key={item.id}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-200/80 text-xs"
                              >
                                <div className="min-w-0 flex-1 pr-2">
                                  <span className="font-bold text-stone-900 block truncate">
                                    {item.name_uz}
                                  </span>
                                  <span className="text-[11px] text-stone-500 block">
                                    {Number(item.price).toLocaleString()} so‘m
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {qty > 0 ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => removeDish(item.id)}
                                        className="w-7 h-7 rounded-lg bg-white border border-stone-300 flex items-center justify-center font-black"
                                      >
                                        -
                                      </button>
                                      <span className="font-black px-1.5">{qty}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          addDish({
                                            id: item.id,
                                            name_uz: item.name_uz,
                                            price: Number(item.price),
                                          })
                                        }
                                        className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center font-black"
                                      >
                                        +
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        addDish({
                                          id: item.id,
                                          name_uz: item.name_uz,
                                          price: Number(item.price),
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-[11px] font-bold text-stone-700 active:scale-95"
                                    >
                                      + Qo‘shish
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Tugmalar */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-4 rounded-2xl bg-stone-200 hover:bg-stone-300 font-bold text-stone-700 text-xs"
                  >
                    Ortga
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium')
                      setStep(3)
                    }}
                    className="flex-1 py-4 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    <span>Davom etish: Ma‘lumotlar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ─── 3-QADAM: ISM, TELEFON VA TASDIQLASH ─── */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-3xl border border-stone-200 shadow-xs space-y-3">
                  <h3 className="text-xs font-black text-stone-800">
                    Mijoz ma‘lumotlari:
                  </h3>

                  <div>
                    <label className="text-[11px] font-bold text-stone-600 block mb-1">
                      Ismingiz *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ismingizni kiriting"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-stone-600 block mb-1">
                      Telefon raqamingiz *
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 font-bold font-mono focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-stone-600 block mb-1">
                      Qo‘shimcha istak (ixtiyoriy)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Masalan: Deraza oldidagi stol bo‘lsin"
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* Kvitansiya Xulosasi */}
                <div className="bg-sky-50/60 p-4 rounded-3xl border border-sky-200 text-xs space-y-2">
                  <div className="flex justify-between font-bold text-stone-800 border-b border-sky-200/80 pb-1.5">
                    <span>Tashrif vaqti:</span>
                    <span>{dateList[dateOffset].title}, soat {selectedTime}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Mehmonlar:</span>
                    <span className="font-bold text-stone-800">{peopleCount} kishi</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Taomlar:</span>
                    <span className="font-bold text-stone-800">
                      {wantsFood && Object.keys(preOrderItems).length > 0
                        ? `${Object.keys(preOrderItems).length} xil taom (${preparationTiming === 'ready_on_arrival' ? 'Kelguncha tayyor' : 'Kelgach pishiriladi'})`
                        : 'Faqat stol bron'}
                    </span>
                  </div>
                  {wantsFood && preOrderTotal > 0 && (
                    <div className="flex justify-between font-extrabold text-emerald-700 pt-1 border-t border-sky-200/80">
                      <span>Taomlar summasi:</span>
                      <span>{preOrderTotal.toLocaleString()} so‘m</span>
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Tasdiqlash Tugmasi */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-4 rounded-2xl bg-stone-200 hover:bg-stone-300 font-bold text-stone-700 text-xs"
                  >
                    Ortga
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="flex-1 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    {submitting ? (
                      <span>Yuborilmoqda...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        <span>✅ Stolni Bron Qilish</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            3. 4-QADAM: BRON QABUL QILINDI
            ======================================================== */}
        {isCreating && step === 4 && (
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center text-3xl">
              ✓
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-black text-stone-900">
                🎉 Broningiz qabul qilindi!
              </h2>
              <p className="text-xs text-stone-500 max-w-xs mx-auto">
                Restoran administratoriga bildirishnoma bordi. 3-5 daqiqada tasdiqlanib, Telegram botingizga xabar yuboriladi.
              </p>
            </div>

            <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs text-stone-600 space-y-1 text-left">
              <div><b>Vaqt:</b> {dateList[dateOffset].title}, {selectedTime}</div>
              <div><b>Mehmonlar:</b> {peopleCount} kishi</div>
              <div><b>Holat:</b> <span className="text-amber-600 font-bold">Admin tasdiqlashi kutilmoqda</span></div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    ;(window as any).Telegram?.WebApp?.close?.()
                  } catch {
                    // ignore
                  }
                }}
                className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs shadow-xs"
              >
                📱 Telegram Botga qaytish
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsCreating(false)
                  setStep(1)
                }}
                className="w-full py-3 rounded-2xl bg-stone-100 text-stone-700 font-bold text-xs hover:bg-stone-200"
              >
                Barcha bronlarimni ko‘rish
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
