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
import { TrendingUp, TrendingDown, ShoppingCart, Wallet } from 'lucide-react'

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
  ingredients: '#f59e0b',
  salary: '#3b82f6',
  rent: '#a855f7',
  utilities: '#06b6d4',
  equipment: '#f97316',
  marketing: '#ec4899',
  other: '#64748b',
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
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Hisobotlar</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Tushum, xarajatlar va foyda tahlili
        </p>
      </div>

      {/* Date range filter */}
      <Card>
        <CardContent className="p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['today', 'Bugun'],
                ['week', "Oxirgi 7 kun"],
                ['month', "Shu oy"],
                ['last30', "30 kun"],
                ['custom', "Boshqa"],
              ] as [PresetKey, string][]
            ).map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant={preset === key ? 'default' : 'outline'}
                onClick={() => applyPreset(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex flex-wrap gap-2 items-center">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-auto"
              />
              <span className="text-sm text-muted-foreground">—</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-auto"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {!report ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Yuklanmoqda...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Asosiy statistika */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              label="Tushum"
              value={`${formatMoney(report.revenue_total)} so'm`}
              icon={<TrendingUp className="w-5 h-5" />}
              color="emerald"
            />
            <StatCard
              label="Buyurtmalar"
              value={String(report.orders_total)}
              icon={<ShoppingCart className="w-5 h-5" />}
              color="blue"
            />
            <StatCard
              label="Xarajat"
              value={`${formatMoney(report.expenses_total)} so'm`}
              icon={<Wallet className="w-5 h-5" />}
              color="red"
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
              color={Number(report.profit) >= 0 ? 'emerald' : 'red'}
            />
          </div>

          <div className="text-sm text-muted-foreground">
            O'rtacha buyurtma: <span className="font-semibold">{formatMoney(report.avg_order_value)} so'm</span>
          </div>

          {/* Daily revenue chart */}
          <Card>
            <CardContent className="p-3 sm:p-4">
              <h3 className="font-semibold mb-3">Kunlik tushum</h3>
              {dailyChartData.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Bu davrda buyurtma yo'q
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="day" fontSize={11} />
                      <YAxis fontSize={11} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(v: number) => `${formatMoney(v)} so'm`}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top items */}
          <Card>
            <CardContent className="p-3 sm:p-4">
              <h3 className="font-semibold mb-3">Eng ko'p sotilgan taomlar</h3>
              {report.top_items.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">
                  Hozircha buyurtma yo'q
                </p>
              ) : (
                <div className="space-y-2">
                  {report.top_items.map((it, idx) => (
                    <div
                      key={it.menu_item_id}
                      className="flex items-center gap-3 p-2 hover:bg-accent rounded-md"
                    >
                      <span className="w-6 text-center font-bold text-muted-foreground text-sm">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {it.name_uz}
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-semibold">{it.qty_sold} dona</div>
                        <div className="text-xs text-muted-foreground">
                          {formatMoney(it.revenue)} so'm
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Hour chart */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <h3 className="font-semibold mb-3">Soatlar bo'yicha</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="hour" fontSize={10} interval={2} />
                      <YAxis fontSize={10} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Weekday chart */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <h3 className="font-semibold mb-3">Hafta kunlari</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekdayChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="day" fontSize={11} />
                      <YAxis fontSize={10} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Expenses pie */}
          {expensesPieData.length > 0 && (
            <Card>
              <CardContent className="p-3 sm:p-4">
                <h3 className="font-semibold mb-3">Xarajatlar tarkibi</h3>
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
  color: 'emerald' | 'blue' | 'red'
}) {
  const colorMap = {
    emerald: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-blue-100 text-blue-700',
    red: 'bg-red-100 text-red-700',
  }
  return (
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${colorMap[color]}`}>{icon}</div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-wide">
              {label}
            </p>
            <p className="text-sm sm:text-lg font-bold truncate">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
