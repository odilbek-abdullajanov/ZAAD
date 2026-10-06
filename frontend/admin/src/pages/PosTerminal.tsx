import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Store,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Users,
  Grid3X3,
  ListOrdered,
  Maximize2,
  Minimize2,
  RefreshCw,
  ChefHat,
  DoorOpen,
  DollarSign,
  Receipt,
  Settings,
  X,
  AlertCircle,
  Percent,
  Check,
  Lock,
  Unlock,
  Layers,
  ArrowRight,
} from 'lucide-react'
import {
  api,
  type Order,
  type Table,
  type Room,
  type MenuItem,
  type MenuCategory,
  type CashierShift,
  type POSTableInfo,
  type POSSettings,
  type Restaurant,
} from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn, formatMoney, formatDateTime } from '@/lib/utils'
import { PosReceiptModal, type ReceiptType } from '@/components/PosReceipt'
import { useAuth } from '@/lib/auth'
import {
  useOfflineSync,
  cacheMenuData,
  getCachedMenuData,
  cacheTablesData,
  getCachedTablesData,
} from '@/lib/offlineSync'
import { OfflineStatusBadge, OfflineBanner } from '@/components/OfflineStatusBar'

export function PosTerminal() {
  const qc = useQueryClient()
  const { me } = useAuth()
  const cashierName = me?.full_name || me?.username || 'Kassir'

  // View state
  const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos')
  const [posMode, setPosMode] = useState<'quick' | 'tables'>('quick')
  const [selectedRoom, setSelectedRoom] = useState<string>('all')
  const [tableSearch, setTableSearch] = useState('')
  const [menuSearch, setMenuSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Current Working Cart / Active Order
  const [cartPlace, setCartPlace] = useState<{ type: 'table' | 'room' | 'quick'; id?: string; name: string; number?: number } | null>({
    type: 'quick',
    name: 'Tezkor Savdo (Olib ketish)',
  })
  const [existingOrderId, setExistingOrderId] = useState<string | null>(null)
  const [cartItems, setCartItems] = useState<Record<string, { qty: number; note?: string }>>({})
  const [serviceFeePercent, setServiceFeePercent] = useState<number>(10)
  const [discountAmount, setDiscountAmount] = useState<number>(0)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [orderNote, setOrderNote] = useState('')

  // Modals state
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [openShiftModal, setOpenShiftModal] = useState(false)
  const [closeShiftModal, setCloseShiftModal] = useState(false)
  const [settingsModalOpen, setSettingsModalOpen] = useState(false)
  const [itemNoteModal, setItemNoteModal] = useState<{ itemId: string; name: string; currentNote: string } | null>(null)

  // Payment state in modal
  const [payMethod, setPayMethod] = useState<'cash' | 'card' | 'click' | 'payme' | 'uzum' | 'other'>('cash')
  const [cashTendered, setCashTendered] = useState<string>('')
  const [autoPrintCustomerReceipt, setAutoPrintCustomerReceipt] = useState(true)
  const [autoPrintKitchenReceipt, setAutoPrintKitchenReceipt] = useState(false)
  const [fiscalReceiptEnabled, setFiscalReceiptEnabled] = useState(true)

  // Shift inputs
  const [openingCashInput, setOpeningCashInput] = useState<string>('0')
  const [closingCashActualInput, setClosingCashActualInput] = useState<string>('')
  const [shiftNoteInput, setShiftNoteInput] = useState<string>('')

  // Receipt modal state
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [receiptType, setReceiptType] = useState<ReceiptType>('customer')
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)
  const [receiptShift, setReceiptShift] = useState<CashierShift | null>(null)
  const [receiptCashReceived, setReceiptCashReceived] = useState<number | undefined>(undefined)
  const [receiptChangeReturned, setReceiptChangeReturned] = useState<number | undefined>(undefined)

  // Toast / feedback message
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type })
    setTimeout(() => setToastMsg(null), 3500)
  }

  // Offline Resilience & Auto-Sync Hook
  const {
    isOnline,
    queuedCount: offlineQueuedCount,
    isSyncing: isOfflineSyncing,
    syncNow: syncOfflineNow,
    queueOrder: queueOfflineOrder,
  } = useOfflineSync(api, (syncedCount) => {
    showToast(`🎉 ${syncedCount} ta offline buyurtma serverga muvaffaqiyatli uzatildi!`, 'success')
    qc.invalidateQueries({ queryKey: ['pos-orders'] })
    qc.invalidateQueries({ queryKey: ['pos-tables'] })
    qc.invalidateQueries({ queryKey: ['tables'] })
    qc.invalidateQueries({ queryKey: ['orders'] })
  })

  // Keyboard shortcut listener ('/' to search menu, 'Escape' to close modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        setActiveTab('pos')
        setPosMode('quick')
        setTimeout(() => searchInputRef.current?.focus(), 100)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // 1. Fetch POS Tables with active orders
  const { data: posTables = [], refetch: refetchTables } = useQuery<POSTableInfo[]>({
    queryKey: ['pos-tables'],
    queryFn: async () => {
      try {
        return (await api.get<POSTableInfo[]>('/admin/pos/tables')).data
      } catch (err) {
        const cached = await getCachedTablesData()
        if (cached?.tables && cached.tables.length > 0) return cached.tables as POSTableInfo[]
        throw err
      }
    },
    refetchInterval: isOnline ? 4000 : false,
  })

  // 2. Fetch Rooms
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
  })

  // 3. Fetch Menu items & categories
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
        if (cached?.items && cached.items.length > 0) return cached.items
        throw err
      }
    },
  })

  // Cache updates to IndexedDB when data is loaded
  useEffect(() => {
    if (menuItems.length > 0 && menuCategories.length > 0) {
      cacheMenuData(menuItems, menuCategories)
    }
  }, [menuItems, menuCategories])

  useEffect(() => {
    if (posTables.length > 0) {
      cacheTablesData(posTables, rooms)
    }
  }, [posTables, rooms])

  // 4. Fetch Restaurant Info
  const { data: restaurant } = useQuery<Restaurant>({
    queryKey: ['admin-restaurant'],
    queryFn: async () => (await api.get<Restaurant>('/admin/restaurant')).data,
  })

  // 5. Fetch Active Orders
  const { data: activeOrders = [], refetch: refetchActiveOrders } = useQuery<Order[]>({
    queryKey: ['pos-orders'],
    queryFn: async () => (await api.get<Order[]>('/admin/pos/orders/active')).data,
    refetchInterval: 4000,
  })

  // 6. Fetch Current Shift
  const { data: currentShift, refetch: refetchShift } = useQuery<CashierShift | null>({
    queryKey: ['pos-current-shift'],
    queryFn: async () => (await api.get<CashierShift | null>('/admin/pos/shift/current')).data,
    refetchInterval: 6000,
  })

  // 7. Fetch Past Orders for History tab
  const { data: allOrders = [], refetch: refetchAllOrders } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: async () => (await api.get<Order[]>('/admin/orders')).data,
    refetchInterval: 8000,
  })

  // 8. Fetch POS Settings
  const { data: posSettings, refetch: refetchSettings } = useQuery<POSSettings>({
    queryKey: ['pos-settings'],
    queryFn: async () => (await api.get<POSSettings>('/admin/pos/settings')).data,
  })

  useEffect(() => {
    if (posSettings) {
      setServiceFeePercent(Number(posSettings.service_fee_percent ?? 10))
      setAutoPrintCustomerReceipt(posSettings.auto_print_receipt)
      setAutoPrintKitchenReceipt(posSettings.auto_print_kitchen)
    }
  }, [posSettings])

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {})
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {})
    }
  }

  // Filtered menu items
  const filteredMenuItems = useMemo(() => {
    let items = menuItems.filter((it) => it.is_available)
    if (selectedCategory !== 'all') {
      items = items.filter((it) => it.category_id === selectedCategory)
    }
    if (menuSearch.trim()) {
      const q = menuSearch.toLowerCase()
      items = items.filter(
        (it) => it.name_uz.toLowerCase().includes(q) || (it.name_ru && it.name_ru.toLowerCase().includes(q))
      )
    }
    return items
  }, [menuItems, selectedCategory, menuSearch])

  // Filtered tables
  const filteredTables = useMemo(() => {
    let list = posTables
    if (selectedRoom !== 'all') {
      list = list.filter((t) => t.room_id === selectedRoom)
    }
    if (tableSearch.trim()) {
      const q = tableSearch.trim()
      list = list.filter((t) => String(t.number).includes(q) || (t.room_name && t.room_name.toLowerCase().includes(q.toLowerCase())))
    }
    return list
  }, [posTables, selectedRoom, tableSearch])

  // Pending QR orders awaiting cashier / waiter confirmation
  const pendingOrders = useMemo(() => {
    return activeOrders.filter((o) => o.status === 'pending')
  }, [activeOrders])

  // Cart financial calculations
  const cartSubtotal = useMemo(() => {
    let sum = 0
    for (const [id, data] of Object.entries(cartItems)) {
      const it = menuItems.find((m) => m.id === id)
      if (it && data.qty > 0) {
        sum += Number(it.price) * data.qty
      }
    }
    return sum
  }, [cartItems, menuItems])

  const effectiveDiscount = Math.min(discountAmount, cartSubtotal)
  const taxableAmount = Math.max(0, cartSubtotal - effectiveDiscount)
  const calculatedServiceFee = Math.round(taxableAmount * (serviceFeePercent / 100))
  const grandTotal = taxableAmount + calculatedServiceFee
  const totalItemCount = Object.values(cartItems).reduce((acc, curr) => acc + curr.qty, 0)

  // Cash change calculation
  const cashNum = parseFloat(cashTendered) || 0
  const changeDue = Math.max(0, cashNum - grandTotal)
  const changeShort = Math.max(0, grandTotal - cashNum)

  // =========================================================================
  // Cart Actions
  // =========================================================================

  const addToCart = (itemId: string) => {
    setCartItems((prev) => {
      const existing = prev[itemId]
      return {
        ...prev,
        [itemId]: {
          qty: (existing?.qty || 0) + 1,
          note: existing?.note || '',
        },
      }
    })
  }

  const removeFromCart = (itemId: string) => {
    setCartItems((prev) => {
      const existing = prev[itemId]
      if (!existing) return prev
      if (existing.qty <= 1) {
        const next = { ...prev }
        delete next[itemId]
        return next
      }
      return {
        ...prev,
        [itemId]: {
          ...existing,
          qty: existing.qty - 1,
        },
      }
    })
  }

  const deleteCartItem = (itemId: string) => {
    setCartItems((prev) => {
      const next = { ...prev }
      delete next[itemId]
      return next
    })
  }

  const clearCart = () => {
    setCartItems({})
    setExistingOrderId(null)
    setDiscountAmount(0)
    setCustomerName('')
    setCustomerPhone('')
    setOrderNote('')
    setCartPlace({ type: 'quick', name: 'Tezkor Savdo (Olib ketish)' })
  }

  // Load Table Order into Cart
  const selectPostTable = (table: POSTableInfo) => {
    setCartPlace({
      type: 'table',
      id: table.table_id,
      name: `Stol #${table.number}${table.room_name ? ` (${table.room_name})` : ''}`,
      number: table.number,
    })
    setPosMode('quick')

    if (table.active_order_id) {
      // Find full order details
      const existing = activeOrders.find((o) => o.id === table.active_order_id)
      if (existing) {
        setExistingOrderId(existing.id)
        const itemsMap: Record<string, { qty: number; note?: string }> = {}
        for (const it of existing.items || []) {
          itemsMap[it.menu_item_id] = {
            qty: it.qty,
            note: (it as any).note || '',
          }
        }
        setCartItems(itemsMap)
        setDiscountAmount(Number(existing.discount_amount || 0))
        setCustomerName(existing.customer_name || '')
        setCustomerPhone(existing.customer_phone || '')
        setOrderNote(existing.note || '')
        if (existing.service_fee_percent) {
          setServiceFeePercent(Number(existing.service_fee_percent))
        }
        showToast(`Stol #${table.number} buyurtmasi yuklandi`)
        return
      }
    }

    // Empty table
    setExistingOrderId(null)
    showToast(`Stol #${table.number} tanlandi`)
  }

  // Switch to Quick Takeaway
  const selectQuickTakeaway = () => {
    setCartPlace({ type: 'quick', name: 'Tezkor Savdo (Olib ketish)' })
    if (existingOrderId) {
      setExistingOrderId(null)
      setCartItems({})
      setDiscountAmount(0)
    }
    setPosMode('quick')
  }

  // =========================================================================
  // API Mutations
  // =========================================================================

  // 1. Send Order to Kitchen (Without Paying yet)
  const sendToKitchenMutation = useMutation({
    mutationFn: async () => {
      const itemsPayload = Object.entries(cartItems)
        .filter(([_, d]) => d.qty > 0)
        .map(([itemId, d]) => ({
          menu_item_id: itemId,
          qty: d.qty,
          note: d.note || undefined,
        }))

      if (itemsPayload.length === 0) {
        throw new Error('Savatda taomlar yo`q')
      }

      if (existingOrderId) {
        // Append items to existing order
        if (!navigator.onLine) {
          await queueOfflineOrder({
            type: 'create_order',
            payload: {
              items: itemsPayload,
              table_id: cartPlace?.type === 'table' ? cartPlace.id : undefined,
              service_type: cartPlace?.type === 'table' ? 'waiter' : 'self_pickup',
              customer_name: customerName.trim() || undefined,
              customer_phone: customerPhone.trim() || undefined,
              note: orderNote.trim() || undefined,
              discount_amount: discountAmount,
              service_fee_percent: serviceFeePercent,
              pay_now: false,
            },
            table_label: cartPlace?.name || (cartPlace?.number ? `Stol #${cartPlace.number}` : 'Tezkor Savdo'),
            total_amount: grandTotal,
          })
          showToast("⚠️ Internet uzilgan! Qo'shimcha taomlar lokal xotiraga saqlandi.", 'success')
          clearCart()
          return {
            id: 'offline_' + Date.now(),
            order_number: 9900 + offlineQueuedCount + 1,
            status: 'confirmed',
            total_amount: String(grandTotal),
            created_at: new Date().toISOString(),
          } as any
        }
        return (
          await api.post(`/admin/orders/${existingOrderId}/items`, {
            items: itemsPayload,
          })
        ).data
      } else {
        // Create new confirmed order
        const body = {
          items: itemsPayload,
          table_id: cartPlace?.type === 'table' ? cartPlace.id : undefined,
          service_type: cartPlace?.type === 'table' ? 'waiter' : 'self_pickup',
          customer_name: customerName.trim() || undefined,
          customer_phone: customerPhone.trim() || undefined,
          note: orderNote.trim() || undefined,
          discount_amount: discountAmount,
          service_fee_percent: serviceFeePercent,
          pay_now: false,
        }

        if (!navigator.onLine) {
          await queueOfflineOrder({
            type: 'create_order',
            payload: body,
            table_label: cartPlace?.name || (cartPlace?.number ? `Stol #${cartPlace.number}` : 'Tezkor Savdo'),
            total_amount: grandTotal,
          })
          showToast("⚠️ Internet uzilgan! Buyurtma lokal xotiraga zaxiralandi.", 'success')
          clearCart()
          return {
            id: 'offline_' + Date.now(),
            order_number: 9900 + offlineQueuedCount + 1,
            status: 'confirmed',
            total_amount: String(grandTotal),
            created_at: new Date().toISOString(),
          } as any
        }

        return (await api.post('/admin/orders', body)).data
      }
    },
    onSuccess: (data: Order) => {
      qc.invalidateQueries({ queryKey: ['pos-tables'] })
      qc.invalidateQueries({ queryKey: ['pos-orders'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      showToast(`Buyurtma #${data.order_number} oshxonaga yuborildi!`)

      if (autoPrintKitchenReceipt) {
        setReceiptOrder(data)
        setReceiptType('kitchen')
        setReceiptModalOpen(true)
      } else {
        clearCart()
      }
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message, 'error')
    },
  })

  // 2. Checkout & Pay Order
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const itemsPayload = Object.entries(cartItems)
        .filter(([_, d]) => d.qty > 0)
        .map(([itemId, d]) => ({
          menu_item_id: itemId,
          qty: d.qty,
          note: d.note || undefined,
        }))

      if (itemsPayload.length === 0) {
        throw new Error('Savat bo`sh!')
      }

      let orderToPayId = existingOrderId

      // If no order created yet, create it with pay_now = true
      if (!orderToPayId) {
        const body = {
          items: itemsPayload,
          table_id: cartPlace?.type === 'table' ? cartPlace.id : undefined,
          service_type: cartPlace?.type === 'table' ? 'waiter' : 'self_pickup',
          customer_name: customerName.trim() || (cartPlace?.type === 'quick' ? 'Tezkor Savdo' : undefined),
          customer_phone: customerPhone.trim() || undefined,
          note: orderNote.trim() || undefined,
          discount_amount: discountAmount,
          service_fee_percent: serviceFeePercent,
          pay_now: true,
          payment_method: payMethod,
          payment_metadata: {
            cash_received: payMethod === 'cash' ? cashNum : undefined,
            change_returned: payMethod === 'cash' ? changeDue : undefined,
            fiscalize: fiscalReceiptEnabled,
          },
        }

        if (!navigator.onLine) {
          await queueOfflineOrder({
            type: 'create_order',
            payload: body,
            table_label: cartPlace?.name || (cartPlace?.number ? `Stol #${cartPlace.number}` : 'Tezkor Savdo'),
            total_amount: grandTotal,
          })
          showToast("⚠️ Internet uzilgan! To'lov lokal xotiraga qabul qilindi.", 'success')
          return {
            id: 'offline_' + Date.now(),
            order_number: 9900 + offlineQueuedCount + 1,
            status: 'completed',
            is_paid: true,
            payment_method: payMethod,
            total_amount: String(grandTotal),
            created_at: new Date().toISOString(),
          } as any
        }

        const created = (await api.post('/admin/orders', body)).data
        return created
      } else {
        // Pay existing order
        const payBody = {
          payment_method: payMethod,
          discount_amount: discountAmount,
          service_fee_percent: serviceFeePercent,
          cash_received: payMethod === 'cash' ? cashNum : undefined,
          change_returned: payMethod === 'cash' ? changeDue : undefined,
          note: orderNote.trim() || undefined,
          fiscalize: fiscalReceiptEnabled,
        }

        if (!navigator.onLine) {
          await queueOfflineOrder({
            type: 'pay_order',
            payload: { orderId: orderToPayId, body: payBody },
            table_label: cartPlace?.name || (cartPlace?.number ? `Stol #${cartPlace.number}` : 'Tezkor Savdo'),
            total_amount: grandTotal,
          })
          showToast("⚠️ Internet uzilgan! To'lov lokal xotiraga qabul qilindi.", 'success')
          return {
            id: orderToPayId,
            order_number: 9900 + offlineQueuedCount + 1,
            status: 'completed',
            is_paid: true,
            payment_method: payMethod,
            total_amount: String(grandTotal),
            created_at: new Date().toISOString(),
          } as any
        }

        return (await api.post(`/admin/orders/${orderToPayId}/pay`, payBody)).data
      }
    },
    onSuccess: (paidOrder: Order) => {
      qc.invalidateQueries({ queryKey: ['pos-tables'] })
      qc.invalidateQueries({ queryKey: ['pos-orders'] })
      qc.invalidateQueries({ queryKey: ['pos-current-shift'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      setPayModalOpen(false)
      showToast(`To'lov muvaffaqiyatli qabul qilindi! Buyurtma #${paidOrder.order_number}`)

      // Trigger thermal receipt
      if (autoPrintCustomerReceipt) {
        setReceiptOrder(paidOrder)
        setReceiptType('customer')
        setReceiptCashReceived(payMethod === 'cash' ? cashNum : undefined)
        setReceiptChangeReturned(payMethod === 'cash' ? changeDue : undefined)
        setReceiptModalOpen(true)
      }

      clearCart()
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      const msg =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
          ? detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(', ')
          : err?.response?.data?.message || err.message || "To'lovni amalga oshirishda xatolik yuz berdi"
      showToast(msg, 'error')
    },
  })

  // 3. Shift Open Mutation
  const openShiftMutation = useMutation({
    mutationFn: async () => {
      const openCash = parseFloat(openingCashInput) || 0
      return (
        await api.post('/admin/pos/shift/open', {
          opening_cash: openCash,
          note: shiftNoteInput.trim() || undefined,
        })
      ).data
    },
    onSuccess: (shift: CashierShift) => {
      qc.invalidateQueries({ queryKey: ['pos-current-shift'] })
      setOpenShiftModal(false)
      setOpeningCashInput('0')
      setShiftNoteInput('')
      showToast(`Yangi smena ochildi! Kassir: ${shift.cashier_name}`)
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message, 'error')
    },
  })

  // 4. Shift Close Mutation (Z-Report)
  const closeShiftMutation = useMutation({
    mutationFn: async () => {
      const actualCash = parseFloat(closingCashActualInput) || 0
      return (
        await api.post('/admin/pos/shift/close', {
          closing_cash_actual: actualCash,
          note: shiftNoteInput.trim() || undefined,
        })
      ).data
    },
    onSuccess: (closedShift: CashierShift) => {
      qc.invalidateQueries({ queryKey: ['pos-current-shift'] })
      setCloseShiftModal(false)
      setClosingCashActualInput('')
      setShiftNoteInput('')
      showToast(`Smena muvaffaqiyatli yopildi! Z-Hisobot tayyorlandi.`)

      // Open Z-Report Receipt
      setReceiptShift(closedShift)
      setReceiptType('shift_z')
      setReceiptModalOpen(true)
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message, 'error')
    },
  })

  // 5. Update POS Settings Mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: POSSettings) => {
      return (await api.patch('/admin/pos/settings', settings)).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-settings'] })
      setSettingsModalOpen(false)
      showToast('Kassa sozlamalari saqlandi')
    },
  })

  // 6. Quick Clean Table Mutation
  const cleanTableMutation = useMutation({
    mutationFn: async (tableId: string) => {
      return (await api.patch(`/admin/tables/${tableId}`, { status: 'available' })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-tables'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      showToast("Stol tozalandi va bo'sh deb belgilandi!", 'success')
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message || "Xatolik yuz berdi", 'error')
    },
  })

  // 7. Confirm Pending QR Order Mutation
  const confirmOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      return (await api.patch(`/admin/orders/${orderId}`, { status: 'confirmed' })).data
    },
    onSuccess: (data: Order) => {
      qc.invalidateQueries({ queryKey: ['pos-orders'] })
      qc.invalidateQueries({ queryKey: ['pos-tables'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      showToast(`Buyurtma #${data.order_number} tasdiqlandi va oshxonaga uzatildi!`, 'success')
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message, 'error')
    },
  })

  // 8. Cancel Pending QR Order Mutation
  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      return (await api.patch(`/admin/orders/${orderId}`, { status: 'cancelled' })).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pos-orders'] })
      qc.invalidateQueries({ queryKey: ['pos-tables'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      showToast("Buyurtma bekor qilindi va stol bo'shatildi!", 'success')
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err.message, 'error')
    },
  })

  // Action: Print Pre-Cheque for Current Table
  const handlePrintPrecheck = () => {
    if (totalItemCount === 0) {
      showToast('Avval taomlarni tanlang', 'error')
      return
    }

    const mockOrder: any = {
      id: existingOrderId || 'precheck',
      order_number: 999,
      table_number: cartPlace?.number,
      room_name: cartPlace?.name,
      customer_name: customerName,
      created_at: new Date().toISOString(),
      items: Object.entries(cartItems).map(([id, d]) => {
        const m = menuItems.find((it) => it.id === id)
        return {
          menu_item_id: id,
          name_uz: m?.name_uz || 'Taom',
          name_ru: m?.name_ru || 'Блюдо',
          price: m?.price || '0',
          qty: d.qty,
          note: d.note,
        }
      }),
      service_fee_percent: String(serviceFeePercent),
      service_fee_amount: String(calculatedServiceFee),
      discount_amount: String(effectiveDiscount),
      total_amount: String(grandTotal),
    }

    setReceiptOrder(mockOrder)
    setReceiptType('precheck')
    setReceiptModalOpen(true)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] w-full font-outfit select-none overflow-hidden pb-4">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={cn(
            'fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-soft-xl border text-sm font-bold flex items-center gap-2 backdrop-blur-xl animate-in fade-in slide-in-from-top-4 duration-200',
            toastMsg.type === 'success'
              ? 'bg-emerald-500/90 text-white border-emerald-400'
              : 'bg-rose-500/90 text-white border-rose-400'
          )}
        >
          {toastMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Offline Ribbon Banner */}
      <div className="shrink-0 mb-2 rounded-2xl overflow-hidden">
        <OfflineBanner
          isOnline={isOnline}
          queuedCount={offlineQueuedCount}
          isSyncing={isOfflineSyncing}
          onSync={syncOfflineNow}
        />
      </div>

      {/* =====================================================================
          1. TOP POS STATUS BAR
          ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4 rounded-3xl bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl mb-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] flex items-center justify-center font-black">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-[#292524] dark:text-[#FDFCF8]">
                KASSA TERMINALI
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-stone-200/80 dark:border-stone-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Jonli POS
              </span>
            </div>
            <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium flex items-center gap-2">
              <span>Kassir: <strong className="text-stone-900 dark:text-white">{cashierName}</strong></span>
              <span>·</span>
              <span>{restaurant?.name || 'ZAAD'}</span>
            </div>
          </div>
        </div>

        {/* Shift Badge & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {currentShift ? (
            <div className="flex items-center gap-2 bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 px-3 py-1.5 rounded-2xl">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <div className="text-xs">
                <span className="text-stone-700 dark:text-stone-200 font-bold mr-1.5">
                  Smena ochiq
                </span>
                <span className="text-stone-500 dark:text-stone-400 font-mono">
                  {formatMoney(currentShift.current_cash_in_drawer)} so'm
                </span>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs font-semibold text-stone-500 hover:text-rose-600 hover:bg-stone-200/50 dark:hover:bg-stone-800 rounded-xl"
                onClick={() => setCloseShiftModal(true)}
              >
                Z-Hisobot
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 px-3 py-1.5 rounded-2xl">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Smena yopiq
              </span>
              <Button
                size="sm"
                className="h-7 px-3 text-xs font-bold bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] rounded-xl shadow-none"
                onClick={() => setOpenShiftModal(true)}
              >
                <Unlock className="w-3.5 h-3.5 mr-1" />
                Smenani ochish
              </Button>
            </div>
          )}

          {/* Quick Tab Segmented Controls */}
          <div className="flex items-center bg-stone-100 dark:bg-stone-900 p-1 rounded-2xl border border-stone-200/80 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
                activeTab === 'pos'
                  ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                  : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524]'
              )}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Kassa</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
                activeTab === 'history'
                  ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                  : 'text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524]'
              )}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Cheklar tarixi</span>
            </button>
          </div>

          {/* Real-time Offline / Online Status Badge */}
          <OfflineStatusBadge
            isOnline={isOnline}
            queuedCount={offlineQueuedCount}
            isSyncing={isOfflineSyncing}
            onSync={syncOfflineNow}
          />

          <Button
            size="icon"
            variant="outline"
            className="w-9 h-9 rounded-2xl border-stone-200 dark:border-stone-800"
            onClick={toggleFullscreen}
            title="To'liq ekran"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="w-9 h-9 rounded-2xl border-stone-200 dark:border-stone-800"
            onClick={() => setSettingsModalOpen(true)}
            title="Kassa sozlamalari"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* =====================================================================
          2. MAIN SPLIT INTERFACE: LEFT (MENU/TABLES) + RIGHT (CART & TOTALS)
          ===================================================================== */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        {/* LEFT SECTION (TABLES / MENU / CHEKLAR) */}
        <div className="flex-1 flex flex-col min-w-0 bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 rounded-3xl p-3 sm:p-4 shadow-soft-md backdrop-blur-xl overflow-hidden">
          {/* TAB 1: KASSA (TEZKOR SAVDO & STOLLAR MENYU BILAN) */}
          {activeTab === 'pos' && (
            <div className="flex flex-col h-full space-y-3 overflow-hidden">
              {/* Tepada sodda va tushunarli tanlash paneli */}
              <div className="flex items-center justify-between gap-3 p-1.5 bg-stone-100 dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={selectQuickTakeaway}
                    className={cn(
                      'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all',
                      cartPlace?.type === 'quick' && posMode === 'quick'
                        ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] shadow-sm'
                        : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 border border-stone-200 dark:border-stone-700'
                    )}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Tezkor Savdo (Olib ketish)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPosMode('tables')}
                    className={cn(
                      'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all relative',
                      posMode === 'tables' || cartPlace?.type === 'table'
                        ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] shadow-sm'
                        : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 border border-stone-200 dark:border-stone-700'
                    )}
                  >
                    <Grid3X3 className="w-4 h-4" />
                    <span>
                      {posMode === 'tables'
                        ? "Stollar ro'yxati"
                        : cartPlace?.type === 'table'
                        ? `Tanlangan: Stol #${cartPlace.number}`
                        : 'Stol tanlash'}
                    </span>
                    {pendingOrders.length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black animate-pulse">
                        {pendingOrders.length}
                      </span>
                    )}
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-500 pr-2">
                  <span>Hozirgi joy:</span>
                  <span className="font-bold text-stone-800 dark:text-stone-200">
                    {cartPlace?.name || 'Tezkor Savdo'}
                  </span>
                </div>
              </div>

              {/* Alert banner for pending QR orders */}
              {pendingOrders.length > 0 && (
                <div className="p-3 sm:p-4 rounded-2xl bg-amber-500 text-white shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 animate-in fade-in-up shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 animate-spin" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-black flex items-center gap-1.5">
                        <span>⚡ {pendingOrders.length} ta yangi QR buyurtma tasdiqlash kutilmoqda!</span>
                        <span className="font-normal opacity-90 text-[11px]">
                          ({pendingOrders[0].table_number ? `Stol #${pendingOrders[0].table_number}` : 'Joy'} - #{pendingOrders[0].order_number})
                        </span>
                      </div>
                      <p className="text-[11px] opacity-90">
                        Mijoz stolida ekanligiga ishonch hosil qiling va qabul qiling. Oshxona faqat tasdiqdan so'ng tayyorlaydi.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <Button
                      size="sm"
                      onClick={() => confirmOrderMutation.mutate(pendingOrders[0].id)}
                      disabled={confirmOrderMutation.isPending}
                      className="bg-white text-emerald-700 hover:bg-stone-100 font-bold text-xs rounded-xl shadow-soft h-8"
                    >
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Qabul qilish (#{pendingOrders[0].order_number})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancelOrderMutation.mutate(pendingOrders[0].id)}
                      disabled={cancelOrderMutation.isPending}
                      className="bg-amber-600 border-white/40 text-white hover:bg-amber-700 font-bold text-xs rounded-xl h-8"
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Bekor
                    </Button>
                  </div>
                </div>
              )}

              {/* ASOSIY QISM: STOLLAR RO'YXATI YOKI TAOMLAR MENYUSI */}
              {posMode === 'tables' ? (
                /* STOLLAR RO'YXATI */
                <div className="flex flex-col h-full space-y-3 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
                      <button
                        type="button"
                        onClick={() => setSelectedRoom('all')}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0',
                          selectedRoom === 'all'
                            ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                            : 'bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-[#A8A29E]'
                        )}
                      >
                        Barcha Zallar
                      </button>
                      {rooms.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedRoom(r.id)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0',
                            selectedRoom === r.id
                              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                              : 'bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-[#A8A29E]'
                          )}
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="relative w-40 sm:w-48">
                        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                        <Input
                          placeholder="Stol qidirish..."
                          value={tableSearch}
                          onChange={(e) => setTableSearch(e.target.value)}
                          className="h-8 pl-8 text-xs rounded-xl bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800"
                        />
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-xl text-xs font-bold gap-1.5"
                        onClick={() => setPosMode('quick')}
                      >
                        <ChefHat className="w-3.5 h-3.5" />
                        <span>Menyuga qaytish</span>
                      </Button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-1">
                    {filteredTables.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-stone-400 py-12">
                        <AlertCircle className="w-10 h-10 mb-2 opacity-30 text-[#FFB7B2]" />
                        <p className="text-sm font-bold">Stollar topilmadi</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                        {filteredTables.map((t) => {
                          const isDirty = t.status === 'dirty'
                          const isPending = t.active_order_status === 'pending'
                          const isOccupied = (t.status === 'occupied' || Boolean(t.active_order_id)) && !isPending
                          const isSelected = cartPlace?.type === 'table' && cartPlace.id === t.table_id

                          return (
                            <div
                              key={t.table_id}
                              onClick={() => selectPostTable(t)}
                              className={cn(
                                'p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[110px] relative overflow-hidden',
                                isSelected
                                  ? 'ring-2 ring-[#FF857F] bg-[#FFE4E1]/30 dark:bg-stone-800'
                                  : isPending
                                  ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700 ring-2 ring-amber-400 hover:shadow-soft-md'
                                  : isDirty
                                  ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60 hover:shadow-soft-md'
                                  : isOccupied
                                  ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 hover:shadow-soft-md'
                                  : 'bg-emerald-50/50 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/40 hover:shadow-soft-md'
                              )}
                            >
                              <div className="flex items-start justify-between">
                                <div>
                                  <div className="text-lg font-black text-[#292524] dark:text-[#FDFCF8] flex items-center gap-1">
                                    <span>#{t.number}</span>
                                    <span className="text-[10px] font-normal text-stone-500">
                                      ({t.capacity} kishi)
                                    </span>
                                  </div>
                                  {t.room_name && (
                                    <div className="text-[10px] text-stone-500 font-medium truncate max-w-[100px]">
                                      {t.room_name}
                                    </div>
                                  )}
                                </div>

                                <span
                                  className={cn(
                                    'text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full',
                                    isPending
                                      ? 'bg-amber-500 text-white animate-pulse'
                                      : isDirty
                                      ? 'bg-amber-500 text-white'
                                      : isOccupied
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-emerald-500 text-white'
                                  )}
                                >
                                  {isPending ? 'Kutilmoqda' : isDirty ? 'Tozalanmoqda' : isOccupied ? 'Band' : "Bo'sh"}
                                </span>
                              </div>

                              {isPending ? (
                                <div
                                  className="mt-2 pt-2 border-t border-amber-300 dark:border-amber-800 space-y-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex justify-between items-baseline text-[10px]">
                                    <span className="text-amber-800 dark:text-amber-300 font-bold">
                                      ⚡ #{t.active_order_number} ({t.active_order_items_count} taom)
                                    </span>
                                    <span className="font-black text-stone-900 dark:text-stone-100 font-mono">
                                      {formatMoney(t.active_order_total)}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1">
                                    <button
                                      type="button"
                                      onClick={() => t.active_order_id && confirmOrderMutation.mutate(t.active_order_id)}
                                      disabled={confirmOrderMutation.isPending}
                                      className="py-1 px-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 shadow-sm transition"
                                    >
                                      <Check className="w-3 h-3" /> Qabul
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => t.active_order_id && cancelOrderMutation.mutate(t.active_order_id)}
                                      disabled={cancelOrderMutation.isPending}
                                      className="py-1 px-1.5 border border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1 transition"
                                    >
                                      <X className="w-3 h-3" /> Bekor
                                    </button>
                                  </div>
                                </div>
                              ) : t.active_order_id ? (
                                <div className="mt-2 pt-2 border-t border-rose-200/80 dark:border-rose-900/40">
                                  <div className="flex justify-between items-baseline">
                                    <span className="text-[10px] text-stone-500 font-semibold">
                                      {t.active_order_items_count} taom
                                    </span>
                                    <span className="text-xs font-black text-rose-700 dark:text-rose-400 font-mono">
                                      {formatMoney(t.active_order_total)} so'm
                                    </span>
                                  </div>
                                </div>
                              ) : isDirty ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    cleanTableMutation.mutate(t.table_id)
                                  }}
                                  disabled={cleanTableMutation.isPending}
                                  className="mt-2 w-full py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[10px] font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm transition-all"
                                >
                                  <Check className="w-3 h-3" /> Tozalandi (Bo'shatish)
                                </button>
                              ) : (
                                <div className="mt-2 text-[10px] text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                                  <Plus className="w-3 h-3" /> Tanlash va buyurtma
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ASOSIY TAOMLAR MENYUSI */
                <div className="flex flex-col h-full space-y-3 overflow-hidden">
                  <div className="space-y-2 shrink-0">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                      <Input
                        ref={searchInputRef}
                        placeholder="Taom nomi yoki narxi bo'yicha qidirish (Tugma: /)..."
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                        className="h-9 pl-9 text-xs rounded-xl bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800"
                      />
                      {menuSearch && (
                        <button
                          type="button"
                          onClick={() => setMenuSearch('')}
                          className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0',
                          selectedCategory === 'all'
                            ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                            : 'bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-[#A8A29E]'
                        )}
                      >
                        Barcha Taomlar ({menuItems.length})
                      </button>
                      {menuCategories.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCategory(c.id)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0',
                            selectedCategory === c.id
                              ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm dark:bg-[#292524] dark:text-[#FFB7B2]'
                              : 'bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-[#A8A29E]'
                          )}
                        >
                          {c.name_uz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-1">
                    {filteredMenuItems.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-stone-400 py-12">
                        <ChefHat className="w-12 h-12 mb-2 opacity-30 text-[#FFB7B2]" />
                        <p className="text-sm font-bold">Taomlar topilmadi</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                        {filteredMenuItems.map((it) => {
                          const countInCart = cartItems[it.id]?.qty || 0
                          return (
                            <div
                              key={it.id}
                              onClick={() => addToCart(it.id)}
                              className={cn(
                                'p-2.5 rounded-2xl border transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[110px] relative overflow-hidden bg-white dark:bg-[#292524] hover:shadow-soft-md active:scale-95 border-stone-200/90 dark:border-stone-800'
                              )}
                            >
                              {countInCart > 0 && (
                                <span className="absolute top-2 right-2 bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] text-[11px] font-black w-6 h-6 rounded-full flex items-center justify-center shadow-sm">
                                  {countInCart}
                                </span>
                              )}

                              <div>
                                <div className="font-bold text-xs text-[#292524] dark:text-[#FDFCF8] line-clamp-2 pr-6">
                                  {it.name_uz}
                                </div>
                                {it.prep_minutes && (
                                  <div className="text-[10px] text-stone-400 dark:text-stone-500 font-medium flex items-center gap-1 mt-0.5">
                                    <Clock className="w-3 h-3 text-stone-400" /> {it.prep_minutes} daq
                                  </div>
                                )}
                              </div>

                              <div className="mt-2 pt-1 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                                <span className="text-xs font-black text-[#292524] dark:text-[#FFB7B2] font-mono">
                                  {formatMoney(it.price)} so'm
                                </span>
                                <span className="w-6 h-6 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center text-xs font-bold">
                                  +
                                </span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CHEKLAR TARIXI (HISTORY) */}
          {activeTab === 'history' && (
            <div className="flex flex-col h-full space-y-3 overflow-hidden">
              <div className="flex items-center justify-between shrink-0">
                <h3 className="font-black text-sm text-stone-900 dark:text-white">
                  Oxirgi Buyurtmalar va Cheklar
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl text-xs"
                  onClick={() => refetchAllOrders()}
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1" /> Yangilash
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {allOrders.slice(0, 50).map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-xs text-stone-900 dark:text-white font-mono">
                          #{o.order_number}
                        </span>
                        <Badge
                          variant={o.status as any}
                          className="text-[10px] py-0"
                        >
                          {o.status}
                        </Badge>
                        {o.is_paid && (
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            To'langan
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500 mt-1">
                        {o.table_number ? `Stol #${o.table_number}` : 'Olib ketish'} ·{' '}
                        {formatDateTime(o.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-black font-mono text-stone-900 dark:text-[#FFB7B2]">
                        {formatMoney(o.total_amount)} so'm
                      </span>

                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl text-xs font-bold gap-1"
                        onClick={() => {
                          setReceiptOrder(o)
                          setReceiptType('customer')
                          setReceiptModalOpen(true)
                        }}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Chek</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* =====================================================================
            3. RIGHT SECTION: ACTIVE CART / HISOB-KITOB PANELI
            ===================================================================== */}
        <div className="w-full lg:w-96 flex flex-col bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 rounded-3xl p-3 sm:p-4 shadow-soft-md backdrop-blur-xl shrink-0">
          {/* Cart Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-stone-200/80 dark:border-stone-800 shrink-0">
            <div>
              <div className="font-black text-sm text-[#292524] dark:text-[#FDFCF8] flex items-center gap-1.5">
                <span>{cartPlace?.name || 'Tezkor Savdo'}</span>
              </div>
              <div className="text-[11px] text-stone-500 font-medium">
                {cartPlace?.type === 'table' ? 'Joyida (Dine-in)' : 'Olib ketish (Takeaway)'}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold"
                onClick={clearCart}
                title="Savatni tozalash"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Tozalash
              </Button>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto py-2 space-y-2 pr-0.5">
            {totalItemCount === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-stone-400 py-10">
                <Receipt className="w-10 h-10 mb-2 opacity-30 text-[#FFB7B2]" />
                <p className="text-xs font-bold">Hozircha taom tanlanmagan</p>
                <p className="text-[11px] text-stone-500 mt-1 text-center max-w-[200px]">
                  Menyudan taom ustiga bosing yoki stolni tanlang
                </p>
              </div>
            ) : (
              Object.entries(cartItems).map(([id, data]) => {
                const it = menuItems.find((m) => m.id === id)
                if (!it || data.qty <= 0) return null
                const itemTotal = Number(it.price) * data.qty

                return (
                  <div
                    key={id}
                    className="p-2 rounded-2xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 flex flex-col gap-1 text-xs"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-bold text-stone-900 dark:text-white flex-1 pr-1 truncate">
                        {it.name_uz}
                      </span>
                      <span className="font-black text-stone-900 dark:text-stone-100 font-mono">
                        {formatMoney(itemTotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setItemNoteModal({
                            itemId: id,
                            name: it.name_uz,
                            currentNote: data.note || '',
                          })
                        }
                        className="text-[10px] text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 italic truncate max-w-[120px]"
                      >
                        {data.note ? data.note : '+ Izoh yozish'}
                      </button>

                      {/* Stepper */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => removeFromCart(id)}
                          className="w-6 h-6 rounded-lg bg-stone-200 dark:bg-stone-800 flex items-center justify-center font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-300"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-bold font-mono text-xs">
                          {data.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(id)}
                          className="w-6 h-6 rounded-lg bg-[#FFE4E1] dark:bg-stone-800 text-[#292524] dark:text-[#FFB7B2] flex items-center justify-center font-bold hover:bg-[#ffb7b2]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCartItem(id)}
                          className="w-6 h-6 ml-1 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Cart Financial Summary */}
          <div className="border-t border-stone-200/90 dark:border-stone-800 pt-2.5 space-y-2 shrink-0">
            {/* Service fee chips */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 font-semibold">Xizmat haqi:</span>
              <div className="flex items-center gap-1">
                {[0, 5, 10, 15, 20].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setServiceFeePercent(pct)}
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded-lg font-bold transition-all',
                      serviceFeePercent === pct
                        ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                    )}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-stone-600 dark:text-stone-400">
              <span>Oraliq jami:</span>
              <span className="font-bold font-mono">{formatMoney(cartSubtotal)} so'm</span>
            </div>

            {calculatedServiceFee > 0 && (
              <div className="flex justify-between items-center text-xs text-stone-600 dark:text-stone-400">
                <span>Xizmat ({serviceFeePercent}%):</span>
                <span className="font-bold font-mono">+{formatMoney(calculatedServiceFee)} so'm</span>
              </div>
            )}

            {discountAmount > 0 && (
              <div className="flex justify-between items-center text-xs text-emerald-600 font-bold">
                <span>Chegirma:</span>
                <span className="font-mono">-{formatMoney(discountAmount)} so'm</span>
              </div>
            )}

            {/* Grand Total */}
            <div className="flex justify-between items-baseline pt-1 border-t border-stone-200 dark:border-stone-800">
              <span className="text-xs font-black uppercase text-[#292524] dark:text-[#FDFCF8]">
                JAMI TO'LOV:
              </span>
              <span className="text-xl font-black font-mono text-[#292524] dark:text-[#FFB7B2]">
                {formatMoney(grandTotal)} so'm
              </span>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-2xl text-xs font-bold border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 gap-1.5"
                onClick={handlePrintPrecheck}
                disabled={totalItemCount === 0}
              >
                <Printer className="w-4 h-4 text-stone-500" />
                <span>Pre-Chek</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-2xl text-xs font-bold border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 gap-1.5"
                onClick={() => sendToKitchenMutation.mutate()}
                disabled={totalItemCount === 0 || sendToKitchenMutation.isPending}
              >
                <ChefHat className="w-4 h-4 text-stone-500" />
                <span>Oshxonaga</span>
              </Button>
            </div>

            {/* Primary Checkout Button */}
            <Button
              type="button"
              className="w-full h-12 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-black text-sm rounded-2xl shadow-soft flex items-center justify-center gap-2"
              disabled={totalItemCount === 0}
              onClick={() => {
                setCashTendered(String(grandTotal))
                setPayModalOpen(true)
              }}
            >
              <CreditCard className="w-4 h-4" />
              <span>TO'LOV QILISH ({formatMoney(grandTotal)} so'm)</span>
            </Button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          4. MODAL: TO'LOV QABUL QILISH (CHECKOUT PAYMENT)
          ===================================================================== */}
      <Dialog open={payModalOpen} onOpenChange={setPayModalOpen}>
        <DialogContent className="sm:max-w-lg font-outfit p-6 bg-white dark:bg-[#24211E] border-stone-200 dark:border-stone-800 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-stone-900 dark:text-white flex items-center justify-between">
              <span>To'lovni Qabul Qilish</span>
              <span className="text-xl font-mono text-[#FF857F]">
                {formatMoney(grandTotal)} so'm
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Payment Method Selector */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cash', label: 'Naqd pul', icon: Banknote },
                { id: 'card', label: 'Plastik karta', icon: CreditCard },
                { id: 'click', label: 'Click', icon: Smartphone },
                { id: 'payme', label: 'Payme', icon: Smartphone },
                { id: 'uzum', label: 'Uzum Bank', icon: Smartphone },
                { id: 'other', label: 'Aralash / Boshqa', icon: Layers },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPayMethod(id as any)}
                  className={cn(
                    'p-3 rounded-2xl border text-left flex flex-col justify-between transition-all min-h-[70px]',
                    payMethod === id
                      ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2] font-bold shadow-soft dark:bg-[#292524] dark:text-[#FFB7B2]'
                      : 'bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                  )}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-bold">{label}</span>
                </button>
              ))}
            </div>

            {/* Cash Tender Keypad & Calculator */}
            {payMethod === 'cash' && (
              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="flex justify-between items-center text-xs font-bold text-stone-700 dark:text-stone-300">
                  <span>Mijoz bergan summa:</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCashTendered(String(grandTotal))}
                      className="text-[10px] px-2 py-0.5 rounded-lg bg-stone-200 dark:bg-stone-800 font-bold"
                    >
                      Aniq summa
                    </button>
                    {[10000, 50000, 100000, 200000].map((add) => (
                      <button
                        key={add}
                        type="button"
                        onClick={() => setCashTendered(String((parseFloat(cashTendered) || 0) + add))}
                        className="text-[10px] px-2 py-0.5 rounded-lg bg-stone-200 dark:bg-stone-800 font-bold"
                      >
                        +{add / 1000}k
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  type="number"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder="Summani kiriting..."
                  className="text-lg font-mono font-black h-11 bg-white dark:bg-[#1C1917] rounded-xl"
                  autoFocus
                />

                {/* Change Calculator Result */}
                <div className="flex justify-between items-center pt-1 text-sm font-black">
                  <span>Qaytim (Change):</span>
                  <span
                    className={cn(
                      'text-lg font-mono',
                      changeShort > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                    )}
                  >
                    {changeShort > 0
                      ? `Yetmayapti: ${formatMoney(changeShort)} so'm`
                      : `${formatMoney(changeDue)} so'm`}
                  </span>
                </div>
              </div>
            )}

            {/* Print Options */}
            <div className="flex items-center justify-between text-xs font-bold pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPrintCustomerReceipt}
                  onChange={(e) => setAutoPrintCustomerReceipt(e.target.checked)}
                  className="rounded text-[#FF857F] w-4 h-4"
                />
                <span>Mijoz chekini chiqarish</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPrintKitchenReceipt}
                  onChange={(e) => setAutoPrintKitchenReceipt(e.target.checked)}
                  className="rounded text-[#FF857F] w-4 h-4"
                />
                <span>Oshxona chekini chiqarish</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-emerald-800 dark:text-emerald-400 font-bold">
                <input
                  type="checkbox"
                  checked={fiscalReceiptEnabled}
                  onChange={(e) => setFiscalReceiptEnabled(e.target.checked)}
                  className="rounded text-emerald-600 w-4 h-4"
                />
                <span>🧾 Soliq (DSQ / OFD) fiskal chek</span>
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl text-xs font-bold"
              onClick={() => setPayModalOpen(false)}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-soft h-10 px-5 flex items-center gap-2"
              disabled={checkoutMutation.isPending || (payMethod === 'cash' && changeShort > 0)}
              onClick={() => checkoutMutation.mutate()}
            >
              <Check className="w-4 h-4" />
              <span>To'lovni Tasdiqlash & Chek Chiqarish</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =====================================================================
          5. MODAL: SMENANI OCHISH (OPEN SHIFT)
          ===================================================================== */}
      <Dialog open={openShiftModal} onOpenChange={setOpenShiftModal}>
        <DialogContent className="sm:max-w-md font-outfit p-6 bg-white dark:bg-[#24211E] border-stone-200 dark:border-stone-800 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-stone-900 dark:text-white flex items-center gap-2">
              <Unlock className="w-5 h-5 text-emerald-600" />
              <span>Yangi Smenani Ochish</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="text-xs text-stone-500">
              Kassir: <strong className="text-stone-900 dark:text-white">{cashierName}</strong>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                Kassadagi Boshlang'ich Naqd Pul (Mayda pul / Float):
              </label>
              <Input
                type="number"
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                placeholder="Masalan: 100 000"
                className="font-mono text-base font-bold rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                Izoh (ixtiyoriy):
              </label>
              <Input
                value={shiftNoteInput}
                onChange={(e) => setShiftNoteInput(e.target.value)}
                placeholder="Ertalabki navbatchilik..."
                className="text-xs rounded-xl"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl text-xs font-bold"
              onClick={() => setOpenShiftModal(false)}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-soft"
              disabled={openShiftMutation.isPending}
              onClick={() => openShiftMutation.mutate()}
            >
              Smenani Boshlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =====================================================================
          6. MODAL: SMENANI YOPISH (CLOSE SHIFT / Z-REPORT)
          ===================================================================== */}
      <Dialog open={closeShiftModal} onOpenChange={setCloseShiftModal}>
        <DialogContent className="sm:max-w-md font-outfit p-6 bg-white dark:bg-[#24211E] border-stone-200 dark:border-stone-800 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-stone-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-rose-600" />
              <span>Smenani Yopish & Z-Hisobot</span>
            </DialogTitle>
          </DialogHeader>

          {currentShift && (
            <div className="space-y-3 py-2 text-xs">
              <div className="p-3 bg-stone-50 dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-stone-500">Boshlang'ich kassa:</span>
                  <span className="font-bold font-mono">{formatMoney(currentShift.opening_cash)} so'm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Naqd savdo:</span>
                  <span className="font-bold font-mono text-emerald-600">+{formatMoney(currentShift.total_cash_sales)} so'm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Karta / Terminal:</span>
                  <span className="font-bold font-mono">+{formatMoney(currentShift.total_card_sales)} so'm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Onlayn to'lovlar:</span>
                  <span className="font-bold font-mono">+{formatMoney(currentShift.total_other_sales)} so'm</span>
                </div>
                <div className="flex justify-between border-t border-stone-200 dark:border-stone-800 pt-1.5 font-black text-sm">
                  <span>Kassada kutilayotgan naqd:</span>
                  <span className="font-mono">{formatMoney(currentShift.current_cash_in_drawer)} so'm</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-900 dark:text-white">
                  Kassada haqiqatda sanalgan naqd pul:
                </label>
                <Input
                  type="number"
                  value={closingCashActualInput}
                  onChange={(e) => setClosingCashActualInput(e.target.value)}
                  placeholder="Kassadagi pullarni sanab kiriting..."
                  className="font-mono text-base font-bold rounded-xl"
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  Yopilish izohi:
                </label>
                <Input
                  value={shiftNoteInput}
                  onChange={(e) => setShiftNoteInput(e.target.value)}
                  placeholder="Smena tugashi hisoboti..."
                  className="text-xs rounded-xl"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl text-xs font-bold"
              onClick={() => setCloseShiftModal(false)}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-soft"
              disabled={closeShiftMutation.isPending || !closingCashActualInput}
              onClick={() => closeShiftMutation.mutate()}
            >
              Smenani Yopish & Z-Report Chiqarish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =====================================================================
          7. MODAL: KASSA SOZLAMALARI (SETTINGS)
          ===================================================================== */}
      <Dialog open={settingsModalOpen} onOpenChange={setSettingsModalOpen}>
        <DialogContent className="sm:max-w-md font-outfit p-6 bg-white dark:bg-[#24211E] border-stone-200 dark:border-stone-800 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-stone-900 dark:text-white flex items-center gap-2">
              <Settings className="w-5 h-5" />
              <span>Kassa va Chek Sozlamalari</span>
            </DialogTitle>
          </DialogHeader>

          {posSettings && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.target as HTMLFormElement
                const newSettings: POSSettings = {
                  service_fee_percent: parseFloat((form.elements.namedItem('service_fee') as HTMLInputElement).value) || 0,
                  tax_percent: parseFloat((form.elements.namedItem('tax') as HTMLInputElement).value) || 0,
                  receipt_header: (form.elements.namedItem('header') as HTMLInputElement).value,
                  receipt_footer: (form.elements.namedItem('footer') as HTMLInputElement).value,
                  receipt_printer_width: parseInt((form.elements.namedItem('printer_width') as HTMLSelectElement).value, 10) || 80,
                  auto_print_receipt: (form.elements.namedItem('auto_receipt') as HTMLInputElement).checked,
                  auto_print_kitchen: (form.elements.namedItem('auto_kitchen') as HTMLInputElement).checked,
                }
                updateSettingsMutation.mutate(newSettings)
              }}
              className="space-y-3 py-2 text-xs"
            >
              <div className="space-y-1">
                <label className="font-bold">Standart Xizmat haqi (%):</label>
                <Input
                  name="service_fee"
                  type="number"
                  defaultValue={posSettings.service_fee_percent}
                  className="rounded-xl h-8 text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold">Termal Printer Kengligi:</label>
                <select
                  name="printer_width"
                  defaultValue={posSettings.receipt_printer_width}
                  className="w-full h-8 px-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 font-bold"
                >
                  <option value={80}>80 mm (Standart POS printer)</option>
                  <option value={58}>58 mm (Kichik kassa printer)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold">Chek Sarlavhasi (Header):</label>
                <Input
                  name="header"
                  defaultValue={posSettings.receipt_header || 'Xush kelibsiz!'}
                  className="rounded-xl h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold">Chek Quyi Matni (Footer):</label>
                <Input
                  name="footer"
                  defaultValue={posSettings.receipt_footer || 'Xaridingiz uchun rahmat!'}
                  className="rounded-xl h-8 text-xs"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    name="auto_receipt"
                    type="checkbox"
                    defaultChecked={posSettings.auto_print_receipt}
                    className="rounded text-[#FF857F] w-4 h-4"
                  />
                  <span>Har to'lovdan so'ng mijoz chekini avtomatik chiqarish</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    name="auto_kitchen"
                    type="checkbox"
                    defaultChecked={posSettings.auto_print_kitchen}
                    className="rounded text-[#FF857F] w-4 h-4"
                  />
                  <span>Oshxonaga yuborilganda oshxona chekini avtomatik chiqarish</span>
                </label>
              </div>

              <DialogFooter className="pt-3">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl text-xs font-bold"
                  onClick={() => setSettingsModalOpen(false)}
                >
                  Bekor qilish
                </Button>
                <Button
                  type="submit"
                  className="bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] font-bold text-xs rounded-xl shadow-soft"
                  disabled={updateSettingsMutation.isPending}
                >
                  Saqlash
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* =====================================================================
          8. MODAL: ITEM NOTE / IZOH YOZISH
          ===================================================================== */}
      {itemNoteModal && (
        <Dialog open={!!itemNoteModal} onOpenChange={() => setItemNoteModal(null)}>
          <DialogContent className="sm:max-w-sm font-outfit p-5 bg-white dark:bg-[#24211E] border-stone-200 dark:border-stone-800 rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold text-stone-900 dark:text-white">
                "{itemNoteModal.name}" uchun izoh
              </DialogTitle>
            </DialogHeader>

            <div className="py-2">
              <Input
                defaultValue={itemNoteModal.currentNote}
                placeholder="Masalan: Achchiq bo'lmasin, piyozsiz..."
                className="text-xs rounded-xl"
                id="item-note-input"
                autoFocus
              />
            </div>

            <DialogFooter>
              <Button
                size="sm"
                className="rounded-xl text-xs font-bold"
                onClick={() => {
                  const input = document.getElementById('item-note-input') as HTMLInputElement
                  const noteVal = input?.value?.trim() || ''
                  setCartItems((prev) => {
                    const item = prev[itemNoteModal.itemId]
                    if (!item) return prev
                    return {
                      ...prev,
                      [itemNoteModal.itemId]: { ...item, note: noteVal },
                    }
                  })
                  setItemNoteModal(null)
                }}
              >
                Saqlash
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* =====================================================================
          9. PRINTABLE RECEIPT MODAL (80mm / 58mm Thermal Print Engine)
          ===================================================================== */}
      <PosReceiptModal
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
        type={receiptType}
        order={receiptOrder}
        shift={receiptShift}
        restaurant={restaurant}
        cashierName={cashierName}
        printerWidth={posSettings?.receipt_printer_width || 80}
        cashReceived={receiptCashReceived}
        changeReturned={receiptChangeReturned}
      />
    </div>
  )
}
