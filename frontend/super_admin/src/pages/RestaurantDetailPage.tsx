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
} from 'lucide-react'
import { api, type Restaurant, type RestaurantStatsApi } from '../lib/api'
import CredentialsModal from '../components/CredentialsModal'

const ADMIN_URL =
  (import.meta.env.VITE_ADMIN_BASE_URL as string | undefined) ||
  'http://localhost:5173'
const CUSTOMER_URL =
  (import.meta.env.VITE_CUSTOMER_BASE_URL as string | undefined) ||
  'http://localhost:5174'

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

  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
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
        waiter_bot_token: editForm.waiter_bot_token.trim() || null,
        phone: editForm.phone || null,
        address: editForm.address || null,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['restaurant', id] })
      setEditing(false)
      setError(null)
    },
    onError: (e: any) => {
      setError(e?.response?.data?.detail || 'Xato yuz berdi')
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
      <div className="flex items-center justify-center p-16 text-slate-500 dark:text-zinc-400 font-mono text-sm">
        <RefreshCw className="w-5 h-5 animate-spin mr-2" />
        Restoran ma'lumotlari yuklanmoqda...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate('/restaurants')}
        className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Restoranlar ro'yxatiga qaytish</span>
      </button>

      {/* Main Restaurant Info Card */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 sm:p-8 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5 flex-1">
            {resto.logo_url ? (
              <img
                src={resto.logo_url}
                alt=""
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-white/10 shrink-0"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-black text-3xl shadow-lg shrink-0">
                🍽
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap mb-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
                  {resto.name}
                </h1>
                <span
                  className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                    resto.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  }`}
                >
                  {resto.status === 'active' ? 'Faol' : "To'xtatilgan"}
                </span>
              </div>

              {resto.bot_username && (
                <p className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                  Mijozlar Telegram boti:{' '}
                  <a
                    href={`https://t.me/${resto.bot_username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#10b981] hover:underline font-bold"
                  >
                    @{resto.bot_username}
                  </a>
                </p>
              )}
              {resto.waiter_bot_username && (
                <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                  Ofitsiantlar boti:{' '}
                  <a
                    href={`https://t.me/${resto.waiter_bot_username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#10b981] hover:underline font-bold"
                  >
                    @{resto.waiter_bot_username}
                  </a>
                </p>
              )}

              {resto.description && (
                <p className="text-xs text-slate-600 dark:text-zinc-400 mt-2.5 leading-relaxed">
                  {resto.description}
                </p>
              )}

              <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-500 dark:text-zinc-400">
                {resto.phone && (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {resto.phone}
                  </span>
                )}
                {resto.address && (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {resto.address}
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
                waiter_bot_token: resto.waiter_bot_token || '',
                phone: resto.phone || '',
                address: resto.address || '',
              })
              setEditing(true)
              setError(null)
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-all shadow-sm shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Tahrirlash</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-mono font-semibold uppercase text-slate-500 dark:text-zinc-400">
                Jami Buyurtmalar
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white mt-0.5">
                {stats?.total_orders ?? '0'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-mono font-semibold uppercase text-slate-500 dark:text-zinc-400">
                Jami Tushum
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white mt-0.5">
                {stats ? `${formatMoney(stats.total_revenue)} so'm` : '0 so\'m'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bot Management Panel */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 shadow-sm">
        <h3 className="font-extrabold font-manrope text-base text-slate-900 dark:text-white flex items-center gap-2">
          <Bot className="w-5 h-5 text-[#10b981]" />
          <span>Telegram Bot Boshqaruvi</span>
        </h3>
        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
          Telegram bot javob bermasa yoki yangi menyu o'rnatilganda botni majburiy qayta yuklang.
        </p>
        <button
          type="button"
          onClick={() => reloadBot.mutate()}
          disabled={reloadBot.isPending || resto.status !== 'active'}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
        >
          <RefreshCw
            className={`w-4 h-4 ${reloadBot.isPending ? 'animate-spin' : ''}`}
          />
          <span>{reloadBot.isPending ? 'Yuborilmoqda...' : "Botni Qayta Yuklash"}</span>
        </button>
        {reloadMsg && (
          <p className="mt-2.5 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            {reloadMsg}
          </p>
        )}
      </div>

      {/* Admins List */}
      <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 p-6 shadow-sm">
        <h3 className="font-extrabold font-manrope text-base text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <User className="w-5 h-5 text-[#10b981]" />
          <span>Restoran Adminlari ({admins.length})</span>
        </h3>

        {admins.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-zinc-400">Hozircha admin biriktirilmagan</p>
        ) : (
          <div className="space-y-2.5">
            {admins.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-900/80 border border-slate-200/60 dark:border-white/5 rounded-2xl p-3.5"
              >
                <div className="min-w-0">
                  <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                    {a.full_name || a.username}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                    @{a.username} · <span className="uppercase text-[#10b981]">{a.role}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetTarget(a)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Parol yangilash</span>
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 text-xs text-slate-500 dark:text-zinc-400 font-mono">
          <p>Admin panel kirish: <code className="text-[#10b981]">{ADMIN_URL}/login</code></p>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-500/5 dark:bg-rose-950/20 rounded-3xl border border-rose-500/30 p-6 shadow-sm">
        <h3 className="font-extrabold font-manrope text-base text-rose-600 dark:text-rose-400">
          ⚠️ Xavfli Zona
        </h3>
        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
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
          className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50 shadow-md shadow-rose-600/20"
        >
          <Trash2 className="w-4 h-4" />
          <span>Restoranni O'chirish</span>
        </button>
      </div>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setResetTarget(null)}
          />
          <div className="relative bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-sm w-full p-6 z-10 text-slate-900 dark:text-white">
            <h3 className="font-extrabold font-manrope text-lg text-slate-900 dark:text-white">
              Parol Yangilash
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              @{resetTarget.username} uchun yangi parol
            </p>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Yangi parol (kamida 6 belgi)"
              minLength={6}
              className="w-full mt-4 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:border-[#10b981] transition-all"
            />
            {resetPassword.error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-2">
                {(resetPassword.error as any)?.response?.data?.detail ||
                  'Xato yuz berdi'}
              </p>
            )}
            <div className="flex gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-all"
              >
                Bekor Qilish
              </button>
              <button
                type="button"
                onClick={() => resetPassword.mutate()}
                disabled={newPassword.length < 6 || resetPassword.isPending}
                className="flex-1 py-2.5 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(16,185,129,0.35)]"
              >
                {resetPassword.isPending ? 'Yangilanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Restaurant Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setEditing(false)}
          />
          <div className="relative bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto z-10 text-slate-900 dark:text-white">
            <div className="p-6 border-b border-slate-200/80 dark:border-white/10">
              <h2 className="font-extrabold font-manrope text-xl text-slate-900 dark:text-white">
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
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Nomi *
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Tavsif
                </label>
                <textarea
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  rows={2}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  Ofitsiant Bot Token
                </label>
                <input
                  type="text"
                  value={editForm.waiter_bot_token}
                  onChange={(e) => setEditForm({ ...editForm, waiter_bot_token: e.target.value })}
                  placeholder="8861532345:AAHH2w..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    Telefon
                  </label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                    Manzil
                  </label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#10b981] transition-all"
                  />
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
                  onClick={() => setEditing(false)}
                  className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-all uppercase"
                >
                  Bekor Qilish
                </button>
                <button
                  type="submit"
                  disabled={updateResto.isPending}
                  className="flex-1 py-3 rounded-2xl bg-[#10b981] hover:bg-emerald-400 text-black text-xs font-extrabold uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.35)]"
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
