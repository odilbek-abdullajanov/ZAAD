import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Ticket, Power, Sparkles } from 'lucide-react'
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
    <div className="space-y-6 max-w-5xl mx-auto font-outfit pb-24">
      {/* Title Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Ticket className="w-3.5 h-3.5" />
            <span>Chegirma va Aksiyalar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Promo Kodlar Boshqaruvi
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Mijozlar uchun maxsus chegirma kodlari va vaucherlarni yaratish
          </p>
        </div>

        <Button
          onClick={openCreate}
          className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs rounded-2xl shadow-soft self-start sm:self-center px-5 py-2.5"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Yangi Promo
        </Button>
      </div>

      {(promos ?? []).length === 0 ? (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="py-16 text-center text-[#78716C] dark:text-[#A8A29E] space-y-2">
            <Ticket className="w-12 h-12 mx-auto mb-2 opacity-30 text-[#FFB7B2]" />
            <p className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">Hozircha promo kod yo'q</p>
            <p className="text-xs max-w-sm mx-auto font-medium">
              Yangi chegirma promo kodini qo'shish uchun yuqoridagi tugmani bosing.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(promos ?? []).map((p) => (
            <Card
              key={p.id}
              className={`border transition-all duration-300 rounded-[2rem] ${
                p.is_active
                  ? 'bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 shadow-soft-sm hover:shadow-soft-md'
                  : 'opacity-60 bg-stone-50 dark:bg-stone-900/40 border-stone-200/80 dark:border-stone-800'
              }`}
            >
              <CardContent className="p-5 sm:p-6 space-y-3.5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xl font-bold font-mono tracking-wider text-[#292524] dark:text-[#FDFCF8]">
                      {p.code}
                    </div>
                    <div className="text-sm font-semibold text-[#292524] dark:text-[#FFB7B2] mt-0.5">
                      {p.discount_type === 'percent'
                        ? `${p.discount_value}% chegirma`
                        : `${Number(p.discount_value).toLocaleString()} so'm chegirma`}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                      p.is_active
                        ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40 dark:bg-stone-800 dark:text-[#FFB7B2]'
                        : 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400'
                    }`}
                  >
                    {p.is_active ? 'Faol' : 'O\'chiq'}
                  </span>
                </div>
                <div className="text-xs text-[#78716C] dark:text-[#A8A29E] space-y-1 bg-stone-50 dark:bg-stone-900 p-3 rounded-2xl border border-stone-200/80 dark:border-stone-800 font-medium">
                  <div>
                    Min summa:{' '}
                    <b>{Number(p.min_order_amount).toLocaleString()} so'm</b>
                  </div>
                  <div>
                    Foydalanish:{' '}
                    <b>
                      {p.current_uses}
                      {p.max_uses ? ` / ${p.max_uses}` : ' / ∞'}
                    </b>
                  </div>
                  {p.valid_until && (
                    <div>Tugaydi: <b>{p.valid_until.slice(0, 10)}</b></div>
                  )}
                </div>
                <div className="flex gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 rounded-2xl border-stone-200 dark:border-stone-700 text-xs font-bold"
                    onClick={() => openEdit(p)}
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1" />
                    Tahrir
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-2xl hover:bg-stone-100 dark:hover:bg-stone-800"
                    onClick={() => toggleActive.mutate(p)}
                    title={p.is_active ? "O'chirish" : 'Yoqish'}
                  >
                    <Power className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-2xl hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500"
                    onClick={() => {
                      if (confirm(`${p.code} ni o'chirasizmi?`)) {
                        remove.mutate(p.id)
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog Modal */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-md bg-[#FDFCF8] dark:bg-[#1C1917] border-stone-200 dark:border-stone-800 rounded-[2.5rem] p-6 shadow-soft-xl font-outfit">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
              {editing ? 'Promo tahrirlash' : 'Yangi promo kod'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Kod</label>
              <Input
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="SUMMER25"
                className="font-mono uppercase rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Turi</label>
                <select
                  value={form.discount_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      discount_type: e.target.value as 'percent' | 'fixed',
                    })
                  }
                  className="w-full border border-stone-200 dark:border-stone-800 rounded-2xl h-10 px-3 text-sm bg-white dark:bg-stone-900 text-[#292524] dark:text-[#FDFCF8] font-medium"
                >
                  <option value="percent">Foiz (%)</option>
                  <option value="fixed">Aniq summa</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Qiymat</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.discount_value}
                  onChange={(e) =>
                    setForm({ ...form, discount_value: e.target.value })
                  }
                  className="rounded-2xl border-stone-200 dark:border-stone-800"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Min buyurtma summasi (so'm)</label>
              <Input
                type="number"
                value={form.min_order_amount}
                onChange={(e) =>
                  setForm({ ...form, min_order_amount: e.target.value })
                }
                className="rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Max foydalanish (bo'sh = limit yo'q)</label>
              <Input
                type="number"
                value={form.max_uses}
                onChange={(e) => setForm({ ...form, max_uses: e.target.value })}
                className="rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Boshlanishi</label>
                <Input
                  type="datetime-local"
                  value={form.valid_from}
                  onChange={(e) =>
                    setForm({ ...form, valid_from: e.target.value })
                  }
                  className="rounded-2xl border-stone-200 dark:border-stone-800"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Tugashi</label>
                <Input
                  type="datetime-local"
                  value={form.valid_until}
                  onChange={(e) =>
                    setForm({ ...form, valid_until: e.target.value })
                  }
                  className="rounded-2xl border-stone-200 dark:border-stone-800"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#292524] dark:text-[#FDFCF8] pt-1">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="w-4 h-4 rounded text-[#292524] focus:ring-[#FFB7B2]"
              />
              Faol
            </label>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
          </div>
          <DialogFooter className="pt-2">
            <Button variant="ghost" onClick={() => setCreating(false)} className="rounded-2xl">
              Bekor
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
