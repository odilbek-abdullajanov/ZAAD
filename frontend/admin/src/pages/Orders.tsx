import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, type Order, type OrderStatus } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useFocusHighlight } from '@/lib/useFocusHighlight'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDateTime, formatMoney } from '@/lib/utils'
import { 
  Phone, 
  Clock, 
  MapPin, 
  Check, 
  X, 
  ChefHat, 
  CheckCircle2, 
  ListOrdered, 
  AlertCircle, 
  Printer,
  Truck
} from 'lucide-react'
import { UzumTezkorLogo, YandexEatsLogo } from '@/components/BrandLogos'
import { PosReceiptModal } from '@/components/PosReceipt'

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled']

const STATUS_STYLES: Record<OrderStatus, { border: string; bg: string; text: string; glow: string }> = {
  pending: { border: 'border-[#FFB7B2]/70 dark:border-[#FFB7B2]/40', bg: 'bg-[#FFE4E1]/20 dark:bg-stone-900', text: 'text-[#292524] dark:text-[#FFB7B2]', glow: 'shadow-soft-sm' },
  confirmed: { border: 'border-stone-200/90 dark:border-stone-800', bg: 'bg-white/95 dark:bg-[#24211E]/95', text: 'text-[#292524] dark:text-[#FDFCF8]', glow: 'shadow-soft-sm' },
  cooking: { border: 'border-amber-200 dark:border-amber-900/40', bg: 'bg-amber-50/30 dark:bg-amber-950/20', text: 'text-amber-800 dark:text-amber-300', glow: 'shadow-soft-sm' },
  ready: { border: 'border-[#FFB7B2]/70 dark:border-[#FFB7B2]/40', bg: 'bg-[#FFE4E1]/20 dark:bg-stone-900', text: 'text-[#292524] dark:text-[#FFB7B2]', glow: 'shadow-soft-sm' },
  completed: { border: 'border-stone-200/90 dark:border-stone-800', bg: 'bg-white/95 dark:bg-[#24211E]/95 opacity-80', text: 'text-[#78716C] dark:text-[#A8A29E]', glow: '' },
  cancelled: { border: 'border-rose-200 dark:border-rose-900/40 opacity-60', bg: 'bg-rose-50/30 dark:bg-rose-950/20', text: 'text-rose-700 dark:text-rose-300', glow: '' },
  scheduled: { border: 'border-stone-200 dark:border-stone-800', bg: 'bg-stone-50 dark:bg-stone-900', text: 'text-stone-700 dark:text-stone-300', glow: '' }
}

export function OrdersPage() {
  const { t, i18n } = useTranslation()
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [selected, setSelected] = useState<Order | null>(null)
  const [newStatus, setNewStatus] = useState<OrderStatus>('pending')
  const [prep, setPrep] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)
  const focusId = useFocusHighlight()

  async function load() {
    const r = await api.get<Order[]>('/admin/orders', {
      params: filter === 'all' ? {} : { status: filter },
    })
    setOrders(r.data)
  }

  useEffect(() => {
    void load()
    const id = setInterval(load, 6_000)
    return () => clearInterval(id)
  }, [filter])

  function openDetails(o: Order, e: React.MouseEvent) {
    const target = e.target as HTMLElement
    if (target.closest('button')) return

    setSelected(o)
    setNewStatus(o.status)
    setPrep(o.prep_minutes ? String(o.prep_minutes) : '')
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    try {
      await api.patch(`/admin/orders/${orderId}`, { status })
      await load()
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Xatolik yuz berdi")
    }
  }

  async function saveChanges() {
    if (!selected) return
    setSaving(true)
    try {
      const body: { status?: OrderStatus; prep_minutes?: number } = {}
      if (newStatus !== selected.status) body.status = newStatus
      const prepNum = prep ? parseInt(prep, 10) : null
      if (prepNum && prepNum !== selected.prep_minutes) body.prep_minutes = prepNum
      if (Object.keys(body).length > 0) {
        await api.patch(`/admin/orders/${selected.id}`, body)
      }
      setSelected(null)
      await load()
    } finally {
      setSaving(false)
    }
  }

  const lang = i18n.language as 'uz' | 'ru'

  return (
    <div className="space-y-6 w-full font-outfit pb-24">

      {/* Title Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Jonli Buyurtmalar Oqimi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            {t('orders.title')}
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Mijozlardan kelgan barcha buyurtmalarni tezkor boshqarish
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex gap-1.5 flex-wrap bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 self-start md:self-center shadow-soft-sm">
          <button 
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
              filter === 'all'
                ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                : 'text-[#78716C] dark:text-stone-400 hover:text-[#292524] dark:hover:text-white'
            )}
          >
            {t('orders.all')}
          </button>
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
                filter === s
                  ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                  : 'text-[#78716C] dark:text-stone-400 hover:text-[#292524] dark:hover:text-white'
              )}
            >
              {t(`status.${s}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      {orders.length === 0 ? (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="py-16 text-center text-[#78716C] dark:text-[#A8A29E]">
            <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-30 text-[#FFB7B2]" />
            <p className="font-bold text-lg text-[#292524] dark:text-[#FDFCF8]">{t('orders.no_orders')}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {orders.map((o) => {
            const styles = STATUS_STYLES[o.status] || STATUS_STYLES.pending
            return (
              <Card
                key={o.id}
                data-focus-id={o.id}
                className={cn(
                  'cursor-pointer hover:shadow-soft-md hover:-translate-y-0.5 transition-all duration-300 border relative overflow-hidden bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] shadow-soft-sm',
                  styles.border,
                  focusId === o.id && 'focus-highlight'
                )}
                onClick={(e) => openDetails(o, e)}
              >
                {/* Status Bar */}
                <div className={cn("h-1.5 w-full", o.status === 'pending' ? 'bg-[#FF857F]' : o.status === 'confirmed' ? 'bg-[#FFE4E1]' : o.status === 'cooking' ? 'bg-amber-400' : o.status === 'ready' ? 'bg-[#FF857F]' : o.status === 'cancelled' ? 'bg-rose-500' : 'bg-stone-200')} />
                
                <CardHeader className="pb-3 pt-4 px-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold text-[#292524] dark:text-[#FDFCF8]">#{o.order_number}</CardTitle>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[10px] font-bold rounded-lg border-stone-200 dark:border-stone-800"
                        onClick={(e) => {
                          e.stopPropagation()
                          setReceiptOrder(o)
                          setReceiptModalOpen(true)
                        }}
                        title="Chek chiqarish"
                      >
                        <Printer className="w-3.5 h-3.5 mr-1" />
                        Chek
                      </Button>
                      <Badge variant={o.status as any}>{t(`status.${o.status}`)}</Badge>
                    </div>
                  </div>
                  <div className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1">{formatDateTime(o.created_at)}</div>
                </CardHeader>

                <CardContent className="space-y-4 px-4 sm:px-6 pb-5">
                  {/* Customer Info */}
                  <div className="text-sm bg-stone-50 dark:bg-stone-900 p-3 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                    <div className="font-bold text-[#292524] dark:text-[#FDFCF8]">{o.customer_name || '—'}</div>
                    {o.customer_phone && (
                      <a 
                        href={`tel:${o.customer_phone}`}
                        className="text-[#292524] dark:text-[#FFB7B2] hover:underline text-xs mt-1 inline-flex items-center gap-1.5 font-semibold"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {o.customer_phone}
                      </a>
                    )}
                  </div>

                  {/* Order Meta info */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
                    {o.service_type === 'delivery' || o.delivery_metadata ? (
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        {o.delivery_metadata?.provider === 'uzum_tezkor' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 font-bold text-[11px] border border-purple-200 dark:border-purple-800">
                            <UzumTezkorLogo className="w-3.5 h-3.5 rounded-sm p-0.5" />
                            <span>Uzum Tezkor {o.delivery_metadata?.external_order_id ? `#${o.delivery_metadata.external_order_id}` : ''}</span>
                          </span>
                        ) : o.delivery_metadata?.provider === 'yandex_eats' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-950/70 dark:text-yellow-300 font-bold text-[11px] border border-yellow-200 dark:border-yellow-800">
                            <YandexEatsLogo className="w-3.5 h-3.5 rounded-sm p-0.5" />
                            <span>Yandex Eats {o.delivery_metadata?.external_order_id ? `#${o.delivery_metadata.external_order_id}` : ''}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] font-bold text-[11px] border border-[#FFB7B2]/40">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Dostavka</span>
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#292524] dark:text-[#FFB7B2]">
                        <MapPin className="h-3.5 w-3.5" />
                        {o.table_number ? `${t('orders.table')} #${o.table_number}` : t(`orders.service_${o.service_type}`)}
                      </span>
                    )}

                    {o.prep_minutes && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-amber-500" />
                        {o.prep_minutes} daq
                      </span>
                    )}
                  </div>

                  {/* Delivery Address if present */}
                  {o.delivery_metadata?.delivery_address && (
                    <div className="text-xs px-3 py-2 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 text-[#292524] dark:text-stone-300">
                      <span className="font-bold text-[#292524] dark:text-[#FFB7B2]">📍 Manzil: </span>
                      <span>{o.delivery_metadata.delivery_address}</span>
                    </div>
                  )}

                  {/* Order Items */}
                  <div className="text-sm border-t border-stone-100 dark:border-stone-800 pt-3 space-y-1.5 bg-stone-50/50 dark:bg-stone-900/50 p-3 rounded-2xl">
                    {o.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[#78716C] dark:text-stone-300 text-xs">
                        <span className="truncate max-w-[200px]">
                          {(lang === 'ru' ? it.name_ru : it.name_uz)}
                          <span className="text-[#292524] dark:text-[#FFB7B2] font-bold ml-1.5">×{it.qty}</span>
                        </span>
                        <span className="font-bold text-[#292524] dark:text-[#FDFCF8]">{formatMoney(it.price)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Total amount */}
                  <div className="flex justify-between items-end border-t border-stone-100 dark:border-stone-800 pt-2.5">
                    <span className="text-xs text-[#78716C] dark:text-[#A8A29E] font-bold">{t('orders.total').toUpperCase()}</span>
                    <div className="font-bold text-lg text-[#292524] dark:text-[#FFB7B2] font-mono">{formatMoney(o.total_amount)} so'm</div>
                  </div>

                  {/* Quick Action Buttons */}
                  {['pending', 'confirmed', 'cooking', 'ready'].includes(o.status) && (
                    <div className="flex gap-2 pt-3 border-t border-stone-100 dark:border-stone-800 w-full">
                      {o.status === 'pending' && (
                        <>
                          <Button 
                            onClick={() => updateOrderStatus(o.id, 'confirmed')}
                            className="flex-1 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs h-10 rounded-2xl shadow-soft" 
                            size="sm"
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Tasdiqlash
                          </Button>
                          <Button 
                            onClick={() => updateOrderStatus(o.id, 'cancelled')}
                            variant="outline" 
                            className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900/40 text-xs h-10 rounded-2xl font-bold" 
                            size="sm"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Rad etish
                          </Button>
                        </>
                      )}

                      {o.status === 'confirmed' && (
                        <Button 
                          onClick={() => updateOrderStatus(o.id, 'cooking')}
                          className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs h-10 rounded-2xl shadow-soft"
                          size="sm"
                        >
                          <ChefHat className="h-4 w-4 mr-1.5" />
                          Tayyorlashni boshlash
                        </Button>
                      )}

                      {o.status === 'cooking' && (
                        <Button 
                          onClick={() => updateOrderStatus(o.id, 'ready')}
                          className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs h-10 rounded-2xl shadow-soft"
                          size="sm"
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1.5" />
                          Tayyor deb belgilash
                        </Button>
                      )}

                      {o.status === 'ready' && (
                        <Button 
                          onClick={() => updateOrderStatus(o.id, 'completed')}
                          className="w-full bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs h-10 rounded-2xl shadow-soft"
                          size="sm"
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1.5" />
                          Mijozga berildi
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Detail Dialog Modal */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="rounded-[2.5rem] bg-[#FDFCF8] dark:bg-[#1C1917] border-stone-200 dark:border-stone-800">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-[#292524] dark:text-[#FDFCF8]">#{selected.order_number} — {selected.customer_name || '—'}</DialogTitle>
                <DialogDescription>{formatDateTime(selected.created_at)}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                {selected.customer_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#292524] dark:text-[#FFB7B2]" />
                    <a href={`tel:${selected.customer_phone}`} className="text-[#292524] dark:text-[#FFB7B2] font-semibold hover:underline">{selected.customer_phone}</a>
                  </div>
                )}
                <div className="flex items-center gap-2 text-[#78716C] dark:text-[#A8A29E]">
                  <MapPin className="h-4 w-4 text-[#292524] dark:text-[#FFB7B2]" />
                  {selected.table_number ? `${t('orders.table')} #${selected.table_number}` : t(`orders.service_${selected.service_type}`)}
                </div>

                {(selected.service_type === 'delivery' || selected.delivery_metadata) && (
                  <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5" />
                        Yetkazib Berish Xizmati
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white dark:bg-stone-800 text-purple-700 dark:text-purple-300 shadow-soft-sm border border-purple-200 dark:border-purple-800 inline-flex items-center gap-1.5">
                        {selected.delivery_metadata?.provider === 'uzum_tezkor' ? (
                          <>
                            <UzumTezkorLogo className="w-3.5 h-3.5 rounded-sm p-0.5" />
                            <span>Uzum Tezkor</span>
                          </>
                        ) : selected.delivery_metadata?.provider === 'yandex_eats' ? (
                          <>
                            <YandexEatsLogo className="w-3.5 h-3.5 rounded-sm p-0.5" />
                            <span>Yandex Eats</span>
                          </>
                        ) : (
                          <>
                            <Truck className="w-3.5 h-3.5" />
                            <span>O'z Kuryerimiz</span>
                          </>
                        )}
                      </span>
                    </div>

                    {selected.delivery_metadata?.external_order_id && (
                      <div className="text-xs text-stone-600 dark:text-stone-300">
                        <span className="font-semibold">Tashqi Buyurtma ID:</span> #{selected.delivery_metadata.external_order_id}
                      </div>
                    )}

                    {selected.delivery_metadata?.delivery_address && (
                      <div className="text-xs text-stone-600 dark:text-stone-300">
                        <span className="font-semibold">Manzil:</span> {selected.delivery_metadata.delivery_address}
                      </div>
                    )}

                    {(selected.delivery_metadata?.courier_name || selected.delivery_metadata?.courier_phone) && (
                      <div className="text-xs text-stone-600 dark:text-stone-300 pt-1 border-t border-purple-100 dark:border-purple-900/30 flex items-center justify-between">
                        <span><span className="font-semibold">Kuryer:</span> {selected.delivery_metadata.courier_name || 'Noma\'lum'}</span>
                        {selected.delivery_metadata?.courier_phone && (
                          <a href={`tel:${selected.delivery_metadata.courier_phone}`} className="text-purple-700 dark:text-purple-300 font-bold hover:underline">
                            {selected.delivery_metadata.courier_phone}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {selected.note && (
                  <div className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-3.5 rounded-2xl">
                    <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-bold mb-1">MIJOZ IZOHI:</div>
                    <p className="text-[#292524] dark:text-stone-300 font-medium">{selected.note}</p>
                  </div>
                )}
                
                <div className="border-t border-stone-100 dark:border-stone-800 pt-3 space-y-1.5">
                  {selected.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[#78716C] dark:text-stone-300 text-sm">
                      <span>{(lang === 'ru' ? it.name_ru : it.name_uz)} <span className="text-[#292524] dark:text-[#FFB7B2] font-bold ml-1">×{it.qty}</span></span>
                      <span className="font-bold text-[#292524] dark:text-[#FDFCF8]">{formatMoney(parseFloat(it.price) * it.qty)} so'm</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold text-base border-t border-stone-100 dark:border-stone-800 pt-3 text-[#292524] dark:text-[#FDFCF8]">
                    <span>{t('orders.total')}</span>
                    <span className="text-[#292524] dark:text-[#FFB7B2] font-mono">{formatMoney(selected.total_amount)} so'm</span>
                  </div>
                </div>

                <div className="space-y-3 border-t border-stone-100 dark:border-stone-800 pt-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('orders.change_status')}</Label>
                    <Select value={newStatus} onValueChange={(v) => setNewStatus(v as OrderStatus)}>
                      <SelectTrigger className="rounded-2xl border-stone-200 dark:border-stone-800"><SelectValue /></SelectTrigger>
                      <SelectContent className="rounded-2xl border-stone-200 dark:border-stone-800">
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">{t('orders.prep_minutes')}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={240}
                      value={prep}
                      onChange={(e) => setPrep(e.target.value)}
                      className="rounded-2xl border-stone-200 dark:border-stone-800"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="pt-2">
                <DialogClose asChild>
                  <Button variant="outline" className="rounded-2xl border-stone-200 dark:border-stone-700">{t('common.close')}</Button>
                </DialogClose>
                <Button onClick={saveChanges} disabled={saving} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
                  {saving ? '...' : t('menu.save')}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Printable Receipt Modal */}
      <PosReceiptModal
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
        type="customer"
        order={receiptOrder}
      />
    </div>
  )
}
