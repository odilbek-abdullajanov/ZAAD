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
      className={`p-6 rounded-[1.75rem] border transition-all duration-300 relative overflow-hidden group shadow-soft-sm hover:shadow-soft-md hover:-translate-y-0.5 bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 ${
        highlight
          ? 'border-[#FFB7B2]/70 shadow-soft'
          : ''
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-soft-sm ${color}`}>
          {icon}
        </div>
        {badge && (
          <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-[#78716C] dark:text-[#A8A29E]">
            {badge}
          </span>
        )}
      </div>

      <div>
        <p className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1">
          {label}
        </p>
        <div className="text-2xl sm:text-3xl font-bold font-outfit text-[#292524] dark:text-[#FDFCF8] truncate tracking-tight">
          {value}
        </div>
        {hint && <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium mt-1">{hint}</p>}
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
    <div className="space-y-6 sm:space-y-8 font-outfit">
      {/* Executive Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl relative overflow-hidden">
        <div className="space-y-1.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <span className="w-2 h-2 rounded-full bg-[#FF857F] animate-pulse" />
            <span>Platforma Nazorat Markazi</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Super Admin Dashboard
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Platformadagi barcha restoranlar, tushum va infratuzilma holati nazorati
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#292524] dark:text-[#FDFCF8] bg-[#E8EFE8] dark:bg-stone-800 px-4 py-2.5 rounded-2xl border border-stone-200 dark:border-stone-700 shadow-soft-sm">
            <Activity className="w-4 h-4 text-[#292524] dark:text-[#FFB7B2] animate-pulse" />
            <span>Tizim Faol (100% Online)</span>
          </div>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs sm:text-sm tracking-wide transition-all shadow-soft active:scale-95"
          >
            <span>Restoranlar</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#FFE4E1]/30 dark:bg-[#FFB7B2]/5 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard
          label="Jami Restoranlar"
          value={data?.total_restaurants ?? '—'}
          icon={<Building2 className="w-6 h-6 text-[#292524]" />}
          color="bg-[#FFE4E1] border-[#FFB7B2]/40"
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
          icon={<DollarSign className="w-6 h-6 text-[#292524]" />}
          color="bg-[#E8EFE8] border-stone-200 dark:border-stone-700"
          badge="Kassa Tushumi"
          hint="Barcha faol restoranlar bo'yicha"
        />
        <StatCard
          label="Jami Buyurtmalar"
          value={data ? formatMoney(data.total_orders) : '—'}
          icon={<ShoppingCart className="w-6 h-6 text-[#292524]" />}
          color="bg-[#EFEDF4] border-stone-200 dark:border-stone-700"
          badge="Platforma Savdosi"
          hint="Barcha filiallar bo'yicha jami"
        />
        <StatCard
          label="Bugungi Buyurtmalar"
          value={data?.today_orders ?? '—'}
          icon={<Clock className="w-6 h-6 text-amber-900 dark:text-amber-200" />}
          color="bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/40"
          badge="Bugun"
          hint="Jonli buyurtmalar oqimi"
        />
        <StatCard
          label="Jami Adminlar"
          value={data?.total_admins ?? '—'}
          icon={<Shield className="w-6 h-6 text-[#292524]" />}
          color="bg-[#FFE4E1] border-[#FFB7B2]/40"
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
          icon={<TrendingUp className="w-6 h-6 text-[#292524]" />}
          color="bg-[#E8EFE8] border-stone-200 dark:border-stone-700"
          badge="Faollik"
          hint="Online ishlayotgan shohobchalar"
        />
      </div>
    </div>
  )
}
