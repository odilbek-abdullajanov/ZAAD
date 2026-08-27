import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Globe,
  Inbox,
  MessageCircle,
  Phone,
  Trash2,
  XCircle,
  Sparkles,
  Calendar,
  X,
} from 'lucide-react'
import {
  api,
  type Lead,
  type LeadSource,
  type LeadStatus,
} from '../lib/api'

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'Yangi',
  contacted: 'Aloqa qilingan',
  converted: 'Mijozga aylandi',
  rejected: 'Rad etildi',
}

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  contacted: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  converted: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
}

const SOURCE_LABELS: Record<LeadSource, string> = {
  landing_form: 'Landing Sayt',
  telegram_bot: 'Telegram Bot',
  other: 'Boshqa',
}

const SOURCE_ICON: Record<LeadSource, JSX.Element> = {
  landing_form: <Globe className="w-3.5 h-3.5" />,
  telegram_bot: <MessageCircle className="w-3.5 h-3.5" />,
  other: <Inbox className="w-3.5 h-3.5" />,
}

export default function LeadsPage() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<LeadStatus | 'all'>('all')
  const [selected, setSelected] = useState<Lead | null>(null)
  const [notes, setNotes] = useState('')

  const { data: leads = [] } = useQuery({
    queryKey: ['leads', filter],
    queryFn: async () =>
      (
        await api.get<Lead[]>('/super/leads', {
          params: filter !== 'all' ? { status_filter: filter } : {},
        })
      ).data,
    refetchInterval: 10000,
  })

  const update = useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string
      status?: LeadStatus
      notes?: string
    }) => {
      const body: Record<string, unknown> = {}
      if (status) body.status = status
      if (notes !== undefined) body.notes = notes
      await api.patch(`/super/leads/${id}`, body)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] })
      qc.invalidateQueries({ queryKey: ['leads-count-new'] })
      setSelected(null)
      setNotes('')
    },
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/super/leads/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] })
      qc.invalidateQueries({ queryKey: ['leads-count-new'] })
      setSelected(null)
    },
  })

  const counts: Record<LeadStatus | 'all', number> = {
    all: leads.length,
    new: leads.filter((l) => l.status === 'new').length,
    contacted: leads.filter((l) => l.status === 'contacted').length,
    converted: leads.filter((l) => l.status === 'converted').length,
    rejected: leads.filter((l) => l.status === 'rejected').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Inbox className="w-3.5 h-3.5" />
            <span>MUROJAATLAR BO'LIMI ({leads.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Mijoz Murojaatlari (Lidlar)
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Landing sahifasi va Telegram bot orqali qoldirilgan arizalar
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'new', 'contacted', 'converted', 'rejected'] as const).map(
          (key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                filter === key
                  ? 'bg-[#10b981] text-black shadow-md shadow-emerald-500/20 font-black'
                  : 'bg-white/80 dark:bg-zinc-900/80 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              {key === 'all' ? 'Barcha Murojaatlar' : STATUS_LABELS[key]} ({counts[key]})
            </button>
          )
        )}
      </div>

      {leads.length === 0 ? (
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 py-16 text-center shadow-sm">
          <Inbox className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-700 mb-2" />
          <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">
            Hozircha birorta murojaat mavjud emas
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <div
              key={lead.id}
              onClick={() => {
                setSelected(lead)
                setNotes(lead.notes ?? '')
              }}
              className="bg-white/90 dark:bg-zinc-950/80 rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 cursor-pointer hover:border-[#10b981]/50 hover:shadow-lg dark:hover:shadow-[0_0_20px_rgba(16,185,129,0.1)] transition-all group"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-extrabold font-manrope text-slate-900 dark:text-white text-base group-hover:text-[#10b981] transition-colors">
                      {lead.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${STATUS_STYLES[lead.status]}`}
                    >
                      {STATUS_LABELS[lead.status]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/5">
                      {SOURCE_ICON[lead.source]}
                      <span>{SOURCE_LABELS[lead.source]}</span>
                    </span>
                  </div>

                  <a
                    href={`tel:${lead.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#10b981] hover:underline mt-0.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{lead.phone}</span>
                  </a>

                  {lead.restaurant_name && (
                    <p className="text-xs text-slate-700 dark:text-zinc-300 mt-1 font-medium">
                      🍽 {lead.restaurant_name}
                    </p>
                  )}

                  {lead.message && (
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-zinc-900/60 p-2 rounded-xl border border-slate-100 dark:border-white/5">
                      "{lead.message}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400 dark:text-zinc-500 shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(lead.created_at).toLocaleDateString('uz-UZ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Lead Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setSelected(null)}
          />
          <div className="relative bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-slate-900 dark:text-white">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#10b981] font-bold">Murojaat Tafsilotlari</span>
                <h3 className="font-extrabold font-manrope text-2xl text-slate-900 dark:text-white mt-0.5">
                  {selected.name}
                </h3>
                <a
                  href={`tel:${selected.phone}`}
                  className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-[#10b981] hover:underline mt-1"
                >
                  <Phone className="w-4 h-4" />
                  <span>{selected.phone}</span>
                </a>
              </div>

              {selected.restaurant_name && (
                <div className="bg-slate-50 dark:bg-zinc-900/80 p-3 rounded-2xl border border-slate-200/60 dark:border-white/5">
                  <p className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 uppercase">Restoran</p>
                  <p className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{selected.restaurant_name}</p>
                </div>
              )}

              {selected.message && (
                <div className="bg-slate-50 dark:bg-zinc-900/80 p-3.5 rounded-2xl border border-slate-200/60 dark:border-white/5">
                  <p className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 uppercase mb-1">Mijoz Xabari</p>
                  <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">{selected.message}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-2">Statusni O'zgartirish</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['new', 'contacted', 'converted', 'rejected'] as LeadStatus[]).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => update.mutate({ id: selected.id, status: s })}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                          selected.status === s
                            ? 'bg-[#10b981] text-black border-emerald-400 shadow-sm font-black'
                            : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">Ichki Izoh (Notes)</p>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Mijoz bilan gaplashildi, narxlar yuborildi..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-[#10b981] transition-all resize-none"
                />
                <button
                  type="button"
                  onClick={() => update.mutate({ id: selected.id, notes })}
                  className="mt-2.5 px-4 py-2 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider transition-all shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                >
                  Izohni Saqlash
                </button>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Ushbu murojaatni o'chirmoqchimisiz?")) remove.mutate(selected.id)
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-2 rounded-xl transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>O'chirish</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors"
                >
                  Yopish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
