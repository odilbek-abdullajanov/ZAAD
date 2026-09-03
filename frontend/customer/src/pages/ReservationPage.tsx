import { useState, useMemo, useEffect } from 'react'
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
  ArrowLeft,
  Tv,
  Wind,
  Gamepad2,
  Mic,
  CreditCard,
  Plus,
  Minus,
  Gift,
  Bell,
  Utensils,
  Store,
  User,
  Phone,
  FileText,
  BookmarkCheck,
  Flame,
} from 'lucide-react'
import {
  fetchBookingOptions,
  fetchMenu,
  createReservation,
  type BookingRoom,
  type BookingTable,
} from '../lib/api'
import { useLang } from '../lib/i18n'
import CustomerNavTabs from '../components/CustomerNavTabs'
import Header from '../components/Header'
import { triggerHaptic } from '../lib/telegram'

const WISHLIST_OPTIONS = [
  { id: 'flowers', icon: '🌸', uz: 'Stolga yangi gullar qo‘yilsin', ru: 'Свежие цветы на стол' },
  { id: 'birthday', icon: '🎂', uz: 'Tug‘ilgan kun tabrigi & musiqa', ru: 'Поздравление с днем рождения' },
  { id: 'baby_chair', icon: '👶', uz: 'Bolalar uchun maxsus stulcha', ru: 'Детский стульчик' },
  { id: 'candles', icon: '🕯', uz: 'Romantik shamlar bilan bezash', ru: 'Свечи и романтический декор' },
  { id: 'quiet_corner', icon: '🔇', uz: 'Sokin, tinch burchak', ru: 'Тихий спокойный уголок' },
  { id: 'charger', icon: '🔌', uz: 'Telefon zaryadlash moslamasi', ru: 'Зарядка для телефона' },
]

const REMINDER_OPTIONS = [
  { value: 30, uz: '30 daqiqa oldin', ru: 'За 30 мин', sub: 'Qisqa eslatma' },
  { value: 60, uz: '1 soat oldin', ru: 'За 1 час', sub: 'Tavsiya etiladi' },
  { value: 120, uz: '2 soat oldin', ru: 'За 2 часа', sub: 'Yo‘lga chiqish uchun' },
  { value: 180, uz: '3 soat oldin', ru: 'За 3 часа', sub: 'Oldindan reja' },
  { value: 0, uz: 'Eslatma kerak emas', ru: 'Без напоминания', sub: 'O‘zim bilaman' },
]

export default function ReservationPage() {
  const { rid } = useParams<{ rid: string }>()
  const navigate = useNavigate()
  const { lang, setLang } = useLang()

  // 1-QADAM: Vaqt, Sana, Mehmonlar & Eslatma
  // 2-QADAM: Stolda nima bo'lishi (Menyu) + Borganimda tayyor / Kelgach tayyorlansin + Wishlist
  // 3-QADAM: Mijoz ma'lumotlari & Bron Kvitansiyasi
  // 4-QADAM: Muvaffaqiyatli qabul qilindi (Success & Status)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  // ── Step 1 States ──────────────────────────────
  const [dateOffset, setDateOffset] = useState<number>(0) // 0 = bugun, 1 = ertaga...
  const [selectedTime, setSelectedTime] = useState<string>('18:00')
  const [peopleCount, setPeopleCount] = useState<number>(4)
  const [placeMode, setPlaceMode] = useState<'table' | 'room'>('table')
  const [selectedRoom, setSelectedRoom] = useState<BookingRoom | null>(null)
  const [selectedTable, setSelectedTable] = useState<BookingTable | null>(null)
  const [reminderMinutes, setReminderMinutes] = useState<number>(60)

  // ── Step 2 States (Menu & Preparation Timing) ───
  const [preOrderItems, setPreOrderItems] = useState<
    Record<string, { id: string; name_uz: string; name_ru?: string; price: number; qty: number }>
  >({})
  // 🔥 MUHIM TALAB: Borganimda tayyor bo'lsin vs Borganimdan keyin tayyorlansin
  const [preparationTiming, setPreparationTiming] = useState<'ready_on_arrival' | 'cook_on_arrival'>('ready_on_arrival')
  const [selectedWishlist, setSelectedWishlist] = useState<string[]>([])
  const [menuSearch, setMenuSearch] = useState<string>('')
  const [activeCategory, setActiveCategory] = useState<string>('all')

  // ── Step 3 States (Customer & Confirmation) ────
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('+998 ')
  const [note, setNote] = useState<string>('')

  // ── Step 4 State (Created Reservation Result) ──
  const [createdReservation, setCreatedReservation] = useState<any | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Auto-fill from Telegram WebApp
  useEffect(() => {
    try {
      const tg = (window as any).Telegram?.WebApp
      if (tg) {
        tg.ready?.()
        tg.expand?.()
        const u = tg.initDataUnsafe?.user
        if (u) {
          const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ')
          if (fullName) setCustomerName(fullName)
        }
      }
    } catch {
      // ignore
    }
  }, [])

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

  // Calculate Dates for 7 days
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
              }),
        dayMonth: d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ', {
          day: 'numeric',
          month: 'short',
        }),
      })
    }
    return dates
  }, [lang])

  // Available Time Slots
  const timeSlots = useMemo(() => {
    return [
      '11:00', '12:00', '13:00', '14:00', '15:00', '16:00',
      '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'
    ]
  }, [])

  // Pre-order calculations
  const preOrderTotal = useMemo(() => {
    return Object.values(preOrderItems).reduce((sum, it) => sum + it.price * it.qty, 0)
  }, [preOrderItems])

  const addPreOrderItem = (it: { id: string; name_uz: string; name_ru?: string; price: number }) => {
    triggerHaptic('light')
    setPreOrderItems((prev) => {
      const existing = prev[it.id]
      if (existing) {
        return { ...prev, [it.id]: { ...existing, qty: existing.qty + 1 } }
      }
      return { ...prev, [it.id]: { ...it, qty: 1 } }
    })
  }

  const removePreOrderItem = (id: string) => {
    triggerHaptic('light')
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

  // Pre-packaged Set Dasturxon
  const applyPredefinedSet = (type: 'ziyofat' | 'family') => {
    triggerHaptic('medium')
    if (!menuQuery.data?.categories) return
    const allItems = menuQuery.data.categories.flatMap((c) => c.items)
    if (allItems.length === 0) return

    const newItems: typeof preOrderItems = {}
    const sample = type === 'ziyofat' ? allItems.slice(0, 5) : allItems.slice(0, 3)
    sample.forEach((item) => {
      newItems[item.id] = {
        id: item.id,
        name_uz: item.name_uz,
        name_ru: item.name_ru,
        price: Number(item.price),
        qty: type === 'ziyofat' ? 2 : 1,
      }
    })
    setPreOrderItems((prev) => ({ ...prev, ...newItems }))
  }

  const toggleWishlist = (id: string) => {
    triggerHaptic('light')
    setSelectedWishlist((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  // Filtered menu items for Step 2
  const menuFilteredCategories = useMemo(() => {
    if (!menuQuery.data?.categories) return []
    const q = menuSearch.trim().toLowerCase()
    return menuQuery.data.categories
      .filter((cat) => (activeCategory === 'all' ? true : cat.id === activeCategory))
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((it) => {
          if (!q) return true
          const nUz = it.name_uz?.toLowerCase() || ''
          const nRu = it.name_ru?.toLowerCase() || ''
          return nUz.includes(q) || nRu.includes(q)
        }),
      }))
      .filter((cat) => cat.items.length > 0)
  }, [menuQuery.data, menuSearch, activeCategory])

  // Step 3 Submit Handler
  const handleCreateReservation = async () => {
    if (!customerName.trim() || customerPhone.replace(/\D/g, '').length < 9) {
      setErrorMsg(
        lang === 'ru'
          ? 'Пожалуйста, введите имя и номер телефона (+998 ...)'
          : 'Iltimos, ismingiz va telefon raqamingizni to‘liq kiriting (+998 ...)'
      )
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    triggerHaptic('medium')

    try {
      const targetDate = new Date(dateList[dateOffset].date)
      const [h, m] = selectedTime.split(':').map(Number)
      targetDate.setHours(h, m, 0, 0)

      const preOrderList = Object.values(preOrderItems).map((it) => ({
        menu_item_id: it.id,
        name_uz: it.name_uz,
        name_ru: it.name_ru,
        price: String(it.price),
        qty: it.qty,
      }))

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
        preparation_timing: preparationTiming,
        wishlist: selectedWishlist,
        reminder_minutes_before: reminderMinutes,
      })

      setCreatedReservation(res)
      setStep(4)
      triggerHaptic('success')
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
        subtitle={lang === 'ru' ? 'Бронирование столов и предзаказ' : 'Stol bron qilish va dasturxon yozdirish'}
        lang={lang}
        onLangChange={setLang}
      />
      <CustomerNavTabs />

      <div className="max-w-xl mx-auto px-4 py-5 space-y-6">
        {/* ─── STEP PROGRESS WIZARD ─── */}
        {step !== 4 && (
          <div className="flex items-center justify-between gap-1.5 p-1.5 bg-stone-900/90 backdrop-blur-md border border-stone-800/90 rounded-2xl shadow-soft-sm">
            {[
              { num: 1, label: lang === 'ru' ? '1. Время и Зал' : '1. Vaqt & Joy' },
              { num: 2, label: lang === 'ru' ? '2. Меню стола' : '2. Dasturxon' },
              { num: 3, label: lang === 'ru' ? '3. Подтвердить' : '3. Tasdiqlash' },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (step > s.num) setStep(s.num as any)
                }}
                className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all ${
                  step === s.num
                    ? 'bg-brand-500 text-white shadow-soft font-extrabold'
                    : step > s.num
                    ? 'text-stone-300 bg-stone-800/70 hover:bg-stone-800 cursor-pointer'
                    : 'text-stone-500 opacity-60 cursor-not-allowed'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {/* ========================================================
            1-QADAM: VAQT, SANA, MEHMONLAR & ESLATMA (Pre-reminder)
            ======================================================== */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Sarlavha */}
            <div>
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-400" />
                <span>{lang === 'ru' ? 'Когда и для скольких гостей?' : 'Qachon va necha kishi tashrif buyuradi?'}</span>
              </h2>
              <p className="text-xs text-stone-400 mt-1">
                {lang === 'ru'
                  ? 'Выберите удобную дату, время и желаемый формат размещения'
                  : 'O‘zingizga qulay sana, kelish vaqti va eslatmani belgilang'}
              </p>
            </div>

            {/* 1. Sana tanlash (Horizontal Dates) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
                <span>{lang === 'ru' ? '1. Дата визита' : '1. Qaysi kuni?'}</span>
                <span className="text-[11px] font-semibold text-brand-400">
                  {dateList[dateOffset].label} • {dateList[dateOffset].dayMonth}
                </span>
              </label>
              <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                {dateList.map((d) => (
                  <button
                    key={d.offset}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setDateOffset(d.offset)
                    }}
                    className={`px-4 py-3 rounded-2xl border text-center flex-shrink-0 min-w-[92px] transition-all active:scale-95 ${
                      dateOffset === d.offset
                        ? 'bg-brand-500 text-white border-brand-500 shadow-soft-sm'
                        : 'bg-stone-900 border-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-bold block opacity-80 uppercase tracking-wider">{d.label}</span>
                    <span className="text-sm font-black block mt-0.5">{d.dayMonth}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Soat tanlash (Time Slot Grid) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{lang === 'ru' ? '2. Время прибытия' : '2. Soat nechida?'}</span>
                </span>
                <span className="text-[11px] font-bold text-amber-400">{selectedTime}</span>
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {timeSlots.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setSelectedTime(time)
                    }}
                    className={`py-2.5 rounded-xl border text-xs font-bold transition-all active:scale-95 ${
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

            {/* 3. Mehmonlar soni (Guests Counter & Quick Presets) */}
            <div className="p-4 bg-stone-900/90 border border-stone-800 rounded-3xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                    <span>{lang === 'ru' ? '3. Количество гостей' : '3. Necha kishi keladi?'}</span>
                  </span>
                  <span className="text-[11px] text-stone-400">
                    {lang === 'ru' ? 'Взрослые и дети за столом' : 'Dasturxon atrofidagi umumiy mehmonlar'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 bg-stone-950 p-1 rounded-2xl border border-stone-800">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setPeopleCount((p) => Math.max(1, p - 1))
                    }}
                    className="w-8 h-8 rounded-xl bg-stone-800 hover:bg-stone-700 text-white flex items-center justify-center font-bold active:scale-95"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-base font-black text-white min-w-[28px] text-center">
                    {peopleCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setPeopleCount((p) => Math.min(30, p + 1))
                    }}
                    className="w-8 h-8 rounded-xl bg-stone-800 hover:bg-stone-700 text-white flex items-center justify-center font-bold active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 pt-1">
                {[2, 4, 6, 8, 12].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setPeopleCount(num)
                    }}
                    className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      peopleCount === num
                        ? 'bg-brand-500/20 text-brand-400 border-brand-500/50'
                        : 'bg-stone-950 text-stone-400 border-stone-800 hover:text-white'
                    }`}
                  >
                    {num} kishi
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Joylashuv: Oddiy stol yoki VIP Xona */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-300">
                  {lang === 'ru' ? '4. Формат размещения' : '4. Qayerda o‘tirishni xohlaysiz?'}
                </label>
                <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setPlaceMode('table')
                      setSelectedRoom(null)
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      placeMode === 'table'
                        ? 'bg-brand-500 text-white'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    🍽️ Stol
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light')
                      setPlaceMode('room')
                      setSelectedTable(null)
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      placeMode === 'room'
                        ? 'bg-brand-500 text-white'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    🏢 VIP Xona
                  </button>
                </div>
              </div>

              {placeMode === 'table' && (
                <div className="p-4 bg-stone-900/60 border border-stone-800 rounded-3xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      {selectedTable ? `Tanlangan: Stol #${selectedTable.number}` : 'Asosiy qulay stol (Avtomatik)'}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Administrator siz uchun eng shinam joyni hozirlaydi
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                    Bepul bron
                  </span>
                </div>
              )}

              {placeMode === 'room' && (
                <div className="space-y-2">
                  {(!data?.rooms || data.rooms.length === 0) ? (
                    <div className="p-5 text-center bg-stone-900/40 border border-stone-800 rounded-2xl text-xs text-stone-400">
                      Hozircha bo‘sh VIP xonalar yo‘q, umumiy zaldagi stollar mavjud.
                    </div>
                  ) : (
                    data.rooms.map((room) => {
                      const isSelected = selectedRoom?.id === room.id
                      return (
                        <div
                          key={room.id}
                          onClick={() => {
                            triggerHaptic('light')
                            setSelectedRoom(room)
                          }}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-brand-500/10 border-brand-500 shadow-soft ring-1 ring-brand-500'
                              : 'bg-stone-900 border-stone-800 hover:border-stone-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-sm text-white">{room.name}</span>
                            <span className="text-xs font-bold text-brand-400">
                              👥 {room.capacity} kishilik
                            </span>
                          </div>
                          {room.description && (
                            <p className="text-[11px] text-stone-400 mt-1">{room.description}</p>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>

            {/* 5. ⏰ Qancha oldin eslatib qo'yish (Telegram Bot Pre-reminder) */}
            <div className="space-y-2.5 p-4 bg-stone-900/90 border border-stone-800 rounded-3xl">
              <label className="text-xs font-bold text-stone-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-sky-400" />
                  <span>{lang === 'ru' ? '5. Напоминание в Telegram' : '5. Telegram bot qancha oldin eslatib qo‘ysin?'}</span>
                </span>
                <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20">
                  Smart Bot
                </span>
              </label>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                Belgilangan vaqt yaqinlashganda Telegram botingizga eslatma, yo‘l xaritasi va bron kodi yuboriladi.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {REMINDER_OPTIONS.map((r) => {
                  const isSelected = reminderMinutes === r.value
                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light')
                        setReminderMinutes(r.value)
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-sky-500/20 border-sky-500 text-white shadow-soft-sm'
                          : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <span className="text-xs font-black block text-white">{lang === 'ru' ? r.ru : r.uz}</span>
                      <span className="text-[10px] text-stone-400 block mt-0.5">{r.sub}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Davom etish Tugmasi */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium')
                setStep(2)
              }}
              className="w-full py-4 bg-brand-500 hover:bg-brand-600 text-white font-black text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
            >
              <span>{lang === 'ru' ? 'Далее: Выбрать блюда к столу' : 'Davom etish: Stolda nima bo‘lsin?'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ========================================================
            2-QADAM: STOLDA NIMA BO'LISHINI MENYU ORQALI TANLASH
            + "BORGANIMDA TAYYOR BO'LSIN" YOKI "KEYIN TAYYORLANSIN"
            ======================================================== */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Sarlavha */}
            <div>
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                <Utensils className="w-5 h-5 text-brand-400" />
                <span>{lang === 'ru' ? 'Что приготовить к вашему столу?' : 'Stolda nimalar bo‘lishini tanlang'}</span>
              </h2>
              <p className="text-xs text-stone-400 mt-1">
                {lang === 'ru'
                  ? 'Выберите любимые блюда из меню и укажите режим подачи'
                  : 'Taomlarni oldindan tanlang, oshpazlarimiz belgilangan vaqtga hozirlab qo‘yishadi'}
              </p>
            </div>

            {/* 🔥 ASOSIY TALAB: Taom tayyorlanish tartibi (Preparation Timing) */}
            <div className="space-y-2.5 p-4 bg-stone-900/90 border border-stone-800 rounded-3xl">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{lang === 'ru' ? 'Режим подачи блюд *' : 'Taomlar qanday tortilsin? *'}</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Variant 1: Borganimda tayyor bo'lsin */}
                <div
                  onClick={() => {
                    triggerHaptic('light')
                    setPreparationTiming('ready_on_arrival')
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-98 ${
                    preparationTiming === 'ready_on_arrival'
                      ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-soft ring-1 ring-emerald-500'
                      : 'bg-stone-950 border-stone-800 text-stone-400 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🍽️</span>
                    <span className="text-xs font-black text-emerald-400">
                      Borganimda tayyor bo‘lsin
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300 mt-1.5 leading-relaxed">
                    Siz kelgan daqiqangizda barcha issiq taomlar va salatlar dasturxonga tortilgan bo‘ladi. Kutishga vaqt ketmaydi!
                  </p>
                </div>

                {/* Variant 2: Borganimdan keyin tayyorlansin */}
                <div
                  onClick={() => {
                    triggerHaptic('light')
                    setPreparationTiming('cook_on_arrival')
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-98 ${
                    preparationTiming === 'cook_on_arrival'
                      ? 'bg-amber-500/15 border-amber-500 text-white shadow-soft ring-1 ring-amber-500'
                      : 'bg-stone-950 border-stone-800 text-stone-400 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">⏳</span>
                    <span className="text-xs font-black text-amber-400">
                      Borganimdan keyin tayyorlansin
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300 mt-1.5 leading-relaxed">
                    Siz yetib kelib, joylashganingizdan so‘ng oshpazlar taomlarni yangi pishirib, issiq holatda stolga tortishadi.
                  </p>
                </div>
              </div>
            </div>

            {/* Tayyor Set Dasturxonlar (1-bosishda stolni to'ldirish) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-brand-400" />
                  <span>Tayyor "Set Dasturxon" to‘plamlari</span>
                </span>
                <span className="text-[10px] text-stone-400">Tezkor to‘ldirish</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  onClick={() => applyPredefinedSet('ziyofat')}
                  className="p-3.5 bg-stone-900 border border-stone-800 rounded-2xl hover:border-brand-500/60 transition cursor-pointer active:scale-98"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-400">👑 Shohona Ziyofat Seti</span>
                    <span className="text-[10px] text-stone-400 font-bold">6-8 kishi</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">Osh, Kaboblar, Achchiq-chuchuk, Non, Choy</p>
                  <span className="text-[11px] font-bold text-brand-400 mt-2 block">+ Dasturxonga qo‘shish</span>
                </div>

                <div
                  onClick={() => applyPredefinedSet('family')}
                  className="p-3.5 bg-stone-900 border border-stone-800 rounded-2xl hover:border-brand-500/60 transition cursor-pointer active:scale-98"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-400">👨‍👩‍👧 Oila Davrasida Seti</span>
                    <span className="text-[10px] text-stone-400 font-bold">4 kishi</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">Issiq taomlar, Salatlar, Tandir non, Choy</p>
                  <span className="text-[11px] font-bold text-brand-400 mt-2 block">+ Dasturxonga qo‘shish</span>
                </div>
              </div>
            </div>

            {/* Tanlangan taomlar ro'yxati (Pre-order Basket Bar) */}
            {Object.keys(preOrderItems).length > 0 && (
              <div className="p-4 bg-stone-900/95 border border-brand-500/40 rounded-3xl space-y-2.5 shadow-soft">
                <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-brand-400" />
                    <span>Dasturxonga tanlangan taomlar ({Object.keys(preOrderItems).length} xil)</span>
                  </span>
                  <span className="text-xs font-black text-brand-400 font-mono">
                    {preOrderTotal.toLocaleString()} so‘m
                  </span>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 no-scrollbar">
                  {Object.values(preOrderItems).map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs py-1">
                      <span className="text-stone-200 font-medium truncate max-w-[200px]">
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
                        <span className="font-black text-white px-1">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() => addPreOrderItem(it)}
                          className="w-6 h-6 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold"
                        >
                          +
                        </button>
                        <span className="text-stone-400 w-20 text-right font-mono text-[11px]">
                          {(it.price * it.qty).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Menyu orqali taomlar tanlash */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-300">
                  Restoran menyusidan taomlar tanlash:
                </label>
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Taom qidirish..."
                  className="px-3 py-1.5 text-xs bg-stone-900 border border-stone-800 rounded-xl text-white placeholder-stone-500 focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Category pills */}
              {menuQuery.data?.categories && menuQuery.data.categories.length > 1 && (
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 transition-all ${
                      activeCategory === 'all'
                        ? 'bg-brand-500 text-white'
                        : 'bg-stone-900 text-stone-400 border border-stone-800'
                    }`}
                  >
                    Barchasi
                  </button>
                  {menuQuery.data.categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveCategory(c.id)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold shrink-0 transition-all ${
                        activeCategory === c.id
                          ? 'bg-brand-500 text-white'
                          : 'bg-stone-900 text-stone-400 border border-stone-800'
                      }`}
                    >
                      {c.name_uz}
                    </button>
                  ))}
                </div>
              )}

              {/* Food Items List */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1 no-scrollbar">
                {menuFilteredCategories.flatMap((c) => c.items).map((item) => {
                  const qty = preOrderItems[item.id]?.qty || 0
                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-stone-900/90 border border-stone-800/80 rounded-2xl flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold text-white block truncate">
                          {lang === 'ru' && item.name_ru ? item.name_ru : item.name_uz}
                        </span>
                        <span className="text-[11px] font-bold text-brand-400 block mt-0.5 font-mono">
                          {Number(item.price).toLocaleString()} so‘m
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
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
                            className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-xl flex items-center gap-1 active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Qo‘shish</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Maxsus istaklar (Wishlist) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-300 block">
                {lang === 'ru' ? 'Особые пожелания (Wishlist)' : 'Maxsus istaklar (ixtiyoriy)'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WISHLIST_OPTIONS.map((opt) => {
                  const isChecked = selectedWishlist.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleWishlist(opt.id)}
                      className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all active:scale-98 ${
                        isChecked
                          ? 'bg-brand-500/20 border-brand-500 text-white shadow-soft-sm'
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

            {/* Navigatsiya Tugmalari */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-4 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold rounded-2xl border border-stone-800 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ortga</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium')
                  setStep(3)
                }}
                className="flex-1 py-4 bg-brand-500 hover:bg-brand-600 text-white font-black text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <span>{lang === 'ru' ? 'Далее: Контакты и подтверждение' : 'Davom etish: Ma‘lumotlarni kiritish'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            3-QADAM: MA'LUMOTLARNI KIRITISH & YAKUNIY BRON CHEKI
            ======================================================== */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                <User className="w-5 h-5 text-brand-400" />
                <span>{lang === 'ru' ? 'Контакты и подтверждение' : 'Mijoz ma‘lumotlari va Tasdiqlash'}</span>
              </h2>
              <p className="text-xs text-stone-400 mt-1">
                {lang === 'ru'
                  ? 'Проверьте детали бронирования перед отправкой администратору'
                  : 'Broningiz administratorga borishi uchun ma‘lumotlaringizni tasdiqlang'}
              </p>
            </div>

            {/* Mijoz Ma'lumotlari Formasi */}
            <div className="space-y-3 p-4 bg-stone-900/90 border border-stone-800 rounded-3xl">
              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-stone-400" />
                  <span>{lang === 'ru' ? 'Ваше имя *' : 'Ismingiz *'}</span>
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
                <label className="text-xs font-bold text-stone-300 block mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-stone-400" />
                  <span>{lang === 'ru' ? 'Номер телефона *' : 'Telefon raqamingiz *'}</span>
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-3 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 transition font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-300 block mb-1 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-stone-400" />
                  <span>{lang === 'ru' ? 'Примечание к заказу' : 'Oshpazga yoki adminga izoh (ixtiyoriy)'}</span>
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Masalan: Achchiq bo‘lmasin, gazsiz ichimlik..."
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-brand-500 transition resize-none"
                />
              </div>
            </div>

            {/* 🎫 BRON KVITANSIYASI / XULOSA CHEKI (Ticket Card) */}
            <div className="p-5 bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 border border-stone-800 rounded-3xl space-y-4 shadow-soft relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-brand-400 block">Bron Xulosasi</span>
                  <h4 className="text-sm font-extrabold text-white">{data?.restaurant_name || 'Restoran'}</h4>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Tasdiqlash kutiladi</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-stone-400 block">Sana va Vaqt:</span>
                  <span className="font-extrabold text-white">
                    {dateList[dateOffset].label}, {selectedTime}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-stone-400 block">Mehmonlar:</span>
                  <span className="font-extrabold text-white">{peopleCount} kishilik</span>
                </div>
                <div>
                  <span className="text-[11px] text-stone-400 block">Joy:</span>
                  <span className="font-extrabold text-white">
                    {placeMode === 'room' && selectedRoom ? selectedRoom.name : 'Asosiy Zal Stoli'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-stone-400 block">Eslatma:</span>
                  <span className="font-extrabold text-sky-400">
                    {reminderMinutes > 0 ? `${reminderMinutes >= 60 ? reminderMinutes / 60 + ' soat' : reminderMinutes + ' daqiqa'} oldin` : 'Eslatma yo‘q'}
                  </span>
                </div>
              </div>

              {/* Tayyorlanish Tartibi */}
              <div className="p-3 bg-stone-950/80 border border-stone-800 rounded-2xl flex items-center gap-2">
                <span className="text-base">{preparationTiming === 'ready_on_arrival' ? '🍽️' : '⏳'}</span>
                <div className="text-xs">
                  <span className="font-bold text-white block">
                    {preparationTiming === 'ready_on_arrival'
                      ? 'Borganimda dasturxonda tayyor bo‘lsin'
                      : 'Borganimdan keyin yangi pishirilsin'}
                  </span>
                  <span className="text-[10px] text-stone-400">Oshpazlar ushbu tartibga muvofiq taomlarni tayyorlaydilar</span>
                </div>
              </div>

              {/* Pre-order ovqatlar xulosasi */}
              {Object.keys(preOrderItems).length > 0 && (
                <div className="pt-2 border-t border-stone-800 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-stone-300">
                    <span>Tanlangan taomlar ({Object.keys(preOrderItems).length} xil):</span>
                    <span className="font-mono text-brand-400">{preOrderTotal.toLocaleString()} so‘m</span>
                  </div>
                  <div className="text-[11px] text-stone-400">
                    {Object.values(preOrderItems).map((it) => `${it.qty}x ${it.name_uz}`).join(', ')}
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Navigatsiya Tugmalari */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-4 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold rounded-2xl border border-stone-800 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ortga</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreateReservation}
                className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                {submitting ? (
                  <span>Bron yuborilmoqda...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{lang === 'ru' ? 'Забронировать стол' : '✅ Stolni bron qilish'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ========================================================
            4-QADAM: MUVAFFAQIYATLI QABUL QILINDI & ADMIN TASDIQLASHI
            ======================================================== */}
        {step === 4 && (
          <div className="space-y-6 text-center animate-in zoom-in-95 duration-300 py-6">
            <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-500/60 rounded-full mx-auto flex items-center justify-center text-emerald-400 shadow-soft-lg animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl font-black text-white tracking-tight">
                {lang === 'ru' ? 'Бронь успешно отправлена!' : '🎉 Broningiz qabul qilindi!'}
              </h2>
              <p className="text-xs text-stone-300 max-w-sm mx-auto leading-relaxed">
                Restoran administratoriga bildirishnoma yuborildi. 3-5 daqiqada tasdiq xabari Telegram botingizga boradi.
              </p>
            </div>

            {/* Status Card */}
            <div className="p-4 bg-stone-900 border border-stone-800 rounded-3xl text-left space-y-3 max-w-md mx-auto">
              <div className="flex items-center justify-between pb-2 border-b border-stone-800">
                <span className="text-xs font-bold text-stone-400">Holat:</span>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>Admin tasdiqlashi kutilmoqda</span>
                </span>
              </div>

              <div className="text-xs space-y-1 text-stone-300">
                <div><b>Tashrif:</b> {dateList[dateOffset].label}, {selectedTime}</div>
                <div><b>Mehmonlar:</b> {peopleCount} kishi</div>
                <div><b>Tayyorlanish:</b> {preparationTiming === 'ready_on_arrival' ? 'Borganida dasturxonda tayyor' : 'Kelgach pishiriladi'}</div>
                {preOrderTotal > 0 && <div><b>Taomlar summasi:</b> {preOrderTotal.toLocaleString()} so‘m</div>}
              </div>
            </div>

            {/* Harakat tugmalari */}
            <div className="space-y-2.5 pt-4 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => {
                  try {
                    ;(window as any).Telegram?.WebApp?.close?.()
                  } catch {
                    // ignore
                  }
                }}
                className="w-full py-4 bg-brand-500 hover:bg-brand-600 text-white font-black text-sm rounded-2xl shadow-soft"
              >
                📱 Telegram Botga Qaytish
              </button>

              <button
                type="button"
                onClick={() => navigate(`/r/${rid}/my-bookings`)}
                className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-stone-300 font-bold text-xs rounded-2xl border border-stone-800 flex items-center justify-center gap-2"
              >
                <BookmarkCheck className="w-4 h-4 text-brand-400" />
                <span>Mening Bronlarim Ro‘yxati</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
