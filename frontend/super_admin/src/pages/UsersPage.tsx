import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Power,
  PowerOff,
  Search,
  Shield,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { api, type AdminUserItem } from '../lib/api'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  restaurant_admin: 'Restoran Admin',
  chef: 'Oshpaz',
  cashier: 'Kassir',
}

const ROLE_STYLES: Record<string, string> = {
  super_admin: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
  restaurant_admin: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
  chef: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/40',
  cashier: 'bg-[#EFEDF4] text-[#292524] border-stone-200 dark:border-stone-700',
}

export default function UsersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [showPass, setShowPass] = useState<Record<string, boolean>>({})
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<AdminUserItem | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [showModalPass, setShowModalPass] = useState(true)
  const [resetSuccess, setResetSuccess] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () =>
      (await api.get<AdminUserItem[]>('/super/admin-users')).data,
    refetchInterval: 10000,
  })

  const toggleActive = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/super/admin-users/${id}/toggle-active`)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!resetTarget) return
      return (
        await api.post(`/super/admin-users/${resetTarget.id}/reset-password`, {
          new_password: newPassword.trim(),
        })
      ).data
    },
    onSuccess: () => {
      setResetSuccess(`Parol muvaffaqiyatli saqlandi: ${newPassword.trim()}`)
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      qc.invalidateQueries({ queryKey: ['restaurants'] })
    },
    onError: (err: any) => {
      setResetError(
        err?.response?.data?.detail || "Parolni o'zgartirishda xatolik yuz berdi"
      )
    },
  })

  const toggleShowPass = (id: string) => {
    setShowPass((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    } catch (err) {
      console.error('Nusxalashda xatolik:', err)
    }
  }

  const generateRandomPassword = (role: string) => {
    const randNum = Math.floor(1000 + Math.random() * 9000)
    if (role === 'chef') {
      return `chef${randNum}`
    }
    return `Zaad${randNum}!`
  }

  const handleOpenReset = (u: AdminUserItem) => {
    setResetTarget(u)
    setNewPassword(u.plain_password || generateRandomPassword(u.role))
    setResetSuccess(null)
    setResetError(null)
    setShowModalPass(true)
  }

  const getKitchenUrl = (u: AdminUserItem) => {
    if (u.kitchen_url) return u.kitchen_url
    const isProd =
      typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')
    return isProd
      ? 'https://admin.zaad.uz/standalone/kitchen'
      : 'http://localhost:5173/standalone/kitchen'
  }

  const getAdminUrl = (u: AdminUserItem) => {
    if (u.admin_url) return u.admin_url
    const isProd =
      typeof window !== 'undefined' && window.location.hostname.includes('zaad.uz')
    return isProd ? 'https://admin.zaad.uz/login' : 'http://localhost:5173/login'
  }

  const filtered = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.full_name && u.full_name.toLowerCase().includes(search.toLowerCase())) ||
      (u.restaurant_name &&
        u.restaurant_name.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6 font-outfit">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <Users className="w-3.5 h-3.5" />
            <span>Xodimlar va Adminlar ({users.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Foydalanuvchilar
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Super adminlar, restoran adminlari, oshpaz va kassirlar hisoblari hamda ularning login/parollari
          </p>
        </div>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Foydalanuvchi ismi, login yoki restoran bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/95 dark:bg-[#24211E]/95 border border-stone-200/90 dark:border-stone-800 rounded-2xl text-[#292524] dark:text-white placeholder-stone-400 dark:placeholder-stone-600 text-sm focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all shadow-soft-sm font-outfit"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#24211E]/90 rounded-[2rem] border border-stone-200/90 dark:border-stone-800 py-16 text-center shadow-soft-sm">
          <Users className="w-12 h-12 mx-auto text-stone-300 dark:text-stone-700 mb-2" />
          <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">
            Foydalanuvchi topilmadi
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#FFB7B2]/60 hover:shadow-soft-md transition-all shadow-soft-sm"
            >
              {/* User Identity Info */}
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                    u.is_active
                      ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-400 border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {u.role === 'super_admin' ? (
                    <Shield className="w-5 h-5 text-[#292524]" />
                  ) : u.role === 'chef' ? (
                    <UtensilsCrossed className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#292524] dark:text-[#FDFCF8] text-sm">
                      {u.full_name || u.username}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        ROLE_STYLES[u.role] ??
                        'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {ROLE_LABELS[u.role] ?? u.role}
                    </span>
                    {!u.is_active && (
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40">
                        Bloklangan
                      </span>
                    )}
                  </div>

                  {/* Login username & Restaurant link */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
                    <div className="inline-flex items-center gap-1.5 font-medium">
                      <span>Login:</span>
                      <span className="font-mono font-bold text-[#292524] dark:text-stone-200">
                        @{u.username}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(u.username, `user-${u.id}`)
                        }
                        className="p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                        title="Loginni nusxalash"
                      >
                        {copiedKey === `user-${u.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {u.restaurant_name && (
                      <span className="font-medium text-stone-600 dark:text-stone-300">
                        🍽 {u.restaurant_name}
                      </span>
                    )}
                  </div>

                  {/* Password display pill */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                      Parol:
                    </span>
                    {u.plain_password ? (
                      <div className="inline-flex items-center gap-1.5 bg-stone-100 dark:bg-stone-800/90 px-2.5 py-1 rounded-xl border border-stone-200 dark:border-stone-700 text-xs">
                        <span className="font-mono font-bold text-[#292524] dark:text-[#FDFCF8]">
                          {showPass[u.id] ? u.plain_password : '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleShowPass(u.id)}
                          className="p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition ml-0.5"
                          title={showPass[u.id] ? 'Yashirish' : "Ko'rish"}
                        >
                          {showPass[u.id] ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(u.plain_password!, `pass-${u.id}`)
                          }
                          className="p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                          title="Parolni nusxalash"
                        >
                          {copiedKey === `pass-${u.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs text-stone-400 dark:text-stone-500">
                        <span className="font-mono italic">•••••••• (Xeshlangan)</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
                {/* Reset / Set Password Button */}
                <button
                  type="button"
                  onClick={() => handleOpenReset(u)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all border bg-stone-100 hover:bg-stone-200 text-[#292524] dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-[#FDFCF8] border-stone-200 dark:border-stone-700 shadow-soft-xs"
                  title="Parolni ko'rish yoki yangilash"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                  <span>Parol</span>
                </button>

                {/* Direct Link to Portal / Terminal */}
                {u.role === 'chef' ? (
                  <a
                    href={getKitchenUrl(u)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all border bg-amber-50 hover:bg-amber-100 text-amber-950 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 dark:text-amber-200 border-amber-200 dark:border-amber-800/40 shadow-soft-xs"
                    title="Oshxona terminalini ochish"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Oshxona</span>
                  </a>
                ) : u.role !== 'super_admin' ? (
                  <a
                    href={getAdminUrl(u)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all border bg-[#E8EFE8] hover:bg-[#d8e3d8] text-[#292524] dark:bg-stone-800 dark:hover:bg-stone-700 dark:text-[#FDFCF8] border-stone-200 dark:border-stone-700 shadow-soft-xs"
                    title="Admin panel login sahifasini ochish"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
                    <span>Kirish</span>
                  </a>
                ) : null}

                {/* Active / Block Toggle */}
                {u.role !== 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => toggleActive.mutate(u.id)}
                    disabled={toggleActive.isPending}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all border ${
                      u.is_active
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-900/40'
                        : 'bg-[#E8EFE8] hover:bg-[#d8e3d8] text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {u.is_active ? (
                      <>
                        <PowerOff className="w-3.5 h-3.5" />
                        <span>Bloklash</span>
                      </>
                    ) : (
                      <>
                        <Power className="w-3.5 h-3.5" />
                        <span>Faollashtirish</span>
                      </>
                    )}
                  </button>
                )}

                {u.role === 'super_admin' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#292524] dark:text-[#FDFCF8] bg-[#FFE4E1] dark:bg-stone-800 px-3.5 py-2 rounded-2xl border border-[#FFB7B2]/40 dark:border-stone-700">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Asosiy Administrator</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Password Reset & Credentials Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fade-in font-outfit">
          <div className="relative w-full max-w-md rounded-[2rem] bg-white dark:bg-[#24211E] border border-stone-200 dark:border-stone-800 p-6 sm:p-7 shadow-soft-2xl space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FFE4E1] dark:bg-[#FFB7B2]/20 text-[#292524] dark:text-[#FFB7B2] flex items-center justify-center border border-[#FFB7B2]/30">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#292524] dark:text-[#FDFCF8]">
                    Parolni boshqarish
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Login va kirish parolini o'rnatish
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Target Account Summary */}
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Foydalanuvchi:
                </span>
                <span className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">
                  {resetTarget.full_name || resetTarget.username}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Lavozim:
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    ROLE_STYLES[resetTarget.role] ??
                    'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {ROLE_LABELS[resetTarget.role] ?? resetTarget.role}
                </span>
              </div>
              {resetTarget.restaurant_name && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Restoran:
                  </span>
                  <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    🍽 {resetTarget.restaurant_name}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1 border-t border-stone-200 dark:border-stone-800">
                <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Login (@):
                </span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-xs text-[#292524] dark:text-stone-200">
                  <span>@{resetTarget.username}</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(resetTarget.username, 'modal-user')
                    }
                    className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                    title="Loginni nusxalash"
                  >
                    {copiedKey === 'modal-user' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* New Password Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#292524] dark:text-[#FDFCF8]">
                  Yangi Parol
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setNewPassword(generateRandomPassword(resetTarget.role))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#292524] dark:text-[#FFB7B2] hover:underline"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Tasodifiy generatsiya</span>
                </button>
              </div>

              <div className="relative">
                <input
                  type={showModalPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi kiriting..."
                  className="w-full px-4 py-3 pr-20 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl text-sm font-mono font-bold text-[#292524] dark:text-white placeholder-stone-400 focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition shadow-soft-xs"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowModalPass(!showModalPass)}
                    className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                  >
                    {showModalPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(newPassword, 'modal-pass')}
                    disabled={!newPassword}
                    className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition disabled:opacity-40"
                    title="Nusxalash"
                  >
                    {copiedKey === 'modal-pass' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Success / Error alerts */}
            {resetSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between">
                <span>{resetSuccess}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(newPassword, 'modal-pass-success')}
                  className="p-1 text-emerald-600 hover:text-emerald-800 transition"
                >
                  {copiedKey === 'modal-pass-success' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}

            {resetError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-medium">
                {resetError}
              </div>
            )}

            {/* Help Info note */}
            <div className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed bg-stone-50 dark:bg-stone-900/40 p-3 rounded-xl border border-stone-200/60 dark:border-stone-800/80">
              {resetTarget.role === 'chef' ? (
                <span>
                  ⚡ Bu oshxona oshpazi hisobi. Parol saqlangach, oshxona terminali (
                  <span className="font-mono text-stone-700 dark:text-stone-300">
                    /standalone/kitchen
                  </span>
                  ) va restoran kartasidagi hisob ham avtomatik sinxronlanadi.
                </span>
              ) : (
                <span>
                  ⚡ Ushbu foydalanuvchi Restoran admin paneliga (
                  <span className="font-mono text-stone-700 dark:text-stone-300">
                    https://admin.zaad.uz/login
                  </span>
                  ) ushbu login va yangi parol bilan kiradi.
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
              >
                Yopish
              </button>
              <button
                type="button"
                onClick={() => resetPasswordMutation.mutate()}
                disabled={
                  resetPasswordMutation.isPending ||
                  newPassword.trim().length < 6
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold bg-[#FFE4E1] hover:bg-[#FFD1CC] text-[#292524] border border-[#FFB7B2] shadow-soft-sm hover:shadow-soft-md transition disabled:opacity-50"
              >
                {resetPasswordMutation.isPending ? (
                  <span>Saqlanmoqda...</span>
                ) : (
                  <>
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Parolni Saqlash</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
