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
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white p-3 sm:p-6 pb-28 max-w-4xl mx-auto space-y-5 font-inter">
      {/* Top Header Card */}
      <div className="flex items-center justify-between p-4 sm:p-5 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-black flex items-center justify-center shadow-lg shadow-emerald-500/20 font-bold shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black font-manrope text-slate-900 dark:text-white">
              Ofitsiant Terminali
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              ZAAD Tezkor Xizmat Ko'rsatish
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {readyOrders.length > 0 && (
            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3 py-1.5 rounded-full shadow-md shadow-emerald-600/20 animate-pulse text-xs">
              🛎️ {readyOrders.length} ta tayyor!
            </Badge>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-between animate-in fade-in-up">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-white" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-lg transition"
          >
            ✕
          </button>
        </div>
      )}

      {/* Segmented Control Tabs */}
      <div className="grid grid-cols-2 gap-2 bg-slate-200/80 dark:bg-zinc-900/80 p-1.5 rounded-2xl border border-slate-300/60 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setActiveTab('tables')}
          className={cn(
            'py-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2',
            activeTab === 'tables'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900'
          )}
        >
          <Utensils className="w-4 h-4" />
          <span>Stollar & Xonalar ({tables.length + rooms.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ready')}
          className={cn(
            'py-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 relative',
            activeTab === 'ready'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900'
          )}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Tayyor Taomlar ({readyOrders.length})</span>
          {readyOrders.length > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping absolute top-2.5 right-4" />
          )}
        </button>
      </div>

      {/* ========================================================
          TAB 1: STOLLAR VA XONALAR JADVALI
          ======================================================== */}
      {activeTab === 'tables' && (
        <div className="space-y-6">
          {/* Stollar Section */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Zal Stollari
                </h2>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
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
                      'p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 shadow-sm hover:shadow-md',
                      isOccupied
                        ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/60'
                        : isReserved
                        ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/60'
                        : 'bg-emerald-50/40 border-emerald-200/80 dark:bg-emerald-950/20 dark:border-emerald-900/60'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-black font-manrope text-slate-900 dark:text-white">
                        #{t.number}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border',
                          isOccupied
                            ? 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/60 dark:text-rose-300'
                            : isReserved
                            ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/60 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-300'
                        )}
                      >
                        {isOccupied ? 'Band' : isReserved ? 'Bron' : 'Bo\'sh'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-zinc-400 font-semibold flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>{t.capacity} kishilik</span>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => openOrderForPlace('table', t.id, `Stol #${t.number}`)}
                      className={cn(
                        'w-full text-xs font-black rounded-xl shadow-sm transition-all',
                        isOccupied
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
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
            <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <DoorOpen className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    VIP Xonalar
                  </h2>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                  {rooms.length} ta xona
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {rooms.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 flex items-center justify-between shadow-sm"
                  >
                    <div>
                      <div className="font-extrabold text-base text-slate-900 dark:text-white">{r.name}</div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400 font-semibold mt-0.5">
                        {r.capacity} kishilik • {r.status === 'available' ? '🟢 Bo\'sh' : '🔴 Band'}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => openOrderForPlace('room', r.id, `VIP Xona: ${r.name}`)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-sm"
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
            <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-sm space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-2xl">
                ✓
              </div>
              <h3 className="font-extrabold text-base text-slate-800 dark:text-zinc-200">
                Yetkazilishi kerak bo'lgan taomlar yo'q
              </h3>
              <p className="text-slate-500 dark:text-zinc-400 text-xs">
                Oshxona yangi taomni tayyor qilsa, ushbu sahifada darhol paydo bo'ladi.
              </p>
            </div>
          ) : (
            readyOrders.map((o) => (
              <div
                key={o.id}
                className="p-5 rounded-3xl bg-white dark:bg-zinc-900 border-2 border-emerald-400/80 dark:border-emerald-700/80 shadow-md space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <div>
                    <span className="text-2xl font-black font-manrope text-slate-900 dark:text-white">
                      #{o.order_number}
                    </span>
                    <span className="ml-3 text-sm font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                      {o.table_number ? `Stol #${o.table_number}` : o.room_name ? `VIP: ${o.room_name}` : 'Online'}
                    </span>
                  </div>
                  <Badge className="bg-emerald-600 text-white font-black text-xs px-3 py-1 rounded-full">
                    Tayyor 🛎️
                  </Badge>
                </div>

                <div className="space-y-2 text-xs">
                  {o.items.map((it, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center py-2 px-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 font-semibold"
                    >
                      <span className="text-slate-800 dark:text-zinc-200 font-bold text-sm">
                        {it.name_uz || it.name_ru}
                      </span>
                      <span className="font-black px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs">
                        x{it.qty}
                      </span>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={() => completeOrder.mutate(o.id)}
                  disabled={completeOrder.isPending}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-black text-xs uppercase tracking-wider py-4 rounded-2xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
                >
                  {completeOrder.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Yetkazilmoqda...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2 stroke-[3]" />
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
        <DialogContent className="max-w-md bg-white dark:bg-zinc-950 text-slate-900 dark:text-white p-6 max-h-[90vh] flex flex-col rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black font-manrope flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-600" />
              <span>{selectedPlace?.name} uchun Buyurtma</span>
            </DialogTitle>
          </DialogHeader>

          {/* Search bar */}
          <div className="relative my-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Taom qidirish..."
              className="bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 pl-10 text-sm rounded-xl"
            />
          </div>

          {/* Category Chips */}
          {menuCategories.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all',
                  selectedCategory === 'all'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400'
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
                    'px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all',
                    selectedCategory === c.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400'
                  )}
                >
                  {c.name_uz}
                </button>
              ))}
            </div>
          )}

          {/* Menu items list */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-60 divide-y divide-slate-100 dark:divide-zinc-800">
            {filteredItems.map((item) => {
              const qty = selectedItems[item.id] || 0
              return (
                <div key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="pr-2">
                    <div className="font-bold text-slate-900 dark:text-white text-sm">{item.name_uz}</div>
                    <div className="text-emerald-600 dark:text-emerald-400 font-mono font-bold mt-0.5">
                      {Number(item.price).toLocaleString()} UZS
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {qty > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedItems({ ...selectedItems, [item.id]: qty - 1 })}
                        className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 flex items-center justify-center font-bold text-base transition-colors"
                      >
                        -
                      </button>
                    )}
                    {qty > 0 && (
                      <span className="font-black text-sm w-5 text-center text-slate-900 dark:text-white">
                        {qty}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItems({ ...selectedItems, [item.id]: qty + 1 })}
                      className="w-8 h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center text-base shadow-sm transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary & Submit */}
          <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 space-y-3">
            <div className="flex justify-between items-center text-sm font-bold">
              <span className="text-slate-600 dark:text-zinc-400">Jami ({itemCount} ta taom):</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-mono text-lg font-black">
                {totalOrderPrice.toLocaleString()} UZS
              </span>
            </div>

            <Button
              onClick={() => createOrderMutation.mutate()}
              disabled={itemCount === 0 || createOrderMutation.isPending}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider py-4 rounded-2xl shadow-lg shadow-emerald-600/20"
            >
              {createOrderMutation.isPending ? 'Yuborilmoqda...' : 'Oshxonaga Yuborish 🍳⚡'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
