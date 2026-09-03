import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useFocusHighlight } from '@/lib/useFocusHighlight'
import { cn } from '@/lib/utils'
import {
  api,
  type Reservation,
  type ReservationStatus,
  type ReservationApproveResponse,
  type Room,
  type Table,
} from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatDateTime } from '@/lib/utils'
import {
  Phone,
  Users,
  Clock,
  Calendar,
  Utensils,
  Plus,
  Check,
  X,
  KeyRound,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  DoorOpen,
  Grid3X3,
} from 'lucide-react'

const STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'completed', 'cancelled']

interface NewReservationForm {
  customer_name: string
  customer_phone: string
  people_count: number
  reserved_for: string
  duration_minutes: number
  place_type: 'table' | 'room'
  table_id: string
  room_id: string
  note: string
}

const EMPTY_FORM: NewReservationForm = {
  customer_name: '',
  customer_phone: '+998',
  people_count: 2,
  reserved_for: '',
  duration_minutes: 120,
  place_type: 'table',
  table_id: '',
  room_id: '',
  note: '',
}

export function ReservationsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const focusId = useFocusHighlight()
  const [filter, setFilter] = useState<ReservationStatus | 'all'>('pending')
  const [approveTarget, setApproveTarget] = useState<Reservation | null>(null)
  const [approveKind, setApproveKind] = useState<'room' | 'table'>('table')
  const [approveTableId, setApproveTableId] = useState<string>('')
  const [approveRoomId, setApproveRoomId] = useState<string>('')
  const [rejectTarget, setRejectTarget] = useState<Reservation | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [form, setForm] = useState<NewReservationForm>(EMPTY_FORM)
  const [pinShown, setPinShown] = useState<{
    pin: string
    tableNumber: number | null
    roomName: string | null
  } | null>(null)

  // 1. Fetch all reservations
  const { data: allReservations = [] } = useQuery({
    queryKey: ['reservations-all'],
    queryFn: async () => (await api.get<Reservation[]>('/admin/reservations')).data,
    refetchInterval: 8000,
  })

  // Filtered reservations
  const reservations = filter === 'all'
    ? allReservations
    : allReservations.filter((r) => r.status === filter)

  // Status counts for tabs
  const counts = {
    all: allReservations.length,
    pending: allReservations.filter((r) => r.status === 'pending').length,
    confirmed: allReservations.filter((r) => r.status === 'confirmed').length,
    completed: allReservations.filter((r) => r.status === 'completed').length,
    cancelled: allReservations.filter((r) => r.status === 'cancelled').length,
  }

  // 2. Fetch tables & rooms
  const { data: tables = [] } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => (await api.get<Table[]>('/admin/tables')).data,
  })

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => (await api.get<Room[]>('/admin/rooms')).data,
  })

  // Open Approve Dialog with Intelligent Auto-Detection
  const handleOpenApprove = (r: Reservation) => {
    setApproveTarget(r)
    if (r.room_id || r.room_name) {
      setApproveKind('room')
      setApproveRoomId(r.room_id || (rooms[0]?.id ?? ''))
      setApproveTableId('')
    } else {
      setApproveKind('table')
      setApproveTableId(r.table_id || (tables[0]?.id ?? ''))
      setApproveRoomId('')
    }
  }

  // 3. Approve Mutation
  const approve = useMutation({
    mutationFn: async ({
      id,
      tableId,
      roomId,
    }: {
      id: string
      tableId?: string
      roomId?: string
    }) => {
      const body: Record<string, string> = {}
      if (tableId) body.table_id = tableId
      if (roomId) body.room_id = roomId
      return (
        await api.post<ReservationApproveResponse>(
          `/admin/reservations/${id}/approve`,
          body
        )
      ).data
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['reservations-all'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
      const tbl = tables.find((t) => t.id === data.reservation.table_id)
      const room = rooms.find((r) => r.id === data.reservation.room_id)
      setPinShown({
        pin: data.pin,
        tableNumber: tbl?.number ?? null,
        roomName: room?.name ?? null,
      })
      setApproveTarget(null)
      setApproveTableId('')
      setApproveRoomId('')
    },
  })

  // 4. Reject Mutation
  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await api.post(`/admin/reservations/${id}/reject`, { reason })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations-all'] })
      setRejectTarget(null)
      setRejectReason('')
    },
  })

  // 5. Complete Mutation
  const completeReservation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/admin/reservations/${id}/complete`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations-all'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
    },
  })

  // 6. Cancel Mutation
  const cancelReservation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/admin/reservations/${id}/cancel`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations-all'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
    },
  })

  // 7. Create New Reservation Mutation
  const createReservation = useMutation({
    mutationFn: async () => {
      const payload = {
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        people_count: Number(form.people_count) || 2,
        reserved_for: new Date(form.reserved_for).toISOString(),
        duration_minutes: Number(form.duration_minutes) || 120,
        table_id: form.place_type === 'table' && form.table_id ? form.table_id : undefined,
        room_id: form.place_type === 'room' && form.room_id ? form.room_id : undefined,
        note: form.note.trim() || undefined,
      }
      return (await api.post('/admin/reservations', payload)).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations-all'] })
      setIsCreating(false)
      setForm(EMPTY_FORM)
    },
    onError: (err: any) => {
      alert(err?.response?.data?.detail || 'Bron yaratishda xatolik yuz berdi')
    },
  })

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-outfit pb-24">
      {/* Title Header and Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Calendar className="w-3.5 h-3.5" />
            <span>Mijozlar Bronlari</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Bronlar Boshqaruvi
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Mijozlar tomonidan band qilingan stollar va VIP xonalar bronlarini boshqarish
          </p>
        </div>

        <Button
          onClick={() => {
            const now = new Date()
            now.setHours(now.getHours() + 2, 0, 0, 0)
            const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
            setForm({ ...EMPTY_FORM, reserved_for: localIso, table_id: tables[0]?.id || '', room_id: rooms[0]?.id || '' })
            setIsCreating(true)
          }}
          className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft self-start sm:self-center px-5 py-2.5"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Yangi Bron Qo'shish
        </Button>
      </div>

      {/* Segmented Filter Toolbar */}
      <div className="bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-5 gap-1.5 shadow-soft-sm">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all font-outfit',
            filter === 'all'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <span>Barchasi</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-stone-800 font-bold border border-stone-200 dark:border-stone-700">
            {counts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter('pending')}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all font-outfit',
            filter === 'pending'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <span>Kutilmoqda</span>
          {counts.pending > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FF857F] text-white font-bold animate-pulse">
              {counts.pending}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setFilter('confirmed')}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all font-outfit',
            filter === 'confirmed'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <span>Tasdiqlangan</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-stone-800 text-[#292524] dark:text-stone-300 font-bold border border-stone-200 dark:border-stone-700">
            {counts.confirmed}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter('completed')}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all font-outfit',
            filter === 'completed'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <span>Yakunlangan</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-stone-800 font-bold border border-stone-200 dark:border-stone-700">
            {counts.completed}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter('cancelled')}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all font-outfit',
            filter === 'cancelled'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <span>Bekor qilingan</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-stone-800 font-bold border border-stone-200 dark:border-stone-700">
            {counts.cancelled}
          </span>
        </button>
      </div>

      {/* Reservations Grid */}
      {reservations.length === 0 ? (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="py-16 text-center text-[#78716C] dark:text-[#A8A29E] space-y-2">
            <Calendar className="w-12 h-12 mx-auto mb-2 opacity-30 text-[#FFB7B2]" />
            <p className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">
              Ushbu holatda bronlar topilmadi
            </p>
            <p className="text-xs max-w-sm mx-auto font-medium">
              Telegram bot orqali mijozlar buyurtma berganda yoki tepada "+ Yangi Bron" tugmasi orqali qo'shganda paydo bo'ladi.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reservations.map((r) => {
            const isPending = r.status === 'pending'
            const isConfirmed = r.status === 'confirmed'
            const isCompleted = r.status === 'completed'
            const isCancelled = r.status === 'cancelled'

            return (
              <Card
                key={r.id}
                data-focus-id={r.id}
                className={cn(
                  'border transition-all duration-300 shadow-soft-sm hover:shadow-soft-md hover:-translate-y-0.5 bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] relative overflow-hidden',
                  isPending
                    ? 'border-[#FFB7B2]/70 dark:border-[#FFB7B2]/50'
                    : isConfirmed
                    ? 'border-stone-200/90 dark:border-stone-800'
                    : isCompleted
                    ? 'border-stone-200/90 dark:border-stone-800 opacity-80'
                    : 'border-rose-200 dark:border-rose-900/40 opacity-60',
                  focusId === r.id && 'focus-highlight'
                )}
              >
                <CardContent className="pt-4 p-4 sm:p-6 space-y-3.5">
                  {/* Top: Name & Status Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-base sm:text-lg text-[#292524] dark:text-[#FDFCF8] truncate">
                      {r.customer_name}
                    </div>
                    <Badge
                      variant={r.status as any}
                    >
                      {t(`reservations.${r.status}`, { defaultValue: r.status })}
                    </Badge>
                  </div>

                  {/* Customer Phone */}
                  {r.customer_phone && (
                    <a
                      href={`tel:${r.customer_phone}`}
                      className="text-xs font-bold text-[#292524] dark:text-[#FFB7B2] hover:underline inline-flex items-center gap-1.5"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {r.customer_phone}
                    </a>
                  )}

                  {/* Booking Details Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-stone-50 dark:bg-stone-900 p-3 rounded-2xl border border-stone-200/80 dark:border-stone-800 font-medium">
                    <div className="inline-flex items-center gap-1.5 text-[#78716C] dark:text-[#A8A29E]">
                      <Calendar className="h-3.5 w-3.5 text-[#292524] dark:text-[#FFB7B2]" />
                      <span>{formatDateTime(r.reserved_for)}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[#78716C] dark:text-[#A8A29E]">
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      <span>{r.duration_minutes} daqiqa</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[#78716C] dark:text-[#A8A29E]">
                      <Users className="h-3.5 w-3.5 text-stone-500" />
                      <span>{r.people_count} kishilik</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-bold text-[#292524] dark:text-[#FFB7B2]">
                      {r.room_name ? (
                        <>
                          <DoorOpen className="h-3.5 w-3.5" />
                          <span className="truncate">{r.room_name}</span>
                        </>
                      ) : (
                        <>
                          <Grid3X3 className="h-3.5 w-3.5" />
                          <span>Stol #{r.table_number || '—'}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Timing & Reminder Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {r.preparation_timing === 'cook_on_arrival' ? (
                      <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300/80 flex items-center gap-1.5 shadow-xs">
                        <span>⏳</span>
                        <span>Borganidan keyin tayyorlansin</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300/80 flex items-center gap-1.5 shadow-xs">
                        <span>🍽️</span>
                        <span>Borganida dasturxonda tayyor bo'lsin</span>
                      </span>
                    )}

                    {r.reminder_minutes_before && r.reminder_minutes_before > 0 ? (
                      <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300 border border-stone-200 dark:border-stone-700 flex items-center gap-1">
                        <span>⏰</span>
                        <span>{r.reminder_minutes_before >= 60 ? `${Math.round(r.reminder_minutes_before / 60)} soat oldin` : `${r.reminder_minutes_before} daqiqa oldin`} eslatish</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Wishlist Tags */}
                  {r.wishlist && r.wishlist.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.wishlist.map((w: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40">
                          ✨ {w === 'flowers' ? 'Gullar' : w === 'birthday' ? "Tug'ilgan kun" : w === 'baby_chair' ? 'Bolalar stulchasi' : w === 'candles' ? 'Shamlar' : w === 'quiet_corner' ? 'Sokin joy' : w}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Pre-order food details */}
                  {r.pre_order_items && r.pre_order_items.length > 0 && (
                    <div className="bg-[#FFE4E1]/30 dark:bg-stone-900 border border-[#FFB7B2]/40 p-3.5 rounded-2xl space-y-2 text-xs">
                      <div className="flex items-center justify-between text-[#292524] dark:text-[#FFB7B2] font-bold border-b border-stone-200/60 dark:border-stone-800 pb-1.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Utensils className="w-3.5 h-3.5" />
                          Oldindan Buyurtma ({r.pre_order_items.length} xil taom)
                        </span>
                        {r.pre_order_total && Number(r.pre_order_total) > 0 && (
                          <span className="font-mono font-bold">{Number(r.pre_order_total).toLocaleString()} so'm</span>
                        )}
                      </div>
                      <div className="space-y-1 divide-y divide-stone-100 dark:divide-stone-800 text-[#78716C] dark:text-stone-300">
                        {r.pre_order_items.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between items-center pt-1 text-[11px]">
                            <span className="font-medium">{item.name_uz || item.name_ru || 'Taom'}</span>
                            <span className="font-bold text-[#292524] dark:text-[#FFB7B2]">x{item.qty}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Note / Rejection Reason */}
                  {r.note && (
                    <div className="text-xs bg-stone-50 dark:bg-stone-900 p-2.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 text-[#78716C] dark:text-stone-300 font-medium">
                      💬 <b>Izoh:</b> {r.note}
                    </div>
                  )}
                  {r.rejection_reason && (
                    <div className="text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 p-2.5 rounded-2xl border border-rose-200 dark:border-rose-900/40 font-medium">
                      ❌ <b>Bekor qilish sababi:</b> {r.rejection_reason}
                    </div>
                  )}

                  {/* ACTION BUTTONS: Pending state */}
                  {isPending && (
                    <div className="flex gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                      <Button
                        size="sm"
                        className="flex-1 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft active:scale-95"
                        onClick={() => handleOpenApprove(r)}
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Tasdiqlash
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900/40 text-xs font-bold rounded-2xl active:scale-95"
                        onClick={() => setRejectTarget(r)}
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Rad etish
                      </Button>
                    </div>
                  )}

                  {/* ACTION BUTTONS: Confirmed state */}
                  {isConfirmed && (
                    <div className="flex gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                      <Button
                        size="sm"
                        className="flex-1 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft active:scale-95"
                        onClick={() => completeReservation.mutate(r.id)}
                        disabled={completeReservation.isPending}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Mijoz Keldi / Yopish ✓
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900/40 text-xs font-bold rounded-2xl active:scale-95"
                          onClick={() => {
                            if (confirm("Ushbu bronni bekor qilmoqchimisiz?")) {
                              cancelReservation.mutate(r.id)
                            }
                          }}
                          disabled={cancelReservation.isPending}
                        >
                          Bekor qilish
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

      {/* ========================================================
          DIALOG 1: APPROVE RESERVATION (TASDIQLASH VA JOY BELGILASH)
          ======================================================== */}
      <Dialog
        open={!!approveTarget}
        onOpenChange={(o) => {
          if (!o) {
            setApproveTarget(null)
            setApproveTableId('')
            setApproveRoomId('')
          }
        }}
      >
        <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] p-6 rounded-[2.5rem] border border-stone-200 dark:border-stone-800 shadow-soft-xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
              <span>Bronni Tasdiqlash</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              Mijoz uchun stol yoki VIP xonani biriktiring va PIN kod hosil qiling.
            </DialogDescription>
          </DialogHeader>

          {approveTarget && (
            <div className="text-sm space-y-4 py-2">
              <div className="p-3.5 bg-stone-50 dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 space-y-1">
                <div className="font-bold text-[#292524] dark:text-[#FDFCF8] flex items-center justify-between">
                  <span>{approveTarget.customer_name}</span>
                  <span className="text-xs text-[#292524] dark:text-[#FFB7B2] font-bold">{approveTarget.people_count} kishilik</span>
                </div>
                <div className="text-xs text-[#78716C] dark:text-stone-400 font-medium">
                  📅 {formatDateTime(approveTarget.reserved_for)} ({approveTarget.duration_minutes} daqiqa)
                </div>
                {approveTarget.customer_phone && (
                  <div className="text-xs text-[#292524] dark:text-[#FFB7B2] font-semibold">
                    📞 {approveTarget.customer_phone}
                  </div>
                )}
              </div>

              {/* Type Switcher: Table vs VIP Room */}
              <div className="grid grid-cols-2 gap-2 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setApproveKind('table')
                    setApproveRoomId('')
                    if (!approveTableId && tables.length > 0) setApproveTableId(tables[0].id)
                  }}
                  className={cn(
                    'py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5',
                    approveKind === 'table'
                      ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm font-bold'
                      : 'text-[#78716C] dark:text-stone-400'
                  )}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span>Stol</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setApproveKind('room')
                    setApproveTableId('')
                    if (!approveRoomId && rooms.length > 0) setApproveRoomId(rooms[0].id)
                  }}
                  className={cn(
                    'py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5',
                    approveKind === 'room'
                      ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm font-bold'
                      : 'text-[#78716C] dark:text-stone-400'
                  )}
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>VIP Xona</span>
                </button>
              </div>

              {/* Dropdown for Selection */}
              {approveKind === 'table' ? (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Stol tanlang:</Label>
                  <Select value={approveTableId} onValueChange={setApproveTableId}>
                    <SelectTrigger className="bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-2xl">
                      <SelectValue placeholder="Stol tanlang" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                      {tables.map((tbl) => (
                        <SelectItem key={tbl.id} value={tbl.id}>
                          Stol #{tbl.number} ({tbl.capacity} kishilik) {tbl.status === 'available' ? '🟢 Bo\'sh' : tbl.status === 'occupied' ? '🔴 Band' : '🟡 Bron'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">VIP Xona tanlang:</Label>
                  <Select value={approveRoomId} onValueChange={setApproveRoomId}>
                    <SelectTrigger className="bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 rounded-2xl">
                      <SelectValue placeholder="VIP Xona tanlang" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                      {rooms.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} ({r.capacity} kishilik) {r.status === 'available' ? '🟢 Bo\'sh' : '🔴 Band'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setApproveTarget(null)
                setApproveTableId('')
                setApproveRoomId('')
              }}
              className="rounded-2xl font-semibold text-xs border-stone-200 dark:border-stone-700"
            >
              Bekor qilish
            </Button>
            <Button
              onClick={() =>
                approveTarget &&
                (approveKind === 'room' ? approveRoomId : approveTableId) &&
                approve.mutate({
                  id: approveTarget.id,
                  tableId: approveKind === 'table' ? approveTableId : undefined,
                  roomId: approveKind === 'room' ? approveRoomId : undefined,
                })
              }
              disabled={
                approve.isPending ||
                (approveKind === 'room' ? !approveRoomId : !approveTableId)
              }
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
            >
              {approve.isPending ? 'Tasdiqlanmoqda...' : 'Tasdiqlash va PIN berish ✓'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================
          DIALOG 2: REJECT RESERVATION (RAD ETISH)
          ======================================================== */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(o) => {
          if (!o) {
            setRejectTarget(null)
            setRejectReason('')
          }
        }}
      >
        <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] p-6 rounded-[2.5rem] border border-stone-200 dark:border-stone-800 shadow-soft-xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>Bronni Rad Etish</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              Mijozga sababini bildirish uchun izoh kiriting.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Rad etish sababi:</Label>
            <Input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Masalan: Ushbu vaqtda barcha stollar band..."
              className="rounded-2xl text-sm bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800"
              required
            />
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null)
                setRejectReason('')
              }}
              className="rounded-2xl font-semibold text-xs border-stone-200 dark:border-stone-700"
            >
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                rejectTarget &&
                rejectReason.trim() &&
                reject.mutate({ id: rejectTarget.id, reason: rejectReason.trim() })
              }
              disabled={reject.isPending || !rejectReason.trim()}
              className="rounded-2xl font-bold text-xs"
            >
              {reject.isPending ? 'Rad etilmoqda...' : 'Rad etish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================
          DIALOG 3: NEW RESERVATION (YANGI BRON YARATISH)
          ======================================================== */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-lg bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] p-6 rounded-[2.5rem] border border-stone-200 dark:border-stone-800 shadow-soft-xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
              <span>Yangi Bron Qo'shish</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              Telefon orqali yoki to'g'ridan-to'g'ri kelgan bronni ro'yxatga olish.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Mijoz Ismi *</Label>
                <Input
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  placeholder="Azizbek Karimov"
                  className="rounded-2xl text-sm border-stone-200 dark:border-stone-800"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Telefon Raqami *</Label>
                <Input
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  placeholder="+998901234567"
                  className="rounded-2xl text-sm border-stone-200 dark:border-stone-800"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Bron Sanasi & Vaqti *</Label>
                <Input
                  type="datetime-local"
                  value={form.reserved_for}
                  onChange={(e) => setForm({ ...form, reserved_for: e.target.value })}
                  className="rounded-2xl text-xs font-semibold border-stone-200 dark:border-stone-800"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Kishi Soni *</Label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  value={form.people_count}
                  onChange={(e) => setForm({ ...form, people_count: Number(e.target.value) })}
                  className="rounded-2xl text-sm font-bold border-stone-200 dark:border-stone-800"
                  required
                />
              </div>
            </div>

            {/* Place Selection */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Joy turi va raqami:</Label>
              <div className="grid grid-cols-2 gap-2 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, place_type: 'table' })}
                  className={cn(
                    'py-2 rounded-xl text-xs font-bold transition-all',
                    form.place_type === 'table'
                      ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm font-bold'
                      : 'text-[#78716C] dark:text-stone-400'
                  )}
                >
                  Stol
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, place_type: 'room' })}
                  className={cn(
                    'py-2 rounded-xl text-xs font-bold transition-all',
                    form.place_type === 'room'
                      ? 'bg-[#FFE4E1] text-[#292524] dark:bg-[#292524] dark:text-[#FFB7B2] shadow-soft-sm font-bold'
                      : 'text-[#78716C] dark:text-stone-400'
                  )}
                >
                  VIP Xona
                </button>
              </div>

              {form.place_type === 'table' ? (
                <Select
                  value={form.table_id}
                  onValueChange={(v) => setForm({ ...form, table_id: v })}
                >
                  <SelectTrigger className="rounded-2xl border-stone-200 dark:border-stone-800">
                    <SelectValue placeholder="Stolni tanlang" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                    {tables.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        Stol #{t.number} ({t.capacity} kishilik)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select
                  value={form.room_id}
                  onValueChange={(v) => setForm({ ...form, room_id: v })}
                >
                  <SelectTrigger className="rounded-2xl border-stone-200 dark:border-stone-800">
                    <SelectValue placeholder="VIP Xonani tanlang" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                    {rooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} ({r.capacity} kishilik)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Izoh (ixtiyoriy)</Label>
              <Input
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Masalan: Deraza oldidagi joy, tug'ilgan kun..."
                className="rounded-2xl text-sm border-stone-200 dark:border-stone-800"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsCreating(false)}
              className="rounded-2xl font-semibold text-xs border-stone-200 dark:border-stone-700"
            >
              Bekor qilish
            </Button>
            <Button
              onClick={() => createReservation.mutate()}
              disabled={
                createReservation.isPending ||
                !form.customer_name.trim() ||
                !form.customer_phone.trim() ||
                !form.reserved_for
              }
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
            >
              {createReservation.isPending ? 'Saqlanmoqda...' : 'Bronni Saqlash ✓'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================
          DIALOG 4: PIN DISPLAY MODAL
          ======================================================== */}
      <Dialog open={!!pinShown} onOpenChange={(o) => !o && setPinShown(null)}>
        <DialogContent className="max-w-sm bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] p-6 rounded-[2.5rem] border border-stone-200 dark:border-stone-800 shadow-soft-xl text-center font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-center">
              🎉 Bron Tasdiqlandi!
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
              {pinShown?.roomName ? `VIP Xona: ${pinShown.roomName}` : `Stol #${pinShown?.tableNumber || '—'}`} uchun PIN Kod:
            </p>
            <div className="py-3 px-6 bg-[#FFE4E1] dark:bg-stone-900 rounded-2xl border border-[#FFB7B2]/40 dark:border-stone-800 inline-block shadow-soft-sm">
              <span className="text-4xl font-mono font-bold tracking-widest text-[#292524] dark:text-[#FFB7B2]">
                {pinShown?.pin}
              </span>
            </div>
            <p className="text-[11px] text-[#78716C] dark:text-stone-400 font-medium">
              Mijoz kelganda ushbu PIN orqali stol menyusiga ulanishi mumkin.
            </p>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setPinShown(null)}
              className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
            >
              Yopish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
