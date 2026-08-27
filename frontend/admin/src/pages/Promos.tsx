import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Ticket, Power } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Promo {
  id: string
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: string
  min_order_amount: string
  max_uses: number | null
  current_uses: number
  valid_from: string | null
  valid_until: string | null
  is_active: boolean
  created_at: string
}

interface PromoForm {
  code: string
  discount_type: 'percent' | 'fixed'
  discount_value: string
  min_order_amount: string
  max_uses: string
  valid_from: string
  valid_until: string
  is_active: boolean
}

const EMPTY: PromoForm = {
  code: '',
  discount_type: 'percent',
  discount_value: '10',
  min_order_amount: '0',
  max_uses: '',
  valid_from: '',
  valid_until: '',
  is_active: true,
}

export function PromosPage() {
  const qc = useQueryClient()
  const { data: promos } = useQuery({
    queryKey: ['promos'],
    queryFn: async () => (await api.get<Promo[]>('/admin/promos')).data,
  })

  const [editing, setEditing] = useState<Promo | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<PromoForm>(EMPTY)
  const [error, setError] = useState<string | null>(null)

  function openCreate() {
    setForm(EMPTY)
    setEditing(null)
    setCreating(true)
    setError(null)
  }
  function openEdit(p: Promo) {
    setForm({
      code: p.code,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      min_order_amount: p.min_order_amount,
      max_uses: p.max_uses?.toString() ?? '',
      valid_from: p.valid_from?.slice(0, 16) ?? '',
      valid_until: p.valid_until?.slice(0, 16) ?? '',
      is_active: p.is_active,
    })
    setEditing(p)
    setCreating(true)
    setError(null)
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code,
        discount_type: form.discount_type,
        discount_value: form.discount_value,
        min_order_amount: form.min_order_amount || '0',
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        valid_from: form.valid_from || null,
        valid_until: form.valid_until || null,
        is_active: form.is_active,
      }
      if (editing) {
        return (await api.patch<Promo>(`/admin/promos/${editing.id}`, payload)).data
      }
      return (await api.post<Promo>('/admin/promos', payload)).data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['promos'] })
      setCreating(false)
    },
    onError: (e: any) => {
      setError(e?.response?.data?.detail ?? 'Xato yuz berdi')
    },
  })

  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/admin/promos/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promos'] }),
  })

  const toggleActive = useMutation({
    mutationFn: async (p: Promo) =>
      api.patch(`/admin/promos/${p.id}`, { is_active: !p.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promos'] }),
  })

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Ticket className="w-7 h-7" />
          Promo kodlar
        </h1>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Yangi promo
        </Button>
      </div>

      {(promos ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Ticket className="w-12 h-12 mx-auto mb-2 opacity-30" />
            Hozircha promo kod yo'q
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(promos ?? []).map((p) => (
            <Card key={p.id} className={p.is_active ? '' : 'opacity-60'}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xl font-mono font-bold tracking-wide">
                      {p.code}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {p.discount_type === 'percent'
                        ? `${p.discount_value}% chegirma`
                        : `${Number(p.discount_value).toLocaleString()} so'm chegirma`}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium ${
                      p.is_active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {p.is_active ? 'Faol' : 'O\'chiq'}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>
                    Min summa:{' '}
                    {Number(p.min_order_amount).toLocaleString()} so'm
                  </div>
                  <div>
                    Foydalanish:{' '}
                    {p.current_uses}
                    {p.max_uses ? ` / ${p.max_uses}` : ' / ∞'}
                  </div>
                  {p.valid_until && (
                    <div>Tugaydi: {p.valid_until.slice(0, 10)}</div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(p)}
                  >
                    <Pencil className="w-3 h-3 mr-1" />
                    Tahrir
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleActive.mutate(p)}
                    title={p.is_active ? "O'chirish" : 'Yoqish'}
                  >
                    <Power className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm(`${p.code} ni o'chirasizmi?`)) {
                        remove.mutate(p.id)
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Promo tahrirlash' : 'Yangi promo kod'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Kod</label>
              <Input
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="SUMMER25"
                className="font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium">Turi</label>
                <select
                  value={form.discount_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      discount_type: e.target.value as 'percent' | 'fixed',
                    })
                  }
                  className="w-full border rounded-md h-9 px-2 text-sm bg-background"
                >
                  <option value="percent">Foiz (%)</option>
                  <option value="fixed">Aniq summa</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Qiymat</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.discount_value}
                  onChange={(e) =>
                    setForm({ ...form, discount_value: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Min buyurtma summasi (so'm)</label>
              <Input
                type="number"
                value={form.min_order_amount}
                onChange={(e) =>
                  setForm({ ...form, min_order_amount: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-sm font-medium">Max foydalanish (bo'sh = limit yo'q)</label>
              <Input
                type="number"
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium">Boshlanishi</label>
                <Input
                  type="datetime-local"
                  value={form.valid_from}
                  onChange={(e) =>
                    setForm({ ...form, valid_from: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Tugashi</label>
                <Input
                  type="datetime-local"
                  value={form.valid_until}
                  onChange={(e) =>
                    setForm({ ...form, valid_until: e.target.value })
                  }
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
              />
              Faol
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Bekor
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
