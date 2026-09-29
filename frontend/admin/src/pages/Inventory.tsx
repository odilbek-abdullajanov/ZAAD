import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Boxes,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  Search,
  Filter,
  Trash2,
  Pencil,
  Truck,
  BookOpen,
  DollarSign,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  ChefHat,
  Info,
} from 'lucide-react'
import {
  inventoryApi,
  InventoryItem,
  InventoryTransaction,
  RecipeItem,
  InventorySupplier,
} from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const CATEGORIES = [
  { value: 'all', label: 'Barchasi' },
  { value: 'meat', label: "Go'sht va parranda" },
  { value: 'vegetables', label: 'Sabzavot va mevalar' },
  { value: 'groceries', label: "Quruq oziq-ovqat va yog'" },
  { value: 'dairy', label: 'Sut mahsulotlari' },
  { value: 'drinks', label: 'Ichimliklar' },
  { value: 'spices', label: 'Ziravorlar' },
  { value: 'other', label: 'Boshqa' },
]

const UNITS = ['kg', 'g', 'l', 'ml', 'dona', 'pachka', 'banka']

export function InventoryPage() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<'stock' | 'history' | 'recipes' | 'suppliers'>('stock')

  // Filters
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [transFilter, setTransFilter] = useState('all')

  // Modals state
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)

  const [inflowModalOpen, setInflowModalOpen] = useState(false)
  const [outflowModalOpen, setOutflowModalOpen] = useState(false)
  const [selectedItemForAction, setSelectedItemForAction] = useState<InventoryItem | null>(null)

  const [recipeModalOpen, setRecipeModalOpen] = useState(false)
  const [selectedRecipeTarget, setSelectedRecipeTarget] = useState<RecipeItem | null>(null)

  const [supplierModalOpen, setSupplierModalOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<InventorySupplier | null>(null)

  // Queries
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['inventory-stats'],
    queryFn: inventoryApi.getStats,
    refetchInterval: 15000,
  })

  const { data: items = [], isLoading: itemsLoading, refetch: refetchItems } = useQuery({
    queryKey: ['inventory-items', selectedCategory, search, lowStockOnly],
    queryFn: () =>
      inventoryApi.getItems({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: search.trim() || undefined,
        low_stock_only: lowStockOnly,
      }),
  })

  const { data: transactions = [], isLoading: transLoading } = useQuery({
    queryKey: ['inventory-transactions', transFilter],
    queryFn: () =>
      inventoryApi.getTransactions({
        trans_type: transFilter !== 'all' ? transFilter : undefined,
        limit: 100,
      }),
    enabled: activeTab === 'history',
  })

  const { data: recipes = [], isLoading: recipesLoading } = useQuery({
    queryKey: ['inventory-recipes'],
    queryFn: inventoryApi.getRecipes,
    enabled: activeTab === 'recipes',
  })

  const { data: suppliers = [], isLoading: suppliersLoading } = useQuery({
    queryKey: ['inventory-suppliers'],
    queryFn: inventoryApi.getSuppliers,
  })

  // Item Form state
  const [itemForm, setItemForm] = useState({
    name: '',
    category: 'groceries',
    unit: 'kg',
    current_stock: '0',
    min_stock_alert: '5',
    unit_cost: '0',
    sku: '',
    supplier_name: '',
    notes: '',
  })

  // Inflow Form state
  const [inflowForm, setInflowForm] = useState({
    item_id: '',
    quantity: '',
    unit_price: '',
    supplier_name: '',
    add_to_expenses: true,
    notes: '',
  })

  // Outflow Form state
  const [outflowForm, setOutflowForm] = useState({
    item_id: '',
    type: 'out' as 'out' | 'waste',
    quantity: '',
    reason: "Oshxona sarfi (ishlatildi)",
    notes: '',
  })

  // Recipe Ingredient Form state
  const [recipeForm, setRecipeForm] = useState({
    menu_item_id: '',
    inventory_item_id: '',
    quantity_per_portion: '',
  })

  // Supplier Form state
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    phone: '',
    company: '',
    products_supplied: '',
    notes: '',
  })

  // Mutations
  const saveItemMut = useMutation({
    mutationFn: (data: Partial<InventoryItem>) =>
      editingItem
        ? inventoryApi.updateItem(editingItem.id, data)
        : inventoryApi.createItem(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-items'] })
      qc.invalidateQueries({ queryKey: ['inventory-stats'] })
      setItemModalOpen(false)
      setEditingItem(null)
    },
  })

  const deleteItemMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deleteItem(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-items'] })
      qc.invalidateQueries({ queryKey: ['inventory-stats'] })
    },
  })

  const transactionMut = useMutation({
    mutationFn: inventoryApi.createTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-items'] })
      qc.invalidateQueries({ queryKey: ['inventory-stats'] })
      qc.invalidateQueries({ queryKey: ['inventory-transactions'] })
      setInflowModalOpen(false)
      setOutflowModalOpen(false)
    },
  })

  const saveRecipeMut = useMutation({
    mutationFn: inventoryApi.addRecipeIngredient,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-recipes'] })
      setRecipeModalOpen(false)
    },
  })

  const deleteRecipeMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deleteRecipeIngredient(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-recipes'] })
    },
  })

  const saveSupplierMut = useMutation({
    mutationFn: (data: Partial<InventorySupplier>) =>
      editingSupplier
        ? inventoryApi.updateSupplier(editingSupplier.id, data)
        : inventoryApi.createSupplier(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-suppliers'] })
      setSupplierModalOpen(false)
      setEditingSupplier(null)
    },
  })

  const deleteSupplierMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deleteSupplier(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-suppliers'] })
    },
  })

  // Open item modal for create/edit
  const handleOpenItemModal = (item?: InventoryItem) => {
    if (item) {
      setEditingItem(item)
      setItemForm({
        name: item.name,
        category: item.category,
        unit: item.unit,
        current_stock: item.current_stock,
        min_stock_alert: item.min_stock_alert,
        unit_cost: item.unit_cost,
        sku: item.sku || '',
        supplier_name: item.supplier_name || '',
        notes: item.notes || '',
      })
    } else {
      setEditingItem(null)
      setItemForm({
        name: '',
        category: 'groceries',
        unit: 'kg',
        current_stock: '0',
        min_stock_alert: '5',
        unit_cost: '0',
        sku: '',
        supplier_name: '',
        notes: '',
      })
    }
    setItemModalOpen(true)
  }

  // Open Inflow Modal
  const handleOpenInflow = (item?: InventoryItem) => {
    const target = item || items[0]
    setSelectedItemForAction(target || null)
    setInflowForm({
      item_id: target?.id || '',
      quantity: '',
      unit_price: target?.unit_cost || '',
      supplier_name: target?.supplier_name || '',
      add_to_expenses: true,
      notes: '',
    })
    setInflowModalOpen(true)
  }

  // Open Outflow Modal
  const handleOpenOutflow = (item?: InventoryItem) => {
    const target = item || items[0]
    setSelectedItemForAction(target || null)
    setOutflowForm({
      item_id: target?.id || '',
      type: 'out',
      quantity: '',
      reason: "Oshxona sarfi (ishlatildi)",
      notes: '',
    })
    setOutflowModalOpen(true)
  }

  // Format currency
  const formatUZS = (val: string | number) => {
    const num = typeof val === 'number' ? val : parseFloat(val || '0')
    return Math.round(num).toLocaleString('uz-UZ') + " so'm"
  }

  return (
    <div className="space-y-6 pb-12 animate-fade-in font-inter">
      {/* Top Banner & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent p-5 sm:p-6 rounded-3xl border border-amber-500/20 backdrop-blur-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-soft-sm">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-outfit text-stone-900 dark:text-stone-100 flex items-center gap-2">
                Omborxona va Masalliqlar
                <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 text-[11px] font-semibold">
                  Sklad & Texkarta
                </Badge>
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                Oshxona zaxiralari, xom-ashyolar, kirim-chiqim hisobi va taomlar tannarxi nazorati
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            onClick={() => handleOpenInflow()}
            className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs sm:text-sm shadow-soft-sm gap-1.5 h-10 px-4"
          >
            <ArrowDownLeft className="h-4 w-4" />
            Kirim qilish (Prixod)
          </Button>

          <Button
            onClick={() => handleOpenOutflow()}
            variant="outline"
            className="rounded-2xl border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs sm:text-sm font-medium gap-1.5 h-10 px-4"
          >
            <ArrowUpRight className="h-4 w-4" />
            Chiqim / Spisaniye
          </Button>

          <Button
            onClick={() => handleOpenItemModal()}
            className="rounded-2xl bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white dark:text-stone-900 text-white font-medium text-xs sm:text-sm gap-1.5 h-10 px-4"
          >
            <Plus className="h-4 w-4" />
            Yangi mahsulot
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Items */}
        <Card className="rounded-3xl border-stone-200/80 dark:border-stone-800/80 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm hover:border-amber-500/40 transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 mb-2">
              <span className="text-xs font-medium">Jami mahsulotlar</span>
              <Boxes className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-bold font-outfit text-stone-900 dark:text-stone-100">
              {stats?.total_items ?? '—'} <span className="text-xs font-normal text-stone-400">tur</span>
            </div>
            <div className="text-[11px] text-stone-400 dark:text-stone-500 mt-1 truncate">
              Faol zaxira ro'yxatida
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Alert */}
        <Card
          onClick={() => {
            setLowStockOnly(!lowStockOnly)
            setActiveTab('stock')
          }}
          className={cn(
            'rounded-3xl border transition-all cursor-pointer backdrop-blur-xl shadow-soft-sm',
            (stats?.low_stock_items ?? 0) > 0
              ? 'border-rose-500/40 bg-rose-50/50 dark:bg-rose-950/20 hover:border-rose-500'
              : 'border-stone-200/80 dark:border-stone-800/80 bg-white/70 dark:bg-stone-900/60 hover:border-stone-300'
          )}
        >
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 mb-2">
              <span className="text-xs font-medium">Kam qolgan zaxira</span>
              <AlertTriangle className={cn('h-4 w-4', (stats?.low_stock_items ?? 0) > 0 ? 'text-rose-500' : 'text-stone-400')} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className={cn('text-xl sm:text-2xl font-bold font-outfit', (stats?.low_stock_items ?? 0) > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-stone-900 dark:text-stone-100')}>
                {stats?.low_stock_items ?? '0'}
              </span>
              <span className="text-xs text-stone-400">mahsulot</span>
            </div>
            <div className="text-[11px] text-rose-500/80 dark:text-rose-400/80 font-medium mt-1 truncate">
              {(stats?.low_stock_items ?? 0) > 0 ? 'Tezkor xarid talab etiladi (Filtr)' : "Hammasi me'yorda"}
            </div>
          </CardContent>
        </Card>

        {/* Total Inventory Value */}
        <Card className="rounded-3xl border-stone-200/80 dark:border-stone-800/80 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 mb-2">
              <span className="text-xs font-medium">Ombor umumiy qiymati</span>
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-outfit text-stone-900 dark:text-stone-100 truncate">
              {stats ? formatUZS(stats.total_inventory_value) : '—'}
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1 truncate">
              Tannarx bo'yicha jami aktiv
            </div>
          </CardContent>
        </Card>

        {/* Monthly Inflow */}
        <Card className="rounded-3xl border-stone-200/80 dark:border-stone-800/80 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 mb-2">
              <span className="text-xs font-medium">30 kunlik xaridlar</span>
              <TrendingUp className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-lg sm:text-xl font-bold font-outfit text-stone-900 dark:text-stone-100 truncate">
              {stats ? formatUZS(stats.monthly_in_amount) : '—'}
            </div>
            <div className="text-[11px] text-stone-400 dark:text-stone-500 mt-1 truncate">
              Spisaniye: {stats ? formatUZS(stats.monthly_waste_amount) : '—'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tab Controls */}
      <div className="flex items-center gap-1.5 p-1.5 bg-stone-100 dark:bg-stone-900/90 rounded-2xl border border-stone-200/80 dark:border-stone-800 w-fit overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('stock')}
          className={cn(
            'flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all font-outfit whitespace-nowrap',
            activeTab === 'stock'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-soft-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          )}
        >
          <Boxes className="h-4 w-4 text-amber-500" />
          Zaxira Qoldig'i ({items.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            'flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all font-outfit whitespace-nowrap',
            activeTab === 'history'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-soft-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          )}
        >
          <Clock className="h-4 w-4 text-blue-500" />
          Kirim & Chiqim Tarixi
        </button>

        <button
          onClick={() => setActiveTab('recipes')}
          className={cn(
            'flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all font-outfit whitespace-nowrap',
            activeTab === 'recipes'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-soft-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          )}
        >
          <ChefHat className="h-4 w-4 text-emerald-500" />
          Texkarta (Retseptlar)
        </button>

        <button
          onClick={() => setActiveTab('suppliers')}
          className={cn(
            'flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all font-outfit whitespace-nowrap',
            activeTab === 'suppliers'
              ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-soft-sm'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
          )}
        >
          <Truck className="h-4 w-4 text-purple-500" />
          Ta'minotchilar ({suppliers.length})
        </button>
      </div>

      {/* ==================== TAB 1: STOCK INVENTORY ==================== */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/70 dark:bg-stone-900/60 p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 backdrop-blur-xl">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Mahsulot nomi, artikul yoki yetkazib beruvchi..."
                  className="pl-9 h-10 rounded-xl bg-stone-50 dark:bg-stone-950/60 border-stone-200 dark:border-stone-800 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 text-xs font-medium text-stone-700 dark:text-stone-300 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              <Button
                variant={lowStockOnly ? 'default' : 'outline'}
                onClick={() => setLowStockOnly(!lowStockOnly)}
                size="sm"
                className={cn(
                  'rounded-xl text-xs h-10 gap-1.5',
                  lowStockOnly ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'border-stone-200 dark:border-stone-800'
                )}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Faqat kam qolganlar
              </Button>
            </div>
          </div>

          {/* Table / List */}
          {itemsLoading ? (
            <div className="p-12 text-center text-stone-400 text-sm flex items-center justify-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-amber-500" />
              Ombor mahsulotlari yuklanmoqda...
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white/50 dark:bg-stone-900/30 border border-stone-200/80 dark:border-stone-800 space-y-3">
              <Boxes className="h-12 w-12 text-stone-300 dark:text-stone-600 mx-auto" />
              <div className="text-base font-semibold font-outfit text-stone-700 dark:text-stone-300">
                Mahsulotlar topilmadi
              </div>
              <p className="text-xs text-stone-400 max-w-sm mx-auto">
                Qidiruv so'zini o'zgartiring yoki yangi mahsulot qo'shing.
              </p>
              <Button
                onClick={() => handleOpenItemModal()}
                className="rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs h-9 px-4"
              >
                + Birinchi mahsulotni qo'shish
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-stone-200/80 dark:border-stone-800 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-stone-100/70 dark:bg-stone-950/70 border-b border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold uppercase text-stone-500 dark:text-stone-400 font-outfit">
                    <tr>
                      <th className="py-3 px-4">Mahsulot nomi</th>
                      <th className="py-3 px-4">Kategoriya</th>
                      <th className="py-3 px-4 text-right">Qoldiq</th>
                      <th className="py-3 px-4 text-right">Min. Chegara</th>
                      <th className="py-3 px-4 text-right">Birlik tannarxi</th>
                      <th className="py-3 px-4 text-right">Jami qiymat</th>
                      <th className="py-3 px-4">Holat</th>
                      <th className="py-3 px-4 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/60 dark:divide-stone-800/60">
                    {items.map((item) => {
                      const curStock = parseFloat(item.current_stock)
                      const minAlert = parseFloat(item.min_stock_alert)
                      const isLow = curStock <= minAlert
                      const isZero = curStock <= 0

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-amber-500/5 transition-colors group"
                        >
                          <td className="py-3.5 px-4 font-medium text-stone-900 dark:text-stone-100">
                            <div className="font-semibold text-xs sm:text-sm">{item.name}</div>
                            {item.supplier_name && (
                              <div className="text-[11px] text-stone-400 flex items-center gap-1 mt-0.5">
                                <Truck className="h-3 w-3" />
                                {item.supplier_name}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-stone-500 dark:text-stone-400">
                            <span className="capitalize text-xs px-2 py-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                              {CATEGORIES.find((c) => c.value === item.category)?.label || item.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold font-outfit">
                            <span className={cn(isZero ? 'text-stone-400' : isLow ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}>
                              {curStock.toLocaleString('uz-UZ')} {item.unit}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right text-stone-400 font-outfit text-xs">
                            {minAlert} {item.unit}
                          </td>
                          <td className="py-3.5 px-4 text-right font-outfit text-xs text-stone-600 dark:text-stone-300">
                            {formatUZS(item.unit_cost)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold font-outfit text-xs text-stone-900 dark:text-stone-100">
                            {formatUZS(item.total_value)}
                          </td>
                          <td className="py-3.5 px-4">
                            {isZero ? (
                              <Badge className="bg-stone-800 text-stone-200 border-none text-[10px]">
                                Qolmagan (0)
                              </Badge>
                            ) : isLow ? (
                              <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[10px] animate-pulse">
                                Kam qoldi
                              </Badge>
                            ) : (
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px]">
                                Yetarli
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleOpenInflow(item)}
                                className="h-8 px-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg text-xs"
                                title="Kirim qilish"
                              >
                                <ArrowDownLeft className="h-3.5 w-3.5 mr-1" />
                                Kirim
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleOpenOutflow(item)}
                                className="h-8 px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg text-xs"
                                title="Chiqim / Spisaniye"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5 mr-1" />
                                Chiqim
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleOpenItemModal(item)}
                                className="h-8 w-8 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-lg"
                                title="Tahrirlash"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => {
                                  if (confirm(`"${item.name}" mahsulotini ombordan o'chirishga ishonchingiz komilmi?`)) {
                                    deleteItemMut.mutate(item.id)
                                  }
                                }}
                                className="h-8 w-8 text-stone-400 hover:text-rose-600 rounded-lg"
                                title="O'chirish"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: TRANSACTIONS HISTORY ==================== */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-3 bg-white/70 dark:bg-stone-900/60 p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 font-medium">Harakat turi:</span>
              <select
                value={transFilter}
                onChange={(e) => setTransFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 text-xs font-medium text-stone-700 dark:text-stone-300 focus:outline-none"
              >
                <option value="all">Barcha harakatlar</option>
                <option value="in">Kirim (Prixod)</option>
                <option value="out">Chiqim (Sarflangan)</option>
                <option value="waste">Spisaniye (Yaroqsiz)</option>
                <option value="order_deduct">Buyurtma sarfi (Avto)</option>
                <option value="adjustment">Tuzatish (Inventarizatsiya)</option>
              </select>
            </div>
          </div>

          {transLoading ? (
            <div className="p-12 text-center text-stone-400 text-sm">Jurnal yuklanmoqda...</div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white/50 dark:bg-stone-900/30 border border-stone-200/80 dark:border-stone-800 text-stone-400 text-sm">
              Harakatlar tarixi bo'sh.
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-stone-200/80 dark:border-stone-800 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-stone-100/70 dark:bg-stone-950/70 border-b border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold uppercase text-stone-500 dark:text-stone-400 font-outfit">
                    <tr>
                      <th className="py-3 px-4">Sana va vaqt</th>
                      <th className="py-3 px-4">Mahsulot</th>
                      <th className="py-3 px-4">Turi</th>
                      <th className="py-3 px-4 text-right">Miqdor</th>
                      <th className="py-3 px-4 text-right">Birlik narxi</th>
                      <th className="py-3 px-4 text-right">Jami summa</th>
                      <th className="py-3 px-4">Sabab / Izoh</th>
                      <th className="py-3 px-4">Ijrochi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/60 dark:divide-stone-800/60">
                    {transactions.map((t) => {
                      const isIn = t.type === 'in'
                      const isOrder = t.type === 'order_deduct'
                      const isWaste = t.type === 'waste'

                      return (
                        <tr key={t.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                          <td className="py-3 px-4 text-stone-400 text-[11px] whitespace-nowrap">
                            {new Date(t.created_at).toLocaleString('uz-UZ', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-3 px-4 font-semibold text-stone-900 dark:text-stone-100">
                            {t.item_name}
                          </td>
                          <td className="py-3 px-4">
                            {isIn ? (
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px]">
                                + Kirim
                              </Badge>
                            ) : isOrder ? (
                              <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-[10px]">
                                Buyurtma sarfi
                              </Badge>
                            ) : isWaste ? (
                              <Badge className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[10px]">
                                Spisaniye
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px]">
                                - Chiqim
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-bold font-outfit">
                            <span className={isIn ? 'text-emerald-600' : 'text-stone-700 dark:text-stone-300'}>
                              {isIn ? '+' : '-'}{parseFloat(t.quantity).toLocaleString('uz-UZ')} {t.unit}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-outfit text-xs text-stone-400">
                            {formatUZS(t.unit_price)}
                          </td>
                          <td className="py-3 px-4 text-right font-bold font-outfit text-xs text-stone-900 dark:text-stone-100">
                            {formatUZS(t.total_price)}
                          </td>
                          <td className="py-3 px-4 text-stone-500 dark:text-stone-400 text-xs">
                            <div className="font-medium">{t.reason || '—'}</div>
                            {t.notes && <div className="text-[11px] text-stone-400 truncate">{t.notes}</div>}
                          </td>
                          <td className="py-3 px-4 text-stone-400 text-xs">
                            {t.performed_by || '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: RECIPES (TEXKARTA) ==================== */}
      {activeTab === 'recipes' && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex items-start gap-3">
            <Info className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-stone-700 dark:text-stone-300 space-y-1">
              <span className="font-semibold block font-outfit text-sm">
                Texkarta (Retseptlar) nima uchun kerak?
              </span>
              <span>
                Har bir taomga qaysi masalliqdan qancha sarflanishini belgilang. Buyurtma berilib, to'lov amalga oshirilganda (COMPLETED), tizim avtomatik ravishda ombordan kerakli miqdordagi go'sht, yog', guruch kabi masalliqlarni yechib oladi va taomingizning sof tannarxi hamda foydasini aniq ko'rsatib beradi!
              </span>
            </div>
          </div>

          {recipesLoading ? (
            <div className="p-12 text-center text-stone-400 text-sm">Texkartalar yuklanmoqda...</div>
          ) : recipes.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white/50 dark:bg-stone-900/30 border border-stone-200/80 dark:border-stone-800 text-stone-400 text-sm">
              Menyu taomlari mavjud emas. Oldin "Menyu" bo'limida taomlar qo'shing.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recipes.map((rec) => {
                const price = parseFloat(rec.menu_item_price)
                const cost = parseFloat(rec.total_cost)
                const margin = parseFloat(rec.gross_margin)
                const marginPct = rec.gross_margin_pct

                return (
                  <Card key={rec.menu_item_id} className="rounded-3xl border-stone-200/80 dark:border-stone-800 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm overflow-hidden">
                    <CardContent className="p-5 space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3 border-b border-stone-200/60 dark:border-stone-800/60 pb-3">
                        <div>
                          <h3 className="font-bold text-base font-outfit text-stone-900 dark:text-stone-100">
                            {rec.menu_item_name_uz}
                          </h3>
                          <div className="text-xs text-stone-400">{rec.menu_item_name_ru}</div>
                        </div>

                        <div className="text-right">
                          <div className="text-sm font-bold font-outfit text-stone-900 dark:text-stone-100">
                            {formatUZS(price)}
                          </div>
                          <div className="text-[11px] text-stone-400">Sotuv narxi</div>
                        </div>
                      </div>

                      {/* Cost & Profit Analysis */}
                      <div className="grid grid-cols-3 gap-2 bg-stone-100/70 dark:bg-stone-950/70 p-3 rounded-2xl text-center">
                        <div>
                          <div className="text-[10px] text-stone-400 uppercase font-semibold">Tannarxi</div>
                          <div className="text-xs font-bold font-outfit text-amber-600 dark:text-amber-400">
                            {formatUZS(cost)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-stone-400 uppercase font-semibold">Sof Marja</div>
                          <div className="text-xs font-bold font-outfit text-emerald-600 dark:text-emerald-400">
                            {formatUZS(margin)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-stone-400 uppercase font-semibold">Rentabellik</div>
                          <div className="text-xs font-bold font-outfit text-blue-600 dark:text-blue-400">
                            {marginPct}%
                          </div>
                        </div>
                      </div>

                      {/* Ingredients List */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-stone-600 dark:text-stone-400">
                          <span>Masalliqlar tarkibi (1 porsiya uchun):</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedRecipeTarget(rec)
                              setRecipeForm({
                                menu_item_id: rec.menu_item_id,
                                inventory_item_id: items[0]?.id || '',
                                quantity_per_portion: '',
                              })
                              setRecipeModalOpen(true)
                            }}
                            className="h-7 text-xs text-amber-600 hover:text-amber-700 px-2 rounded-lg"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Masalliq qo'shish
                          </Button>
                        </div>

                        {rec.ingredients.length === 0 ? (
                          <div className="text-xs text-stone-400 italic bg-stone-50 dark:bg-stone-950/40 p-2.5 rounded-xl text-center">
                            Hali masalliqlar biriktirilmagan.
                          </div>
                        ) : (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                            {rec.ingredients.map((ing) => (
                              <div
                                key={ing.id}
                                className="flex items-center justify-between text-xs p-2 rounded-xl bg-stone-50/80 dark:bg-stone-950/40 border border-stone-200/50 dark:border-stone-800/50"
                              >
                                <div className="flex-1 min-w-0 pr-2">
                                  <div className="font-medium text-stone-800 dark:text-stone-200 truncate">
                                    {ing.item_name}
                                  </div>
                                  <div className="text-[10px] text-stone-400">
                                    1 {ing.unit} = {formatUZS(ing.unit_cost)}
                                  </div>
                                </div>
                                <div className="text-right pr-2">
                                  <div className="font-bold font-outfit text-stone-900 dark:text-stone-100">
                                    {ing.quantity_per_portion} {ing.unit}
                                  </div>
                                  <div className="text-[10px] text-stone-400 font-outfit">
                                    {formatUZS(ing.cost_per_portion)}
                                  </div>
                                </div>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteRecipeMut.mutate(ing.id)}
                                  className="h-6 w-6 text-stone-400 hover:text-rose-600 rounded-lg flex-shrink-0"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: SUPPLIERS ==================== */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-outfit text-stone-900 dark:text-stone-100">
              Yetkazib beruvchilar kontaktlari
            </h2>
            <Button
              onClick={() => {
                setEditingSupplier(null)
                setSupplierForm({
                  name: '',
                  phone: '',
                  company: '',
                  products_supplied: '',
                  notes: '',
                })
                setSupplierModalOpen(true)
              }}
              className="rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs h-9 px-4 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Yangi ta'minotchi
            </Button>
          </div>

          {suppliersLoading ? (
            <div className="p-12 text-center text-stone-400 text-sm">Yuklanmoqda...</div>
          ) : suppliers.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white/50 dark:bg-stone-900/30 border border-stone-200/80 dark:border-stone-800 text-stone-400 text-sm">
              Yetkazib beruvchilar mavjud emas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.map((sup) => (
                <Card key={sup.id} className="rounded-3xl border-stone-200/80 dark:border-stone-800 bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl shadow-soft-sm">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-base font-outfit text-stone-900 dark:text-stone-100">
                          {sup.name}
                        </h4>
                        {sup.company && (
                          <div className="text-xs text-stone-400">{sup.company}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setEditingSupplier(sup)
                            setSupplierForm({
                              name: sup.name,
                              phone: sup.phone || '',
                              company: sup.company || '',
                              products_supplied: sup.products_supplied || '',
                              notes: sup.notes || '',
                            })
                            setSupplierModalOpen(true)
                          }}
                          className="h-8 w-8 text-stone-400 hover:text-stone-700 rounded-lg"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            if (confirm(`"${sup.name}" yetkazib beruvchisini o'chirishga ishonchingiz komilmi?`)) {
                              deleteSupplierMut.mutate(sup.id)
                            }
                          }}
                          className="h-8 w-8 text-stone-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {sup.phone && (
                      <div className="text-xs">
                        <span className="text-stone-400">Tel: </span>
                        <a
                          href={`tel:${sup.phone}`}
                          className="text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                        >
                          {sup.phone}
                        </a>
                      </div>
                    )}

                    {sup.products_supplied && (
                      <div className="text-xs bg-stone-100 dark:bg-stone-800/60 p-2.5 rounded-xl">
                        <div className="text-[10px] text-stone-400 font-semibold uppercase mb-0.5">
                          Yetkazib beradigan mahsulotlar:
                        </div>
                        <div className="text-stone-700 dark:text-stone-300 font-medium">
                          {sup.products_supplied}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT ITEM ==================== */}
      <Dialog open={itemModalOpen} onOpenChange={setItemModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-outfit text-stone-900 dark:text-stone-100">
              {editingItem ? "Mahsulotni tahrirlash" : "Yangi mahsulot qo'shish"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Mahsulot nomi *
              </label>
              <Input
                value={itemForm.name}
                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                placeholder="Masalan: Mol go'shti (lahm)"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Kategoriya
                </label>
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
                >
                  {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  O'lchov birligi
                </label>
                <select
                  value={itemForm.unit}
                  onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium uppercase"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Hozirgi zaxira ({itemForm.unit})
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={itemForm.current_stock}
                  onChange={(e) => setItemForm({ ...itemForm, current_stock: e.target.value })}
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Min. chegara ({itemForm.unit})
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={itemForm.min_stock_alert}
                  onChange={(e) => setItemForm({ ...itemForm, min_stock_alert: e.target.value })}
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Birlik tannarxi (so'm / {itemForm.unit})
              </label>
              <Input
                type="number"
                value={itemForm.unit_cost}
                onChange={(e) => setItemForm({ ...itemForm, unit_cost: e.target.value })}
                placeholder="Masalan: 95000"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Asosiy yetkazib beruvchi
              </label>
              <Input
                value={itemForm.supplier_name}
                onChange={(e) => setItemForm({ ...itemForm, supplier_name: e.target.value })}
                placeholder="Masalan: Go'sht markazi"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setItemModalOpen(false)} className="rounded-xl">
              Bekor qilish
            </Button>
            <Button
              onClick={() => {
                if (!itemForm.name.trim()) return alert("Mahsulot nomini kiriting")
                saveItemMut.mutate({
                  name: itemForm.name,
                  category: itemForm.category,
                  unit: itemForm.unit,
                  current_stock: itemForm.current_stock,
                  min_stock_alert: itemForm.min_stock_alert,
                  unit_cost: itemForm.unit_cost,
                  supplier_name: itemForm.supplier_name,
                  notes: itemForm.notes,
                })
              }}
              disabled={saveItemMut.isPending}
              className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white"
            >
              {saveItemMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== MODAL: INFLOW (PRIXOD / KIRIM) ==================== */}
      <Dialog open={inflowModalOpen} onOpenChange={setInflowModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-outfit text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <ArrowDownLeft className="h-5 w-5 text-emerald-500" />
              Kirim qilish (Prixod)
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Mahsulotni tanlang *
              </label>
              <select
                value={inflowForm.item_id}
                onChange={(e) => {
                  const it = items.find((i) => i.id === e.target.value)
                  setInflowForm({
                    ...inflowForm,
                    item_id: e.target.value,
                    unit_price: it?.unit_cost || '',
                    supplier_name: it?.supplier_name || '',
                  })
                }}
                className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Qoldiq: {i.current_stock} {i.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Kirim miqdori *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={inflowForm.quantity}
                  onChange={(e) => setInflowForm({ ...inflowForm, quantity: e.target.value })}
                  placeholder="Masalan: 10"
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Xarid narxi (so'm)
                </label>
                <Input
                  type="number"
                  value={inflowForm.unit_price}
                  onChange={(e) => setInflowForm({ ...inflowForm, unit_price: e.target.value })}
                  placeholder="Birlik narxi"
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>
            </div>

            {inflowForm.quantity && inflowForm.unit_price && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-xs">
                <span className="text-stone-500">Jami xarid summasi: </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 font-outfit text-sm">
                  {formatUZS(parseFloat(inflowForm.quantity) * parseFloat(inflowForm.unit_price))}
                </span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Yetkazib beruvchi (Postavshik)
              </label>
              <Input
                value={inflowForm.supplier_name}
                onChange={(e) => setInflowForm({ ...inflowForm, supplier_name: e.target.value })}
                placeholder="Masalan: Go'sht markazi"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={inflowForm.add_to_expenses}
                onChange={(e) => setInflowForm({ ...inflowForm, add_to_expenses: e.target.checked })}
                className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
              />
              <span className="font-medium">
                Ushbu xaridni restoran <b>Xarajatlar (Expenses)</b> ro'yxatiga ham kiritish
              </span>
            </label>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setInflowModalOpen(false)} className="rounded-xl">
              Bekor qilish
            </Button>
            <Button
              onClick={() => {
                if (!inflowForm.item_id || !inflowForm.quantity) {
                  return alert("Miqdorni kiriting")
                }
                transactionMut.mutate({
                  item_id: inflowForm.item_id,
                  type: 'in',
                  quantity: parseFloat(inflowForm.quantity),
                  unit_price: inflowForm.unit_price ? parseFloat(inflowForm.unit_price) : undefined,
                  supplier_name: inflowForm.supplier_name,
                  add_to_expenses: inflowForm.add_to_expenses,
                  notes: inflowForm.notes,
                })
              }}
              disabled={transactionMut.isPending}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {transactionMut.isPending ? 'Saqlanmoqda...' : 'Kirimni tasdiqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== MODAL: OUTFLOW / SPISANIYE ==================== */}
      <Dialog open={outflowModalOpen} onOpenChange={setOutflowModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-outfit text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5 text-rose-500" />
              Chiqim / Spisaniye qilish
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Mahsulotni tanlang *
              </label>
              <select
                value={outflowForm.item_id}
                onChange={(e) => setOutflowForm({ ...outflowForm, item_id: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Hozirgi qoldiq: {i.current_stock} {i.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Chiqim turi
                </label>
                <select
                  value={outflowForm.type}
                  onChange={(e) => setOutflowForm({ ...outflowForm, type: e.target.value as any })}
                  className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
                >
                  <option value="out">Chiqim (Sarflangan)</option>
                  <option value="waste">Spisaniye (Yaroqsiz/Buzilgan)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                  Miqdori *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={outflowForm.quantity}
                  onChange={(e) => setOutflowForm({ ...outflowForm, quantity: e.target.value })}
                  placeholder="Chiqariladigan miqdor"
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Chiqim sababi
              </label>
              <select
                value={outflowForm.reason}
                onChange={(e) => setOutflowForm({ ...outflowForm, reason: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
              >
                <option value="Oshxona sarfi (ishlatildi)">Oshxona sarfi (ishlatildi)</option>
                <option value="Muddati o'tgan / Yaroqsiz">Muddati o'tgan / Yaroqsiz</option>
                <option value="Buzilgan / To'kilgan">Buzilgan / To'kilgan</option>
                <option value="Xodimlar tushligi">Xodimlar tushligi</option>
                <option value="Inventarizatsiya kamomadi">Inventarizatsiya kamomadi</option>
                <option value="Boshqa">Boshqa</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Qo'shimcha izoh
              </label>
              <Input
                value={outflowForm.notes}
                onChange={(e) => setOutflowForm({ ...outflowForm, notes: e.target.value })}
                placeholder="Ixtiyoriy izoh..."
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setOutflowModalOpen(false)} className="rounded-xl">
              Bekor qilish
            </Button>
            <Button
              onClick={() => {
                if (!outflowForm.item_id || !outflowForm.quantity) {
                  return alert("Miqdorni kiriting")
                }
                transactionMut.mutate({
                  item_id: outflowForm.item_id,
                  type: outflowForm.type,
                  quantity: parseFloat(outflowForm.quantity),
                  reason: outflowForm.reason,
                  notes: outflowForm.notes,
                })
              }}
              disabled={transactionMut.isPending}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
            >
              {transactionMut.isPending ? 'Saqlanmoqda...' : 'Chiqimni tasdiqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== MODAL: ADD RECIPE INGREDIENT ==================== */}
      <Dialog open={recipeModalOpen} onOpenChange={setRecipeModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-outfit text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <ChefHat className="h-5 w-5 text-amber-500" />
              Texkarta masallig'i qo'shish
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <span className="text-xs text-stone-500">Taom:</span>
              <div className="font-bold text-sm text-stone-900 dark:text-stone-100 font-outfit">
                {selectedRecipeTarget?.menu_item_name_uz}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Ombor masallig'ini tanlang *
              </label>
              <select
                value={recipeForm.inventory_item_id}
                onChange={(e) => setRecipeForm({ ...recipeForm, inventory_item_id: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-xs font-medium"
              >
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.unit}) — Tannarxi: {formatUZS(i.unit_cost)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                1 ta porsiya uchun sarf miqdori *
              </label>
              <Input
                type="number"
                step="0.001"
                value={recipeForm.quantity_per_portion}
                onChange={(e) => setRecipeForm({ ...recipeForm, quantity_per_portion: e.target.value })}
                placeholder="Masalan: 0.150 (150 gramm yoki 0.150 kg)"
                className="rounded-xl text-xs sm:text-sm"
              />
              <span className="text-[11px] text-stone-400 mt-1 block">
                Eslatma: Agar birlik kg bo'lsa va 150 gramm kerak bo'lsa, 0.15 deb yozing.
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRecipeModalOpen(false)} className="rounded-xl">
              Bekor qilish
            </Button>
            <Button
              onClick={() => {
                if (!recipeForm.quantity_per_portion) return alert("Sarf miqdorini kiriting")
                saveRecipeMut.mutate({
                  menu_item_id: recipeForm.menu_item_id,
                  inventory_item_id: recipeForm.inventory_item_id,
                  quantity_per_portion: recipeForm.quantity_per_portion,
                })
              }}
              disabled={saveRecipeMut.isPending}
              className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white"
            >
              {saveRecipeMut.isPending ? 'Biriktirilmoqda...' : 'Biriktirish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== MODAL: ADD / EDIT SUPPLIER ==================== */}
      <Dialog open={supplierModalOpen} onOpenChange={setSupplierModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6 bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-outfit text-stone-900 dark:text-stone-100">
              {editingSupplier ? "Ta'minotchini tahrirlash" : "Yangi ta'minotchi (Postavshik)"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Mas'ul shaxs ismi *
              </label>
              <Input
                value={supplierForm.name}
                onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                placeholder="Masalan: Dilshod aka (Go'sht)"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Telefon raqami
              </label>
              <Input
                value={supplierForm.phone}
                onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                placeholder="+998 90 123 45 67"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Kompaniya / Do'kon nomi
              </label>
              <Input
                value={supplierForm.company}
                onChange={(e) => setSupplierForm({ ...supplierForm, company: e.target.value })}
                placeholder="Masalan: Go'sht markazi MCHJ"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1 block">
                Yetkazib beradigan mahsulot turlari
              </label>
              <Input
                value={supplierForm.products_supplied}
                onChange={(e) => setSupplierForm({ ...supplierForm, products_supplied: e.target.value })}
                placeholder="Masalan: Mol go'shti, qo'y go'shti, qiyma"
                className="rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSupplierModalOpen(false)} className="rounded-xl">
              Bekor qilish
            </Button>
            <Button
              onClick={() => {
                if (!supplierForm.name.trim()) return alert("Ismni kiriting")
                saveSupplierMut.mutate(supplierForm)
              }}
              disabled={saveSupplierMut.isPending}
              className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white"
            >
              {saveSupplierMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
