import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  Bot,
  BellRing,
  CreditCard,
  ChefHat,
  CheckCircle2,
  Sparkles,
  QrCode,
  Users,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function HeroDashboard() {
  const { lang } = useLang()
  const [activeTab, setActiveTab] = useState<'live' | 'orders' | 'kds'>('live')
  const [pulse, setPulse] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setPulse((p) => p + 1)
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative w-full max-w-6xl mx-auto mt-14 mb-8 select-none">
      
      {/* Volumetric Emerald Backlight Glow */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-[85%] h-[350px] bg-gradient-to-b from-emerald-500/20 via-emerald-500/10 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Perspective Container */}
      <motion.div
        initial={{ opacity: 0, y: 40, rotateX: 10 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10"
        style={{ perspective: 1200 }}
      >
        {/* Main Floating Glass Terminal (RESTORAN OS) */}
        <div className="relative rounded-3xl border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-2xl shadow-[0_25px_70px_rgba(0,0,0,0.15)] dark:shadow-[0_25px_90px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-500 hover:border-emerald-500/40 group">
          
          {/* Top Window Header (Mac OS style traffic dots + Title) */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500/80 border border-rose-600/30" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80 border border-amber-600/30" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80 border border-emerald-600/30" />
              <span className="ml-3 text-[11px] font-mono font-bold text-slate-500 dark:text-zinc-400 tracking-wider">
                RESTORAN OS 2.0 • TERMINAL PRO
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-[11px] font-mono font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  {lang === 'ru'
                    ? 'Прямая синхронизация'
                    : (lang === 'en' ? 'Live Synchronization' : 'Jonli Sinxronizatsiya')}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-700 dark:text-zinc-300 font-semibold">
                Sultan Gourmet
              </span>
            </div>
          </div>

          {/* Terminal Body */}
          <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Live KPIs & Order Flow (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Top Stats Banner */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                
                {/* Stat 1: Bugungi Savdo */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-white/10 relative overflow-hidden">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1 flex items-center justify-between">
                    <span>{lang === 'ru' ? 'Выручка сегодня' : (lang === 'en' ? "Today's Sales" : 'Bugungi Savdo')}</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <div className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white font-manrope">
                    12,850,000 <span className="text-xs font-normal text-slate-500">{lang === 'ru' ? 'сум' : (lang === 'en' ? 'UZS' : "so'm")}</span>
                  </div>
                  <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                    ▲ +28.4% {lang === 'ru' ? 'к вчера' : (lang === 'en' ? 'vs yesterday' : "kechagidan ko'p")}
                  </div>
                  <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                </div>

                {/* Stat 2: Faol Stollar */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-white/10">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1 flex items-center justify-between">
                    <span>{lang === 'ru' ? 'Занятые столы' : (lang === 'en' ? 'Active Tables' : 'Band Stollar')}</span>
                    <Users className="w-3.5 h-3.5 text-blue-500" />
                  </div>
                  <div className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white font-manrope">
                    18 <span className="text-xs font-normal text-slate-500">/ 24</span>
                  </div>
                  <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 mt-1 font-semibold">
                    ● 75% {lang === 'ru' ? 'загрузка зала' : (lang === 'en' ? 'table occupancy' : 'zal bandligi')}
                  </div>
                </div>

                {/* Stat 3: Navbatdagi Buyurtmalar */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-white/10">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mb-1 flex items-center justify-between">
                    <span>{lang === 'ru' ? 'Кухня KDS' : (lang === 'en' ? 'Kitchen KDS' : 'Oshxona KDS')}</span>
                    <ChefHat className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <div className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white font-manrope">
                    6 <span className="text-xs font-normal text-slate-500">{lang === 'ru' ? 'блюд' : (lang === 'en' ? 'orders' : 'taom')}</span>
                  </div>
                  <div className="text-[10px] font-mono text-amber-600 dark:text-amber-400 mt-1 font-semibold">
                    ⏱ {lang === 'ru' ? 'В среднем 8 минут' : (lang === 'en' ? 'Avg. prep 8 mins' : "O'rtacha 8 daqiqa")}
                  </div>
                </div>

              </div>

              {/* Live Interactive Tabs for Feed */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold uppercase text-slate-600 dark:text-zinc-400 tracking-wider">
                    {lang === 'ru'
                      ? 'Лента заказов в реальном времени'
                      : (lang === 'en' ? 'Live Order Feed & Telemetry' : 'Jonli Buyurtmalar Oqimi')}
                  </span>
                  <div className="flex gap-1 p-0.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-lg text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setActiveTab('live')}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        activeTab === 'live'
                          ? 'bg-[#10b981] text-black font-bold'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {lang === 'ru' ? 'Все' : (lang === 'en' ? 'All' : 'Barchasi')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        activeTab === 'orders'
                          ? 'bg-[#10b981] text-black font-bold'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {lang === 'ru' ? 'Касса' : (lang === 'en' ? 'POS' : 'Kassa')}
                    </button>
                  </div>
                </div>

                {/* Simulated Real-Time Cards */}
                <div className="space-y-2.5">
                  
                  {/* Order Item 1 */}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-white/10 flex items-center justify-between gap-3 hover:border-emerald-500/40 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-[#10b981] flex items-center justify-center font-bold text-xs font-mono">
                        № 7
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>
                            {lang === 'ru'
                              ? 'Шашлык-микс x2, Тандырная самса x4'
                              : (lang === 'en' ? 'Sultan Kebab Mix x2, Tandoor Samosa x4' : 'Sultan Kabob Mix x2, Tandir Somsa x4')}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono">
                            {lang === 'ru' ? 'На кухне' : (lang === 'en' ? 'In Kitchen' : 'Oshxonada')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                          {lang === 'ru'
                            ? 'Заказ через QR-меню • ⏱ 2 мин назад'
                            : (lang === 'en' ? 'Placed via Table QR Menu • ⏱ 2 mins ago' : 'QR Menyu orqali buyurtma berildi • ⏱ 2 daqiqa oldin')}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs font-extrabold text-slate-900 dark:text-white shrink-0">
                      340,000 UZS
                    </div>
                  </motion.div>

                  {/* Order Item 2 */}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-white/10 flex items-center justify-between gap-3 hover:border-emerald-500/40 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs font-mono">
                        № 12
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>
                            {lang === 'ru'
                              ? 'Рибай стейк с гарниром, Чай фирменный'
                              : (lang === 'en' ? 'Ribeye Steak & Sides, Herbal Tea' : 'Ribeye Steak & Garnir, Maxsus Choy')}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 font-mono">
                            {lang === 'ru' ? 'Готово' : (lang === 'en' ? 'Ready' : 'Tayyor')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                          {lang === 'ru'
                            ? 'Вызов официанта • Стол №12'
                            : (lang === 'en' ? 'Waiter call accepted • Table #12' : 'Ofitsiant chaqirildi • Stol №12')}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs font-extrabold text-slate-900 dark:text-white shrink-0">
                      280,000 UZS
                    </div>
                  </motion.div>

                  {/* Order Item 3 */}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="p-3.5 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-white/10 flex items-center justify-between gap-3 hover:border-emerald-500/40 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold text-xs font-mono">
                        VIP 2
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>
                            {lang === 'ru'
                              ? 'Баранина из тандыра, Свежие соки'
                              : (lang === 'en' ? 'Braised Lamb Tandoor & Fresh Juices' : "Qo'zichoq Tandir & Sharbatlar")}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#10b981] font-mono">
                            {lang === 'ru' ? 'Оплачено Payme' : (lang === 'en' ? 'Paid via Payme' : "Payme To'landi")}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                          {lang === 'ru'
                            ? 'Бронь через Telegram-бот'
                            : (lang === 'en' ? 'Pre-booked via Telegram Bot' : 'Telegram Bot orqali oldindan band qilingan')}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs font-extrabold text-slate-900 dark:text-white shrink-0">
                      890,000 UZS
                    </div>
                  </motion.div>

                </div>
              </div>

            </div>

            {/* Right Column: Visual Live Chart & Quick Controls (4 cols) */}
            <div className="lg:col-span-4 flex flex-col justify-between p-5 rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-white/10 space-y-4">
              
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-bold uppercase text-slate-700 dark:text-zinc-300">
                    {lang === 'ru' ? 'График продаж и касса' : (lang === 'en' ? 'Sales & Revenue Velocity' : 'Kassa & Savdo Grafigi')}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                    Real-time
                  </span>
                </div>

                {/* Interactive Wave Bars */}
                <div className="h-32 flex items-end justify-between gap-2 pt-4 pb-2 border-b border-slate-200 dark:border-white/10">
                  {[40, 65, 30, 85, 95, 55, 100, 70].map((h, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${h}%` }}
                        transition={{ duration: 0.8, delay: i * 0.05 }}
                        className={`w-full rounded-t-md ${
                          i === 6
                            ? 'bg-[#10b981] shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                            : 'bg-slate-300 dark:bg-zinc-700 hover:bg-emerald-400 transition-colors'
                        }`}
                      />
                      <span className="text-[9px] font-mono text-slate-400">{i + 12}:00</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick System Indicators */}
              <div className="space-y-2 text-xs font-mono pt-2">
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-blue-500" />
                    <span>Telegram Bot 2.0:</span>
                  </span>
                  <span className="text-emerald-500 font-bold">{lang === 'ru' ? 'АКТИВЕН' : (lang === 'en' ? 'ACTIVE' : 'FAOL')}</span>
                </div>

                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{lang === 'ru' ? 'Скорость QR-меню:' : (lang === 'en' ? 'QR Menu Speed:' : 'QR Menyu Tezligi:')}</span>
                  </span>
                  <span className="text-slate-900 dark:text-white font-bold">0.12s (Ultra)</span>
                </div>

                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-purple-500" />
                    <span>{lang === 'ru' ? 'Авто-фискализация:' : (lang === 'en' ? 'Fiscal Receipt:' : 'Avtomatik Chek:')}</span>
                  </span>
                  <span className="text-slate-900 dark:text-white font-bold">{lang === 'ru' ? 'Подключено' : (lang === 'en' ? 'Enabled' : 'Ulangan')}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5 text-xs text-emerald-600 dark:text-emerald-400 font-mono">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ru'
                    ? 'Ресторан полностью оцифрован'
                    : (lang === 'en' ? 'Your restaurant is fully automated' : "Restoraningiz to'liq avtomatlashtirildi")}
                </span>
              </div>

            </div>

          </div>

        </div>

        {/* 4 Floating Satellite 3D Glass Badges around the main Terminal */}

        {/* 1. Top-Left Floating Badge: Telegram Bot Reservation */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden xl:flex items-center gap-3 absolute -top-8 -left-12 p-3.5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-white/15 backdrop-blur-xl shadow-2xl z-20"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white font-manrope">
                {lang === 'ru' ? 'Бронь через Telegram' : (lang === 'en' ? 'New Reservation (Telegram)' : 'Yangi Bron (Telegram)')}
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
              {lang === 'ru' ? 'Стол №5 • 4 гостя, 19:30' : (lang === 'en' ? 'Table #5 • 4 guests, 19:30' : 'Stol №5 • 4 kishi, 19:30')}
            </p>
          </div>
        </motion.div>

        {/* 2. Top-Right Floating Badge: Waiter Call */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="hidden xl:flex items-center gap-3 absolute -top-8 -right-10 p-3.5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-white/15 backdrop-blur-xl shadow-2xl z-20"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white font-manrope">
                {lang === 'ru' ? 'Вызов официанта' : (lang === 'en' ? 'Waiter Call Alert' : 'Ofitsiant Chaqiruvi')}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold">
                {lang === 'ru' ? 'Стол #9' : (lang === 'en' ? 'Table #9' : 'Stol #9')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
              {lang === 'ru' ? 'Запрос счёта' : (lang === 'en' ? 'Bill requested' : 'Hisob-kitob qilish uchun')}
            </p>
          </div>
        </motion.div>

        {/* 3. Bottom-Left Floating Badge: Payme Payment */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="hidden xl:flex items-center gap-3 absolute -bottom-6 -left-10 p-3.5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-white/15 backdrop-blur-xl shadow-2xl z-20"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-[#10b981] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white font-manrope">
              {lang === 'ru' ? 'Оплата подтверждена' : (lang === 'en' ? 'Payment Verified' : "To'lov Tasdiqlandi")}
            </span>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono font-bold">+340,000 UZS (Payme)</p>
          </div>
        </motion.div>

        {/* 4. Bottom-Right Floating Badge: Chef KDS */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
          className="hidden xl:flex items-center gap-3 absolute -bottom-6 -right-8 p-3.5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-white/15 backdrop-blur-xl shadow-2xl z-20"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white font-manrope">
              {lang === 'ru' ? 'Режим кухни KDS' : (lang === 'en' ? 'Chef KDS Live Mode' : 'Oshpaz KDS Rejimi')}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
              {lang === 'ru' ? 'Все 4 блюда готовы' : (lang === 'en' ? 'All 4 dishes plated & ready' : 'Barcha 4 taom tayyorlandi')}
            </p>
          </div>
        </motion.div>

      </motion.div>
    </div>
  )
}
