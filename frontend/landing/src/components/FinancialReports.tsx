import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  PieChart,
  Download,
  Calendar,
  Sparkles,
  UtensilsCrossed,
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Receipt,
  FileSpreadsheet,
  Send,
  Zap,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function FinancialReports() {
  const { lang, t } = useLang()
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'year'>('month')
  const [selectedMetric, setSelectedMetric] = useState<'revenue' | 'profit' | 'avgCheck' | 'orders'>('revenue')
  const [activeTab, setActiveTab] = useState<'dishes' | 'payments' | 'live'>('dishes')
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null)
  const [selectedBarIndex, setSelectedBarIndex] = useState<number>(3) // Default to latest bar

  // Real-time ticker simulation
  const [liveReceiptIndex, setLiveReceiptIndex] = useState(0)
  const liveReceipts = [
    { table: '4-Stol', item: '2x To‘y Oshi, Choy', amount: '112,000 UZS', time: '1 daqiqa oldin', method: 'Payme', badge: 'bg-[#FFE4E1]' },
    { table: 'VIP Xona 2', item: 'Shashlik Mix, Salatlar', amount: '345,000 UZS', time: '3 daqiqa oldin', method: 'Click', badge: 'bg-[#E8EFE8]' },
    { table: '8-Stol', item: 'Ko‘za Sho‘rva, Somsa', amount: '94,000 UZS', time: '6 daqiqa oldin', method: 'Naqd', badge: 'bg-[#EFEDF4]' },
    { table: '12-Stol', item: '4x Steak, Ichimliklar', amount: '480,000 UZS', time: '9 daqiqa oldin', method: 'Uzum Pay', badge: 'bg-[#FFE4E1]' },
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveReceiptIndex((prev) => (prev + 1) % liveReceipts.length)
    }, 3800)
    return () => clearInterval(timer)
  }, [])

  const dataMap = {
    today: {
      periodLabel: 'Bugun',
      revenue: '3,850,000 UZS',
      profit: '2,620,000 UZS',
      avgCheck: '135,000 UZS',
      orders: '34 ta',
      growth: '+14.2%',
      bars: [
        { label: '10:00', val: 25, rev: '280,000 UZS', orders: '3 ta buyurtma' },
        { label: '12:00', val: 75, rev: '850,000 UZS', orders: '8 ta buyurtma' },
        { label: '14:00', val: 95, rev: '1,120,000 UZS', orders: '11 ta buyurtma' },
        { label: '16:00', val: 35, rev: '420,000 UZS', orders: '4 ta buyurtma' },
        { label: '18:00', val: 80, rev: '980,000 UZS', orders: '9 ta buyurtma' },
        { label: '20:00', val: 100, rev: '1,420,000 UZS', orders: '14 ta buyurtma' },
        { label: '22:00', val: 45, rev: '510,000 UZS', orders: '5 ta buyurtma' },
      ],
      peakTime: '14:00 va 20:00 — Tushlik va kechki eng gavjum soatlar',
    },
    week: {
      periodLabel: 'Oxirgi 7 kun',
      revenue: '24,400,000 UZS',
      profit: '16,800,000 UZS',
      avgCheck: '148,000 UZS',
      orders: '210 ta',
      growth: '+19.8%',
      bars: [
        { label: 'Dush', val: 45, rev: '2,800,000 UZS', orders: '24 ta' },
        { label: 'Sesh', val: 55, rev: '3,200,000 UZS', orders: '28 ta' },
        { label: 'Chor', val: 60, rev: '3,600,000 UZS', orders: '31 ta' },
        { label: 'Pay', val: 70, rev: '4,100,000 UZS', orders: '36 ta' },
        { label: 'Juma', val: 95, rev: '5,800,000 UZS', orders: '48 ta' },
        { label: 'Shan', val: 100, rev: '6,400,000 UZS', orders: '54 ta' },
        { label: 'Yak', val: 85, rev: '5,100,000 UZS', orders: '42 ta' },
      ],
      peakTime: 'Juma va Shanba kunlari — Savdo hajmi +40% oshgan',
    },
    month: {
      periodLabel: 'Joriy oy',
      revenue: '48,650,000 UZS',
      profit: '32,800,000 UZS',
      avgCheck: '142,000 UZS',
      orders: '1,280 ta',
      growth: '+22.5%',
      bars: [
        { label: '1-7 kun', val: 55, rev: '9,800,000 UZS', orders: '270 ta' },
        { label: '8-14 kun', val: 70, rev: '12,400,000 UZS', orders: '330 ta' },
        { label: '15-21 kun', val: 85, rev: '14,600,000 UZS', orders: '390 ta' },
        { label: '22-30 kun', val: 100, rev: '17,850,000 UZS', orders: '460 ta' },
      ],
      peakTime: 'Oy oxirida korporativ va oilaviy tadbirlar hisobiga o‘sish',
    },
    year: {
      periodLabel: '2026-yil',
      revenue: '540,000,000 UZS',
      profit: '365,000,000 UZS',
      avgCheck: '155,000 UZS',
      orders: '14,200 ta',
      growth: '+35.0%',
      bars: [
        { label: '1-Chorak', val: 65, rev: '110,000,000 UZS', orders: '3,100 ta' },
        { label: '2-Chorak', val: 80, rev: '135,000,000 UZS', orders: '3,600 ta' },
        { label: '3-Chorak', val: 90, rev: '155,000,000 UZS', orders: '4,000 ta' },
        { label: '4-Chorak', val: 100, rev: '180,000,000 UZS', orders: '4,700 ta' },
      ],
      peakTime: 'Yillik doimiy mijozlar bazasi 2.8 barobarga kengaygan',
    },
  }

  const current = dataMap[timeframe]

  const topDishes = [
    { rank: '#1', name: 'Maxsus To‘y Oshi (1 kg)', orders: '420 porsiya', amount: '17.5 mln', pct: 36, bg: 'bg-[#FFB7B2]' },
    { rank: '#2', name: 'Qo‘y go‘shtli Shashlik Mix', orders: '310 dona', amount: '13.6 mln', pct: 28, bg: 'bg-[#E8EFE8]' },
    { rank: '#3', name: 'Ko‘za Sho‘rva & Tandir Non', orders: '205 dona', amount: '8.7 mln', pct: 18, bg: 'bg-[#EFEDF4]' },
    { rank: '#4', name: 'Mavsumiy Salatlar & Choy', orders: '380 dona', amount: '5.8 mln', pct: 12, bg: 'bg-[#FFE4E1]' },
    { rank: '#5', name: 'Muzdek Ichimliklar & Shirinlik', orders: '190 dona', amount: '3.0 mln', pct: 6, bg: 'bg-stone-200' },
  ]

  const paymentMethods = [
    { name: 'Payme', pct: 44, amount: '21.4 mln', icon: '💳', color: 'bg-[#FFB7B2]' },
    { name: 'Click', pct: 32, amount: '15.5 mln', icon: '📱', color: 'bg-[#E8EFE8]' },
    { name: 'Naqd / Terminal', pct: 18, amount: '8.7 mln', icon: '💵', color: 'bg-[#EFEDF4]' },
    { name: 'Uzum Pay', pct: 6, amount: '3.0 mln', icon: '🍇', color: 'bg-[#FFE4E1]' },
  ]

  const currentActiveBar = current.bars[selectedBarIndex] || current.bars[current.bars.length - 1]

  return (
    <section id="analytics" className="py-20 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Background Soft Blobs */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] rounded-full bg-[#FFE4E1] opacity-40 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-10 right-10 w-[500px] h-[500px] rounded-full bg-[#E8EFE8] opacity-50 blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-10 sm:mb-14 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-3"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>{t('fin_badge')}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight leading-tight"
          >
            {t('fin_title_1')}{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              {t('fin_title_2')}
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-sm sm:text-base mt-2.5 font-normal max-w-lg mx-auto"
          >
            {t('fin_subtitle')}
          </motion.p>

          {/* Timeframe Selector Pill Tabs (Bugun / Hafta / Oy / Yil) */}
          <div className="mt-7 inline-flex items-center p-1 rounded-full bg-white border border-stone-200/90 shadow-soft-sm">
            {(['today', 'week', 'month', 'year'] as const).map((key) => {
              const labels = {
                today: lang === 'ru' ? 'Сегодня' : (lang === 'en' ? 'Today' : 'Bugun'),
                week: lang === 'ru' ? 'Неделя' : (lang === 'en' ? 'Week' : 'Hafta'),
                month: lang === 'ru' ? 'Месяц' : (lang === 'en' ? 'Month' : 'Oy'),
                year: lang === 'ru' ? 'Год' : (lang === 'en' ? 'Year' : 'Yil'),
              }
              const isActive = timeframe === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTimeframe(key)
                    setSelectedBarIndex(dataMap[key].bars.length - 1)
                  }}
                  className={`px-3.5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-outfit transition-all ${
                    isActive
                      ? 'bg-[#292524] text-white font-semibold shadow-soft-sm'
                      : 'text-[#78716C] hover:text-[#292524]'
                  }`}
                >
                  {labels[key]}
                </button>
              )
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LIVE TICKER BANNER (Dynamic Simulated Real-Time Receipts) */}
        {/* ========================================================================= */}
        <div className="mb-6 max-w-4xl mx-auto bg-white/90 backdrop-blur-md rounded-2xl p-2.5 sm:p-3 border border-stone-200/80 shadow-soft-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="flex h-2.5 w-2.5 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFB7B2] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF857F]" />
            </span>
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider shrink-0 hidden xs:inline">
              {lang === 'ru' ? 'Живая выручка:' : (lang === 'en' ? 'Live Stream:' : 'Jonli tushum:')}
            </span>

            <AnimatePresence mode="wait">
              <motion.div
                key={liveReceiptIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex items-center gap-2 truncate text-xs text-stone-800"
              >
                <span className="font-semibold text-[#292524]">
                  {liveReceipts[liveReceiptIndex].table}
                </span>
                <span className="text-stone-400 hidden sm:inline">•</span>
                <span className="text-stone-600 truncate hidden sm:inline">
                  {liveReceipts[liveReceiptIndex].item}
                </span>
                <span className="font-bold text-[#292524] bg-[#FFE4E1] px-2.5 py-0.5 rounded-full border border-[#FFB7B2]/50 shrink-0">
                  {liveReceipts[liveReceiptIndex].amount}
                </span>
                <span className="text-[10px] text-stone-400 shrink-0">
                  ({liveReceipts[liveReceiptIndex].time})
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="shrink-0 flex items-center gap-1 text-[11px] font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
            <Zap className="w-3 h-3 text-[#FFB7B2]" />
            <span className="hidden sm:inline">{lang === 'ru' ? 'Реальное время' : (lang === 'en' ? 'Real-time' : 'Real-vaqt')}</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4 INTERACTIVE KPI METRIC CARDS (Swipeable/Clickable) */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7">
          
          {/* 1. Revenue */}
          <div
            onClick={() => setSelectedMetric('revenue')}
            className={`bg-white rounded-3xl p-4 sm:p-6 border transition-all cursor-pointer ${
              selectedMetric === 'revenue'
                ? 'border-[#FFB7B2] shadow-soft-lg scale-[1.02] bg-white'
                : 'border-stone-200/80 shadow-soft hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[11px] sm:text-xs font-medium text-[#78716C]">Jami Tushum</span>
              <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524]">
                {current.growth}
              </span>
            </div>
            <h3 className="font-outfit font-bold text-lg sm:text-2xl text-[#292524] tracking-tight truncate">
              {current.revenue}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-stone-400 mt-1">{current.periodLabel}</p>
          </div>

          {/* 2. Profit */}
          <div
            onClick={() => setSelectedMetric('profit')}
            className={`bg-white rounded-3xl p-4 sm:p-6 border transition-all cursor-pointer ${
              selectedMetric === 'profit'
                ? 'border-[#E8EFE8] shadow-soft-lg scale-[1.02] bg-white'
                : 'border-stone-200/80 shadow-soft hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[11px] sm:text-xs font-medium text-[#78716C]">Sof Foyda</span>
              <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E8EFE8] text-stone-800">
                67%
              </span>
            </div>
            <h3 className="font-outfit font-bold text-lg sm:text-2xl text-[#292524] tracking-tight truncate">
              {current.profit}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-stone-400 mt-1">Xarajatlar chegirilgan</p>
          </div>

          {/* 3. Avg Check */}
          <div
            onClick={() => setSelectedMetric('avgCheck')}
            className={`bg-white rounded-3xl p-4 sm:p-6 border transition-all cursor-pointer ${
              selectedMetric === 'avgCheck'
                ? 'border-purple-300 shadow-soft-lg scale-[1.02] bg-white'
                : 'border-stone-200/80 shadow-soft hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[11px] sm:text-xs font-medium text-[#78716C]">O‘rtacha Chek</span>
              <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFEDF4] text-stone-700">
                Stol
              </span>
            </div>
            <h3 className="font-outfit font-bold text-lg sm:text-2xl text-[#292524] tracking-tight truncate">
              {current.avgCheck}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-stone-400 mt-1">Mijoz sarfi</p>
          </div>

          {/* 4. Orders count */}
          <div
            onClick={() => setSelectedMetric('orders')}
            className={`bg-white rounded-3xl p-4 sm:p-6 border transition-all cursor-pointer ${
              selectedMetric === 'orders'
                ? 'border-amber-300 shadow-soft-lg scale-[1.02] bg-white'
                : 'border-stone-200/80 shadow-soft hover:border-stone-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[11px] sm:text-xs font-medium text-[#78716C]">Buyurtmalar</span>
              <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524]">
                100%
              </span>
            </div>
            <h3 className="font-outfit font-bold text-lg sm:text-2xl text-[#292524] tracking-tight truncate">
              {current.orders}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-stone-400 mt-1">Bajarildi</p>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* MAIN DASHBOARD (Chart + Interactive Analytics Breakdown) */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main Visual Chart Column (7 Cols on Desktop) */}
          <div className="lg:col-span-7 bg-white rounded-[2.5rem] p-5 sm:p-8 border border-stone-200/90 shadow-soft flex flex-col justify-between">
            <div>
              
              {/* Chart Title Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-100 gap-2">
                <div>
                  <h3 className="font-outfit font-bold text-base sm:text-lg text-[#292524]">
                    Savdo Dinamikasi & Vaqt Taqsimoti
                  </h3>
                  <p className="text-xs text-[#78716C] mt-0.5">
                    Har bir ustunni bosing — batafsil tushum ko‘rinadi
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs text-stone-700 font-medium px-3 py-1 rounded-full bg-stone-100 self-start sm:self-auto">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFB7B2]" />
                  <span>Tanlangan: {currentActiveBar.label}</span>
                </div>
              </div>

              {/* Active Selected Bar Detail Callout Box */}
              <div className="mt-4 p-3 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-stone-400 font-normal">Vaqt oralig‘i: </span>
                  <span className="font-bold text-[#292524]">{currentActiveBar.label}</span>
                </div>
                <div>
                  <span className="text-stone-400 font-normal">Tushum: </span>
                  <span className="font-bold text-[#292524]">{currentActiveBar.rev}</span>
                </div>
                <div className="hidden xs:block">
                  <span className="text-stone-400 font-normal">Hajm: </span>
                  <span className="font-bold text-stone-800">{currentActiveBar.orders}</span>
                </div>
              </div>

              {/* Dynamic Animated Bar Chart */}
              <div className="h-56 sm:h-64 w-full pt-6 flex items-end justify-between gap-2 sm:gap-4 px-1">
                {current.bars.map((bar, idx) => {
                  const isSelected = selectedBarIndex === idx
                  const isHovered = hoveredBarIndex === idx

                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedBarIndex(idx)}
                      onMouseEnter={() => setHoveredBarIndex(idx)}
                      onMouseLeave={() => setHoveredBarIndex(null)}
                      className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                    >
                      {/* Floating Tooltip */}
                      <AnimatePresence>
                        {(isHovered || isSelected) && (
                          <motion.div
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: -4 }}
                            exit={{ opacity: 0, y: 5 }}
                            className="absolute -top-9 px-2 py-0.5 rounded-md bg-[#292524] text-white text-[10px] font-bold shadow-soft whitespace-nowrap z-20 pointer-events-none"
                          >
                            {bar.rev.split(' ')[0]}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Bar Pillar */}
                      <div className="w-full max-w-[44px] bg-stone-100 rounded-2xl h-full flex items-end overflow-hidden p-1">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${bar.val}%` }}
                          transition={{ duration: 0.5, delay: idx * 0.04 }}
                          className={`w-full rounded-xl transition-all duration-300 ${
                            isSelected
                              ? 'bg-[#FF857F]'
                              : isHovered
                              ? 'bg-[#FFB7B2]'
                              : 'bg-stone-300 group-hover:bg-[#FFB7B2]'
                          }`}
                        />
                      </div>

                      {/* Bar Label */}
                      <span
                        className={`text-[10px] sm:text-xs mt-2.5 whitespace-nowrap transition-colors ${
                          isSelected ? 'font-bold text-[#292524]' : 'text-stone-500 font-medium'
                        }`}
                      >
                        {bar.label}
                      </span>
                    </div>
                  )
                })}
              </div>

            </div>

            {/* Peak Time Note */}
            <div className="mt-6 pt-3.5 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#78716C]">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#FFB7B2]" />
                <span className="text-[11px] sm:text-xs">{current.peakTime}</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF857F]" />
                <span>100% real-vaqtda yangilandi</span>
              </div>
            </div>
          </div>


          {/* Right Column: Interactive Multi-Tab Breakdown (5 Cols on Desktop) */}
          <div className="lg:col-span-5 space-y-4">
            
            <div className="bg-white rounded-[2.5rem] p-5 sm:p-7 border border-stone-200/90 shadow-soft">
              
              {/* Tab Selector Buttons (Top Taomlar / To‘lov / Eksport) */}
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-2xl mb-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('dishes')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'dishes'
                      ? 'bg-white text-[#292524] shadow-soft-sm'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  <span>Top Taomlar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('payments')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'payments'
                      ? 'bg-white text-[#292524] shadow-soft-sm'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>To‘lovlar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('live')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'live'
                      ? 'bg-white text-[#292524] shadow-soft-sm'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Eksport</span>
                </button>
              </div>

              {/* Tab Content 1: Top Dishes */}
              {activeTab === 'dishes' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3"
                >
                  {topDishes.map((dish, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-medium text-stone-800 truncate max-w-[180px]">
                          <span className="text-[10px] font-bold text-stone-400 mr-1.5">{dish.rank}</span>
                          {dish.name}
                        </span>
                        <span className="font-bold text-stone-900">{dish.amount}</span>
                      </div>
                      
                      <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${dish.pct * 2.5}%` }}
                          transition={{ duration: 0.5, delay: i * 0.05 }}
                          className={`h-full rounded-full ${dish.bg}`}
                        />
                      </div>
                    </div>
                  ))}

                  <p className="text-[11px] text-stone-400 text-center pt-2">
                    Eng xaridorgir taomlar avtomatik tartiblanadi.
                  </p>
                </motion.div>
              )}

              {/* Tab Content 2: Payment Channels */}
              {activeTab === 'payments' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3"
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    {paymentMethods.map((pm, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-2xl bg-stone-50 border border-stone-100 flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-base">{pm.icon}</span>
                          <span className="text-xs font-bold text-stone-900">{pm.pct}%</span>
                        </div>
                        <div>
                          <span className="text-[11px] font-medium text-stone-700 block">{pm.name}</span>
                          <span className="text-[10px] text-stone-400">{pm.amount}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-2xl bg-[#E8EFE8]/80 border border-stone-200/60 flex items-center gap-2 text-[11px] text-stone-800 mt-2">
                    <CheckCircle2 className="w-4 h-4 text-[#292524] shrink-0" />
                    <span>Payme, Click va Uzum orqali to‘lovlar avtomatik kassa hisobiga tushadi</span>
                  </div>
                </motion.div>
              )}

              {/* Tab Content 3: 1-Click Export & Telegram Auto Bot Notice */}
              {activeTab === 'live' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3 text-xs"
                >
                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-100 space-y-2">
                    <span className="text-[11px] font-bold text-[#292524] uppercase tracking-wider block">
                      Hisobotlarni yuklab olish
                    </span>
                    <p className="text-stone-500 text-[11px] leading-relaxed">
                      Buxgalteriya va soliq hisobotlari uchun tayyor Excel / PDF formatida eksport.
                    </p>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => alert("Excel hisobot generatsiya qilinmoqda...")}
                        className="flex-1 py-2 px-3 rounded-xl bg-white border border-stone-200 text-stone-800 font-semibold text-[11px] shadow-soft-sm hover:border-[#FFB7B2] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#292524]" />
                        <span>Excel .xlsx</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => alert("PDF hisobot generatsiya qilinmoqda...")}
                        className="flex-1 py-2 px-3 rounded-xl bg-white border border-stone-200 text-stone-800 font-semibold text-[11px] shadow-soft-sm hover:border-[#FFB7B2] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#FF857F]" />
                        <span>PDF Format</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FFE4E1]/50 border border-[#FFE4E1] flex items-center gap-2.5 text-[11px] text-stone-800">
                    <Send className="w-4 h-4 text-stone-800 shrink-0" />
                    <span>Har kuni 23:00 da kunlik umumiy tushum va qoldiqlar Telegram botingizga boradi</span>
                  </div>
                </motion.div>
              )}

            </div>

          </div>

        </div>

      </div>
    </section>
  )
}
