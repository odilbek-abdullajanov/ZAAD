import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Inbox,
  Phone,
  Calendar,
  Trash2,
  X,
  MessageSquare,
  Globe,
  Send,
  UserCheck,
} from 'lucide-react'
import { api, type Lead, type LeadStatus } from '../lib/api'

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'Yangi',
  contacted: 'Aloqaga chiqildi',
  converted: 'Mijozga aylandi',
  rejected: 'Rad etildi',
}

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
  contacted: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/40',
  converted: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
  rejected: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/40',
}

const SOURCE_LABELS: Record<string, string> = {
  landing: 'Landing Sahifa',
  bot: 'Telegram Bot',
  direct: "To'g'ridan-to'g'ri",
}

const SOURCE_ICON: Record<string, React.ReactNode> = {
  landing: <Globe className="w-3 h-3" />,
  bot: <Send className="w-3 h-3" />,
  direct: <UserCheck className="w-3 h-3" />,
}

export default function LeadsPage() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<'all' | LeadStatus>('all')
  const [selected, setSelected] = useState<Lead | null>(null)
  const [notes, setNotes] = useState('')

  const { data: leads = [] } = useQuery({
    queryKey: ['leads', filter],
    queryFn: async () => {
      const p = filter === 'all' ? {} : { status: filter }
      return (await api.get<Lead[]>('/super/leads', { params: p })).data
    },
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
      await api.patch(`/super/leads/${id}`, { status, notes })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] })
      qc.invalidateQueries({ queryKey: ['leads-count-new'] })
      setSelected(null)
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

  const counts = {
    all: leads.length,
    new: leads.filter((l) => l.status === 'new').length,
    contacted: leads.filter((l) => l.status === 'contacted').length,
    converted: leads.filter((l) => l.status === 'converted').length,
    rejected: leads.filter((l) => l.status === 'rejected').length,
  }

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Inbox className="w-3.5 h-3.5" />
            <span>Murojaatlar Bo'limi ({leads.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Mijoz Murojaatlari (Lidlar)
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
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
                  ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
                  : 'bg-white/80 dark:bg-stone-900/80 text-[#78716C] dark:text-[#A8A29E] border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              {key === 'all' ? 'Barcha Murojaatlar' : STATUS_LABELS[key]} ({counts[key]})
            </button>
          )
        )}
      </div>

      {leads.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 py-16 text-center shadow-soft-sm">
          <Inbox className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-700 mb-2" />
          <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">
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
              className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-5 cursor-pointer hover:border-[#FFB7B2]/60 hover:shadow-soft-md transition-all group shadow-soft-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-bold text-[#292524] dark:text-[#FDFCF8] text-base group-hover:text-[#FF857F] transition-colors">
                      {lead.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-3 py-0.5 rounded-full border ${STATUS_STYLES[lead.status]}`}
                    >
                      {STATUS_LABELS[lead.status]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[10px] px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-[#78716C] dark:text-stone-300 border border-stone-200 dark:border-stone-700">
                      {SOURCE_ICON[lead.source]}
                      <span>{SOURCE_LABELS[lead.source]}</span>
                    </span>
                  </div>

                  <a
                    href={`tel:${lead.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#292524] dark:text-[#FFB7B2] hover:underline mt-0.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                    <span>{lead.phone}</span>
                  </a>

                  {lead.restaurant_name && (
                    <p className="text-xs text-[#78716C] dark:text-stone-300 mt-1 font-medium">
                      🍽 {lead.restaurant_name}
                    </p>
                  )}

                  {lead.message && (
                    <p className="text-xs text-[#78716C] dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed bg-stone-50 dark:bg-stone-900/60 p-2.5 rounded-2xl border border-stone-100 dark:border-stone-800">
                      "{lead.message}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#78716C] dark:text-stone-400 shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" />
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
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          />
          <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-[#292524] dark:text-white font-outfit">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-900 dark:hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <span className="text-[11px] uppercase text-[#78716C] dark:text-[#A8A29E] font-semibold">Murojaat Tafsilotlari</span>
                <h3 className="font-bold text-2xl text-[#292524] dark:text-[#FDFCF8] mt-0.5">
                  {selected.name}
                </h3>
                <a
                  href={`tel:${selected.phone}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#292524] dark:text-[#FFB7B2] hover:underline mt-1"
                >
                  <Phone className="w-4 h-4 text-stone-400" />
                  <span>{selected.phone}</span>
                </a>
              </div>

              {selected.restaurant_name && (
                <div className="bg-stone-50 dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800">
                  <p className="text-[10px] text-stone-400 uppercase font-semibold">Restoran</p>
                  <p className="font-bold text-sm text-[#292524] dark:text-white mt-0.5">{selected.restaurant_name}</p>
                </div>
              )}

              {selected.message && (
                <div className="bg-stone-50 dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800">
                  <p className="text-[10px] text-stone-400 uppercase mb-1 font-semibold">Mijoz Xabari</p>
                  <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-normal">{selected.message}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-2">Statusni O'zgartirish</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['new', 'contacted', 'converted', 'rejected'] as LeadStatus[]).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => update.mutate({ id: selected.id, status: s })}
                        className={`px-3 py-2 rounded-2xl text-xs font-bold transition-all border ${
                          selected.status === s
                            ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
                            : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">Ichki Izoh (Notes)</p>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Mijoz bilan gaplashildi, narxlar yuborildi..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-none font-outfit"
                />
                <button
                  type="button"
                  onClick={() => update.mutate({ id: selected.id, notes })}
                  className="mt-2.5 px-5 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all shadow-soft active:scale-95 font-outfit"
                >
                  Izohni Saqlash
                </button>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-stone-200/80 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Ushbu murojaatni o'chirmoqchimisiz?")) remove.mutate(selected.id)
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-2 rounded-2xl transition-colors font-outfit"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>O'chirish</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-5 py-2 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-xs font-bold text-stone-700 dark:text-stone-300 transition-colors font-outfit"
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
