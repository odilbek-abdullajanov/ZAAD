import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  Clock,
  Users,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Tv,
  Wind,
  Gamepad2,
  Mic,
  CreditCard,
  Plus,
  Minus,
  Gift,
  Flame,
  Heart,
  ChevronRight,
  Store,
  Info,
} from 'lucide-react'
import {
  fetchBookingOptions,
  fetchMenu,
  createReservation,
  type BookingRoom,
  type BookingTable,
} from '../lib/api'
import { useLang, pickName } from '../lib/i18n'
import CustomerNavTabs from '../components/CustomerNavTabs'
import Header from '../components/Header'

const WISHLIST_OPTIONS = [
  { id: 'flowers', icon: '🌸', uz: 'Stolga yangi gullar qo‘yilsin', ru: 'Свежие цветы на стол' },
  { id: 'birthday', icon: '🎂', uz: 'Tug‘ilgan kun tabrigi & musiqa', ru: 'Поздравление с днем рождения' },
  { id: 'baby_chair', icon: '👶', uz: 'Bolalar uchun maxsus stulcha', ru: 'Детский стульчик' },
  { id: 'candles', icon: '🕯', uz: 'Romantik shamlar bilan bezash', ru: 'Свечи и романтический декор' },
  { id: 'quiet_corner', icon: '🔇', uz: 'Sokin, tinch burchak', ru: 'Тихий спокойный уголок' },
  { id: 'charger', icon: '🔌', uz: 'Telefon zaryadlash moslamasi', ru: 'Зарядка для телефона' },
]

const REMINDER_OPTIONS = [
  { value: 30, uz: '30 daqiqa oldin', ru: 'За 30 минут' },
  { value: 60, uz: '1 soat oldin', ru: 'За 1 час' },
  { value: 120, uz: '2 soat oldin', ru: 'За 2 часа' },
  { value: 180, uz: '3 soat oldin', ru: 'За 3 часа' },
  { value: 1440, uz: '1 kun oldin', ru: 'За 1 день' },
]

export default function ReservationPage() {
  const { rid } = useParams<{ rid: string }>()
  const navigate = useNavigate()
  const { lang, setLang, t } = useLang()

  // Step wizard: 1 = Joy tanlash, 2 = Sana & Vaqt, 3 = Taomlar & Setlar, 4 = Istaklar & Tasdiqlash
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  // Selection states
  const [placeMode, setPlaceMode] = useState<'room' | 'table'>('room')
  const [selectedRoom, setSelectedRoom] = useState<BookingRoom | null>(null)
  const [selectedTable, setSelectedTable] = useState<BookingTable | null>(null)

  const [dateOffset, setDateOffset] = useState<number>(0) // 0 = bugun, 1 = ertaga...
  const [selectedTime, setSelectedTime] = useState<string>('18:00')
  const [peopleCount, setPeopleCount] = useState<number>(4)

  // Pre-order items: { [itemId]: { item, qty } }
  const [preOrderItems, setPreOrderItems] = useState<
    Record<string, { id: string; name_uz: string; name_ru?: string; price: number; qty: number }>
  >({})

  const [selectedWishlist, setSelectedWishlist] = useState<string[]>([])
  const [reminderMinutes, setReminderMinutes] = useState<number>(60)
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('+998 ')
  const [note, setNote] = useState<string>('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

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

  const data = bookingQuery.data

  // Calculate Dates
  const dateList = useMemo(() => {
    const dates = []
    const now = new Date()
    for (let i = 0; i < 7; i++) {
      const d = new Date(now)
      d.setDate(now.getDate() + i)
      dates.push({
        offset: i,
        date: d,
        label:
          i === 0
            ? lang === 'ru'
              ? 'Сегодня'
              : 'Bugun'
            : i === 1
            ? lang === 'ru'
              ? 'Завтра'
              : 'Ertaga'
            : d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              }),
      })
    }
    return dates
  }, [lang])

  // Time Slots
  const timeSlots = useMemo(() => {
    return [
      '11:00', '12:00', '13:00', '14:00', '15:00', '16:00',
      '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'
    ]
  }, [])

  // Pre-order calculations
  const preOrderTotal = useMemo(() => {
    return Object.values(preOrderItems).reduce((sum, it) => sum + it.price * it.qty, 0)
  }, [preOrderItems])

  const addPreOrderItem = (it: { id: string; name_uz: string; name_ru?: string; price: number }) => {
    setPreOrderItems((prev) => {
      const existing = prev[it.id]
      if (existing) {
        return { ...prev, [it.id]: { ...existing, qty: existing.qty + 1 } }
      }
      return { ...prev, [it.id]: { ...it, qty: 1 } }
    })
  }

  const removePreOrderItem = (id: string) => {
    setPreOrderItems((prev) => {
      const existing = prev[id]
      if (!existing) return prev
      if (existing.qty <= 1) {
        const next = { ...prev }
        delete next[id]
        return next
      }
      return { ...prev, [id]: { ...existing, qty: existing.qty - 1 } }
    })
  }

  // Pre-packaged Set Dasturxon items
  const applyPredefinedSet = (setName: string) => {
    if (!menuQuery.data?.categories) return
    const allItems = menuQuery.data.categories.flatMap((c) => c.items)
    if (allItems.length === 0) return

    // Pick top items from menu
    const selected = allItems.slice(0, 4)
    const newItems: typeof preOrderItems = {}
    selected.forEach((item) => {
      newItems[item.id] = {
        id: item.id,
        name_uz: item.name_uz,
        name_ru: item.name_ru,
        price: Number(item.price),
        qty: 2,
      }
    })
    setPreOrderItems((prev) => ({ ...prev, ...newItems }))
  }

  const toggleWishlist = (id: string) => {
    setSelectedWishlist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  // Submit Handler
  const handleCreateReservation = async () => {
    if (!customerName.trim() || customerPhone.length < 9) {
      setErrorMsg(
        lang === 'ru'
          ? 'Пожалуйста, введите имя и телефон'
          : 'Iltimos, ismingiz va telefon raqamingizni kiriting'
      )
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const targetDate = dateList[dateOffset].date
      const [h, m] = selectedTime.split(':').map(Number)
      targetDate.setHours(h, m, 0, 0)

      const preOrderList = Object.values(preOrderItems).map((it) => ({
        menu_item_id: it.id,
        name_uz: it.name_uz,
        name_ru: it.name_ru,
        price: String(it.price),
        qty: it.qty,
      }))

      // If in Telegram WebApp, get telegram_id
      const tgUser = (window as any).Telegram?.WebApp?.initDataUnsafe?.user
      const telegramId = tgUser?.id || null

      const res = await createReservation(rid!, {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_telegram_id: telegramId,
        people_count: peopleCount,
        reserved_for: targetDate.toISOString(),
        duration_minutes: 120,
        room_id: placeMode === 'room' && selectedRoom ? selectedRoom.id : null,
        table_id: placeMode === 'table' && selectedTable ? selectedTable.id : null,
        note: note.trim() || null,
        language: lang as 'uz' | 'ru',
        pre_order_items: preOrderList.length > 0 ? preOrderList : null,
        pre_order_total: preOrderTotal,
        wishlist: selectedWishlist,
        reminder_minutes_before: reminderMinutes,
      })

      // Navigate to My Bookings
      navigate(`/r/${rid}/my-bookings?new_id=${res.id}`)
    } catch (err: any) {
      console.error(err)
      setErrorMsg(
        err.response?.data?.detail ||
          (lang === 'ru'
            ? 'Ошибка при создании брони. Попробуйте еще раз.'
            : 'Bron qilishda xatolik yuz berdi. Qayta urinib ko‘ring.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 pb-28 selection:bg-brand-500 selection:text-white">
      <Header
        title={data?.restaurant_name || 'ZAAD Bron'}
        subtitle={lang === 'ru' ? 'Бронирование столов и VIP залов' : 'Stol va VIP xonalarni bron qilish'}
        lang={lang}
        onLangChange={setLang}
      />
      <CustomerNavTabs />

      <div className="max-w-xl mx-auto px-4 py-5 space-y-6">
        
        {/* Step Progress Pills */}
        <div className="flex items-center justify-between gap-1.5 p-1 bg-stone-900 border border-stone-800 rounded-2xl">
          {[
            { num: 1, label: lang === 'ru' ? '1. Зал / Стол' : '1. Joy' },
            { num: 2, label: lang === 'ru' ? '2. Время' : '2. Vaqt' },
            { num: 3, label: lang === 'ru' ? '3. Меню' : '3. Taomlar' },
            { num: 4, label: lang === 'ru' ? '4. Подтверждение' : '4. Yakunlash' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num as any)}
              className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all ${
                step === s.num
                  ? 'bg-brand-500 text-white shadow-soft'
                  : step > s.num
                  ? 'text-stone-300 bg-stone-800/60'
                  : 'text-stone-500'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* ========================================================
            STEP 1: JOY TANLASH (VIP Xona yoki Stol)
            ======================================================== */}
        {step === 1 && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {lang === 'ru' ? 'Выберите зал или столик' : 'VIP Xona yoki Stolni tanlang'}
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  {lang === 'ru' ? 'Для уединенного отдыха или общего зала' : 'Shinam xordiq yoki umumiy zal uchun'}
                </p>
              </div>

              {/* Mode Toggle */}
              <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setPlaceMode('room')
                    setSelectedTable(null)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    placeMode === 'room'
                      ? 'bg-brand-500 text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  🏢 VIP Xona
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaceMode('table')
                    setSelectedRoom(null)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    placeMode === 'table'
                      ? 'bg-brand-500 text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  🍽 Stol
                </button>
              </div>
            </div>

            {/* Room List */}
            {placeMode === 'room' && (
              <div className="space-y-3">
                {(!data?.rooms || data.rooms.length === 0) ? (
                  <div className="p-8 text-center bg-stone-900/50 border border-stone-800 rounded-3xl">
                    <Store className="w-8 h-8 text-stone-600 mx-auto mb-2" />
                    <p className="text-xs text-stone-400">
                      {lang === 'ru' ? 'VIP-залы пока не добавлены' : 'Hozircha alohida VIP xonalar yo‘q'}
                    </p>
                  </div>
                ) : (
                  data.rooms.map((room) => {
                    const isSelected = selectedRoom?.id === room.id
                    return (
                      <div
                        key={room.id}
                        onClick={() => setSelectedRoom(room)}
                        className={`p-4 rounded-3xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-brand-500/10 border-brand-500 shadow-soft-lg ring-1 ring-brand-500'
                            : 'bg-stone-900/80 border-stone-800 hover:border-stone-700'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-extrabold text-base text-white">{room.name}</h3>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-800 text-brand-400 border border-stone-700">
                                👥 {room.capacity} {lang === 'ru' ? 'чел.' : 'kishilik'}
                              </span>
                            </div>
                            {room.description && (
                              <p className="text-xs text-stone-400 mt-1 leading-relaxed">{room.description}</p>
                            )}
                          </div>

                          <div className="text-right">
                            {Number(room.price_per_hour) > 0 ? (
                              <span className="text-xs font-black text-brand-400 block">
                                {Number(room.price_per_hour).toLocaleString()} {lang === 'ru' ? 'сум/ч' : 'so‘m/soat'}
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-emerald-400 block">
                                {lang === 'ru' ? 'Бесплатно' : 'Bepul'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Room Amenities Badges */}
                        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-stone-800/80">
                          <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800/80 text-stone-300 flex items-center gap-1">
                            <Wind className="w-3 h-3 text-cyan-400" /> Konditsioner
                          </span>
                          <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800/80 text-stone-300 flex items-center gap-1">
                            <Tv className="w-3 h-3 text-amber-400" /> Smart TV
                          </span>
                          <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800/80 text-stone-300 flex items-center gap-1">
                            <Gamepad2 className="w-3 h-3 text-purple-400" /> PS5 / O‘yinlar
                          </span>
                          <span className="text-[10px] px-2 py-1 rounded-lg bg-stone-800/80 text-stone-300 flex items-center gap-1">
                            <Mic className="w-3 h-3 text-rose-400" /> Karaoke
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {/* Table List */}
            {placeMode === 'table' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {data?.tables.map((tbl) => {
                  const isSelected = selectedTable?.id === tbl.id
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      onClick={() => setSelectedTable(tbl)}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'bg-brand-500/10 border-brand-500 shadow-soft ring-1 ring-brand-500'
                          : 'bg-stone-900 border-stone-800 hover:border-stone-700'
                      }`}
                    >
                      <span className="text-xs font-bold text-stone-400 block">Stol</span>
                      <span className="text-xl font-black text-white block mt-0.5">#{tbl.number}</span>
                      <span className="text-[11px] text-stone-400 mt-1 block">
                        👥 {tbl.capacity} {lang === 'ru' ? 'мест' : 'kishilik'}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            <button
              type="button"
              disabled={placeMode === 'room' ? !selectedRoom : !selectedTable}
              onClick={() => setStep(2)}
              className="w-full py-4 bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-extrabold rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all"
            >
              <span>{lang === 'ru' ? 'Продолжить: Время и гости' : 'Davom etish: Vaqt & Mehmonlar'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ========================================================
            STEP 2: SANA & VAQT & MEHMONLAR SONI
            ======================================================== */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'ru' ? 'Дата и время посещения' : 'Tashrif sanasi va vaqti'}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {lang === 'ru' ? 'Укажите удобное для вас время' : 'O‘zingizga qulay vaqtni tanlang'}
              </p>
            </div>

            {/* Date Horizontal Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Выберите дату' : 'Sanani tanlang'}
              </label>
              <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                {dateList.map((d) => (
                  <button
                    key={d.offset}
                    type="button"
                    onClick={() => setDateOffset(d.offset)}
                    className={`px-4 py-3 rounded-2xl border text-center flex-shrink-0 min-w-[90px] transition-all ${
                      dateOffset === d.offset
                        ? 'bg-brand-500 text-white border-brand-500 shadow-soft'
                        : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-bold block opacity-80">{d.label}</span>
                    <span className="text-sm font-extrabold block mt-0.5">
                      {d.date.getDate()} {d.date.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ', { month: 'short' })}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Time Slot Picker */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Время прибытия' : 'Kelish vaqti'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {timeSlots.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setSelectedTime(time)}
                    className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                      selectedTime === time
                        ? 'bg-brand-500 text-white border-brand-500 shadow-soft'
                        : 'bg-stone-900 border-stone-800 text-stone-300 hover:text-white'
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest Count */}
            <div className="p-4 bg-stone-900 border border-stone-800 rounded-3xl flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-white block">
                  {lang === 'ru' ? 'Количество гостей' : 'Mehmonlar soni'}
                </span>
                <span className="text-xs text-stone-400">
                  {lang === 'ru' ? 'Взрослые и дети' : 'Kattalar va bolalar'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPeopleCount((p) => Math.max(1, p - 1))}
                  className="w-10 h-10 rounded-xl bg-stone-800 hover:bg-stone-700 text-white flex items-center justify-center font-bold"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-lg font-black text-white min-w-[24px] text-center">
                  {peopleCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPeopleCount((p) => Math.min(30, p + 1))}
                  className="w-10 h-10 rounded-xl bg-stone-800 hover:bg-stone-700 text-white flex items-center justify-center font-bold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-4 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold rounded-2xl border border-stone-800"
              >
                {lang === 'ru' ? 'Назад' : 'Ortga'}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 py-4 bg-brand-500 hover:bg-brand-600 text-white font-extrabold rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all"
              >
                <span>{lang === 'ru' ? 'Далее: Выбрать блюда' : 'Davom etish: Taomlar tanlash'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            STEP 3: DASTURXONGA TAOMLAR & SETLAR (Pre-order)
            ======================================================== */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-white">
                    {lang === 'ru' ? 'Предзаказ блюд к столу' : 'Dasturxonga taomlar (Ixtiyoriy)'}
                  </h2>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {lang === 'ru'
                      ? 'Блюда будут поданы горячими к вашему приходу'
                      : 'Kelishingizga taomlar issiq tayyorlab qo‘yiladi'}
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Ixtiyoriy
                </span>
              </div>
            </div>

            {/* Quick Set Dasturxon Packages */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-brand-400" />
                <span>{lang === 'ru' ? 'Готовые сеты для стола' : 'Tayyor "Set Dasturxon" to‘plamlari'}</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  onClick={() => applyPredefinedSet('ziyofat')}
                  className="p-4 bg-gradient-to-br from-stone-900 to-stone-900/60 border border-stone-800 rounded-3xl hover:border-brand-500/60 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-400">👑 Ziyofat Seti</span>
                    <span className="text-[10px] text-stone-400 font-bold">6-8 kishilik</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1 leading-tight">
                    Osh, Qozon kabob, Achchiq-chuchuk, Non, Choy
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-brand-400 transition">
                      + Dasturxonga qo‘shish
                    </span>
                    <Plus className="w-4 h-4 text-brand-400" />
                  </div>
                </div>

                <div
                  onClick={() => applyPredefinedSet('family')}
                  className="p-4 bg-gradient-to-br from-stone-900 to-stone-900/60 border border-stone-800 rounded-3xl hover:border-brand-500/60 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-400">👨‍👩‍👧 Oila Seti</span>
                    <span className="text-[10px] text-stone-400 font-bold">4 kishilik</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1 leading-tight">
                    Lag‘mon, Shashlik, Olivye salati, Tandir non, Choy
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-brand-400 transition">
                      + Dasturxonga qo‘shish
                    </span>
                    <Plus className="w-4 h-4 text-brand-400" />
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Pre-Order Summary */}
            {Object.keys(preOrderItems).length > 0 && (
              <div className="p-4 bg-stone-900/90 border border-stone-800 rounded-3xl space-y-3">
                <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                  <span className="text-xs font-bold text-stone-300">
                    {lang === 'ru' ? 'Выбранные блюда' : 'Tanlangan taomlar'} ({Object.keys(preOrderItems).length})
                  </span>
                  <span className="text-xs font-extrabold text-brand-400">
                    {preOrderTotal.toLocaleString()} so‘m
                  </span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {Object.values(preOrderItems).map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs">
                      <span className="text-stone-200 font-medium truncate max-w-[180px]">
                        {lang === 'ru' && it.name_ru ? it.name_ru : it.name_uz}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => removePreOrderItem(it.id)}
                          className="w-6 h-6 rounded-lg bg-stone-800 text-stone-300 flex items-center justify-center font-bold"
                        >
                          -
                        </button>
                        <span className="font-bold text-white">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() => addPreOrderItem(it)}
                          className="w-6 h-6 rounded-lg bg-stone-800 text-stone-300 flex items-center justify-center font-bold"
                        >
                          +
                        </button>
                        <span className="text-stone-400 w-16 text-right font-semibold">
                          {(it.price * it.qty).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Individual Dishes Quick Grid */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Или добавьте блюда из меню' : 'Yoki menyudan alohida taom qo‘shing'}
              </label>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                {menuQuery.data?.categories.flatMap((cat) => cat.items).slice(0, 8).map((item) => {
                  const qty = preOrderItems[item.id]?.qty || 0
                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-stone-900 border border-stone-800/80 rounded-2xl flex items-center justify-between"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <span className="text-xs font-bold text-white block truncate">
                          {lang === 'ru' && item.name_ru ? item.name_ru : item.name_uz}
                        </span>
                        <span className="text-[11px] font-semibold text-brand-400 block mt-0.5">
                          {Number(item.price).toLocaleString()} so‘m
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {qty > 0 ? (
                          <>
                            <button
                              type="button"
                              onClick={() => removePreOrderItem(item.id)}
                              className="w-7 h-7 rounded-lg bg-stone-800 text-stone-300 flex items-center justify-center font-bold"
                            >
                              -
                            </button>
                            <span className="text-xs font-black text-white px-1.5">{qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                addPreOrderItem({
                                  id: item.id,
                                  name_uz: item.name_uz,
                                  name_ru: item.name_ru,
                                  price: Number(item.price),
                                })
                              }
                              className="w-7 h-7 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold"
                            >
                              +
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              addPreOrderItem({
                                id: item.id,
                                name_uz: item.name_uz,
                                name_ru: item.name_ru,
                                price: Number(item.price),
                              })
                            }
                            className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-xl flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Qo‘shish</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-4 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold rounded-2xl border border-stone-800"
              >
                {lang === 'ru' ? 'Назад' : 'Ortga'}
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="flex-1 py-4 bg-brand-500 hover:bg-brand-600 text-white font-extrabold rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all"
              >
                <span>
                  {Object.keys(preOrderItems).length > 0
                    ? lang === 'ru' ? 'Далее: Детали и бронь' : 'Davom etish: Yakunlash'
                    : lang === 'ru' ? 'Пропустить: Без блюд' : 'Taomsiz davom etish'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            STEP 4: WISHLIST, ESLATMA, KARTA & YAKUNLASH
            ======================================================== */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {lang === 'ru' ? 'Особые пожелания и контакты' : 'Maxsus istaklar va Tasdiqlash'}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {lang === 'ru'
                  ? 'Администратор свяжется с вами для подтверждения'
                  : 'Admin siz bilan aloqaga chiqib bronni tasdiqlaydi'}
              </p>
            </div>

            {/* Wishlist Chips */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Особые пожелания (Wishlist)' : 'Maxsus istaklar (Wishlist)'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WISHLIST_OPTIONS.map((opt) => {
                  const isChecked = selectedWishlist.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleWishlist(opt.id)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                        isChecked
                          ? 'bg-brand-500/10 border-brand-500 text-white shadow-soft-sm'
                          : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <span className="text-base">{opt.icon}</span>
                      <span className="text-xs font-semibold leading-tight">
                        {lang === 'ru' ? opt.ru : opt.uz}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Reminder Picker */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Напоминание от бота' : 'Bot qancha vaqt oldin eslatsin?'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {REMINDER_OPTIONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setReminderMinutes(r.value)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      reminderMinutes === r.value
                        ? 'bg-brand-500 text-white border-brand-500 shadow-soft'
                        : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    {lang === 'ru' ? r.ru : r.uz}
                  </button>
                ))}
              </div>
            </div>

            {/* Deposit Card Info Card */}
            {data?.card_info?.has_card && (
              <div className="p-4 bg-gradient-to-br from-stone-900 to-stone-900/80 border border-stone-800 rounded-3xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-300">
                  <CreditCard className="w-4 h-4 text-brand-400" />
                  <span>{lang === 'ru' ? 'Реквизиты для предоплаты' : 'Depozit uchun karta ma‘lumotlari'}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-stone-950/80 border border-stone-800 rounded-2xl">
                  <div>
                    <span className="text-[11px] text-stone-400 block">Karta raqami:</span>
                    <span className="text-sm font-mono font-bold text-white">
                      {data.card_info.card_number_masked}
                    </span>
                  </div>
                  {data.card_info.card_holder_masked && (
                    <div className="text-right">
                      <span className="text-[11px] text-stone-400 block">Egasi:</span>
                      <span className="text-xs font-bold text-stone-300">
                        {data.card_info.card_holder_masked}
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  {lang === 'ru'
                    ? 'Администратор свяжется с вами для согласования предоплаты. Чек можно будет прикрепить в боте.'
                    : 'Admin siz bilan bog‘lanib depozit to‘lovini tasdiqlaydi. To‘lov chekini ushbu ilovaga yoki botga yuborishingiz mumkin.'}
                </p>
              </div>
            )}

            {/* Customer Details Form */}
            <div className="space-y-3 p-4 bg-stone-900 border border-stone-800 rounded-3xl">
              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1">
                  {lang === 'ru' ? 'Ваше имя *' : 'Ismingiz *'}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Azizbek Aliyev"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 transition"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1">
                  {lang === 'ru' ? 'Номер телефона *' : 'Telefon raqamingiz *'}
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 transition font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1">
                  {lang === 'ru' ? 'Дополнительные примечания' : 'Qo‘shimcha izoh (ixtiyoriy)'}
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={lang === 'ru' ? 'Особые пожелания к визиту...' : 'Boshqa istaklaringiz...'}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 transition resize-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-4 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold rounded-2xl border border-stone-800"
              >
                {lang === 'ru' ? 'Назад' : 'Ortga'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreateReservation}
                className="flex-1 py-4 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-extrabold rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all"
              >
                <span>{submitting ? 'Yuborilmoqda...' : lang === 'ru' ? 'Забронировать 🚀' : 'Bron Qilish 🚀'}</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
