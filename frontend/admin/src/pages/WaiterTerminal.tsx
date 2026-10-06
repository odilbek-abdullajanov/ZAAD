import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Utensils,
  CheckCircle2,
  Receipt,
  Plus,
  Clock,
  Sparkles,
  RefreshCw,
  Search,
  Check,
  Smartphone,
  ChevronRight,
  AlertCircle,
  Users,
  DoorOpen,
  DollarSign,
  Printer,
  Volume2,
  VolumeX,
  CreditCard,
  Droplet,
  HelpCircle,
  X,
} from 'lucide-react'
import { api, type Table, type Room, type Order, type MenuItem, type MenuCategory, type Restaurant } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn, formatDateTime, formatMoney } from '@/lib/utils'
import { PosReceiptModal, type ReceiptType } from '@/components/PosReceipt'
import {
  useOfflineSync,
  cacheMenuData,
  getCachedMenuData,
  cacheTablesData,
  getCachedTablesData,
} from '@/lib/offlineSync'
import { OfflineStatusBadge, OfflineBanner } from '@/components/OfflineStatusBar'

function playWaiterCallChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    // First chime bell (587.33 Hz - D5)
    const osc1 = ctx.createOscillator()
    const gain1 = ctx.createGain()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(587.33, now)
    gain1.gain.setValueAtTime(0.3, now)
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
    osc1.connect(gain1)
    gain1.connect(ctx.destination)
    osc1.start(now)
    osc1.stop(now + 0.55)

    // Second chime bell (880 Hz - A5)
    const osc2 = ctx.createOscillator()
    const gain2 = ctx.createGain()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(880, now + 0.18)
    gain2.gain.setValueAtTime(0.35, now + 0.18)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85)
    osc2.connect(gain2)
    gain2.connect(ctx.destination)
    osc2.start(now + 0.18)
    osc2.stop(now + 0.85)
  } catch (e) {
    console.warn('Audio chime playback blocked or not supported:', e)
  }
}

export function WaiterTerminal() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<'tables' | 'pending' | 'ready' | 'calls'>('tables')
  const [selectedPlace, setSelectedPlace] = useState<{ type: 'table' | 'room'; id: string; name: string } | null>(null)
  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({})
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [orderNote, setOrderNote] = useState('')

  // Audio mute state
  const [isMuted, setIsMuted] = useState(() => localStorage.getItem('zaad_waiter_sound_muted') === 'true')

  // Receipt Modal state
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)
  const [receiptType, setReceiptType] = useState<ReceiptType>('customer')

  // Offline Resilience & Auto-Sync
  const {
    isOnline,
    queuedCount: offlineQueuedCount,
    isSyncing: isOfflineSyncing,
    syncNow: syncOfflineNow,
    queueOrder: queueOfflineOrder,
  } = useOfflineSync(api, (syncedCount) => {
    setToastMessage(`🎉 ${syncedCount} ta offline buyurtma serverga muvaffaqiyatli uzatildi!`)
    setTimeout(() => setToastMessage(null), 3500)
    qc.invalidateQueries({ queryKey: ['orders-waiter'] })
    qc.invalidateQueries({ queryKey: ['orders'] })
    qc.invalidateQueries({ queryKey: ['tables'] })
  })

  // 1. Fetch tables & rooms
  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: async () => {
      try {
        return (await api.get<Table[]>('/admin/tables')).data
      } catch (err) {
        const cached = await getCachedTablesData()
        if (cached?.tables) return cached.tables as Table[]
        throw err
      }
    },
    refetchInterval: isOnline ? 4000 : false,
  })

  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['rooms'],
    queryFn: async () => {
      try {
        return (await api.get<Room[]>('/admin/rooms')).data
      } catch (err) {
        const cached = await getCachedTablesData()
        if (cached?.rooms) return cached.rooms
        throw err
      }
    },
    refetchInterval: isOnline ? 4000 : false,
  })

  // 2. Fetch active orders
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['orders-waiter'],
    queryFn: async () => (await api.get<Order[]>('/admin/orders')).data,
    refetchInterval: isOnline ? 4000 : false,
  })

  // 3. Fetch menu items for ordering
  const { data: menuCategories = [] } = useQuery<MenuCategory[]>({
    queryKey: ['menu-categories'],
    queryFn: async () => {
      try {
        return (await api.get<MenuCategory[]>('/admin/menu/categories')).data
      } catch (err) {
        const cached = await getCachedMenuData()
        if (cached?.categories) return cached.categories
        throw err
      }
    },
  })

  const { data: menuItems = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items'],
    queryFn: async () => {
      try {
        return (await api.get<MenuItem[]>('/admin/menu/items')).data
      } catch (err) {
        const cached = await getCachedMenuData()
        if (cached?.items) return cached.items
        throw err
      }
    },
  })

  // Cache data to IndexedDB
  useEffect(() => {
    if (menuItems.length > 0 && menuCategories.length > 0) {
      cacheMenuData(menuItems, menuCategories)
    }
  }, [menuItems, menuCategories])

  useEffect(() => {
    if (tables.length > 0) {
      cacheTablesData(tables, rooms)
    }
  }, [tables, rooms])

  // 4. Fetch restaurant profile for receipt header
  const { data: restaurant } = useQuery<Restaurant>({
    queryKey: ['restaurant-self'],
    queryFn: async () => (await api.get<Restaurant>('/admin/restaurant')).data,
  })

  // 5. Fetch live notifications (waiter calls & bill requests)
  const { data: notifications = [] } = useQuery<any[]>({
    queryKey: ['waiter-notifications'],
    queryFn: async () => (await api.get<any[]>('/admin/notifications?unread_only=true')).data,
    refetchInterval: 3000,
  })

  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Filter unread waiter calls and bill requests
  const activeCalls = useMemo(() => {
    return notifications.filter(
      (n) => (n.type === 'call_waiter' || n.type === 'request_bill') && !n.is_read
    )
  }, [notifications])

  // Play audio chime when new calls arrive
  const prevCallsCountRef = useRef(activeCalls.length)
  useEffect(() => {
    if (activeCalls.length > prevCallsCountRef.current && !isMuted) {
      playWaiterCallChime()
    }
    prevCallsCountRef.current = activeCalls.length
  }, [activeCalls.length, isMuted])

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev
      localStorage.setItem('zaad_waiter_sound_muted', String(next))
      return next
    })
  }

  // Mutation to acknowledge / mark call as read
  const ackCallMutation = useMutation({
    mutationFn: async (notifId: string) => {
      return (await api.patch(`/admin/notifications/${notifId}/read`, {})).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waiter-notifications'] })
      qc.invalidateQueries({ queryKey: ['notif-counts'] })
      setToastMessage('✅ Chaqiruv qabul qilindi!')
      setTimeout(() => setToastMessage(null), 3000)
    },
  })

  // Pending orders awaiting waiter confirmation
  const pendingOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'pending')
  }, [orders])

  // Ready orders ready to be served by waiter
  const readyOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'ready')
  }, [orders])

  // Play audio chime when new pending QR orders arrive
  const prevPendingCountRef = useRef(pendingOrders.length)
  useEffect(() => {
    if (pendingOrders.length > prevPendingCountRef.current && !isMuted) {
      playWaiterCallChime()
    }
    prevPendingCountRef.current = pendingOrders.length
  }, [pendingOrders.length, isMuted])

  // Mutation to confirm pending order
  const confirmOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      if (!navigator.onLine) {
        await queueOfflineOrder({
          type: 'confirm_order',
          payload: { orderId },
        })
        return { id: orderId, status: 'confirmed' } as any
      }
      return (await api.patch(`/admin/orders/${orderId}`, { status: 'confirmed' })).data
    },
    onSuccess: (data: Order) => {
      qc.invalidateQueries({ queryKey: ['orders-waiter'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
      setToastMessage(`✅ #${data?.order_number || ''} buyurtma tasdiqlandi va oshxonaga jo'natildi!`)
      setTimeout(() => setToastMessage(null), 3000)
    },
    onError: (err: any) => {
      setToastMessage(`❌ Xatolik yuz berdi: ${err?.response?.data?.detail || err.message}`)
      setTimeout(() => setToastMessage(null), 3000)
    },
  })

  // Mutation to cancel order
  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      return (await api.patch(`/admin/orders/${orderId}`, { status: 'cancelled' })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders-waiter'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
      setToastMessage(`❌ Buyurtma bekor qilindi va stol bo'shatildi!`)
      setTimeout(() => setToastMessage(null), 3000)
    },
    onError: (err: any) => {
      setToastMessage(`❌ Xatolik yuz berdi: ${err?.response?.data?.detail || err.message}`)
      setTimeout(() => setToastMessage(null), 3000)
    },
  })

  // Mutation to advance order to completed / delivered
  const completeOrder = useMutation({
    mutationFn: async (orderId: string) => {
      return (await api.patch(`/admin/orders/${orderId}`, { status: 'completed' })).data
    },
    onSuccess: (data: Order) => {
      qc.invalidateQueries({ queryKey: ['orders-waiter'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['rooms'] })
      setToastMessage(`✅ #${data?.order_number || ''} buyurtma mijozga yetkazildi!`)
      setTimeout(() => setToastMessage(null), 3000)
    },
    onError: (err: any) => {
      setToastMessage(`❌ Xatolik yuz berdi: ${err?.response?.data?.detail || err.message}`)
      setTimeout(() => setToastMessage(null), 3000)
    },
  })

  // Mutation to create new order from waiter
  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedPlace) return
      const itemsPayload = Object.entries(selectedItems)
        .filter(([_, qty]) => qty > 0)
        .map(([itemId, qty]) => ({
          menu_item_id: itemId,
          qty,
        }))

      const body = {
        items: itemsPayload,
        customer_name: customerName.trim() || 'Mijoz',
        customer_phone: customerPhone.trim() || '+998900000000',
        note: orderNote.trim() || undefined,
        ...(selectedPlace.type === 'table' ? { table_id: selectedPlace.id } : { room_id: selectedPlace.id }),
      }

      if (!navigator.onLine) {
        await queueOfflineOrder({
          type: 'create_order',
          payload: body,
          table_label: selectedPlace.name || `Joy #${selectedPlace.id}`,
          total_amount: totalOrderPrice,
        })
        setOrderModalOpen(false)
        setSelectedItems({})
        setCustomerName('')
        setCustomerPhone('')
        setOrderNote('')
        setToastMessage("⚠️ Internet uzilgan! Buyurtma lokal xotiraga saqlandi va internet qaytganda oshxonaga yuboriladi.")
        setTimeout(() => setToastMessage(null), 4000)
        return {
          id: 'offline_' + Date.now(),
          order_number: 9900 + offlineQueuedCount + 1,
          status: 'pending',
          created_at: new Date().toISOString(),
        } as any
      }

      return (await api.post('/admin/orders', body)).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders-waiter'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      setOrderModalOpen(false)
      setSelectedItems({})
      setCustomerName('')
      setCustomerPhone('')
      setOrderNote('')
      setToastMessage("✅ Yangi buyurtma oshxonaga jo'natildi!")
      setTimeout(() => setToastMessage(null), 3000)
    },
  })

  // Table Clean Mutation
  const markTableCleanMutation = useMutation({
    mutationFn: async (tableId: string) => {
      return (await api.patch(`/admin/tables/${tableId}`, { status: 'available' })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      setToastMessage("✅ Stol tozalandi va qabulga tayyor!")
      setTimeout(() => setToastMessage(null), 3000)
    },
    onError: (err: any) => {
      setToastMessage(err?.response?.data?.detail || err.message || "Xatolik yuz berdi")
      setTimeout(() => setToastMessage(null), 3500)
    },
  })

  // Room Clean Mutation
  const markRoomCleanMutation = useMutation({
    mutationFn: async (roomId: string) => {
      return (await api.patch(`/admin/rooms/${roomId}`, { status: 'available' })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rooms'] })
      setToastMessage("✅ VIP xona tozalandi va qabulga tayyor!")
      setTimeout(() => setToastMessage(null), 3000)
    },
    onError: (err: any) => {
      setToastMessage(err?.response?.data?.detail || err.message || "Xatolik yuz berdi")
      setTimeout(() => setToastMessage(null), 3500)
    },
  })

  const openOrderForPlace = (type: 'table' | 'room', id: string, name: string) => {
    setSelectedPlace({ type, id, name })
    setSelectedItems({})
    setOrderModalOpen(true)
  }

  const handlePrintOrder = (order: Order, type: ReceiptType = 'customer') => {
    setReceiptOrder(order)
    setReceiptType(type)
    setReceiptModalOpen(true)
  }

  const filteredItems = useMemo(() => {
    let items = menuItems
    if (selectedCategory !== 'all') {
      items = items.filter((it) => it.category_id === selectedCategory)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      items = items.filter(
        (it) => it.name_uz.toLowerCase().includes(q) || it.name_ru.toLowerCase().includes(q)
      )
    }
    return items
  }, [menuItems, selectedCategory, searchQuery])

  const totalOrderPrice = useMemo(() => {
    let sum = 0
    for (const [id, qty] of Object.entries(selectedItems)) {
      const it = menuItems.find((m) => m.id === id)
      if (it && qty > 0) {
        sum += Number(it.price) * qty
      }
    }
    return sum
  }, [selectedItems, menuItems])

  const itemCount = Object.values(selectedItems).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-6 w-full font-outfit pb-24">

      {/* Offline Ribbon Banner */}
      <div className="rounded-2xl overflow-hidden shadow-sm">
        <OfflineBanner
          isOnline={isOnline}
          queuedCount={offlineQueuedCount}
          isSyncing={isOfflineSyncing}
          onSync={syncOfflineNow}
        />
      </div>

      {/* Top Header Card Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Tezkor Ofitsiant Terminali</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Ofitsiant Terminali
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Jonli stollar, mijoz chaqiruvlari, hisob so'rovlari va tayyor taomlar feedi
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Sound Mute Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            className={cn(
              'px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 transition shadow-soft-sm',
              isMuted
                ? 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
            )}
            title={isMuted ? 'Ovozli signal o\'chiq (Yoqish uchun bosing)' : 'Ovozli signal yoqilgan (O\'chirish uchun bosing)'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse" />}
            <span>{isMuted ? 'Ovozsiz' : 'Ovozli'}</span>
          </button>

          {/* Offline / Online Status Badge */}
          <OfflineStatusBadge
            isOnline={isOnline}
            queuedCount={offlineQueuedCount}
            isSyncing={isOfflineSyncing}
            onSync={syncOfflineNow}
          />

          {/* Pending Orders Indicator */}
          {pendingOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-3.5 py-2 rounded-2xl shadow-soft flex items-center gap-2 animate-pulse text-xs transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{pendingOrders.length} ta tasdiqlash!</span>
            </button>
          )}

          {/* Active Calls Indicator */}
          {activeCalls.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('calls')}
              className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-3.5 py-2 rounded-2xl shadow-soft flex items-center gap-2 animate-bounce text-xs transition"
            >
              <Bell className="w-4 h-4" />
              <span>{activeCalls.length} ta chaqiruv!</span>
            </button>
          )}

          {/* Ready Orders Indicator */}
          {readyOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('ready')}
              className="bg-[#FFE4E1] dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] border border-[#FFB7B2]/40 font-bold px-3.5 py-2 rounded-2xl shadow-soft-sm animate-pulse text-xs flex items-center gap-1.5"
            >
              <span>🛎️ {readyOrders.length} ta tayyor!</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Urgent Alert Banner if there are pending QR orders */}
      {pendingOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500 text-white shadow-soft-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in-up">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                <span>⚡ DIQQAT: {pendingOrders.length} ta yangi QR buyurtma kutilmoqda!</span>
                <span className="text-xs font-normal opacity-90">
                  ({pendingOrders[0].table_number ? `Stol #${pendingOrders[0].table_number}` : pendingOrders[0].room_name || 'VIP'} - #{pendingOrders[0].order_number})
                </span>
              </div>
              <p className="text-xs opacity-90 mt-0.5">
                Mijoz stolida ekanligiga ishonch hosil qiling va qabul qiling. Oshxona faqat tasdiqdan so'ng tayyorlaydi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Button
              size="sm"
              onClick={() => confirmOrderMutation.mutate(pendingOrders[0].id)}
              disabled={confirmOrderMutation.isPending}
              className="bg-white text-emerald-700 hover:bg-stone-100 font-bold text-xs rounded-xl shadow-soft"
            >
              <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              Qabul qilish (Oshxonaga)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => cancelOrderMutation.mutate(pendingOrders[0].id)}
              disabled={cancelOrderMutation.isPending}
              className="bg-amber-600 border-white/40 text-white hover:bg-amber-700 font-bold text-xs rounded-xl"
            >
              Bekor qilish
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('pending')}
              className="bg-amber-700 border-white/40 text-white hover:bg-amber-800 font-bold text-xs rounded-xl"
            >
              Barchasi ({pendingOrders.length})
            </Button>
          </div>
        </div>
      )}

      {/* Top Urgent Alert Banner if there are active calls */}
      {activeCalls.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-500 text-white shadow-soft-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in-up">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Bell className="w-6 h-6 animate-spin" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                <span>DIQQAT: {activeCalls.length} ta yangi chaqiruv!</span>
                <span className="text-xs font-normal opacity-90">({activeCalls[0].title})</span>
              </div>
              <p className="text-xs opacity-90 mt-0.5">
                {activeCalls[0].body ? `Izoh: "${activeCalls[0].body}"` : 'Ofitsiant yoki hisob so\'ralmoqda.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Button
              size="sm"
              onClick={() => ackCallMutation.mutate(activeCalls[0].id)}
              disabled={ackCallMutation.isPending}
              className="bg-white text-rose-600 hover:bg-stone-100 font-bold text-xs rounded-xl shadow-soft"
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Bordim / Qabul qilindi
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('calls')}
              className="bg-rose-600 border-white/40 text-white hover:bg-rose-700 font-bold text-xs rounded-xl"
            >
              Barchasini ko'rish
            </Button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-[#E8EFE8] dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-[#292524] dark:text-[#FDFCF8] font-bold text-sm shadow-soft-sm flex items-center justify-between animate-in fade-in-up">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs bg-stone-200/50 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 px-2.5 py-1 rounded-xl transition"
          >
            ✕
          </button>
        </div>
      )}

      {/* Segmented Control Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <button
          type="button"
          onClick={() => setActiveTab('tables')}
          className={cn(
            'py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 font-outfit',
            activeTab === 'tables'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <Utensils className="w-4 h-4" />
          <span>Stollar & Xonalar ({tables.length + rooms.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={cn(
            'py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 relative font-outfit',
            activeTab === 'pending'
              ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-soft-sm font-bold dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <Sparkles className="w-4 h-4" />
          <span>Tasdiqlash ({pendingOrders.length})</span>
          {pendingOrders.length > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping absolute top-2.5 right-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ready')}
          className={cn(
            'py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 relative font-outfit',
            activeTab === 'ready'
              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Tayyor Taomlar ({readyOrders.length})</span>
          {readyOrders.length > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF857F] animate-ping absolute top-2.5 right-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calls')}
          className={cn(
            'py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 relative font-outfit',
            activeTab === 'calls'
              ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-soft-sm font-bold dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
              : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white'
          )}
        >
          <Bell className="w-4 h-4" />
          <span>Chaqiruvlar ({activeCalls.length})</span>
          {activeCalls.length > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping absolute top-2.5 right-4" />
          )}
        </button>
      </div>

      {/* ========================================================
          TAB 1: STOLLAR VA XONALAR JADVALI
          ======================================================== */}
      {activeTab === 'tables' && (
        <div className="space-y-6">
          {/* Stollar Section */}
          <div className="bg-white/95 dark:bg-[#24211E]/95 p-6 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" />
                <h2 className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8] uppercase tracking-wider">
                  Zal Stollari
                </h2>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-stone-300">
                {tables.length} ta stol
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {tables.map((t) => {
                const isDirty = t.status === 'dirty'
                // Find active call for this table
                const tableCall = activeCalls.find((c) => c.related_table_id === t.id)
                // Find active order for this table
                const tableOrder = orders.find(
                  (o) => o.table_id === t.id && o.status !== 'completed' && o.status !== 'cancelled'
                )
                const isPendingOrder = tableOrder?.status === 'pending'
                const isOccupied = (t.status === 'occupied' || Boolean(tableOrder)) && !isPendingOrder
                const isReserved = t.status === 'reserved'

                return (
                  <div
                    key={t.id}
                    className={cn(
                      'p-4 rounded-[1.75rem] border transition-all flex flex-col justify-between space-y-3 shadow-soft-sm hover:shadow-soft-md relative',
                      tableCall
                        ? 'bg-rose-50 border-rose-400 dark:bg-rose-950/40 dark:border-rose-600 ring-2 ring-rose-400 animate-pulse'
                        : isPendingOrder
                        ? 'bg-amber-50/80 border-amber-400 dark:bg-amber-950/30 dark:border-amber-700 ring-2 ring-amber-400'
                        : isDirty
                        ? 'bg-amber-50/70 border-amber-300 dark:bg-amber-950/25 dark:border-amber-800 ring-1 ring-amber-400/40'
                        : isOccupied
                        ? 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/40'
                        : isReserved
                        ? 'bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40'
                        : 'bg-white dark:bg-[#1C1917] border-stone-200/90 dark:border-stone-800'
                    )}
                  >
                    {/* Active call badge */}
                    {tableCall && (
                      <div className="absolute -top-2.5 left-1/2 transform -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-md flex items-center gap-1 whitespace-nowrap">
                        <Bell className="w-3 h-3 animate-spin" />
                        <span>{tableCall.type === 'request_bill' ? 'Hisob!' : 'Chaqiruv!'}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-[#292524] dark:text-[#FDFCF8]">
                        #{t.number}
                      </span>
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border',
                          isPendingOrder
                            ? 'bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-900/50 dark:text-amber-200 font-bold animate-pulse'
                            : isDirty
                            ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300'
                            : isOccupied
                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300'
                            : isReserved
                            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                            : 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:bg-stone-800 dark:text-[#FDFCF8]'
                        )}
                      >
                        {isPendingOrder ? 'Kutilmoqda' : isDirty ? 'Tozalanmoqda' : isOccupied ? 'Band' : isReserved ? 'Bron' : 'Bo\'sh'}
                      </span>
                    </div>

                    <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{t.capacity} kishilik</span>
                      </div>
                      {tableOrder && (
                        <span className="font-bold text-[11px] text-stone-900 dark:text-stone-100">
                          {formatMoney(Number(tableOrder.total_amount))}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {/* Acknowledge call button if active */}
                      {tableCall && (
                        <Button
                          size="sm"
                          onClick={() => ackCallMutation.mutate(tableCall.id)}
                          className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-2xl shadow-soft"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          Bordim ✓
                        </Button>
                      )}

                      {isPendingOrder && tableOrder ? (
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                            <span>⚡ QR #{tableOrder.order_number}</span>
                            <span>{tableOrder.items.length} taom</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => confirmOrderMutation.mutate(tableOrder.id)}
                              disabled={confirmOrderMutation.isPending}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[11px] font-bold rounded-xl shadow-soft py-1.5 h-auto"
                            >
                              <Check className="w-3 h-3 mr-0.5" />
                              Qabul
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => cancelOrderMutation.mutate(tableOrder.id)}
                              disabled={cancelOrderMutation.isPending}
                              className="w-full border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-bold rounded-xl py-1.5 h-auto"
                            >
                              <X className="w-3 h-3 mr-0.5" />
                              Bekor
                            </Button>
                          </div>
                        </div>
                      ) : isDirty ? (
                        <Button
                          size="sm"
                          onClick={() => markTableCleanMutation.mutate(t.id)}
                          disabled={markTableCleanMutation.isPending}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-2xl shadow-soft"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          Tozalandi (Tayyor)
                        </Button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => openOrderForPlace('table', t.id, `Stol #${t.number}`)}
                            className={cn(
                              'flex-1 text-xs font-bold rounded-2xl shadow-soft transition-all',
                              isOccupied
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : 'bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524]'
                            )}
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" />
                            {isOccupied ? "Qo'shish" : 'Buyurtma'}
                          </Button>

                          {/* Print Receipt button if table has order */}
                          {tableOrder && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePrintOrder(tableOrder, 'precheck')}
                              className="px-2.5 rounded-2xl border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100"
                              title="Pre-chek / Hisob chekini chop etish"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* VIP Xonalar Section */}
          {rooms.length > 0 && (
            <div className="bg-white/95 dark:bg-[#24211E]/95 p-6 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <DoorOpen className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2]" />
                  <h2 className="text-sm font-bold text-[#292524] dark:text-[#FDFCF8] uppercase tracking-wider">
                    VIP Xonalar
                  </h2>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-stone-300">
                  {rooms.length} ta xona
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {rooms.map((r) => {
                  const isDirty = r.status === 'dirty'
                  const roomCall = activeCalls.find((c) => c.title?.includes(r.name))
                  const roomOrder = orders.find(
                    (o) => o.room_id === r.id && o.status !== 'completed' && o.status !== 'cancelled'
                  )

                  const isPendingRoomOrder = roomOrder?.status === 'pending'

                  return (
                    <div
                      key={r.id}
                      className={cn(
                        'p-4 rounded-[1.75rem] border flex items-center justify-between shadow-soft-sm transition-all',
                        roomCall
                          ? 'bg-rose-50 border-rose-400 dark:bg-rose-950/40 dark:border-rose-600 ring-2 ring-rose-400'
                          : isPendingRoomOrder
                          ? 'bg-amber-50/80 border-amber-400 dark:bg-amber-950/30 dark:border-amber-700 ring-2 ring-amber-400'
                          : isDirty
                          ? 'bg-amber-50/70 border-amber-300 dark:bg-amber-950/25 dark:border-amber-800 ring-1 ring-amber-400/40'
                          : 'bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800'
                      )}
                    >
                      <div>
                        <div className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                          <span>{r.name}</span>
                          {roomCall && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold animate-pulse">
                              Chaqiruv!
                            </span>
                          )}
                          {isPendingRoomOrder && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold animate-pulse">
                              ⚡ Kutilmoqda
                            </span>
                          )}
                          {isDirty && !isPendingRoomOrder && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                              Tozalanmoqda
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium mt-0.5">
                          {r.capacity} kishilik • {isPendingRoomOrder ? 'Yangi buyurtma tasdiqlashda' : isDirty ? 'Tozalanmoqda' : r.status === 'available' ? 'Bo\'sh' : 'Band'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {roomCall && (
                          <Button
                            size="sm"
                            onClick={() => ackCallMutation.mutate(roomCall.id)}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-2xl"
                          >
                            Bordim
                          </Button>
                        )}
                        {isPendingRoomOrder && roomOrder ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => confirmOrderMutation.mutate(roomOrder.id)}
                              disabled={confirmOrderMutation.isPending}
                              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-soft"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" /> Qabul
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => cancelOrderMutation.mutate(roomOrder.id)}
                              disabled={cancelOrderMutation.isPending}
                              className="border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 font-bold text-xs rounded-xl"
                            >
                              <X className="w-3.5 h-3.5 mr-1" /> Bekor
                            </Button>
                          </div>
                        ) : isDirty ? (
                          <Button
                            size="sm"
                            onClick={() => markRoomCleanMutation.mutate(r.id)}
                            disabled={markRoomCleanMutation.isPending}
                            className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-2xl shadow-soft"
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Tozalandi
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => openOrderForPlace('room', r.id, `VIP Xona: ${r.name}`)}
                            className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" /> Buyurtma
                          </Button>
                        )}
                        {roomOrder && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePrintOrder(roomOrder, 'precheck')}
                            className="rounded-2xl border-stone-300 dark:border-stone-700"
                            title="Chek chiqarish"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 2: TASDIQLASH KUTILAYOTGAN QR BUYURTMALAR
          ======================================================== */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white/95 dark:bg-[#24211E]/95 border border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500 animate-spin" />
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                Tasdiqlash Kutilayotgan QR Buyurtmalar
              </h2>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              {pendingOrders.length} ta yangi buyurtma
            </span>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="text-center py-20 bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">
                Barcha buyurtmalar tasdiqlangan
              </h3>
              <p className="text-[#78716C] dark:text-[#A8A29E] text-xs">
                Mijozlar stoldan yangi buyurtma berganda bu yerda darhol ko'rinadi va tasdiqlaganingizdan so'ng oshxona KDS ga uzatiladi.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-6 rounded-[2rem] bg-white dark:bg-[#24211E] border-2 border-amber-300 dark:border-amber-800 shadow-soft-md space-y-4 animate-in fade-in-up"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-[#292524] dark:text-[#FDFCF8]">
                        {o.table_number ? `Stol #${o.table_number}` : o.room_name ? o.room_name : 'Buyurtma'}
                      </span>
                      <span className="text-xs font-bold text-stone-500">
                        #{o.order_number}
                      </span>
                    </div>
                    <Badge className="bg-amber-100 text-amber-800 border-amber-300 font-semibold text-xs px-3 py-1 rounded-full animate-pulse">
                      Tasdiqlash kutilmoqda
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                    <span>Mijoz: <b className="text-stone-900 dark:text-stone-100">{o.customer_name || 'Noma`lum'}</b></span>
                    <span>{formatDateTime(o.created_at)}</span>
                  </div>

                  {o.note && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
                      Izoh: {o.note}
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs max-h-48 overflow-y-auto">
                    {o.items.map((it, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-800"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-stone-800 text-amber-800 dark:text-amber-300 font-bold flex items-center justify-center text-xs">
                            {it.qty}x
                          </span>
                          <span className="font-semibold text-stone-900 dark:text-stone-100">
                            {it.name_uz}
                          </span>
                        </div>
                        <span className="font-bold text-stone-700 dark:text-stone-300">
                          {formatMoney(Number(it.price) * it.qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800 text-xs">
                    <span className="text-[#78716C] dark:text-[#A8A29E]">Jami summa:</span>
                    <span className="text-base font-extrabold text-[#292524] dark:text-[#FDFCF8]">
                      {formatMoney(Number(o.total_amount))} so'm
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      onClick={() => confirmOrderMutation.mutate(o.id)}
                      disabled={confirmOrderMutation.isPending}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3.5 rounded-2xl shadow-soft transition-all flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      Qabul qilish (Oshxonaga)
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => cancelOrderMutation.mutate(o.id)}
                      disabled={cancelOrderMutation.isPending}
                      className="border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold text-xs py-3.5 rounded-2xl"
                    >
                      <X className="w-4 h-4" />
                      Bekor qilish (Mijoz yo'q)
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 2: TAYYOR TAOMLAR FEED
          ======================================================== */}
      {activeTab === 'ready' && (
        <div className="space-y-4">
          {readyOrders.length === 0 ? (
            <div className="text-center py-20 bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#E8EFE8] text-[#292524] flex items-center justify-center mx-auto text-2xl font-bold shadow-soft-sm">
                ✓
              </div>
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">
                Yetkazilishi kerak bo'lgan taomlar yo'q
              </h3>
              <p className="text-[#78716C] dark:text-[#A8A29E] text-xs">
                Oshxona yangi taomni tayyor qilsa, ushbu sahifada darhol paydo bo'ladi.
              </p>
            </div>
          ) : (
            readyOrders.map((o) => (
              <div
                key={o.id}
                className="p-6 rounded-[2rem] bg-white/95 dark:bg-[#24211E]/95 border-2 border-[#FFB7B2]/70 shadow-soft-md space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <span className="text-2xl font-bold text-[#292524] dark:text-[#FDFCF8]">
                      #{o.order_number}
                    </span>
                    <span className="ml-3 text-xs font-semibold text-[#292524] dark:text-[#FFB7B2] bg-[#FFE4E1] dark:bg-stone-800 px-3 py-1 rounded-full border border-[#FFB7B2]/40">
                      {o.table_number ? `Stol #${o.table_number}` : o.room_name ? `VIP: ${o.room_name}` : 'Online'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handlePrintOrder(o, 'customer')}
                      className="rounded-2xl text-xs font-bold border-stone-300 dark:border-stone-700 flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Chek</span>
                    </Button>
                    <Badge className="bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 font-semibold text-xs px-3 py-1 rounded-full">
                      Tayyor 🛎️
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {o.items.map((it, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between py-1.5 px-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-100 dark:border-stone-800"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-[#FFE4E1] dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2] font-bold flex items-center justify-center text-xs">
                          {it.qty}x
                        </span>
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {it.name_uz}
                        </span>
                      </div>
                      <span className="font-bold text-stone-700 dark:text-stone-300">
                        {formatMoney(Number(it.price) * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800 text-xs">
                  <span className="text-[#78716C] dark:text-[#A8A29E]">Jami hisob:</span>
                  <span className="text-base font-extrabold text-[#292524] dark:text-[#FDFCF8]">
                    {formatMoney(Number(o.total_amount))}
                  </span>
                </div>

                <Button
                  onClick={() => completeOrder.mutate(o.id)}
                  disabled={completeOrder.isPending}
                  className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs uppercase tracking-wider py-4 rounded-2xl shadow-soft transition-all flex items-center justify-center gap-2"
                >
                  {completeOrder.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Yetkazilmoqda...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2 stroke-[2.5]" />
                      Mijozga Yetkazildi / Yopish ✓
                    </>
                  )}
                </Button>
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================================
          TAB 3: JONLI CHAQIRUVLAR & HISOB SO'ROVLARI FEED
          ======================================================== */}
      {activeTab === 'calls' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white/95 dark:bg-[#24211E]/95 border border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-rose-500 animate-bounce" />
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                Mijoz Chaqiruvlari & Hisob So'rovlari
              </h2>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {activeCalls.length} ta faol
            </span>
          </div>

          {activeCalls.length === 0 ? (
            <div className="text-center py-20 bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 shadow-soft-sm space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">
                Barcha chaqiruvlar ko'rib chiqilgan
              </h3>
              <p className="text-[#78716C] dark:text-[#A8A29E] text-xs">
                Mijoz QR menyudan ofitsiantni chaqirganda yoki hisob so'raganda bu yerda darhol ovozli signal bilan ko'rinadi.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCalls.map((c) => {
                const isBill = c.type === 'request_bill'
                return (
                  <div
                    key={c.id}
                    className="p-6 rounded-[2rem] bg-white dark:bg-[#24211E] border-2 border-rose-300 dark:border-rose-900 shadow-soft-md space-y-4 animate-in fade-in-up"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-2xl flex items-center justify-center',
                          isBill ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                        )}>
                          {isBill ? <CreditCard className="w-5 h-5" /> : <Bell className="w-5 h-5 animate-pulse" />}
                        </div>
                        <div>
                          <div className="font-bold text-base text-stone-900 dark:text-stone-50">
                            {c.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>{formatDateTime(c.created_at)}</span>
                          </div>
                        </div>
                      </div>

                      <Badge className={cn(
                        'text-xs font-bold rounded-full',
                        isBill ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'
                      )}>
                        {isBill ? 'Hisob 💳' : 'Ofitsiant 🛎️'}
                      </Badge>
                    </div>

                    {c.body && (
                      <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-100 dark:border-stone-800 text-xs font-semibold text-stone-800 dark:text-stone-200">
                        {c.body}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        onClick={() => ackCallMutation.mutate(c.id)}
                        disabled={ackCallMutation.isPending}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-soft py-3.5 flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Bordim / Hal qilindi ✓</span>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          QUICK ORDER MODAL (TEZKOR BUYURTMA URISH)
          ======================================================== */}
      <Dialog open={orderModalOpen} onOpenChange={setOrderModalOpen}>
        <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-white p-6 max-h-[90vh] flex flex-col rounded-[2.5rem] border border-stone-200 dark:border-stone-800 shadow-soft-xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8]">
              <Utensils className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
              <span>{selectedPlace?.name} uchun Buyurtma</span>
            </DialogTitle>
          </DialogHeader>

          {/* Search bar */}
          <div className="relative my-2">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Taom qidirish..."
              className="bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 pl-10 text-sm rounded-2xl"
            />
          </div>

          {/* Category Chips */}
          {menuCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all',
                  selectedCategory === 'all'
                    ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                    : 'bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400'
                )}
              >
                Barchasi
              </button>
              {menuCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all',
                    selectedCategory === c.id
                      ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                      : 'bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400'
                  )}
                >
                  {c.name_uz}
                </button>
              ))}
            </div>
          )}

          {/* Menu Items List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[35vh]">
            {filteredItems.map((item) => {
              const qty = selectedItems[item.id] || 0
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-xs text-stone-900 dark:text-stone-100">{item.name_uz}</div>
                    <div className="text-[11px] font-bold text-stone-500 dark:text-stone-400 mt-0.5">
                      {formatMoney(Number(item.price))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {qty > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedItems((prev) => ({
                            ...prev,
                            [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                          }))
                        }
                        className="w-7 h-7 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center font-bold text-sm text-stone-700 dark:text-stone-300"
                      >
                        -
                      </button>
                    )}
                    {qty > 0 && <span className="font-bold text-xs min-w-[16px] text-center">{qty}</span>}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedItems((prev) => ({
                          ...prev,
                          [item.id]: (prev[item.id] || 0) + 1,
                        }))
                      }
                      className="w-7 h-7 rounded-xl bg-[#292524] dark:bg-[#FFB7B2] text-white dark:text-[#292524] flex items-center justify-center font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Customer info & note */}
          <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Mijoz ismi (ixtiyoriy)"
                className="text-xs h-9 rounded-xl"
              />
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Telefon (ixtiyoriy)"
                className="text-xs h-9 rounded-xl"
              />
            </div>
            <Input
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              placeholder="Oshpazga izoh (masalan: piyozsiz...)"
              className="text-xs h-9 rounded-xl"
            />
          </div>

          {/* Total & Submit */}
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold">Jami ({itemCount} ta)</div>
              <div className="text-base font-bold text-stone-900 dark:text-stone-100">{formatMoney(totalOrderPrice)}</div>
            </div>

            <Button
              onClick={() => createOrderMutation.mutate()}
              disabled={itemCount === 0 || createOrderMutation.isPending}
              className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl px-6 py-4 shadow-soft"
            >
              {createOrderMutation.isPending ? 'Yuborilmoqda...' : 'Oshxonaga Yuborish ➔'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================
          UNIVERSAL POS THERMAL RECEIPT MODAL (80mm / 58mm)
          ======================================================== */}
      <PosReceiptModal
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
        type={receiptType}
        order={receiptOrder}
        restaurant={restaurant}
        cashierName="Ofitsiant"
        printerWidth={80}
      />
    </div>
  )
}
