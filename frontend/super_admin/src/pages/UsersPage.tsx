import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Power, PowerOff, Shield, User, Users, Search } from 'lucide-react'
import { api, type AdminUserItem } from '../lib/api'

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  restaurant_admin: 'Restoran Admin',
  chef: 'Oshpaz',
  cashier: 'Kassir',
}

const ROLE_STYLES: Record<string, string> = {
  super_admin: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  restaurant_admin: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  chef: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  cashier: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
}

export default function UsersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')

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

  const filtered = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.full_name && u.full_name.toLowerCase().includes(search.toLowerCase())) ||
      (u.restaurant_name && u.restaurant_name.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-1">
            <Users className="w-3.5 h-3.5" />
            <span>XODIMLAR VA ADMINLAR ({users.length})</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Foydalanuvchilar
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Super adminlar, restoran adminlari, oshpaz va kassirlar hisoblari
          </p>
        </div>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Foydalanuvchi ismi, login yoki restoran bo'yicha qidirish..."
          className="w-full pl-11 pr-4 py-3 bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all shadow-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/90 dark:bg-zinc-950/80 rounded-3xl border border-slate-200/90 dark:border-white/10 py-16 text-center shadow-sm">
          <Users className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-700 mb-2" />
          <p className="text-slate-500 dark:text-zinc-400 text-sm font-medium">
            Foydalanuvchi topilmadi
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="bg-white/90 dark:bg-zinc-950/80 rounded-2xl border border-slate-200/80 dark:border-white/10 p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#10b981]/40 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                    u.is_active
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 border-slate-200 dark:border-white/5'
                  }`}
                >
                  {u.role === 'super_admin' ? (
                    <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold font-manrope text-slate-900 dark:text-white text-sm">
                      {u.full_name || u.username}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[u.role] ?? 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'}`}
                    >
                      {ROLE_LABELS[u.role] ?? u.role}
                    </span>
                    {!u.is_active && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        Bloklangan
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 mt-0.5">
                    @{u.username}
                  </p>
                  {u.restaurant_name && (
                    <p className="text-xs text-slate-700 dark:text-zinc-300 mt-1 font-medium">
                      🍽 {u.restaurant_name}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {u.role !== 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => toggleActive.mutate(u.id)}
                    disabled={toggleActive.isPending}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                      u.is_active
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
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
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-3 py-1.5 rounded-xl border border-purple-500/20">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Asosiy Administrator</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
