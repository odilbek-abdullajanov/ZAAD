import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useFocusHighlight } from '@/lib/useFocusHighlight'
import { cn } from '@/lib/utils'
import { api, type Table, type TableSession, type Room } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog'
import {
  Plus,
  Trash2,
  KeyRound,
  LogOut,
  Sparkles,
  QrCode,
  Grid3X3,
  DoorOpen,
  Users,
  Pencil
} from 'lucide-react'
import { buildCustomerUrl, QrDialog } from '@/components/QrDialog'
import { useAuth } from '@/lib/auth'
import { ImageUpload } from '@/components/ImageUpload'
import type { Waiter } from './Settings'

interface TableSessionResponse {
  session: TableSession
  pin: string
}

type RoomForm = {
  id?: string
  name: string
  description: string
  capacity: number
  image_url: string
  is_active: boolean
  waiter_id: string
}

const emptyRoomForm: RoomForm = {
  name: '',
  description: '',
  capacity: 6,
  image_url: '',
  is_active: true,
  waiter_id: '',
}

export function TablesAndRoomsPage() {
  const { t } = useTranslation()
  const { me } = useAuth()
  const focusId = useFocusHighlight()
  const qc = useQueryClient()
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'tables' | 'rooms'>('tables')

  // Table Page States
  const [addingTable, setAddingTable] = useState(false)
  const [tableNumber, setTableNumber] = useState('')
  const [tableCapacity, setTableCapacity] = useState('4')
  const [tableWaiterId, setTableWaiterId] = useState('')
  const [editingTable, setEditingTable] = useState<Table | null>(null)
  const [editTableNumber, setEditTableNumber] = useState('')
  const [editTableCapacity, setEditTableCapacity] = useState('')
  const [editTableWaiterId, setEditTableWaiterId] = useState('')
  const [walkInTable, setWalkInTable] = useState<Table | null>(null)
  const [walkInDuration, setWalkInDuration] = useState('120')
  const [pinShown, setPinShown] = useState<{ pin: string; tableNumber: number } | null>(null)
  const [qrTable, setQrTable] = useState<Table | null>(null)

  // Room Page States
  const [roomForm, setRoomForm] = useState<RoomForm | null>(null)
  const [qrRoom, setQrRoom] = useState<Room | null>(null)

  // ================= Queries =================
  const { data: tables = [] } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => (await api.get<Table[]>('/admin/tables')).data,
    refetchInterval: 8000,
  })

  const { data: sessions = [] } = useQuery({
    queryKey: ['table-sessions'],
    queryFn: async () =>
      (await api.get<TableSession[]>('/admin/table-sessions', { params: { active_only: true } }))
        .data,
    refetchInterval: 8000,
  })

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => (await api.get<Room[]>('/admin/rooms')).data,
    refetchInterval: 10000,
  })

  const { data: waiters = [] } = useQuery<Waiter[]>({
    queryKey: ['waiters'],
    queryFn: async () => (await api.get<Waiter[]>('/admin/waiters')).data,
  })

  // ================= Table Mutations =================
  const addTable = useMutation({
    mutationFn: async () => {
      await api.post('/admin/tables', {
        number: parseInt(tableNumber, 10),
        capacity: parseInt(tableCapacity, 10),
        waiter_id: tableWaiterId || null,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      setAddingTable(false)
      setTableNumber('')
      setTableCapacity('4')
      setTableWaiterId('')
    },
    onError: (e: any) => {
      alert(e?.response?.data?.detail || 'Xato')
    }
  })

  const updateTable = useMutation({
    mutationFn: async () => {
      if (!editingTable) return
      await api.patch(`/admin/tables/${editingTable.id}`, {
        number: parseInt(editTableNumber, 10),
        capacity: parseInt(editTableCapacity, 10),
        waiter_id: editTableWaiterId || null,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      setEditingTable(null)
    },
    onError: (e: any) => {
      alert(e?.response?.data?.detail || 'Xato')
    }
  })

  const makeTableAvailable = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/admin/tables/${id}`, { status: 'available' })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  })

  const removeTable = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/tables/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] }),
  })

  const startWalkIn = useMutation({
    mutationFn: async ({ tableId, duration }: { tableId: string; duration: number }) => {
      return (
        await api.post<TableSessionResponse>('/admin/table-sessions', {
          table_id: tableId,
          duration_minutes: duration,
        })
      ).data
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['table-sessions'] })
      const tbl = tables.find((t) => t.id === data.session.table_id)
      setPinShown({ pin: data.pin, tableNumber: tbl?.number ?? 0 })
      setWalkInTable(null)
      setWalkInDuration('120')
    },
  })

  const endSession = useMutation({
    mutationFn: async (sessionId: string) => {
      await api.delete(`/admin/table-sessions/${sessionId}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['table-sessions'] })
    },
  })

  // ================= Room Mutations =================
  const saveRoom = useMutation({
    mutationFn: async (f: RoomForm) => {
      const body = {
        name: f.name.trim(),
        description: f.description.trim() || null,
        capacity: f.capacity,
        image_url: f.image_url.trim() || null,
        is_active: f.is_active,
        waiter_id: f.waiter_id || null,
      }
      if (f.id) {
        await api.patch(`/admin/rooms/${f.id}`, body)
      } else {
        await api.post('/admin/rooms', body)
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rooms'] })
      setRoomForm(null)
    },
    onError: (e: any) => {
      alert(e?.response?.data?.detail || 'Xato')
    },
  })

  const removeRoom = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/rooms/${id}`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rooms'] }),
  })

  const makeRoomAvailable = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/admin/rooms/${id}`, { status: 'available' })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rooms'] }),
  })

  // ================= Helpers =================
  function findSessionForTable(tableId: string): TableSession | undefined {
    return sessions.find((s) => s.table_id === tableId && s.is_active && !s.ended_at)
  }

  function onAddTableSubmit(e: FormEvent) {
    e.preventDefault()
    addTable.mutate()
  }

  function onRoomSubmit(e: FormEvent) {
    e.preventDefault()
    if (!roomForm) return
    if (!roomForm.name.trim()) return
    saveRoom.mutate(roomForm)
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/20 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5 text-slate-900 dark:text-white">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Grid3X3 className="h-6 w-6" />
            </div>
            {t('nav.tables_and_rooms', { defaultValue: 'Stollar va VIP Xonalar' })}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Restorandagi stollar, xonalar va ularning bandlik holatini boshqarish
          </p>
        </div>
      </div>

      {/* Segmented Modern Tab Bar */}
      <div className="bg-slate-200/80 dark:bg-zinc-900/80 p-1.5 rounded-2xl border border-slate-300/60 dark:border-zinc-800 grid grid-cols-2 gap-2 max-w-md shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('tables')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'tables'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <Grid3X3 className="h-4 w-4" />
          <span>{t('tables.title')} ({tables.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rooms')}
          className={cn(
            'flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl transition-all',
            activeTab === 'rooms'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md font-extrabold'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          <DoorOpen className="h-4 w-4" />
          <span>{t('rooms.title')} ({rooms.length})</span>
        </button>
      </div>

      {/* ========================================================
          TAB 1: TABLES
          ======================================================== */}
      {activeTab === 'tables' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <span>Jami stollar: <b className="text-slate-900 dark:text-white font-bold">{tables.length}</b></span>
              {tables.length >= 10 && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  Starter limiti: 10/10
                </span>
              )}
            </div>
            <Button
              onClick={() => {
                if (tables.length >= 10) {
                  alert("Boshlang'ich (Starter) tarifida eng ko'pi bilan 10 ta stol qo'shish mumkin. Cheksiz stollar va xonalar uchun Pro tarifiga o'ting 🚀")
                  return
                }
                setAddingTable(true)
              }}
              size="sm"
              className={tables.length >= 10 ? 'opacity-80 bg-zinc-700 hover:bg-zinc-600' : ''}
            >
              <Plus className="h-4 w-4 mr-1" />
              {t('tables.add')}
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {tables.map((tbl) => {
              const session = findSessionForTable(tbl.id)
              return (
                <Card
                  key={tbl.id}
                  data-focus-id={tbl.id}
                  className={cn(
                    'border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-zinc-900/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:shadow-xl dark:hover:shadow-[0_0_25px_rgba(16,185,129,0.15)] hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden',
                    focusId === tbl.id && 'focus-highlight'
                  )}
                >
                  <CardContent className="p-4 sm:p-5 space-y-3 text-center">
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-manrope">#{tbl.number}</div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      {tbl.capacity} {t('tables.capacity').toLowerCase()}
                    </div>
                    <div>
                      <Badge variant={tbl.status as any}>
                        {t(`tables.${tbl.status}`)}
                      </Badge>
                    </div>
                    
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 select-none">
                      {tbl.waiter_id ? (
                        <span className="bg-emerald-500/15 text-[#10b981] border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold inline-block max-w-full truncate">
                          👤 {waiters.find((w) => w.id === tbl.waiter_id)?.full_name || 'Ofitsiant'}
                        </span>
                      ) : (
                        <span className="bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-white/5 px-2.5 py-0.5 rounded-full inline-block font-medium">
                          Biriktirilmagan
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 pt-3 border-t border-slate-200/60 dark:border-white/10">
                      {tbl.status === 'available' && (
                        <Button 
                          size="sm" 
                          onClick={() => setWalkInTable(tbl)} 
                          className="w-full bg-gradient-to-r from-[#10b981] to-emerald-400 hover:from-emerald-400 hover:to-[#10b981] text-black font-extrabold text-xs rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] border border-emerald-400/30 active:scale-95"
                        >
                          <KeyRound className="h-3.5 w-3.5 mr-1" />
                          Walk-in PIN
                        </Button>
                      )}
                      {tbl.status === 'occupied' && session && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => endSession.mutate(session.id)}
                          disabled={endSession.isPending}
                          className="w-full text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-500 border-rose-500/30 bg-rose-500/10 rounded-xl font-bold text-xs active:scale-95"
                        >
                          <LogOut className="h-3.5 w-3.5 mr-1" />
                          {t('tables.end_session')}
                        </Button>
                      )}
                      {tbl.status === 'dirty' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => makeTableAvailable.mutate(tbl.id)}
                          className="w-full text-emerald-600 dark:text-emerald-400 hover:text-white hover:bg-emerald-500 border-emerald-500/30 bg-emerald-500/10 rounded-xl font-bold text-xs active:scale-95"
                        >
                          <Sparkles className="h-3.5 w-3.5 mr-1" />
                          {t('tables.make_available')}
                        </Button>
                      )}
                      {(tbl.status === 'reserved' || tbl.status === 'pending_order') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => makeTableAvailable.mutate(tbl.id)}
                          className="w-full text-amber-600 dark:text-amber-400 hover:text-white hover:bg-amber-500 border-amber-500/30 bg-amber-500/10 rounded-xl font-bold text-xs active:scale-95"
                        >
                          {t('tables.make_available')}
                        </Button>
                      )}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 border-slate-200 dark:border-white/10 rounded-xl"
                          onClick={() => {
                            setEditingTable(tbl)
                            setEditTableNumber(tbl.number.toString())
                            setEditTableCapacity(tbl.capacity.toString())
                            setEditTableWaiterId(tbl.waiter_id || '')
                          }}
                          title="Tahrirlash"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 border-slate-200 dark:border-white/10 rounded-xl text-[#10b981]"
                          onClick={() => setQrTable(tbl)} 
                          title="QR Kod"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-slate-100 dark:bg-zinc-800 hover:bg-rose-500 hover:text-white border-slate-200 dark:border-white/10 text-rose-500 rounded-xl"
                          onClick={() => {
                            if (confirm(t('menu.confirm_delete'))) removeTable.mutate(tbl.id)
                          }}
                          title="O'chirish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {tables.length === 0 && (
            <div className="text-center py-12 text-text-muted">
              {t('tables.empty', { defaultValue: 'Stollar topilmadi. Birinchi stolni qo\'shing!' })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 2: ROOMS
          ======================================================== */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-text-muted">
              Jami xonalar: {rooms.length} ta
            </div>
            <Button size="sm" onClick={() => setRoomForm({ ...emptyRoomForm })}>
              <Plus className="h-4 w-4 mr-1" />
              {t('rooms.add')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <Card key={room.id} className="border border-border/40 overflow-hidden hover:shadow-md transition-shadow">
                {room.image_url && (
                  <div className="aspect-video bg-muted overflow-hidden relative">
                    <img
                      src={room.image_url}
                      alt={room.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-lg">{room.name}</div>
                    <Badge variant={room.status as any}>{t(`tables.${room.status}`)}</Badge>
                  </div>
                  {room.description && (
                    <p className="text-sm text-text-muted line-clamp-2 min-h-[40px]">{room.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-sm pt-1">
                    <span className="inline-flex items-center gap-1 text-text-muted">
                      <Users className="h-4 w-4" />
                      {room.capacity} {t('rooms.capacity').toLowerCase()}
                    </span>
                    {!room.is_active && (
                      <Badge variant="outline" className="border-red-500/20 text-red-500 bg-red-50/5">noactive</Badge>
                    )}
                  </div>
                  <div className="flex gap-2 pt-3 border-t border-border/20">
                    {room.status === 'dirty' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-emerald-500 hover:text-emerald-600"
                        onClick={() => makeRoomAvailable.mutate(room.id)}
                      >
                        <Sparkles className="h-3 w-3 mr-1" />
                        {t('rooms.make_available')}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setQrRoom(room)}
                    >
                      <QrCode className="h-3 w-3 mr-1" />
                      QR
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setRoomForm({
                          id: room.id,
                          name: room.name,
                          description: room.description ?? '',
                          capacity: room.capacity,
                          image_url: room.image_url ?? '',
                          is_active: room.is_active,
                          waiter_id: room.waiter_id ?? '',
                        })
                      }
                      className="ml-auto"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(t('menu.confirm_delete'))) removeRoom.mutate(room.id)
                      }}
                      className="text-text-muted hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {rooms.length === 0 && (
            <div className="text-center py-12 text-text-muted border-2 border-dashed border-border/20 rounded-2xl">
              {t('rooms.empty')}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          DIALOGS
          ======================================================== */}
      {/* 1. Add Table Dialog */}
      <Dialog open={addingTable} onOpenChange={setAddingTable}>
        <DialogContent>
          <form onSubmit={onAddTableSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{t('tables.add')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label>{t('tables.number')}</Label>
              <Input
                type="number"
                min="1"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>{t('tables.capacity')}</Label>
              <Input
                type="number"
                min="1"
                max="20"
                value={tableCapacity}
                onChange={(e) => setTableCapacity(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Mas'ul ofitsiant (Chaqiruv yo'naltiriladigan xodim)</Label>
              <select
                value={tableWaiterId}
                onChange={(e) => setTableWaiterId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-surface-elevated px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="">Ofitsiant biriktirilmagan (barcha faol ofitsiantlarga boradi)</option>
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.full_name} {w.phone ? `(${w.phone})` : ''} (@{w.username || w.telegram_id})
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('common.cancel')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={addTable.isPending}>
                {t('menu.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Table Dialog */}
      <Dialog open={!!editingTable} onOpenChange={(o) => !o && setEditingTable(null)}>
        <DialogContent>
          <form 
            onSubmit={(e) => {
              e.preventDefault()
              updateTable.mutate()
            }} 
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Stolni tahrirlash: #{editingTable?.number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Label>{t('tables.number')}</Label>
              <Input
                type="number"
                min="1"
                value={editTableNumber}
                onChange={(e) => setEditTableNumber(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>{t('tables.capacity')}</Label>
              <Input
                type="number"
                min="1"
                max="20"
                value={editTableCapacity}
                onChange={(e) => setEditTableCapacity(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Mas'ul ofitsiant (Chaqiruv yo'naltiriladigan xodim)</Label>
              <select
                value={editTableWaiterId}
                onChange={(e) => setEditTableWaiterId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-surface-elevated px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              >
                <option value="">Ofitsiant biriktirilmagan (barcha faol ofitsiantlarga boradi)</option>
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.full_name} {w.phone ? `(${w.phone})` : ''} (@{w.username || w.telegram_id})
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingTable(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={updateTable.isPending}>
                {updateTable.isPending ? 'Saqlanmoqda...' : t('menu.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Walk-in session duration Dialog */}
      <Dialog open={!!walkInTable} onOpenChange={(o) => !o && setWalkInTable(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Walk-in: stol #{walkInTable?.number}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>{t('reservations.duration')} (min)</Label>
            <Input
              type="number"
              min="30"
              max="480"
              value={walkInDuration}
              onChange={(e) => setWalkInDuration(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWalkInTable(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() =>
                walkInTable &&
                startWalkIn.mutate({
                  tableId: walkInTable.id,
                  duration: parseInt(walkInDuration, 10),
                })
              }
              disabled={startWalkIn.isPending}
            >
              {startWalkIn.isPending ? '...' : 'OK'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Walk-in PIN Display Dialog */}
      <Dialog open={!!pinShown} onOpenChange={(o) => !o && setPinShown(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stol #{pinShown?.tableNumber} — PIN</DialogTitle>
          </DialogHeader>
          <div className="text-center py-6">
            <div className="text-5xl font-mono font-bold tracking-widest text-accent">{pinShown?.pin}</div>
            <div className="text-xs text-text-muted mt-3">
              Mijozga PIN'ni Telegram bot ichida kiritishni so'rang.
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setPinShown(null)}>{t('common.close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Room Add/Edit Dialog */}
      <Dialog open={!!roomForm} onOpenChange={(o) => !o && setRoomForm(null)}>
        <DialogContent>
          {roomForm && (
            <form onSubmit={onRoomSubmit} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{roomForm.id ? t('rooms.edit') : t('rooms.add')}</DialogTitle>
              </DialogHeader>
              <div className="space-y-2">
                <Label>{t('rooms.name')}</Label>
                <Input
                  value={roomForm.name}
                  onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label>Mas'ul ofitsiant (Chaqiruv yo'naltiriladigan xodim)</Label>
                <select
                  value={roomForm.waiter_id || ''}
                  onChange={(e) => setRoomForm({ ...roomForm, waiter_id: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-surface-elevated px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="">Ofitsiant biriktirilmagan (barcha faol ofitsiantlarga boradi)</option>
                  {waiters.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.full_name} {w.phone ? `(${w.phone})` : ''} (@{w.username || w.telegram_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('rooms.capacity')}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={roomForm.capacity}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, capacity: parseInt(e.target.value, 10) || 1 })
                    }
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={roomForm.is_active}
                    onChange={(e) => setRoomForm({ ...roomForm, is_active: e.target.checked })}
                    className="h-4 w-4 accent-accent"
                  />
                  <Label htmlFor="is_active" className="cursor-pointer">{t('rooms.is_active')}</Label>
                </div>
              </div>
              <ImageUpload
                value={roomForm.image_url || null}
                onChange={(url) => setRoomForm({ ...roomForm, image_url: url || '' })}
                label={t('rooms.image_url')}
                aspect="video"
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRoomForm(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={saveRoom.isPending}>
                  {saveRoom.isPending ? '...' : t('menu.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* 5. QR dialog helpers */}
      {qrTable && me?.restaurant_id && (
        <QrDialog
          open={!!qrTable}
          onOpenChange={(o) => !o && setQrTable(null)}
          title={`Stol #${qrTable.number} — QR`}
          url={buildCustomerUrl(`/r/${me.restaurant_id}/t/${qrTable.id}`)}
          fileName={`stol-${qrTable.number}-qr`}
        />
      )}

      {qrRoom && me?.restaurant_id && (
        <QrDialog
          open={!!qrRoom}
          onOpenChange={(o) => !o && setQrRoom(null)}
          title={`${qrRoom.name} — QR`}
          url={buildCustomerUrl(`/r/${me.restaurant_id}/room/${qrRoom.id}`)}
          fileName={`xona-${qrRoom.name}-qr`}
        />
      )}
    </div>
  )
}
