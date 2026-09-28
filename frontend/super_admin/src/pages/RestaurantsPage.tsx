import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Building2,
  Power,
  PowerOff,
  Sparkles,
  Phone,
  MapPin,
  Search,
  Zap,
  Eye,
  EyeOff,
  ChefHat,
  Copy,
  Check,
  ExternalLink,
  KeyRound,
} from 'lucide-react'
import { api, type Restaurant } from '../lib/api'
import CredentialsModal from '../components/CredentialsModal'

export function getAdminBaseUrl(): string {
  if (import.meta.env.VITE_ADMIN_BASE_URL) {
    return (import.meta.env.VITE_ADMIN_BASE_URL as string).replace(/\/$/, '')
  }
  if (typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')) {
    return 'https://admin.zaad.uz'
  }
  return 'http://localhost:5173'
}

export function getCustomerBaseUrl(): string {
  if (import.meta.env.VITE_CUSTOMER_BASE_URL) {
    return (import.meta.env.VITE_CUSTOMER_BASE_URL as string).replace(/\/$/, '')
  }
  if (typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')) {
    return 'https://menu.zaad.uz'
  }
  return 'http://localhost:5174'
}

const ADMIN_URL = getAdminBaseUrl()
const CUSTOMER_URL = getCustomerBaseUrl()

interface CreatedCreds {
  restaurant: Restaurant
  admin_username: string
  admin_password: string
}

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
  inactive: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300 border-stone-200 dark:border-stone-700',
  suspended: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/40',
}

export default function RestaurantsPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({})
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const [kitchenResetTarget, setKitchenResetTarget] = useState<Restaurant | null>(null)
  const [kitchenResetForm, setKitchenResetForm] = useState({ new_username: '', new_password: '' })
  const [kitchenResetError, setKitchenResetError] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    description: '',
    tariff: 'starter',
    bot_token: '',
    waiter_bot_token: '',
    phone: '',
    address: '',
    admin_username: '',
    admin_password: '',
    admin_full_name: '',
    kitchen_username: '',
    kitchen_password: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [showAdminPassword, setShowAdminPassword] = useState(false)
  const [createdCreds, setCreatedCreds] = useState<CreatedCreds | null>(null)

  function copyText(text: string, key: string) {
    if (!text) return
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1500)
    })
  }

  function togglePasswordVisibility(id: string) {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }))
  }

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
        kitchen_username: form.kitchen_username.trim() || null,
        kitchen_password: form.kitchen_password.trim() || null,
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
        tariff: 'starter',
        bot_token: '',
        waiter_bot_token: '',
        phone: '',
        address: '',
        admin_username: '',
        admin_password: '',
        admin_full_name: '',
        kitchen_username: '',
        kitchen_password: '',
      })
      setError(null)
    },
    onError: (e: any) => {
      setError(e?.response?.data?.detail || 'Xato yuz berdi')
    },
  })

  const resetKitchen = useMutation({
    mutationFn: async () => {
      if (!kitchenResetTarget) return
      const { data } = await api.post(
        `/super/restaurants/${kitchenResetTarget.id}/kitchen-credentials/reset`,
        {
          new_username: kitchenResetForm.new_username.trim() || null,
          new_password: kitchenResetForm.new_password.trim() || null,
        }
      )
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      setKitchenResetTarget(null)
      setKitchenResetForm({ new_username: '', new_password: '' })
      setKitchenResetError(null)
    },
    onError: (e: any) => {
      setKitchenResetError(e?.response?.data?.detail || "Parolni o'zgartirishda xatolik yuz berdi")
    },
  })

  const syncKitchen = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/super/restaurants/sync-kitchen-credentials')
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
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

  const toggleTariff = useMutation({
    mutationFn: async ({
      id,
      tariff,
    }: {
      id: string
      tariff: 'starter' | 'pro'
    }) => {
      await api.patch(`/super/restaurants/${id}`, { tariff })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      qc.invalidateQueries({ queryKey: ['platform-stats'] })
    },
    onError: (e: any) => {
      alert(e?.response?.data?.detail || "Tarifni o'zgartirishda xatolik yuz berdi")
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
    <div className="space-y-6 font-outfit">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Building2 className="w-3.5 h-3.5" />
            <span>Restoranlar Boshqaruvi ({restaurants.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Barcha Restoranlar
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Platformaga ulangan barcha restoranlar, botlar va admin hisoblari
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            disabled={syncKitchen.isPending}
            onClick={() => syncKitchen.mutate()}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-100/80 hover:bg-amber-200/90 text-amber-900 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 dark:text-amber-200 font-bold text-xs sm:text-sm tracking-wide transition-all shadow-soft active:scale-95 shrink-0 border border-amber-300/50 dark:border-amber-800"
            title="Barcha mavjud restoranlar uchun oshxona akkauntlarini tekshirish va yetishmayotganlarini yaratish"
          >
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{syncKitchen.isPending ? 'Sinxronlanmoqda...' : 'Oshxonalarni sinxronlash'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs sm:text-sm tracking-wide transition-all shadow-soft active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Yangi Restoran</span>
          </button>
        </div>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Restoran nomi, bot yoki manzil bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/95 dark:bg-[#24211E]/95 border border-stone-200/90 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white placeholder-stone-400 dark:placeholder-stone-600 text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all shadow-soft-sm font-outfit"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 py-16 text-center shadow-soft-sm">
          <Building2 className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-700 mb-2" />
          <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">
            {restaurants.length === 0 ? "Hozircha restoran mavjud emas" : "Mos restoran topilmadi"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-5 hover:border-[#FFB7B2]/60 hover:shadow-soft-md transition-all cursor-pointer flex flex-col justify-between group shadow-soft-sm"
              onClick={() => navigate(`/restaurants/${r.id}`)}
            >
              <div>
                <div className="flex items-start gap-3.5">
                  {r.logo_url ? (
                    <img
                      src={r.logo_url}
                      alt=""
                      className="w-12 h-12 rounded-2xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#FFE4E1] flex items-center justify-center text-[#292524] font-bold text-xl shadow-soft-sm shrink-0">
                      🍽
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-[#292524] dark:text-[#FDFCF8] text-base truncate group-hover:text-[#FF857F] transition-colors">
                      {r.name}
                    </h3>
                    {r.bot_username && (
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate">
                        @{r.bot_username}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] px-3 py-1 rounded-full font-semibold border ${
                        STATUS_COLOR[r.status] ?? 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {r.status === 'active' ? 'Faol' : r.status === 'suspended' ? "To'xtatilgan" : r.status}
                    </span>
                    {r.tariff === 'pro' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-[#FFE4E1] text-[#292524] dark:bg-[#FFB7B2]/20 dark:text-[#FFB7B2] border border-[#FFB7B2] shadow-soft-sm">
                        <Zap className="w-3 h-3 text-[#FF857F] fill-current" />
                        Pro
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-medium bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-700">
                        Bepul
                      </span>
                    )}
                  </div>
                </div>

                {r.description && (
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-3 line-clamp-2 leading-relaxed font-normal">
                    {r.description}
                  </p>
                )}

                {(r.phone || r.address) && (
                  <div className="mt-3 space-y-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
                    {r.phone && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{r.phone}</span>
                      </div>
                    )}
                    {r.address && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">{r.address}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Oshxona (Kitchen / Chef) credentials badge & controls */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3.5 p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-amber-950 dark:text-amber-200">
                      <ChefHat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Oshxona (KDS) Kirishi</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setKitchenResetTarget(r)
                        setKitchenResetForm({
                          new_username: r.kitchen_credentials?.username || '',
                          new_password: '',
                        })
                        setKitchenResetError(null)
                      }}
                      className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 hover:underline flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>{r.kitchen_credentials?.password ? "Parol yangilash" : "Parol o'rnatish"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Username */}
                    <div className="flex items-center justify-between bg-white dark:bg-stone-900 px-3 py-1.5 rounded-xl border border-stone-200/80 dark:border-stone-800">
                      <div className="min-w-0 flex-1 mr-1">
                        <span className="text-[10px] text-stone-400 block -mb-0.5">Login:</span>
                        <span className="font-mono text-xs font-semibold text-[#292524] dark:text-stone-200 truncate block">
                          {r.kitchen_credentials?.username || '—'}
                        </span>
                      </div>
                      {r.kitchen_credentials?.username && (
                        <button
                          type="button"
                          onClick={() => copyText(r.kitchen_credentials?.username || '', `user-${r.id}`)}
                          className="p-1 hover:text-[#FF857F] text-stone-400 transition"
                          title="Loginni nusxalash"
                        >
                          {copiedKey === `user-${r.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Password with eye toggle */}
                    <div className="flex items-center justify-between bg-white dark:bg-stone-900 px-3 py-1.5 rounded-xl border border-stone-200/80 dark:border-stone-800">
                      <div className="min-w-0 flex-1 mr-1">
                        <span className="text-[10px] text-stone-400 block -mb-0.5">Parol:</span>
                        <span className="font-mono text-xs font-semibold text-[#292524] dark:text-stone-200 truncate block">
                          {r.kitchen_credentials?.password ? (
                            visiblePasswords[r.id]
                              ? r.kitchen_credentials.password
                              : '••••••'
                          ) : (
                            <span className="text-amber-700 dark:text-amber-300 font-sans text-xs italic font-normal">
                              O'rnatilmagan
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {r.kitchen_credentials?.password && (
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(r.id)}
                            className="p-1 hover:text-[#FF857F] text-stone-400 transition"
                            title={visiblePasswords[r.id] ? "Yashirish" : "Ko'rsatish"}
                          >
                            {visiblePasswords[r.id] ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (r.kitchen_credentials?.password) {
                              copyText(r.kitchen_credentials.password, `pass-${r.id}`)
                            } else {
                              setKitchenResetTarget(r)
                              setKitchenResetForm({
                                new_username: r.kitchen_credentials?.username || '',
                                new_password: '',
                              })
                            }
                          }}
                          className="p-1 hover:text-[#FF857F] text-stone-400 transition"
                          title={r.kitchen_credentials?.password ? "Parolni nusxalash" : "Parol o'rnatish"}
                        >
                          {copiedKey === `pass-${r.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-stone-500 dark:text-stone-400 text-[10px]">
                      Planshet ekrani:
                    </span>
                    <a
                      href={
                        r.kitchen_credentials?.kitchen_url && !r.kitchen_credentials.kitchen_url.includes('localhost')
                          ? r.kitchen_credentials.kitchen_url
                          : `${ADMIN_URL}/standalone/kitchen`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-amber-900 dark:text-amber-300 hover:text-amber-700 dark:hover:text-amber-200"
                    >
                      <span>Oshxonani ochish</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
                {/* Tariff Toggle (Pro / Bepul) */}
                {r.tariff === 'pro' ? (
                  <button
                    type="button"
                    disabled={toggleTariff.isPending}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm(`"${r.name}" restoranini Bepul (Starter) rejimiga o'tkazmoqchimisiz?`)) {
                        toggleTariff.mutate({ id: r.id, tariff: 'starter' })
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 transition-all font-outfit"
                    title="Bepul rejimga o'tkazish"
                  >
                    <span>Bepulga o'tkazish</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={toggleTariff.isPending}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm(`"${r.name}" restoranini PRO rejimiga o'tkazmoqchimisiz?\n(Cheksiz stollar va alohida xonalar faollashadi)`)) {
                        toggleTariff.mutate({ id: r.id, tariff: 'pro' })
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FFE4E1] hover:bg-[#FFB7B2] text-[#292524] border border-[#FFB7B2] shadow-soft-sm transition-all font-outfit"
                    title="Pro rejimga o'tkazish"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current text-[#FF857F]" />
                    <span>Pro ga o'tkazish</span>
                  </button>
                )}

                {/* Status Toggle */}
                {r.status === 'active' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm(`"${r.name}" restoranini to'xtatmoqchimisiz?`))
                        toggleStatus.mutate({ id: r.id, status: 'suspended' })
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40 transition-all font-outfit"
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
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#E8EFE8] hover:bg-[#d8e3d8] text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700 transition-all font-outfit"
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
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setAdding(false)}
          />
          <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-[#292524] dark:text-white font-outfit">
            <div className="p-6 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-xl text-[#292524] dark:text-[#FDFCF8]">
                  Yangi Restoran Qo'shish
                </h2>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                  Restoran parametrlari va admin hisobi
                </p>
              </div>
            </div>

            <form onSubmit={onSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Restoran Nomi *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="Masalan: Sultan Lounge"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Tarif Rejimi *
                </label>
                <select
                  value={form.tariff}
                  onChange={(e) => setForm({ ...form, tariff: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit font-medium"
                >
                  <option value="starter">Bepul (Starter - max 10 stol)</option>
                  <option value="pro">⚡ Pro Restoran (Cheksiz stollar, xonalar)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Tavsif
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={2}
                  placeholder="Restoran haqida qisqacha ma'lumot..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-none font-outfit"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Mijozlar Telegram Bot Token *
                </label>
                <input
                  type="text"
                  value={form.bot_token}
                  onChange={(e) => setForm({ ...form, bot_token: e.target.value })}
                  required
                  placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Ofitsiant Bot Token (Ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={form.waiter_bot_token}
                  onChange={(e) => setForm({ ...form, waiter_bot_token: e.target.value })}
                  placeholder="8861532345:AAHH2w..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    Telefon Raqami
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    Manzil
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Toshkent sh., Amir Temur ko'chasi"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800">
                <p className="text-xs font-semibold text-[#292524] dark:text-[#FFB7B2] mb-3">
                  🔐 Restoran Admin Hisobi
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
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
                      className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                      Admin Parol *
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminPassword ? 'text' : 'password'}
                        value={form.admin_password}
                        onChange={(e) =>
                          setForm({ ...form, admin_password: e.target.value })
                        }
                        required
                        minLength={6}
                        placeholder="••••••••"
                        className="w-full px-4 pr-10 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword((prev) => !prev)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition focus:outline-none"
                        title={showAdminPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                      >
                        {showAdminPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                      Admin To'liq Ismi
                    </label>
                    <input
                      type="text"
                      value={form.admin_full_name}
                      onChange={(e) =>
                        setForm({ ...form, admin_full_name: e.target.value })
                      }
                      placeholder="Anvar Qodirov"
                      className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                    />
                  </div>
                </div>

                {/* Optional Kitchen Credentials */}
                <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">
                    <ChefHat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Oshxona (KDS) Hisobi (ixtiyoriy, avtomatik yaratiladi)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                        Oshxona Logini
                      </label>
                      <input
                        type="text"
                        value={form.kitchen_username}
                        onChange={(e) =>
                          setForm({ ...form, kitchen_username: e.target.value })
                        }
                        placeholder="chef_sultan (avto)"
                        className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs font-mono focus:outline-none focus:border-[#FFB7B2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                        Oshxona Paroli
                      </label>
                      <input
                        type="text"
                        value={form.kitchen_password}
                        onChange={(e) =>
                          setForm({ ...form, kitchen_password: e.target.value })
                        }
                        placeholder="chef1234 (avto)"
                        className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs font-mono focus:outline-none focus:border-[#FFB7B2]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 text-xs rounded-2xl p-3.5 font-medium">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="flex-1 py-3 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-all font-outfit"
                >
                  Bekor Qilish
                </button>
                <button
                  type="submit"
                  disabled={create.isPending}
                  className="flex-1 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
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
          kitchenCredentials={createdCreds.restaurant.kitchen_credentials}
          adminBaseUrl={ADMIN_URL}
          customerBaseUrl={CUSTOMER_URL}
          onClose={() => setCreatedCreds(null)}
        />
      )}

      {/* Kitchen Password Reset Modal */}
      {kitchenResetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setKitchenResetTarget(null)}
          />
          <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-sm w-full p-6 z-10 text-[#292524] dark:text-white font-outfit space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-center justify-center text-amber-800 dark:text-amber-300">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8]">
                  Oshxona Parolini Yangilash
                </h3>
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  {kitchenResetTarget.name}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Oshxona Logini
                </label>
                <input
                  type="text"
                  value={kitchenResetForm.new_username}
                  onChange={(e) =>
                    setKitchenResetForm({ ...kitchenResetForm, new_username: e.target.value })
                  }
                  placeholder="chef_nomi"
                  className="w-full px-4 py-2 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs font-mono focus:outline-none focus:border-[#FFB7B2]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                    Yangi Parol
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const gen = `chef${Math.floor(1000 + Math.random() * 9000)}`
                      setKitchenResetForm({ ...kitchenResetForm, new_password: gen })
                    }}
                    className="text-[11px] font-semibold text-[#FF857F] hover:underline"
                  >
                    Avto-yaratish
                  </button>
                </div>
                <input
                  type="text"
                  value={kitchenResetForm.new_password}
                  onChange={(e) =>
                    setKitchenResetForm({ ...kitchenResetForm, new_password: e.target.value })
                  }
                  placeholder="Kamida 6 belgi (masalan: chef5821)"
                  className="w-full px-4 py-2 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs font-mono focus:outline-none focus:border-[#FFB7B2]"
                />
              </div>
            </div>

            {kitchenResetError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {kitchenResetError}
              </p>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setKitchenResetTarget(null)}
                className="flex-1 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-all font-outfit"
              >
                Bekor Qilish
              </button>
              <button
                type="button"
                onClick={() => resetKitchen.mutate()}
                disabled={resetKitchen.isPending || (kitchenResetForm.new_password.length > 0 && kitchenResetForm.new_password.length < 6)}
                className="flex-1 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
              >
                {resetKitchen.isPending ? 'Yangilanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
