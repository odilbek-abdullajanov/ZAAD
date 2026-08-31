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
  super_admin: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
  restaurant_admin: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
  chef: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/40',
  cashier: 'bg-[#EFEDF4] text-[#292524] border-stone-200 dark:border-stone-700',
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
            Super adminlar, restoran adminlari, oshpaz va kassirlar hisoblari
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
              className="bg-white/95 dark:bg-[#24211E]/95 rounded-[1.75rem] border border-stone-200/90 dark:border-stone-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#FFB7B2]/60 hover:shadow-soft-md transition-all shadow-soft-sm"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                    u.is_active
                      ? 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-400 border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {u.role === 'super_admin' ? (
                    <Shield className="w-5 h-5 text-[#292524]" />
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
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[u.role] ?? 'bg-stone-100 text-stone-600 border-stone-200'}`}
                    >
                      {ROLE_LABELS[u.role] ?? u.role}
                    </span>
                    {!u.is_active && (
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40">
                        Bloklangan
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] mt-0.5">
                    @{u.username}
                  </p>
                  {u.restaurant_name && (
                    <p className="text-xs text-[#78716C] dark:text-stone-300 mt-1 font-medium">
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
    </div>
  )
}
