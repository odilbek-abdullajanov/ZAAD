import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  PieChart,
  Download,
  CreditCard,
  Wallet,
  Clock,
  CheckCircle2,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function FinancialReports() {
  const { t } = useLang()
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'year'>('month')
  const [hoveredBar, setHoveredBar] = useState<number | null>(null)

  // Chart data based on timeframe
  const dataMap = {
    today: {
      revenue: "3,850,000 UZS",
      profit: "2,620,000 UZS",
      avgCheck: "135,000 UZS",
      orders: "34 ta",
      growth: "+14.2%",
      bars: [
        { label: '10:00', val: 20, rev: '280k' },
        { label: '12:00', val: 75, rev: '850k' },
        { label: '14:00', val: 90, rev: '1.1m' },
        { label: '16:00', val: 35, rev: '420k' },
        { label: '18:00', val: 85, rev: '980k' },
        { label: '20:00', val: 100, rev: '1.4m' },
        { label: '22:00', val: 40, rev: '510k' },
      ],
    },
    week: {
      revenue: "24,400,000 UZS",
      profit: "16,800,000 UZS",
      avgCheck: "148,000 UZS",
      orders: "210 ta",
      growth: "+19.8%",
      bars: [
        { label: 'Dush', val: 45, rev: '2.8m' },
        { label: 'Sesh', val: 55, rev: '3.2m' },
        { label: 'Chor', val: 60, rev: '3.6m' },
        { label: 'Pay', val: 70, rev: '4.1m' },
        { label: 'Juma', val: 95, rev: '5.8m' },
        { label: 'Shan', val: 100, rev: '6.4m' },
        { label: 'Yak', val: 85, rev: '5.1m' },
      ],
    },
    month: {
      revenue: "48,650,000 UZS",
      profit: "32,800,000 UZS",
      avgCheck: "142,000 UZS",
      orders: "1,280 ta",
      growth: "+22.5%",
      bars: [
        { label: '1-7 kun', val: 55, rev: '9.8m' },
        { label: '8-14 kun', val: 70, rev: '12.4m' },
        { label: '15-21 kun', val: 85, rev: '14.6m' },
        { label: '22-30 kun', val: 100, rev: '17.8m' },
      ],
    },
    year: {
      revenue: "540,000,000 UZS",
      profit: "365,000,000 UZS",
      avgCheck: "155,000 UZS",
      orders: "14,200 ta",
      growth: "+35.0%",
      bars: [
        { label: '1-Chor', val: 65, rev: '110m' },
        { label: '2-Chor', val: 80, rev: '135m' },
        { label: '3-Chor', val: 90, rev: '155m' },
        { label: '4-Chor', val: 100, rev: '180m' },
      ],
    },
  }

  const current = dataMap[timeframe]

  const topDishes = [
    { name: 'Sultan Kabob Mix', share: 38, amount: '18.4 mln UZS', color: 'bg-[#10b981]' },
    { name: 'Ribeye Steak & Garnir', share: 26, amount: '12.6 mln UZS', color: 'bg-emerald-500' },
    { name: 'Tandir Somsa & Issiq Non', share: 18, amount: '8.7 mln UZS', color: 'bg-teal-500' },
    { name: 'Maxsus Ichimliklar & Choy', share: 10, amount: '4.8 mln UZS', color: 'bg-cyan-500' },
    { name: 'Mavsumiy Salatlar', share: 8, amount: '3.9 mln UZS', color: 'bg-emerald-600' },
  ]

  return (
    <section id="analytics" className="py-32 px-6 relative z-10 border-t border-slate-200/80 dark:border-white/5 bg-slate-50/50 dark:bg-black transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>MOLIYAVIY HISOBOT & ANALITIKA</span>
          </div>

          <h2 className="text-4xl md:text-5xl lg:text-6xl font-semibold text-slate-900 dark:text-white font-manrope">
            Restoraningiz Moliyasi <br />
            <span className="text-[#10b981]">100% Aniq Nazorat Ostida</span>
          </h2>

          <p className="text-slate-600 dark:text-zinc-400 font-light max-w-2xl mx-auto text-base sm:text-lg leading-relaxed">
            Kunlik tushum, kassa xarajatlari, eng ko'p sotilgan taomlar va sof foyda marjasini real-vaqt rejimida grafiklar bilan kuzatib boring.
          </p>
        </div>

        {/* Timeframe Filter Buttons */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex p-1 bg-slate-200/80 dark:bg-zinc-900 border border-slate-300/80 dark:border-white/10 rounded-full flex-wrap justify-center shadow-inner">
            {[
              { key: 'today', label: 'Bugun (Jonli)' },
              { key: 'week', label: 'Haftalik' },
              { key: 'month', label: 'Oylik Hisobot' },
              { key: 'year', label: 'Yillik Dinamika' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTimeframe(tab.key as any)}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${
                  timeframe === tab.key
                    ? 'bg-[#10b981] text-black shadow-md'
                    : 'text-slate-700 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 KPI Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/80 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-all shadow-md dark:shadow-none"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-500 dark:text-zinc-400">Jami Tushum</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-manrope mb-2">
              {current.revenue}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-[#10b981] font-mono">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{current.growth} oldingi davrga nisbatan</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.05 }}
            className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/80 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-all shadow-md dark:shadow-none"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-500 dark:text-zinc-400">Sof Foyda (Marja)</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-manrope mb-2">
              {current.profit}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400 font-mono">
              <span className="text-[#10b981] font-bold">67.4%</span>
              <span>sof rentabellik ulushi</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/80 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-all shadow-md dark:shadow-none"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-500 dark:text-zinc-400">O'rtacha Chek</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-manrope mb-2">
              {current.avgCheck}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-[#10b981] font-mono">
              <span>Mijozlar buyurtmasi ortmoqda</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 }}
            className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/80 backdrop-blur-xl relative overflow-hidden group hover:border-emerald-500/40 transition-all shadow-md dark:shadow-none"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase text-slate-500 dark:text-zinc-400">Buyurtmalar Soni</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-manrope mb-2">
              {current.orders}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-[#10b981] font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>100% avtomatlashgan</span>
            </div>
          </motion.div>

        </div>

        {/* Comprehensive Analytics Dashboard Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Visual Bar Chart (8 cols) */}
          <div className="lg:col-span-8 p-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/90 backdrop-blur-2xl flex flex-col justify-between shadow-xl dark:shadow-none">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
              <div>
                <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white">Tushum va Savdo Oqimi Dinamikasi</h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-mono">Har bir oraliq bo'yicha savdo miqdori va pik nuqtalar</p>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono text-slate-600 dark:text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#10b981]" />
                  <span>Kassa Tushumi</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-zinc-700" />
                  <span>Xarajat</span>
                </div>
              </div>
            </div>

            {/* Interactive Bar Chart Graphic */}
            <div className="h-64 flex items-end justify-between gap-3 pt-8 pb-4 border-b border-slate-200 dark:border-white/10 px-2 relative">
              {current.bars.map((bar, idx) => (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center gap-2 group relative cursor-pointer"
                  onMouseEnter={() => setHoveredBar(idx)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {/* Tooltip on Hover */}
                  {hoveredBar === idx && (
                    <div className="absolute -top-12 bg-slate-900 dark:bg-black border border-[#10b981] px-2.5 py-1 rounded-lg text-[10px] font-mono text-white shadow-xl z-20 whitespace-nowrap">
                      <span>{bar.rev} UZS</span>
                    </div>
                  )}

                  <div className="w-full max-w-[48px] bg-slate-100 dark:bg-zinc-900 rounded-t-xl overflow-hidden flex flex-col justify-end h-48">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${bar.val}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.05 }}
                      className="w-full bg-gradient-to-t from-emerald-600 via-[#10b981] to-[#34d399] rounded-t-xl group-hover:brightness-110 transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                    />
                  </div>
                  
                  <span className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 group-hover:text-slate-950 dark:group-hover:text-white transition-colors">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Bottom summary and Export */}
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-600 dark:text-zinc-400">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Kassa balansi real-vaqtda sinxronlangan</span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => alert("Hisobot PDF formatda yuklandi!")}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-300 border border-slate-200 dark:border-white/10 transition-colors shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>PDF Eksport</span>
                </button>
              </div>
            </div>
          </div>

          {/* Top Dishes Breakdown (4 cols) */}
          <div className="lg:col-span-4 p-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/90 backdrop-blur-2xl flex flex-col justify-between shadow-xl dark:shadow-none">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white">Top 5 Taomlar</h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-500 font-mono mt-0.5">Eng ko'p foyda keltirgan pozitsiyalar</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center">
                  <PieChart className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-4">
                {topDishes.map((dish, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-800 dark:text-zinc-200 font-semibold">{dish.name}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{dish.share}%</span>
                    </div>
                    
                    {/* Progress bar */}
                    <div className="h-2 w-full bg-slate-100 dark:bg-zinc-900 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${dish.share}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        className={`h-full ${dish.color} rounded-full`}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono text-right">
                      {dish.amount}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-zinc-400 font-mono flex items-center justify-between">
              <span>Jami menyu rentabelligi</span>
              <span className="text-[#10b981] font-bold">A'lo darajada ⭐</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  )
}
