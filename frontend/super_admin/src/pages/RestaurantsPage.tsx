import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Building2, Power, PowerOff, Sparkles, Phone, MapPin, Search } from 'lucide-react'
import { api, type Restaurant } from '../lib/api'
import CredentialsModal from '../components/CredentialsModal'

const ADMIN_URL =
  (import.meta.env.VITE_ADMIN_BASE_URL as string | undefined) ||
  'http://localhost:5173'
const CUSTOMER_URL =
  (import.meta.env.VITE_CUSTOMER_BASE_URL as string | undefined) ||
  'http://localhost:5174'

interface CreatedCreds {
  restaurant: Restaurant
  admin_username: string
  admin_password: string
}

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  inactive: 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/5',
  suspended: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
}

export default function RestaurantsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({
    name: '',
    description: '',
    bot_token: '',
    waiter_bot_token: '',
    phone: '',
    address: '',
    admin_username: '',
    admin_password: '',
    admin_full_name: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [createdCreds, setCreatedCreds] = useState<CreatedCreds | null>(null)

  const { data: restaurants = [] } = useQuery({
    queryKey: ['restaurants'],
    queryFn: async () => (await api.get<Restaurant[]>('/super/restaurants')).data,
    refetchInterval: 10000,
  })

  const create = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<Restaurant>('/super/restaurants', {
        ...form,
        waiter_bot_token: form.waiter_bot_token.trim() || null,
        default_language: 'uz',
      })
      return data
    },
    onSuccess: (resto) => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      qc.invalidateQueries({ queryKey: ['platform-stats'] })
      setAdding(false)
      setCreatedCreds({
        restaurant: resto,
        admin_username: form.admin_username,
        admin_password: form.admin_password,
      })
      setForm({
        name: '',
        description: '',
        bot_token: '',
        waiter_bot_token: '',
        phone: '',
        address: '',
        admin_username: '',
        admin_password: '',
        admin_full_name: '',
      })
      setError(null)
    },
    onError: (e: any) => {
      setError(e?.response?.data?.detail || 'Xato yuz berdi')
    },
  })

  const toggleStatus = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string
      status: 'active' | 'suspended'
    }) => {
      await api.patch(`/super/restaurants/${id}`, { status })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      qc.invalidateQueries({ queryKey: ['platform-stats'] })
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    create.mutate()
  }

  const filtered = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.bot_username && r.bot_username.toLowerCase().includes(search.toLowerCase())) ||
      (r.address && r.address.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Building2 className="w-3.5 h-3.5" />
            <span>RESTORANLAR BOSHQARUVI ({restaurants.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Barcha Restoranlar
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Platformaga ulangan barcha restoranlar, botlar va admin hisoblari
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)] shrink-0"
        >
          <Plus className="w-4 h-4 text-black stroke-[3]" />
          <span>Yangi Restoran</span>
        </button>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Restoran nomi, bot yoki manzil bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all shadow-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 py-16 text-center shadow-sm">
          <Building2 className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-700 mb-2" />
          <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">
            {restaurants.length === 0 ? "Hozircha restoran mavjud emas" : "Mos restoran topilmadi"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-5 hover:border-[#10b981]/50 hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(16,185,129,0.12)] transition-all cursor-pointer flex flex-col justify-between group"
              onClick={() => navigate(`/restaurants/${r.id}`)}
            >
              <div>
                <div className="flex items-start gap-3.5">
                  {r.logo_url ? (
                    <img
                      src={r.logo_url}
                      alt=""
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-white/10 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-black font-extrabold text-xl shadow-md shrink-0">
                      🍽
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold font-manrope text-slate-900 dark:text-white text-base truncate group-hover:text-[#10b981] transition-colors">
                      {r.name}
                    </h3>
                    {r.bot_username && (
                      <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 truncate">
                        @{r.bot_username}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                      STATUS_COLOR[r.status] ?? 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {r.status === 'active' ? 'Faol' : r.status === 'suspended' ? "To'xtatilgan" : r.status}
                  </span>
                </div>

                {r.description && (
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-3 line-clamp-2 leading-relaxed">
                    {r.description}
                  </p>
                )}

                {(r.phone || r.address) && (
                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-zinc-400">
                    {r.phone && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{r.phone}</span>
                      </div>
                    )}
                    {r.address && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{r.address}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
                {r.status === 'active' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm(`"${r.name}" restoranini to'xtatmoqchimisiz?`))
                        toggleStatus.mutate({ id: r.id, status: 'suspended' })
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 transition-all"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>To'xtatish</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleStatus.mutate({ id: r.id, status: 'active' })
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 transition-all"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>Faollashtirish</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Restaurant Modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setAdding(false)}
          />
          <div className="relative bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-slate-900 dark:text-white">
            <div className="p-6 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold font-manrope text-xl text-slate-900 dark:text-white">
                  Yangi Restoran Qo'shish
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Restoran parametrlari va admin hisobi
                </p>
              </div>
            </div>

            <form onSubmit={onSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Restoran Nomi *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="Masalan: Sultan Lounge"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Tavsif
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={2}
                  placeholder="Restoran haqida qisqacha ma'lumot..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Mijozlar Telegram Bot Token *
                </label>
                <input
                  type="text"
                  value={form.bot_token}
                  onChange={(e) => setForm({ ...form, bot_token: e.target.value })}
                  required
                  placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Ofitsiant Bot Token (Ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={form.waiter_bot_token}
                  onChange={(e) => setForm({ ...form, waiter_bot_token: e.target.value })}
                  placeholder="8861532345:AAHH2w..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    Telefon Raqami
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    Manzil
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Toshkent sh., Amir Temur ko'chasi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200/80 dark:border-white/10">
                <p className="text-xs font-mono uppercase font-bold text-[#10b981] mb-3">
                  🔐 Restoran Admin Hisobi
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                      Admin Login *
                    </label>
                    <input
                      type="text"
                      value={form.admin_username}
                      onChange={(e) =>
                        setForm({ ...form, admin_username: e.target.value })
                      }
                      required
                      minLength={3}
                      placeholder="admin_sultan"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:border-[#10b981] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                      Admin Parol *
                    </label>
                    <input
                      type="password"
                      value={form.admin_password}
                      onChange={(e) =>
                        setForm({ ...form, admin_password: e.target.value })
                      }
                      required
                      minLength={6}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:border-[#10b981] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                      Admin To'liq Ismi
                    </label>
                    <input
                      type="text"
                      value={form.admin_full_name}
                      onChange={(e) =>
                        setForm({ ...form, admin_full_name: e.target.value })
                      }
                      placeholder="Anvar Qodirov"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs rounded-xl p-3">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-all uppercase"
                >
                  Bekor Qilish
                </button>
                <button
                  type="submit"
                  disabled={create.isPending}
                  className="flex-1 py-3 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                >
                  {create.isPending ? 'Yaratilmoqda...' : 'Yaratish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createdCreds && (
        <CredentialsModal
          open={!!createdCreds}
          restaurant={createdCreds.restaurant}
          adminUsername={createdCreds.admin_username}
          adminPassword={createdCreds.admin_password}
          adminBaseUrl={ADMIN_URL}
          customerBaseUrl={CUSTOMER_URL}
          onClose={() => setCreatedCreds(null)}
        />
      )}
    </div>
  )
}
