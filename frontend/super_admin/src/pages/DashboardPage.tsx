import { useQuery } from '@tanstack/react-query'
import {
  Building2,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Users,
  Shield,
  Sparkles,
  Activity,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, type PlatformStats } from '../lib/api'

function formatMoney(value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(num)) return '0'
  return num.toLocaleString('ru-RU').replace(/,/g, ' ')
}

interface StatCardProps {
  label: string
  value: string | number
  icon: React.ReactNode
  hint?: string
  color: string
  badge?: string
  highlight?: boolean
}

function StatCard({ label, value, icon, hint, color, badge, highlight }: StatCardProps) {
  return (
    <div
      className={`p-6 rounded-3xl border transition-all duration-300 relative overflow-hidden group ${
        highlight
          ? 'bg-gradient-to-br from-white via-white to-emerald-50/50 dark:from-zinc-950 dark:via-zinc-950 dark:to-[#032314] border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.12)]'
          : 'bg-white/90 dark:bg-zinc-950/80 border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${color}`}>
          {icon}
        </div>
        {badge && (
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400">
            {badge}
          </span>
        )}
      </div>

      <div>
        <p className="text-xs font-mono font-semibold uppercase text-slate-500 dark:text-zinc-400 mb-1">
          {label}
        </p>
        <div className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white truncate">
          {value}
        </div>
        {hint && <p className="text-xs text-slate-500 dark:text-zinc-400 font-light mt-1">{hint}</p>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { data } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: async () => (await api.get<PlatformStats>('/super/stats')).data,
    refetchInterval: 15000,
  })

  return (
    <div className="space-y-8">
      {/* Executive Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-white/90 dark:bg-zinc-950/80 border border-slate-200/90 dark:border-white/10 shadow-lg dark:shadow-none backdrop-blur-xl relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-mono font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>PLATFORM EXECUTIVE SYSTEM</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            Super Admin Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 font-light">
            Platformadagi barcha restoranlar, tushum va infratuzilma holati nazorati
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20">
            <Activity className="w-4 h-4 animate-pulse" />
            <span>Tizim Faol (100% Online)</span>
          </div>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)]"
          >
            <span>Restoranlar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard
          label="Jami Restoranlar"
          value={data?.total_restaurants ?? '—'}
          icon={<Building2 className="w-6 h-6" />}
          color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
          badge="Restoranlar"
          highlight={true}
          hint={
            data
              ? `${data.active_restaurants} faol • ${data.inactive_restaurants} nofaol`
              : undefined
          }
        />
        <StatCard
          label="Bugungi Tushum"
          value={data ? `${formatMoney(data.today_revenue)} UZS` : '—'}
          icon={<DollarSign className="w-6 h-6" />}
          color="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
          badge="Kassa Tushumi"
          hint="Barcha faol restoranlar bo'yicha"
        />
        <StatCard
          label="Jami Buyurtmalar"
          value={data ? formatMoney(data.total_orders) : '—'}
          icon={<ShoppingCart className="w-6 h-6" />}
          color="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
          badge="Platforma Savdosi"
          hint="Barcha filiallar bo'yicha jami"
        />
        <StatCard
          label="Bugungi Buyurtmalar"
          value={data?.today_orders ?? '—'}
          icon={<Clock className="w-6 h-6" />}
          color="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
          badge="Bugun"
          hint="Jonli buyurtmalar oqimi"
        />
        <StatCard
          label="Jami Adminlar"
          value={data?.total_admins ?? '—'}
          icon={<Shield className="w-6 h-6" />}
          color="bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20"
          badge="Boshqaruvchilar"
          hint="Tizimdagi barcha mas'ul shaxslar"
        />
        <StatCard
          label="Faol Restoranlar Ulushi"
          value={
            data && data.total_restaurants > 0
              ? `${Math.round((data.active_restaurants / data.total_restaurants) * 100)}%`
              : '100%'
          }
          icon={<TrendingUp className="w-6 h-6" />}
          color="bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20"
          badge="Faollik"
          hint="Online ishlayotgan shohobchalar"
        />
      </div>
    </div>
  )
}
