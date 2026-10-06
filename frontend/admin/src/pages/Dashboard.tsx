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
  ArrowRight,
  Bot,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, type DashboardStats } from '@/lib/api'
import { formatMoney } from '@/lib/utils'
import { OnboardingWizard } from '@/components/OnboardingWizard'

export function DashboardPage() {
  const { t } = useTranslation()
  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardStats>('/admin/dashboard')).data,
    refetchInterval: 10000,
  })

  const { data: restaurant } = useQuery({
    queryKey: ['admin-restaurant-profile'],
    queryFn: async () => (await api.get<{ bot_token?: string | null }>('/admin/restaurant')).data,
    staleTime: 60000,
  })

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="flex items-center gap-3 text-stone-500 font-medium text-sm font-outfit animate-pulse">
          <Sparkles className="w-5 h-5 text-[#FFB7B2]" />
          <span>{t('common.loading') || 'Yuklanmoqda...'}</span>
        </div>
      </div>
    )
  }

  const cards = [
    {
      title: 'Bugungi Tushum',
      subtitle: 'Kunlik tushum',
      value: formatMoney(stats.today_revenue) + " so'm",
      icon: DollarSign,
      color: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
      highlight: true,
    },
    {
      title: 'Jami Buyurtmalar',
      subtitle: 'Bugun qabul qilingan',
      value: stats.today_orders,
      icon: ShoppingBag,
      color: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
    },
    {
      title: 'Kutilayotgan',
      subtitle: 'Tasdiqlash kutilmoqda',
      value: stats.pending_orders,
      icon: Clock,
      color: 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800/40',
    },
    {
      title: 'Tayyorlanmoqda',
      subtitle: 'Oshxonada jarayonda',
      value: stats.cooking_orders,
      icon: ChefHat,
      color: 'bg-[#EFEDF4] text-[#292524] border-stone-200 dark:border-stone-700',
    },
    {
      title: 'Tayyor',
      subtitle: 'Mijozga yetkazishga tayyor',
      value: stats.ready_orders,
      icon: CheckCircle2,
      color: 'bg-[#FFE4E1] text-[#292524] border-[#FFB7B2]/40',
    },
    {
      title: 'Yakunlandi',
      subtitle: 'Muvaffaqiyatli to\'langan',
      value: stats.completed_orders_today,
      icon: CheckCheck,
      color: 'bg-[#E8EFE8] text-[#292524] border-stone-200 dark:border-stone-700',
    },
    {
      title: 'Taomlar Soni',
      subtitle: 'Faol menyu taomlari',
      value: stats.total_menu_items,
      icon: BookOpen,
      color: 'bg-[#EFEDF4] text-[#292524] border-stone-200 dark:border-stone-700',
    },
    {
      title: 'Band Stollar',
      subtitle: 'Hozirgi bandlik',
      value: `${stats.occupied_tables} / ${stats.available_tables + stats.occupied_tables}`,
      icon: Grid3X3,
      color: 'bg-stone-100 dark:bg-stone-800 text-[#292524] dark:text-stone-200 border-stone-200 dark:border-stone-700',
    },
  ]

  return (
    <div className="space-y-6 sm:space-y-8 font-outfit">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-8 rounded-3xl bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-2xl relative overflow-hidden">
        <div className="space-y-1.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <span className="w-2 h-2 rounded-full bg-[#FF857F] animate-pulse" />
            <span>Jonli Boshqaruv Markazi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Restoraningiz kassa, oshxona va stollar faoliyatini real-vaqtda boshqaring.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 relative z-10">
          <Link
            to="/orders"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold text-xs sm:text-sm tracking-wide transition-all shadow-soft active:scale-95"
          >
            <span>Buyurtmalar</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/kitchen"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-[#292524] dark:text-[#FDFCF8] font-bold text-xs sm:text-sm transition-all border border-stone-200 dark:border-stone-700 shadow-soft-sm active:scale-95"
          >
            <span>KDS Oshxona</span>
          </Link>
        </div>

        {/* Ambient background soft blur */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#FFE4E1]/40 dark:bg-[#FFB7B2]/5 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 1-Hour Quick Setup & Onboarding Wizard */}
      <OnboardingWizard onSuccessRefresh={() => refetchStats()} />

      {/* Telegram Bot Reminder Banner (Shows when bot_token is not yet configured) */}
      {restaurant && !restaurant.bot_token && (
        <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-[#FFE4E1]/60 dark:bg-amber-950/30 border border-[#FFB7B2]/70 dark:border-amber-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FFB7B2] dark:bg-amber-900/40 text-[#292524] dark:text-amber-300 flex items-center justify-center shrink-0 shadow-soft-sm">
              <Bot className="w-5 h-5 text-[#292524] dark:text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-[#292524] dark:text-amber-200">
                  Telegram Bot hali ulanmagan
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-amber-900/60 text-[10px] font-bold text-[#292524] dark:text-amber-200 border border-[#FFB7B2]/50">
                  Tavsiya etiladi
                </span>
              </div>
              <p className="text-xs text-stone-700 dark:text-amber-300/85 font-medium max-w-2xl mt-1 leading-relaxed">
                Ofitsiantlar buyurtma olishi, oshxona KDS xabarnomalari va har kungi moliyaviy hisobotlarni Telegram'da qabul qilish uchun bot tokenini sozlamalardan kiriting.
              </p>
            </div>
          </div>
          <Link
            to="/settings"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:text-[#292524] text-xs font-bold transition-all shadow-soft active:scale-95 shrink-0 self-start sm:self-auto"
          >
            <span>Sozlamalarga o‘tish</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FFB7B2] dark:text-[#292524]" />
          </Link>
        </div>
      )}

      {/* 8 KPI Cards Grid (Mobile 2-columns, Desktop 4-columns) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {cards.map((c, idx) => {
          const Icon = c.icon
          return (
            <div
              key={idx}
              className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all duration-300 relative flex flex-col justify-between group shadow-soft-sm hover:shadow-soft-md hover:-translate-y-0.5 bg-white/95 dark:bg-[#24211E]/95 border-stone-200/90 dark:border-stone-800 backdrop-blur-xl ${
                c.highlight
                  ? 'col-span-2 sm:col-span-1 border-[#FFB7B2]/60 shadow-soft'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3 relative z-10">
                <span className="text-xs sm:text-[13px] font-semibold text-[#78716C] dark:text-[#A8A29E] tracking-tight leading-tight truncate">
                  {c.title}
                </span>
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 duration-200 shadow-soft-sm ${c.color}`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="relative z-10 space-y-1">
                <div className="text-lg sm:text-2xl lg:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight leading-none truncate">
                  {c.value}
                </div>

                <p className="text-[11px] text-[#A8A29E] dark:text-[#78716C] font-medium truncate leading-normal">
                  {c.subtitle}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

