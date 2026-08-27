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
  Trash2, 
  ListOrdered,
  AlertCircle
} from 'lucide-react'

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'cooking', 'ready', 'completed', 'cancelled']

// Helpers for styling cards by status
const STATUS_STYLES: Record<OrderStatus, { border: string; bg: string; text: string; glow: string }> = {
  pending: { border: 'border-blue-500/40 dark:border-blue-500/30', bg: 'bg-blue-500/5 dark:bg-blue-950/20', text: 'text-blue-600 dark:text-blue-400', glow: 'shadow-[0_0_20px_rgba(59,130,246,0.15)]' },
  confirmed: { border: 'border-indigo-500/40 dark:border-indigo-500/30', bg: 'bg-indigo-500/5 dark:bg-indigo-950/20', text: 'text-indigo-600 dark:text-indigo-400', glow: 'shadow-[0_0_20px_rgba(99,102,241,0.15)]' },
  cooking: { border: 'border-amber-500/40 dark:border-amber-500/30', bg: 'bg-amber-500/5 dark:bg-amber-950/20', text: 'text-amber-600 dark:text-amber-400', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]' },
  ready: { border: 'border-emerald-500/40 dark:border-emerald-500/30', bg: 'bg-emerald-500/5 dark:bg-emerald-950/20', text: 'text-emerald-600 dark:text-emerald-400', glow: 'shadow-[0_0_25px_rgba(16,185,129,0.2)]' },
  completed: { border: 'border-slate-200 dark:border-white/10', bg: 'bg-slate-50/50 dark:bg-zinc-900/40', text: 'text-slate-500 dark:text-zinc-400', glow: '' },
  cancelled: { border: 'border-rose-500/30 dark:border-rose-500/20 opacity-75', bg: 'bg-rose-500/5 dark:bg-rose-950/20', text: 'text-rose-600 dark:text-rose-400', glow: '' },
  scheduled: { border: 'border-purple-500/40 dark:border-purple-500/30', bg: 'bg-purple-500/5 dark:bg-purple-950/20', text: 'text-purple-600 dark:text-purple-400', glow: 'shadow-[0_0_20px_rgba(168,85,247,0.15)]' }
}

export function OrdersPage() {
  const { t, i18n } = useTranslation()
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [selected, setSelected] = useState<Order | null>(null)
  const [newStatus, setNewStatus] = useState<OrderStatus>('pending')
  const [prep, setPrep] = useState<string>('')
  const [saving, setSaving] = useState(false)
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
    // If user clicks a button, do not open details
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
    <div className="space-y-6">
      {/* Header and Filter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <ListOrdered className="h-7 w-7 text-accent" />
            {t('orders.title')}
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Mijozlardan kelgan barcha buyurtmalarni tezkor boshqarish
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex gap-1.5 flex-wrap bg-surface-elevated/40 p-1 rounded-xl border border-border/20 self-start md:self-center">
          <Button 
            variant={filter === 'all' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => setFilter('all')}
            className={cn(filter !== 'all' && 'text-text-secondary hover:text-text')}
          >
            {t('orders.all')}
          </Button>
          {STATUSES.map((s) => (
            <Button
              key={s}
              variant={filter === s ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter(s)}
              className={cn(filter !== s && 'text-text-secondary hover:text-text')}
            >
              {t(`status.${s}`)}
            </Button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      {orders.length === 0 ? (
        <Card className="border border-border/40">
          <CardContent className="py-16 text-center text-text-muted">
            <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-30 text-accent" />
            <p className="font-semibold text-lg">{t('orders.no_orders')}</p>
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
                  'cursor-pointer hover:shadow-2xl hover:-translate-y-0.5 transition-all duration-300 border-2 relative overflow-hidden bg-white/95 dark:bg-zinc-900/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl',
                  styles.border,
                  styles.glow,
                  focusId === o.id && 'focus-highlight'
                )}
                onClick={(e) => openDetails(o, e)}
              >
                {/* Status Bar */}
                <div className={cn("h-1.5 w-full", o.status === 'pending' ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : o.status === 'confirmed' ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : o.status === 'cooking' ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : o.status === 'ready' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : o.status === 'cancelled' ? 'bg-rose-500' : 'bg-muted')} />
                
                <CardHeader className="pb-3 pt-4 px-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-extrabold text-slate-900 dark:text-white font-manrope">#{o.order_number}</CardTitle>
                    <Badge variant={o.status as any}>{t(`status.${o.status}`)}</Badge>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{formatDateTime(o.created_at)}</div>
                </CardHeader>

                <CardContent className="space-y-4 px-4 sm:px-6 pb-5">
                  {/* Customer Info */}
                  <div className="text-sm bg-slate-100/70 dark:bg-zinc-950/70 p-3 rounded-2xl border border-slate-200/80 dark:border-white/10">
                    <div className="font-bold text-slate-900 dark:text-white">{o.customer_name || '—'}</div>
                    {o.customer_phone && (
                      <a 
                        href={`tel:${o.customer_phone}`}
                        className="text-[#10b981] hover:underline text-xs mt-1 inline-flex items-center gap-1.5 font-semibold"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {o.customer_phone}
                      </a>
                    )}
                  </div>

                  {/* Order Meta info */}
                  <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#10b981]" />
                      {o.table_number ? `${t('orders.table')} #${o.table_number}` : t(`orders.service_${o.service_type}`)}
                    </span>
                    {o.prep_minutes && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-amber-500" />
                        {o.prep_minutes} daq
                      </span>
                    )}
                  </div>

                  {/* Order Items */}
                  <div className="text-sm border-t border-slate-200/60 dark:border-white/10 pt-3 space-y-1.5 bg-slate-50/50 dark:bg-zinc-950/40 p-3 rounded-2xl">
                    {o.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between items-center text-slate-700 dark:text-zinc-300 text-xs">
                        <span className="truncate max-w-[200px]">
                          {(lang === 'ru' ? it.name_ru : it.name_uz)}
                          <span className="text-[#10b981] font-bold ml-1.5">×{it.qty}</span>
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{formatMoney(it.price)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Total amount */}
                  <div className="flex justify-between items-end border-t border-slate-200/60 dark:border-white/10 pt-2.5">
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-bold">{t('orders.total').toUpperCase()}</span>
                    <div className="font-extrabold text-lg text-[#10b981] font-manrope">{formatMoney(o.total_amount)} so'm</div>
                  </div>

                  {/* Quick Action Buttons */}
                  {['pending', 'confirmed', 'cooking', 'ready'].includes(o.status) && (
                    <div className="flex gap-2 pt-3 border-t border-slate-200/60 dark:border-white/10 w-full">
                      {o.status === 'pending' && (
                        <>
                          <Button 
                            onClick={() => updateOrderStatus(o.id, 'confirmed')}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs h-9 shadow-[0_0_15px_rgba(59,130,246,0.35)] rounded-xl border border-blue-400/30" 
                            size="sm"
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Tasdiqlash
                          </Button>
                          <Button 
                            onClick={() => updateOrderStatus(o.id, 'cancelled')}
                            variant="outline" 
                            className="text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-500 border-rose-500/30 text-xs h-9 rounded-xl font-bold bg-rose-500/5 dark:bg-rose-950/20" 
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
                          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-extrabold text-xs h-9 shadow-[0_0_15px_rgba(99,102,241,0.35)] rounded-xl border border-indigo-400/30"
                          size="sm"
                        >
                          <ChefHat className="h-4 w-4 mr-1.5" />
                          Tayyorlashni boshlash
                        </Button>
                      )}

                      {o.status === 'cooking' && (
                        <Button 
                          onClick={() => updateOrderStatus(o.id, 'ready')}
                          className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold text-xs h-9 shadow-[0_0_15px_rgba(245,158,11,0.35)] rounded-xl border border-amber-400/30"
                          size="sm"
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1.5" />
                          Tayyor deb belgilash
                        </Button>
                      )}

                      {o.status === 'ready' && (
                        <Button 
                          onClick={() => updateOrderStatus(o.id, 'completed')}
                          className="w-full bg-gradient-to-r from-[#10b981] to-emerald-400 hover:from-emerald-400 hover:to-[#10b981] text-black font-extrabold text-xs h-9 shadow-[0_0_20px_rgba(16,185,129,0.4)] rounded-xl border border-emerald-400/30"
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
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">#{selected.order_number} — {selected.customer_name || '—'}</DialogTitle>
                <DialogDescription>{formatDateTime(selected.created_at)}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                {selected.customer_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-accent" />
                    <a href={`tel:${selected.customer_phone}`} className="text-accent hover:underline">{selected.customer_phone}</a>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-accent" />
                  {selected.table_number ? `${t('orders.table')} #${selected.table_number}` : t(`orders.service_${selected.service_type}`)}
                </div>
                {selected.note && (
                  <div className="bg-surface-elevated/40 border border-border/20 p-3 rounded-xl">
                    <div className="text-xs text-text-muted font-bold mb-1">MIJOZ IZOHI:</div>
                    <p className="text-text-secondary">{selected.note}</p>
                  </div>
                )}
                
                <div className="border-t border-border/20 pt-3 space-y-1.5">
                  {selected.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-text-secondary text-sm">
                      <span>{(lang === 'ru' ? it.name_ru : it.name_uz)} <span className="text-accent font-bold ml-1">×{it.qty}</span></span>
                      <span className="font-semibold text-text">{formatMoney(parseFloat(it.price) * it.qty)} so'm</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-extrabold text-base border-t border-border/20 pt-3 text-text">
                    <span>{t('orders.total')}</span>
                    <span className="text-accent">{formatMoney(selected.total_amount)} so'm</span>
                  </div>
                </div>

                <div className="space-y-3 border-t border-border/20 pt-4">
                  <div className="space-y-1.5">
                    <Label>{t('orders.change_status')}</Label>
                    <Select value={newStatus} onValueChange={(v) => setNewStatus(v as OrderStatus)}>
                      <SelectTrigger className="bg-surface-elevated"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('orders.prep_minutes')}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={240}
                      value={prep}
                      onChange={(e) => setPrep(e.target.value)}
                      className="bg-surface-elevated"
                    />
                  </div>
                </div>
              </div>
              <DialogFooter className="pt-2">
                <DialogClose asChild>
                  <Button variant="outline">{t('common.close')}</Button>
                </DialogClose>
                <Button onClick={saveChanges} disabled={saving}>
                  {saving ? '...' : t('menu.save')}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
