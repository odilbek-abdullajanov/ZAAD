import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TrendingUp, TrendingDown, ShoppingCart, Wallet, BarChart3, Sparkles } from 'lucide-react'

import { api, type AnalyticsReport, type ExpenseCategory } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatMoney } from '@/lib/utils'

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  ingredients: 'Mahsulot',
  salary: 'Oylik',
  rent: 'Ijara',
  utilities: 'Kommunal',
  equipment: 'Jihoz',
  marketing: 'Marketing',
  other: 'Boshqa',
}

const CATEGORY_COLORS_HEX: Record<ExpenseCategory, string> = {
  ingredients: '#FFB7B2',
  salary: '#292524',
  rent: '#78716C',
  utilities: '#A8A29E',
  equipment: '#FFE4E1',
  marketing: '#D6D3D1',
  other: '#57534E',
}

const WEEKDAY_LABELS = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha', 'Ya']

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

type PresetKey = 'today' | 'week' | 'month' | 'last30' | 'custom'

export function AnalyticsPage() {
  const today = new Date()
  const [preset, setPreset] = useState<PresetKey>('month')
  const [dateFrom, setDateFrom] = useState(fmtDate(startOfMonth(today)))
  const [dateTo, setDateTo] = useState(fmtDate(today))

  function applyPreset(p: PresetKey) {
    setPreset(p)
    const now = new Date()
    if (p === 'today') {
      setDateFrom(fmtDate(now))
      setDateTo(fmtDate(now))
    } else if (p === 'week') {
      const d = new Date(now)
      d.setDate(d.getDate() - 6)
      setDateFrom(fmtDate(d))
      setDateTo(fmtDate(now))
    } else if (p === 'month') {
      setDateFrom(fmtDate(startOfMonth(now)))
      setDateTo(fmtDate(now))
    } else if (p === 'last30') {
      const d = new Date(now)
      d.setDate(d.getDate() - 29)
      setDateFrom(fmtDate(d))
      setDateTo(fmtDate(now))
    }
  }

  const { data: report } = useQuery({
    queryKey: ['analytics-report', dateFrom, dateTo],
    queryFn: async () =>
      (
        await api.get<AnalyticsReport>('/admin/analytics/report', {
          params: { date_from: dateFrom, date_to: dateTo },
        })
      ).data,
  })

  const dailyChartData = useMemo(() => {
    if (!report) return []
    return report.daily.map((d) => ({
      day: new Date(d.day).toLocaleDateString('uz-UZ', {
        month: 'short',
        day: 'numeric',
      }),
      revenue: Number(d.revenue),
      orders: d.orders_count,
    }))
  }, [report])

  const hourlyChartData = useMemo(() => {
    if (!report) return []
    return report.hourly.map((h) => ({
      hour: `${String(h.hour).padStart(2, '0')}:00`,
      orders: h.orders_count,
    }))
  }, [report])

  const weekdayChartData = useMemo(() => {
    if (!report) return []
    return report.weekday.map((w) => ({
      day: WEEKDAY_LABELS[w.weekday],
      orders: w.orders_count,
    }))
  }, [report])

  const expensesPieData = useMemo(() => {
    if (!report) return []
    return report.expenses_by_category.map((e) => ({
      name: CATEGORY_LABELS[e.category],
      value: Number(e.total),
      color: CATEGORY_COLORS_HEX[e.category],
    }))
  }, [report])

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-outfit pb-24">
      {/* Title Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide mb-1 shadow-soft-sm">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Moliya va Savdo Tahlillari</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            Hisobotlar va Tahlillar
          </h1>
          <p className="text-sm text-[#78716C] dark:text-[#A8A29E] font-medium">
            Tushum, xarajatlar, eng ommabop taomlar va sof foyda statistikasi
          </p>
        </div>

        {/* Date range presets */}
        <div className="flex flex-wrap gap-1.5 bg-stone-100 dark:bg-stone-900 p-1.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 self-start sm:self-center shadow-soft-sm">
          {(
            [
              ['today', 'Bugun'],
              ['week', '7 kun'],
              ['month', 'Shu oy'],
              ['last30', '30 kun'],
              ['custom', 'Boshqa'],
            ] as [PresetKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                preset === key
                  ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2]'
                  : 'text-[#78716C] dark:text-stone-400 hover:text-[#292524] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {preset === 'custom' && (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="p-4 flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Dan:</span>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-auto rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
            <span className="text-sm text-stone-400">—</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#78716C] dark:text-[#A8A29E]">Gacha:</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-auto rounded-2xl border-stone-200 dark:border-stone-800"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {!report ? (
        <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
          <CardContent className="py-16 text-center text-[#78716C] dark:text-[#A8A29E]">
            Ma'lumotlar yuklanmoqda...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Asosiy statistika */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Tushum"
              value={`${formatMoney(report.revenue_total)} so'm`}
              icon={<TrendingUp className="w-5 h-5" />}
              color="accent"
            />
            <StatCard
              label="Buyurtmalar"
              value={String(report.orders_total)}
              icon={<ShoppingCart className="w-5 h-5" />}
              color="stone"
            />
            <StatCard
              label="Xarajat"
              value={`${formatMoney(report.expenses_total)} so'm`}
              icon={<Wallet className="w-5 h-5" />}
              color="rose"
            />
            <StatCard
              label={`Foyda (${report.profit_margin_pct.toFixed(1)}%)`}
              value={`${formatMoney(report.profit)} so'm`}
              icon={
                Number(report.profit) >= 0 ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <TrendingDown className="w-5 h-5" />
                )
              }
              color={Number(report.profit) >= 0 ? 'accent' : 'rose'}
            />
          </div>

          <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium px-2">
            O'rtacha buyurtma qiymati: <span className="font-bold text-[#292524] dark:text-[#FDFCF8]">{formatMoney(report.avg_order_value)} so'm</span>
          </div>

          {/* Daily revenue chart */}
          <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
            <CardContent className="p-6">
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] mb-4">Kunlik tushum dinamikasi</h3>
              {dailyChartData.length === 0 ? (
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] py-8 text-center font-medium">
                  Bu davrda buyurtma topilmadi
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="day" fontSize={11} stroke="#78716C" />
                      <YAxis fontSize={11} stroke="#78716C" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(v: number) => `${formatMoney(v)} so'm`}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#292524"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#FFB7B2' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top items */}
          <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
            <CardContent className="p-6">
              <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] mb-4">Eng ko'p sotilgan taomlar</h3>
              {report.top_items.length === 0 ? (
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E] py-4 font-medium">
                  Hozircha buyurtma yo'q
                </p>
              ) : (
                <div className="space-y-2.5">
                  {report.top_items.map((it, idx) => (
                    <div
                      key={it.menu_item_id}
                      className="flex items-center gap-3 p-3 bg-stone-50 dark:bg-stone-900 rounded-2xl border border-stone-100 dark:border-stone-800"
                    >
                      <span className="w-6 text-center font-bold text-[#78716C] dark:text-[#A8A29E] text-sm">
                        #{idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-[#292524] dark:text-[#FDFCF8] truncate">
                          {it.name_uz}
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-bold text-[#292524] dark:text-[#FFB7B2]">{it.qty_sold} dona</div>
                        <div className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
                          {formatMoney(it.revenue)} so'm
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Hour chart */}
            <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
              <CardContent className="p-6">
                <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] mb-4">Soatlar bo'yicha buyurtmalar</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="hour" fontSize={10} interval={2} stroke="#78716C" />
                      <YAxis fontSize={10} allowDecimals={false} stroke="#78716C" />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#292524" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Weekday chart */}
            <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
              <CardContent className="p-6">
                <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] mb-4">Hafta kunlari bo'yicha</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekdayChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="day" fontSize={11} stroke="#78716C" />
                      <YAxis fontSize={10} allowDecimals={false} stroke="#78716C" />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#FFB7B2" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Expenses pie */}
          {expensesPieData.length > 0 && (
            <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
              <CardContent className="p-6">
                <h3 className="font-bold text-base text-[#292524] dark:text-[#FDFCF8] mb-4">Xarajatlar tarkibi</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expensesPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={(entry) => entry.name}
                      >
                        {expensesPieData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: number) => `${formatMoney(v)} so'm`}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string
  value: string
  icon: React.ReactNode
  color: 'accent' | 'stone' | 'rose'
}) {
  const colorMap = {
    accent: 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2]',
    stone: 'bg-stone-100 text-[#292524] dark:bg-stone-800 dark:text-stone-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  }
  return (
    <Card className="rounded-[2rem] border border-stone-200/90 dark:border-stone-800 bg-white/95 dark:bg-[#24211E]/95 shadow-soft-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-2xl shrink-0 font-bold ${colorMap[color]}`}>{icon}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[#78716C] dark:text-[#A8A29E] uppercase tracking-wide">
              {label}
            </p>
            <p className="text-base sm:text-lg font-bold text-[#292524] dark:text-[#FDFCF8] truncate mt-0.5">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
