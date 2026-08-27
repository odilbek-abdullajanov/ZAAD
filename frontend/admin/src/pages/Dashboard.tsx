import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import {
  Sparkles,
  ShoppingBag,
  DollarSign,
  Clock,
  ChefHat,
  CheckCircle2,
  CheckCheck,
  BookOpen,
  Grid3X3,
  TrendingUp,
  ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, type DashboardStats } from '@/lib/api'
import { formatMoney } from '@/lib/utils'

export function DashboardPage() {
  const { t } = useTranslation()
  const { data: stats } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardStats>('/admin/dashboard')).data,
    refetchInterval: 10000,
  })

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="flex items-center gap-3 text-slate-500 font-semibold text-sm animate-pulse">
          <Sparkles className="w-5 h-5 text-[#10b981]" />
          <span>{t('common.loading')}</span>
        </div>
      </div>
    )
  }

  const cards = [
    {
      label: t('dashboard.today_revenue'),
      value: formatMoney(stats.today_revenue) + " so'm",
      icon: DollarSign,
      color: 'bg-emerald-500/15 dark:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 dark:border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.25)]',
      border: 'border-emerald-500/40 dark:border-emerald-500/40 hover:border-emerald-500/70',
      glow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
      badge: 'Bugungi Tushum',
      highlight: true,
    },
    {
      label: t('dashboard.today_orders'),
      value: stats.today_orders,
      icon: ShoppingBag,
      color: 'bg-blue-500/15 dark:bg-blue-500/25 text-blue-600 dark:text-blue-400 border-blue-500/30 dark:border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.25)]',
      border: 'border-blue-500/40 dark:border-blue-500/30 hover:border-blue-500/60',
      glow: 'from-blue-500/15 via-blue-500/5 to-transparent',
      badge: 'Jami Buyurtmalar',
    },
    {
      label: t('dashboard.pending'),
      value: stats.pending_orders,
      icon: Clock,
      color: 'bg-amber-500/15 dark:bg-amber-500/25 text-amber-600 dark:text-amber-400 border-amber-500/30 dark:border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.25)]',
      border: 'border-amber-500/40 dark:border-amber-500/30 hover:border-amber-500/60',
      glow: 'from-amber-500/15 via-amber-500/5 to-transparent',
      badge: 'Kutilayotgan',
    },
    {
      label: t('dashboard.cooking'),
      value: stats.cooking_orders,
      icon: ChefHat,
      color: 'bg-orange-500/15 dark:bg-orange-500/25 text-orange-600 dark:text-orange-400 border-orange-500/30 dark:border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.25)]',
      border: 'border-orange-500/40 dark:border-orange-500/30 hover:border-orange-500/60',
      glow: 'from-orange-500/15 via-orange-500/5 to-transparent',
      badge: 'Tayyorlanmoqda',
    },
    {
      label: t('dashboard.ready'),
      value: stats.ready_orders,
      icon: CheckCircle2,
      color: 'bg-teal-500/15 dark:bg-teal-500/25 text-teal-600 dark:text-teal-400 border-teal-500/30 dark:border-teal-500/50 shadow-[0_0_20px_rgba(20,184,166,0.25)]',
      border: 'border-teal-500/40 dark:border-teal-500/30 hover:border-teal-500/60',
      glow: 'from-teal-500/15 via-teal-500/5 to-transparent',
      badge: 'Tayyor',
    },
    {
      label: t('dashboard.completed_today'),
      value: stats.completed_orders_today,
      icon: CheckCheck,
      color: 'bg-purple-500/15 dark:bg-purple-500/25 text-purple-600 dark:text-purple-400 border-purple-500/30 dark:border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.25)]',
      border: 'border-purple-500/40 dark:border-purple-500/30 hover:border-purple-500/60',
      glow: 'from-purple-500/15 via-purple-500/5 to-transparent',
      badge: 'Yakunlandi',
    },
    {
      label: t('dashboard.menu_items'),
      value: stats.total_menu_items,
      icon: BookOpen,
      color: 'bg-pink-500/15 dark:bg-pink-500/25 text-pink-600 dark:text-pink-400 border-pink-500/30 dark:border-pink-500/50 shadow-[0_0_20px_rgba(236,72,153,0.25)]',
      border: 'border-pink-500/40 dark:border-pink-500/30 hover:border-pink-500/60',
      glow: 'from-pink-500/15 via-pink-500/5 to-transparent',
      badge: 'Taomlar Soni',
    },
    {
      label: t('dashboard.occupied_tables'),
      value: `${stats.occupied_tables} / ${stats.available_tables + stats.occupied_tables}`,
      icon: Grid3X3,
      color: 'bg-violet-500/15 dark:bg-violet-500/25 text-violet-600 dark:text-violet-400 border-violet-500/30 dark:border-violet-500/50 shadow-[0_0_20px_rgba(139,92,246,0.25)]',
      border: 'border-violet-500/40 dark:border-violet-500/30 hover:border-violet-500/60',
      glow: 'from-violet-500/15 via-violet-500/5 to-transparent',
      badge: 'Band Stollar',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-emerald-500/30 shadow-xl dark:shadow-[0_0_35px_rgba(16,185,129,0.15)] backdrop-blur-2xl relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#10b981] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider mb-1.5 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>REAL-TIME DASHBOARD</span>
          </div>
          <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 font-normal">
            Restoraningiz kassa, oshxona va stollar faoliyatini real-vaqtda boshqaring.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-3 relative z-10">
          <Link
            to="/orders"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-xl bg-gradient-to-r from-[#10b981] to-emerald-400 hover:from-emerald-400 hover:to-[#10b981] text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95"
          >
            <span>Buyurtmalar</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/kitchen"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-900 dark:text-white font-bold text-xs transition-all border border-slate-200 dark:border-white/15 shadow-sm active:scale-95"
          >
            <span>KDS Oshxona</span>
          </Link>
        </div>

        {/* Ambient emerald backlight */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 8 KPI Cards Grid (Mobile 2-columns, Desktop 4-columns) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {cards.map((c, idx) => {
          const Icon = c.icon
          return (
            <div
              key={idx}
              className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between group shadow-sm hover:shadow-xl hover:-translate-y-0.5 bg-gradient-to-br from-white/95 via-white/90 to-slate-50/80 dark:from-zinc-900/90 dark:via-zinc-950/90 dark:to-black/90 backdrop-blur-xl ${
                c.border
              } ${
                c.highlight
                  ? 'col-span-2 sm:col-span-1 shadow-[0_0_30px_rgba(16,185,129,0.18)] dark:shadow-[0_0_35px_rgba(16,185,129,0.25)]'
                  : ''
              }`}
            >
              {/* Top corner subtle colored glow */}
              <div
                className={`absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl pointer-events-none opacity-40 group-hover:opacity-80 transition-opacity bg-gradient-to-br ${c.glow}`}
              />

              <div className="flex items-center justify-between mb-2.5 sm:mb-4 relative z-10">
                <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 truncate">
                  {c.badge}
                </span>
                <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 duration-200 ${c.color}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="relative z-10">
                <div className="text-lg sm:text-2xl lg:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white mb-0.5 sm:mb-1 truncate tracking-tight">
                  {c.value}
                </div>

                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">
                  {c.label}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
