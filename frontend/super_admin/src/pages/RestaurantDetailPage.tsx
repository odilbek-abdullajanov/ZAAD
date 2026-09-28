import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  DollarSign,
  KeyRound,
  Phone,
  MapPin,
  RefreshCw,
  ShoppingCart,
  Trash2,
  User,
  Building2,
  Edit3,
  Bot,
  Zap,
  ChefHat,
  Copy,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react'
import { api, type Restaurant, type RestaurantStatsApi } from '../lib/api'
import CredentialsModal from '../components/CredentialsModal'

const ADMIN_URL =
  (import.meta.env.VITE_ADMIN_BASE_URL as string | undefined) ||
  (typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')
    ? 'https://admin.zaad.uz'
    : 'http://localhost:5173')
const CUSTOMER_URL =
  (import.meta.env.VITE_CUSTOMER_BASE_URL as string | undefined) ||
  (typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')
    ? 'https://menu.zaad.uz'
    : 'http://localhost:5174')

interface AdminUserInfo {
  id: string
  username: string
  full_name: string | null
  role: string
  is_active: boolean
}

function formatMoney(value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(num)) return '0'
  return num.toLocaleString('ru-RU').replace(/,/g, ' ')
}

export default function RestaurantDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: resto } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: async () =>
      (await api.get<Restaurant>(`/super/restaurants/${id}`)).data,
    enabled: !!id,
  })

  const { data: stats } = useQuery({
    queryKey: ['restaurant-stats', id],
    queryFn: async () =>
      (await api.get<RestaurantStatsApi>(`/super/restaurants/${id}/stats`)).data,
    enabled: !!id,
  })

  const remove = useMutation({
    mutationFn: async () => {
      await api.delete(`/super/restaurants/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      navigate('/restaurants')
    },
  })

  const [reloadMsg, setReloadMsg] = useState<string | null>(null)
  const reloadBot = useMutation({
    mutationFn: async () => {
      await api.post(`/super/restaurants/${id}/reload-bot`)
    },
    onSuccess: () => {
      setReloadMsg("✅ Bot qayta yuklash buyrug'i yuborildi (~5 sek)")
      setTimeout(() => setReloadMsg(null), 4000)
    },
    onError: (e: any) => {
      setReloadMsg(
        '❌ ' + (e?.response?.data?.detail || 'Bot qayta yuklash xatosi')
      )
      setTimeout(() => setReloadMsg(null), 4000)
    },
  })

  const { data: admins = [] } = useQuery({
    queryKey: ['restaurant-admins', id],
    queryFn: async () =>
      (await api.get<AdminUserInfo[]>(`/super/restaurants/${id}/admins`)).data,
    enabled: !!id,
  })

  const [resetTarget, setResetTarget] = useState<AdminUserInfo | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetCreds, setResetCreds] = useState<{
    username: string
    password: string
  } | null>(null)

  const [showKitchenPassword, setShowKitchenPassword] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [kitchenResetModal, setKitchenResetModal] = useState(false)
  const [kitchenUsername, setKitchenUsername] = useState('')
  const [kitchenPassword, setKitchenPassword] = useState('')
  const [kitchenError, setKitchenError] = useState<string | null>(null)

  function copyText(text: string, key: string) {
    if (!text) return
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1500)
    })
  }

  const resetKitchenCreds = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(
        `/super/restaurants/${id}/kitchen-credentials/reset`,
        {
          new_username: kitchenUsername.trim() || null,
          new_password: kitchenPassword.trim() || null,
        }
      )
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant', id] })
      qc.invalidateQueries({ queryKey: ['restaurant-admins', id] })
      setKitchenResetModal(false)
      setKitchenPassword('')
      setKitchenError(null)
    },
    onError: (e: any) => {
      setKitchenError(e?.response?.data?.detail || "Parolni yangilashda xato yuz berdi")
    },
  })

  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    tariff: 'starter',
    waiter_bot_token: '',
    phone: '',
    address: '',
  })
  const [error, setError] = useState<string | null>(null)

  const updateResto = useMutation({
    mutationFn: async () => {
      await api.patch(`/super/restaurants/${id}`, {
        name: editForm.name,
        description: editForm.description || null,
        tariff: editForm.tariff || 'starter',
        waiter_bot_token: editForm.waiter_bot_token.trim() || null,
        phone: editForm.phone || null,
        address: editForm.address || null,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant', id] })
      qc.invalidateQueries({ queryKey: ['restaurants'] })
      setEditing(false)
      setError(null)
    },
    onError: (e: any) => {
      setError(e?.response?.data?.detail || 'Xato yuz berdi')
    },
  })

  const changeTariff = useMutation({
    mutationFn: async (newTariff: 'starter' | 'pro') => {
      await api.patch(`/super/restaurants/${id}`, { tariff: newTariff })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant', id] })
      qc.invalidateQueries({ queryKey: ['restaurants'] })
    },
    onError: (e: any) => {
      alert(e?.response?.data?.detail || "Tarifni o'zgartirishda xatolik yuz berdi")
    },
  })

  const resetPassword = useMutation({
    mutationFn: async () => {
      if (!resetTarget) throw new Error('Admin tanlanmagan')
      const { data } = await api.post<{ username: string; new_password: string }>(
        `/super/restaurants/${id}/admins/${resetTarget.id}/reset-password`,
        { new_password: newPassword }
      )
      return data
    },
    onSuccess: (data) => {
      setResetCreds({ username: data.username, password: data.new_password })
      setResetTarget(null)
      setNewPassword('')
      qc.invalidateQueries({ queryKey: ['restaurant-admins', id] })
    },
  })

  if (!resto) {
    return (
      <div className="flex items-center justify-center p-16 text-stone-500 font-medium text-sm font-outfit">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-[#FFB7B2]" />
        Restoran ma'lumotlari yuklanmoqda...
      </div>
    )
  }

  return (
    <div className="space-y-6 font-outfit">
      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate('/restaurants')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] hover:text-[#292524] dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Restoranlar ro'yxatiga qaytish</span>
      </button>

      {/* Main Restaurant Info Card */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 p-6 sm:p-8 shadow-soft-sm backdrop-blur-xl">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5 flex-1">
            {resto.logo_url ? (
              <img
                src={resto.logo_url}
                alt=""
                className="w-20 h-20 rounded-2xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#FFE4E1] flex items-center justify-center text-[#292524] text-3xl shadow-soft-sm shrink-0">
                🍽
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
                  {resto.name}
                </h1>
                <span
                  className={`text-[11px] px-3 py-1 rounded-full font-semibold border ${
                    resto.status === 'active'
                      ? 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40'
                  }`}
                >
                  {resto.status === 'active' ? 'Faol' : "To'xtatilgan"}
                </span>

                {/* Tariff badge & quick toggle */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {resto.tariff === 'pro' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] px-3 py-1 rounded-full font-bold bg-[#FFE4E1] text-[#292524] dark:bg-[#FFB7B2]/20 dark:text-[#FFB7B2] border border-[#FFB7B2] shadow-soft-sm">
                      <Zap className="w-3.5 h-3.5 text-[#FF857F] fill-current" />
                      Pro Restoran
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] px-3 py-1 rounded-full font-semibold bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-700">
                      Bepul (Starter)
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={changeTariff.isPending}
                    onClick={() => {
                      const target = resto.tariff === 'pro' ? 'starter' : 'pro'
                      const msg = target === 'pro'
                        ? `"${resto.name}" restoranini PRO rejimiga o'tkazmoqchimisiz?\n(Cheksiz stollar va alohida xonalar ochiladi)`
                        : `"${resto.name}" restoranini Bepul (Starter) rejimiga o'tkazmoqchimisiz?`
                      if (confirm(msg)) {
                        changeTariff.mutate(target)
                      }
                    }}
                    className="text-[11px] font-bold px-3 py-1 rounded-full border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 transition active:scale-95 flex items-center gap-1"
                  >
                    {resto.tariff === 'pro' ? "Bepulga o'tkazish" : "⚡ Pro ga o'tkazish"}
                  </button>
                </div>
              </div>

              {resto.bot_username && (
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  Mijozlar Telegram boti:{' '}
                  <a
                    href={`https://t.me/${resto.bot_username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#292524] dark:text-[#FFB7B2] hover:underline font-bold"
                  >
                    @{resto.bot_username}
                  </a>
                </p>
              )}
              {resto.waiter_bot_username && (
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                  Ofitsiantlar boti:{' '}
                  <a
                    href={`https://t.me/${resto.waiter_bot_username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#292524] dark:text-[#FFB7B2] hover:underline font-bold"
                  >
                    @{resto.waiter_bot_username}
                  </a>
                </p>
              )}

              {resto.description && (
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-2.5 leading-relaxed font-normal">
                  {resto.description}
                </p>
              )}

              <div className="flex flex-wrap gap-4 mt-3 text-xs text-[#78716C] dark:text-[#A8A29E]">
                {resto.phone && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                    {resto.phone}
                  </span>
                )}
                {resto.address && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-stone-400" />
                    <span className="truncate">{resto.address}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditForm({
                name: resto.name,
                description: resto.description || '',
                tariff: resto.tariff || 'starter',
                waiter_bot_token: resto.waiter_bot_token || '',
                phone: resto.phone || '',
                address: resto.address || '',
              })
              setEditing(true)
              setError(null)
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-[#292524] dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700 text-xs font-bold transition-all shadow-soft-sm shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Tahrirlash</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-6 shadow-soft-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFEDF4] border border-stone-200 dark:border-stone-700 flex items-center justify-center text-[#292524] shadow-soft-sm">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                Jami Buyurtmalar
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] mt-0.5 tracking-tight">
                {stats?.total_orders ?? '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-6 shadow-soft-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFE4E1] border border-[#FFB7B2]/40 flex items-center justify-center text-[#292524] shadow-soft-sm">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">
                Jami Tushum
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] mt-0.5 tracking-tight">
                {stats ? `${formatMoney(stats.total_revenue)} so'm` : '0 so\'m'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bot Management Panel */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-6 shadow-soft-sm">
        <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
          <Bot className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
          <span>Telegram Bot Boshqaruvi</span>
        </h3>
        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-1 leading-relaxed">
          Telegram bot javob bermasa yoki yangi menyu o'rnatilganda botni majburiy qayta yuklang.
        </p>
        <button
          type="button"
          onClick={() => reloadBot.mutate()}
          disabled={reloadBot.isPending || resto.status !== 'active'}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95"
        >
          <RefreshCw
            className={`w-4 h-4 ${reloadBot.isPending ? 'animate-spin' : ''}`}
          />
          <span>{reloadBot.isPending ? 'Yuborilmoqda...' : "Botni Qayta Yuklash"}</span>
        </button>
        {reloadMsg && (
          <p className="mt-2.5 text-xs font-semibold text-stone-700 dark:text-stone-300">
            {reloadMsg}
          </p>
        )}
      </div>

      {/* Kitchen / Chef Credentials Card */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-6 shadow-soft-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] flex items-center justify-center text-[#292524] shadow-soft-sm">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2">
                <span>Oshxona va Oshpaz Hisobi (KDS)</span>
              </h3>
              <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                Oshpazlar buyurtmalarni qabul qilish va pishirish navbati uchun maxsus hisob
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setKitchenUsername(resto.kitchen_credentials?.username || '')
                setKitchenPassword('')
                setKitchenError(null)
                setKitchenResetModal(true)
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] hover:bg-stone-100 dark:hover:bg-stone-700 transition-all shadow-soft-sm shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FFB7B2]" />
              <span>{resto.kitchen_credentials?.password ? "Parolni o'zgartirish" : "Parol o'rnatish"}</span>
            </button>
            <a
              href={
                resto.kitchen_credentials?.kitchen_url && !resto.kitchen_credentials.kitchen_url.includes('localhost')
                  ? resto.kitchen_credentials.kitchen_url
                  : `${ADMIN_URL}/standalone/kitchen`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold shadow-soft transition-all shrink-0"
            >
              <span>Ekranni Ochish</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Credentials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Standalone URL */}
          <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1">
            <span className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wider block">
              Oshxona Ekrani Havolasi
            </span>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <code className="text-xs font-mono text-[#292524] dark:text-stone-200 truncate">
                {resto.kitchen_credentials?.kitchen_url && !resto.kitchen_credentials.kitchen_url.includes('localhost')
                  ? resto.kitchen_credentials.kitchen_url
                  : `${ADMIN_URL}/standalone/kitchen`}
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    resto.kitchen_credentials?.kitchen_url && !resto.kitchen_credentials.kitchen_url.includes('localhost')
                      ? resto.kitchen_credentials.kitchen_url
                      : `${ADMIN_URL}/standalone/kitchen`,
                    'url'
                  )
                }
                className="p-1 hover:text-[#FF857F] text-stone-400 shrink-0"
                title="Havolani nusxalash"
              >
                {copiedKey === 'url' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Kitchen Username */}
          <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1">
            <span className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wider block">
              Oshxona Logini
            </span>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <code className="text-xs font-mono font-bold text-[#292524] dark:text-white truncate">
                {resto.kitchen_credentials?.username || '—'}
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    resto.kitchen_credentials?.username || `chef_${resto.name.toLowerCase()}`,
                    'user'
                  )
                }
                className="p-1 hover:text-[#FF857F] text-stone-400 shrink-0"
                title="Loginni nusxalash"
              >
                {copiedKey === 'user' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Kitchen Password */}
          <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1">
            <span className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wider block">
              Oshxona Paroli
            </span>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <code className="text-xs font-mono font-bold text-[#292524] dark:text-[#FFB7B2] truncate">
                {resto.kitchen_credentials?.password ? (
                  showKitchenPassword
                    ? resto.kitchen_credentials.password
                    : '••••••••'
                ) : (
                  <span className="text-amber-700 dark:text-amber-300 font-sans text-xs italic font-normal">
                    O'rnatilmagan
                  </span>
                )}
              </code>
              <div className="flex items-center gap-1 shrink-0">
                {resto.kitchen_credentials?.password && (
                  <button
                    type="button"
                    onClick={() => setShowKitchenPassword((prev) => !prev)}
                    className="p-1 hover:text-[#FF857F] text-stone-400"
                    title={showKitchenPassword ? "Yashirish" : "Ko'rsatish"}
                  >
                    {showKitchenPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (resto.kitchen_credentials?.password) {
                      copyText(resto.kitchen_credentials.password, 'pass')
                    } else {
                      setKitchenUsername(resto.kitchen_credentials?.username || '')
                      setKitchenPassword('')
                      setKitchenError(null)
                      setKitchenResetModal(true)
                    }
                  }}
                  className="p-1 hover:text-[#FF857F] text-stone-400"
                  title={resto.kitchen_credentials?.password ? "Parolni nusxalash" : "Parol o'rnatish"}
                >
                  {copiedKey === 'pass' ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Admins List */}
      <div className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-6 shadow-soft-sm">
        <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-[#292524] dark:text-[#FFB7B2]" />
          <span>Restoran Adminlari ({admins.length})</span>
        </h3>

        {admins.length === 0 ? (
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">Hozircha admin biriktirilmagan</p>
        ) : (
          <div className="space-y-2.5">
            {admins.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-3.5"
              >
                <div className="min-w-0">
                  <p className="font-bold text-xs text-[#292524] dark:text-white truncate">
                    {a.full_name || a.username}
                  </p>
                  <p className="text-[11px] text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                    @{a.username} · <span className="uppercase font-semibold text-[#292524] dark:text-[#FFB7B2]">{a.role}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetTarget(a)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold text-[#292524] dark:text-[#FDFCF8] hover:bg-stone-100 dark:hover:bg-stone-700 transition-all shadow-soft-sm"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#FFB7B2]" />
                  <span>Parol yangilash</span>
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 text-xs text-[#78716C] dark:text-[#A8A29E]">
          <p>Admin panel kirish: <code className="text-[#292524] dark:text-[#FFB7B2] font-semibold">{ADMIN_URL}/login</code></p>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50/50 dark:bg-rose-950/20 rounded-[1.75rem] border border-rose-200 dark:border-rose-900/40 p-6 shadow-soft-sm">
        <h3 className="font-bold text-base text-rose-700 dark:text-rose-400">
          ⚠️ Xavfli Zona
        </h3>
        <p className="text-xs text-rose-600/80 dark:text-rose-300/80 mt-1 leading-relaxed font-medium">
          Restoranni o'chirish barcha taomlar, stollar, xodimlar va buyurtmalar tarixini qaytarib bo'lmas darajada yo'q qiladi.
        </p>
        <button
          type="button"
          onClick={() => {
            if (
              confirm(
                `"${resto.name}" restoranini butunlay o'chirishni xohlaysizmi? Buyurtmalar, menyu, foydalanuvchilar — barchasi yo'qoladi.`
              )
            )
              remove.mutate()
          }}
          disabled={remove.isPending}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95"
        >
          <Trash2 className="w-4 h-4" />
          <span>Restoranni O'chirish</span>
        </button>
      </div>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setResetTarget(null)}
          />
          <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-sm w-full p-6 z-10 text-[#292524] dark:text-white font-outfit">
            <h3 className="font-bold text-lg text-[#292524] dark:text-[#FDFCF8]">
              Parol Yangilash
            </h3>
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
              @{resetTarget.username} uchun yangi parol
            </p>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Yangi parol (kamida 6 belgi)"
              minLength={6}
              className="w-full mt-4 px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
            />
            {resetPassword.error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-2 font-medium">
                {(resetPassword.error as any)?.response?.data?.detail ||
                  'Xato yuz berdi'}
              </p>
            )}
            <div className="flex gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex-1 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-all font-outfit"
              >
                Bekor Qilish
              </button>
              <button
                type="button"
                onClick={() => resetPassword.mutate()}
                disabled={newPassword.length < 6 || resetPassword.isPending}
                className="flex-1 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
              >
                {resetPassword.isPending ? 'Yangilanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kitchen Password Reset Modal */}
      {kitchenResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setKitchenResetModal(false)}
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
                  {resto.name}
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
                  value={kitchenUsername}
                  onChange={(e) => setKitchenUsername(e.target.value)}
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
                      setKitchenPassword(gen)
                    }}
                    className="text-[11px] font-semibold text-[#FF857F] hover:underline"
                  >
                    Avto-yaratish
                  </button>
                </div>
                <input
                  type="text"
                  value={kitchenPassword}
                  onChange={(e) => setKitchenPassword(e.target.value)}
                  placeholder="Kamida 6 belgi (masalan: chef5821)"
                  className="w-full px-4 py-2 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs font-mono focus:outline-none focus:border-[#FFB7B2]"
                />
              </div>
            </div>

            {kitchenError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {kitchenError}
              </p>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setKitchenResetModal(false)}
                className="flex-1 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-all font-outfit"
              >
                Bekor Qilish
              </button>
              <button
                type="button"
                onClick={() => resetKitchenCreds.mutate()}
                disabled={
                  resetKitchenCreds.isPending ||
                  (kitchenPassword.length > 0 && kitchenPassword.length < 6)
                }
                className="flex-1 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
              >
                {resetKitchenCreds.isPending ? 'Yangilanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Restaurant Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
            onClick={() => setEditing(false)}
          />
          <div className="relative bg-[#FDFCF8] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-[2.5rem] shadow-soft-xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-[#292524] dark:text-white font-outfit">
            <div className="p-6 border-b border-stone-200/80 dark:border-stone-800">
              <h2 className="font-bold text-xl text-[#292524] dark:text-[#FDFCF8]">
                Restoranni Tahrirlash
              </h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                updateResto.mutate()
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Nomi *
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Tarif Rejimi *
                </label>
                <select
                  value={editForm.tariff}
                  onChange={(e) => setEditForm({ ...editForm, tariff: e.target.value })}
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
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all resize-none font-outfit"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                  Ofitsiant Bot Token
                </label>
                <input
                  type="text"
                  value={editForm.waiter_bot_token}
                  onChange={(e) => setEditForm({ ...editForm, waiter_bot_token: e.target.value })}
                  placeholder="8861532345:AAHH2w..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-xs focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    Telefon
                  </label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
                    Manzil
                  </label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-[#292524] dark:text-white text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
                  />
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
                  onClick={() => setEditing(false)}
                  className="flex-1 py-3 rounded-2xl border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-900 transition-all font-outfit"
                >
                  Bekor Qilish
                </button>
                <button
                  type="submit"
                  disabled={updateResto.isPending}
                  className="flex-1 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] text-xs font-bold tracking-wide transition-all disabled:opacity-50 shadow-soft active:scale-95 font-outfit"
                >
                  {updateResto.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetCreds && resto && (
        <CredentialsModal
          open={!!resetCreds}
          restaurant={resto}
          adminUsername={resetCreds.username}
          adminPassword={resetCreds.password}
          adminBaseUrl={ADMIN_URL}
          customerBaseUrl={CUSTOMER_URL}
          onClose={() => setResetCreds(null)}
        />
      )}
    </div>
  )
}
