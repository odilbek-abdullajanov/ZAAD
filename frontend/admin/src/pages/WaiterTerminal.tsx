import { useState, useMemo } from 'react'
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
  DollarSign
} from 'lucide-react'
import { api, type Table, type Room, type Order, type MenuItem, type MenuCategory } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export function WaiterTerminal() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<'tables' | 'ready'>('tables')
  const [selectedPlace, setSelectedPlace] = useState<{ type: 'table' | 'room'; id: string; name: string } | null>(null)
  const [orderModalOpen, setOrderModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({})
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [orderNote, setOrderNote] = useState('')

  // 1. Fetch tables & rooms
  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: async () => (await api.get<Table[]>('/admin/tables')).data,
    refetchInterval: 5000,
  })

  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['rooms'],
    queryFn: async () => (await api.get<Room[]>('/admin/rooms')).data,
    refetchInterval: 5000,
  })

  // 2. Fetch active orders
  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['orders-waiter'],
    queryFn: async () => (await api.get<Order[]>('/admin/orders')).data,
    refetchInterval: 5000,
  })

  // 3. Fetch menu items for ordering
  const { data: menuCategories = [] } = useQuery<MenuCategory[]>({
    queryKey: ['menu-categories'],
    queryFn: async () => (await api.get<MenuCategory[]>('/admin/menu/categories')).data,
  })

  const { data: menuItems = [] } = useQuery<MenuItem[]>({
    queryKey: ['menu-items'],
    queryFn: async () => (await api.get<MenuItem[]>('/admin/menu/items')).data,
  })

  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Ready orders ready to be served by waiter
  const readyOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'ready')
  }, [orders])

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
    },
  })

  const openOrderForPlace = (type: 'table' | 'room', id: string, name: string) => {
    setSelectedPlace({ type, id, name })
    setSelectedItems({})
    setOrderModalOpen(true)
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
    <div className="space-y-6 max-w-4xl mx-auto font-outfit pb-24">
      {/* Top Header Card Banner */}
      <div className="flex items-center justify-between p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Tezkor Xizmat Ko'rsatish</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Ofitsiant Terminali
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Jonli stollar, xonalar va tayyor taomlar feedi
          </p>
        </div>

        <div className="flex items-center gap-2">
          {readyOrders.length > 0 && (
            <span className="bg-[#FFE4E1] dark:bg-[#292524] text-[#292524] dark:text-[#FFB7B2] border border-[#FFB7B2]/40 font-bold px-3.5 py-1.5 rounded-full shadow-soft-sm animate-pulse text-xs">
              🛎️ {readyOrders.length} ta tayyor!
            </span>
          )}
        </div>
      </div>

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
      <div className="grid grid-cols-2 gap-2 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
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
                const isOccupied = t.status === 'occupied'
                const isReserved = t.status === 'reserved'

                return (
                  <div
                    key={t.id}
                    className={cn(
                      'p-4 rounded-[1.75rem] border transition-all flex flex-col justify-between space-y-3 shadow-soft-sm hover:shadow-soft-md',
                      isOccupied
                        ? 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/40'
                        : isReserved
                        ? 'bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40'
                        : 'bg-white dark:bg-[#1C1917] border-stone-200/90 dark:border-stone-800'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-[#292524] dark:text-[#FDFCF8]">
                        #{t.number}
                      </span>
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border',
                          isOccupied
                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300'
                            : isReserved
                            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
                            : 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:bg-stone-800 dark:text-[#FDFCF8]'
                        )}
                      >
                        {isOccupied ? 'Band' : isReserved ? 'Bron' : 'Bo\'sh'}
                      </span>
                    </div>

                    <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>{t.capacity} kishilik</span>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => openOrderForPlace('table', t.id, `Stol #${t.number}`)}
                      className={cn(
                        'w-full text-xs font-bold rounded-2xl shadow-soft transition-all',
                        isOccupied
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524]'
                      )}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      {isOccupied ? "Qo'shish" : 'Buyurtma'}
                    </Button>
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
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-[1.75rem] bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex items-center justify-between shadow-soft-sm"
                  >
                    <div>
                      <div className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">{r.name}</div>
                      <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium mt-0.5">
                        {r.capacity} kishilik • {r.status === 'available' ? 'Bo\'sh' : 'Band'}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => openOrderForPlace('room', r.id, `VIP Xona: ${r.name}`)}
                      className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Buyurtma
                    </Button>
                  </div>
                ))}
              </div>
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
                  <Badge className="bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 font-semibold text-xs px-3 py-1 rounded-full">
                    Tayyor 🛎️
                  </Badge>
                </div>

                <div className="space-y-2 text-xs">
                  {o.items.map((it, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center py-2.5 px-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 font-medium"
                    >
                      <span className="text-[#292524] dark:text-[#FDFCF8] font-bold text-sm">
                        {it.name_uz || it.name_ru}
                      </span>
                      <span className="font-bold px-2.5 py-1 rounded-xl bg-[#FFE4E1] text-[#292524] text-xs">
                        x{it.qty}
                      </span>
                    </div>
                  ))}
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
            <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all',
                  selectedCategory === 'all'
                    ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                    : 'bg-white dark:bg-stone-900 text-[#78716C] dark:text-stone-400 border border-stone-200 dark:border-stone-800'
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
                    'px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all',
                    selectedCategory === c.id
                      ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                      : 'bg-white dark:bg-stone-900 text-[#78716C] dark:text-stone-400 border border-stone-200 dark:border-stone-800'
                  )}
                >
                  {c.name_uz}
                </button>
              ))}
            </div>
          )}

          {/* Menu items list */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-60 divide-y divide-stone-100 dark:divide-stone-800">
            {filteredItems.map((item) => {
              const qty = selectedItems[item.id] || 0
              return (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="pr-2">
                    <div className="font-bold text-[#292524] dark:text-white text-sm">{item.name_uz}</div>
                    <div className="text-[#78716C] dark:text-[#A8A29E] font-mono font-semibold mt-0.5">
                      {Number(item.price).toLocaleString()} UZS
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {qty > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedItems({ ...selectedItems, [item.id]: qty - 1 })}
                        className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 flex items-center justify-center font-bold text-base transition-colors"
                      >
                        -
                      </button>
                    )}
                    {qty > 0 && (
                      <span className="font-bold text-sm w-5 text-center text-[#292524] dark:text-white">
                        {qty}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItems({ ...selectedItems, [item.id]: qty + 1 })}
                      className="w-8 h-8 rounded-xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold flex items-center justify-center text-base shadow-soft transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary & Submit */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-4 space-y-3">
            <div className="flex justify-between items-center text-sm font-bold">
              <span className="text-[#78716C] dark:text-[#A8A29E]">Jami ({itemCount} ta taom):</span>
              <span className="text-[#292524] dark:text-[#FFB7B2] font-mono text-lg font-bold">
                {totalOrderPrice.toLocaleString()} UZS
              </span>
            </div>

            <Button
              onClick={() => createOrderMutation.mutate()}
              disabled={itemCount === 0 || createOrderMutation.isPending}
              className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs uppercase tracking-wider py-4 rounded-2xl shadow-soft"
            >
              {createOrderMutation.isPending ? 'Yuborilmoqda...' : 'Oshxonaga Yuborish 🍳⚡'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
