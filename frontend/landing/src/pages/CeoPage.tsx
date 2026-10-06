import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Sparkles,
  Send,
  Instagram,
  Terminal,
  Cpu,
  Layers,
  Zap,
  CheckCircle2,
  ExternalLink,
  Code2,
  Rocket,
  ShieldCheck,
  Globe2,
} from 'lucide-react'
import GrainOverlay from '../components/GrainOverlay'
import { ZaadBadge } from '../components/ZaadLogo'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'

interface ConsoleScenario {
  id: string
  labelUz: string
  labelRu: string
  labelEn: string
  command: string
  stepsUz: string[]
  stepsRu: string[]
  stepsEn: string[]
  resultUz: string
  resultRu: string
  resultEn: string
}

const CONSOLE_SCENARIOS: ConsoleScenario[] = [
  {
    id: 'zaad-os',
    labelUz: '⚡ Restoran OS & KDS',
    labelRu: '⚡ Ресторанная ОС и KDS',
    labelEn: '⚡ Restaurant OS & KDS',
    command: 'ai-architect build --project "ZAAD Ecosystem" --speed 10x',
    stepsUz: [
      'FastAPI asinxron backend va PostgreSQL 16 ma’lumotlar bazasi ulanmoqda...',
      'Redis Pub/Sub va WebSocket orqali millisekundlik KDS sinxronizatsiyasi o‘rnatildi.',
      'Oshpazlar uchun sensorli ekran, kassa POS va ofitsiant Telegram boti integratsiya qilindi.',
    ],
    stepsRu: [
      'Подключение асинхронного FastAPI и базы данных PostgreSQL 16...',
      'Настройка миллисекундной синхронизации KDS через Redis Pub/Sub и WebSocket.',
      'Интеграция сенсорного экрана для кухни, кассового POS и Telegram-бота для официантов.',
    ],
    stepsEn: [
      'Bootstrapping async FastAPI backend with PostgreSQL 16 models...',
      'Configuring sub-millisecond KDS synchronization via Redis Pub/Sub & WebSockets.',
      'Integrating touch kitchen display, POS terminal, and waiter Telegram bot.',
    ],
    resultUz: '✓ Tizim to‘liq ishga tushdi: Qog‘oz cheklarsiz, 0% xatolik, 2x tezlik!',
    resultRu: '✓ Система запущена: 0% ошибок, без бумаги, скорость обслуживания 2x!',
    resultEn: '✓ System online: 100% paperless, 0% order error, 2x turnover speed!',
  },
  {
    id: 'ai-agents',
    labelUz: '🤖 Avtonom AI Agentlar',
    labelRu: '🤖 Автономные AI-Агенты',
    labelEn: '🤖 Autonomous AI Agents',
    command: 'agentic-ai generate --workflow "End-to-End Enterprise Automation"',
    stepsUz: [
      'Biznes mantiqini chuqur tahlil qilish va optimal ma’lumotlar modelini chizish...',
      'LLM orqali buyurtmalarni prognozlash va avtomatlashtirilgan xabarnomalar zanjirini ulash...',
      'Agentik muhandislik: Murakkab kod bazalarini soniyalarda refaktoring va test qilish.',
    ],
    stepsRu: [
      'Глубокий анализ бизнес-логики и построение оптимальной структуры данных...',
      'Прогнозирование заказов через LLM и подключение умных цепочек уведомлений...',
      'Агентная разработка: мгновенный рефакторинг и тестирование кодовой базы.',
    ],
    stepsEn: [
      'Analyzing business domain logic and architecting optimal data streams...',
      'Predicting order volumes via LLM and chaining real-time proactive notification bots...',
      'Agentic engineering: Autonomous refactoring, debugging, and continuous delivery.',
    ],
    resultUz: '✓ Natija: Inson omilisiz 24/7 ishlaydigan aqlli avtomatizatsiya!',
    resultRu: '✓ Результат: Умная автоматизация, работающая 24/7 без сбоев!',
    resultEn: '✓ Result: Flawless 24/7 intelligent automation with zero downtime!',
  },
  {
    id: 'fullstack-saas',
    labelUz: '📱 Fullstack SaaS & PWA',
    labelRu: '📱 Fullstack SaaS и PWA',
    labelEn: '📱 Fullstack SaaS & PWA',
    command: 'vite build --app "PWA QR Menu & Cloud Dashboard" --modern-design',
    stepsUz: [
      'Zero-friction QR menyu: Ilova o‘rnatish shart emas, har qanday brauzerda 60fps tezlik.',
      'Yapon/Skandinav estetikasi: Porcelain white (#FDFCF8) va Coral (#FFB7B2) dizayn tizimi.',
      'PWA offline kesh va Telegram WebApp 2.0 to‘liq qo‘llab-quvvatlanadi.',
    ],
    stepsRu: [
      'Zero-friction QR-меню: Без скачивания приложений, 60fps в любом мобильном браузере.',
      'Японо-скандинавская эстетика: Палитра Porcelain (#FDFCF8) и Coral (#FFB7B2).',
      'Офлайн-кэш PWA и полная поддержка Telegram WebApp 2.0.',
    ],
    stepsEn: [
      'Zero-friction QR menu: No app downloads needed, butter-smooth 60fps mobile execution.',
      'Warm Japandi aesthetic: Porcelain white (#FDFCF8) & Coral (#FFB7B2) design tokens.',
      'Offline PWA caching and native Telegram WebApp 2.0 integration.',
    ],
    resultUz: '✓ Natija: Mehmonlar uchun qulay, restoran egalari uchun daromadli!',
    resultRu: '✓ Результат: Удобство для гостей и максимальная прибыль для ресторатора!',
    resultEn: '✓ Result: Delightful guest experience and unmatched operator efficiency!',
  },
]

export default function CeoPage() {
  const { lang, setLang, t } = useLang()
  const [activeScenarioId, setActiveScenarioId] = useState<string>('zaad-os')
  const [typedOutput, setTypedOutput] = useState<string[]>([])
  const [isTyping, setIsTyping] = useState<boolean>(false)

  const activeScenario =
    CONSOLE_SCENARIOS.find((s) => s.id === activeScenarioId) || CONSOLE_SCENARIOS[0]

  // Update page title
  useEffect(() => {
    document.title = t('ceo_page_title')
  }, [lang, t])

  // Typing animation effect when scenario changes
  useEffect(() => {
    setIsTyping(true)
    setTypedOutput([])

    const steps =
      lang === 'uz'
        ? activeScenario.stepsUz
        : lang === 'ru'
        ? activeScenario.stepsRu
        : activeScenario.stepsEn

    let currentStep = 0
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        const nextStep = steps[currentStep]
        setTypedOutput((prev) => [...prev, nextStep])
        currentStep++
      } else {
        setIsTyping(false)
        clearInterval(interval)
      }
    }, 450)

    return () => clearInterval(interval)
  }, [activeScenarioId, lang])

  const scenarioResult =
    lang === 'uz'
      ? activeScenario.resultUz
      : lang === 'ru'
      ? activeScenario.resultRu
      : activeScenario.resultEn

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#FDFCF8] text-[#292524] font-outfit relative flex flex-col justify-between p-3 sm:p-5 lg:p-6 selection:bg-[#FFB7B2] selection:text-[#292524]">
      {/* 1. Global Persistent Analog Grain Texture */}
      <GrainOverlay />

      {/* 2. Ambient Blurred Pastel Blobs */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-28 -right-28 w-[500px] h-[500px] rounded-full bg-[#FFE4E1] opacity-60 blur-[130px] animate-float-slow" />
        <div className="absolute top-1/2 -left-36 w-[450px] h-[450px] rounded-full bg-[#EFEDF4] opacity-50 blur-[120px] animate-float-delayed" />
        <div className="absolute -bottom-24 right-1/3 w-[450px] h-[450px] rounded-full bg-[#E8EFE8] opacity-50 blur-[120px] animate-float-slow" />
      </div>

      {/* 3. Top Navigation Header (Compact Pill) */}
      <header className="relative z-20 w-full max-w-7xl mx-auto mb-3 lg:mb-4">
        <div className="bg-white/90 backdrop-blur-xl border border-stone-200/90 rounded-full px-4 sm:px-6 py-2.5 shadow-soft flex items-center justify-between transition-all">
          
          {/* Left: Back to Home + ZAAD Logo */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 text-xs font-semibold transition-all group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="hidden sm:inline">{t('ceo_back_home')}</span>
            </Link>

            <div className="h-4 w-[1px] bg-stone-200 hidden sm:block" />

            <Link to="/" className="flex items-center gap-2 group">
              <ZaadBadge size="sm" variant="coral-dark" className="group-hover:scale-105 transition-transform" />
              <span className="font-extrabold text-lg tracking-tight text-[#292524]">
                ZAAD<span className="text-[#FF857F]">.UZ</span>
              </span>
            </Link>
          </div>

          {/* Center: Live Availability Beacon */}
          <div className="hidden md:inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E8EFE8]/90 border border-emerald-200/80 text-xs font-medium text-stone-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="truncate max-w-xs">{t('ceo_status')}</span>
          </div>

          {/* Right: Language Switcher & Quick Links */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Segmented Lang Switcher */}
            <div className="flex items-center bg-stone-100 rounded-full p-0.5 border border-stone-200/70 shadow-soft-sm">
              {(['uz', 'ru', 'en'] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition-all ${
                    lang === l
                      ? 'bg-white text-[#292524] shadow-soft-sm'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Direct Telegram Pill */}
            <a
              href="https://t.me/adil_ksa"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-xs font-medium transition-all shadow-soft active:scale-95"
            >
              <Send className="w-3 h-3 text-[#FFB7B2]" />
              <span className="hidden sm:inline">Telegram</span>
            </a>
          </div>

        </div>
      </header>

      {/* 4. Master Bento Grid Dashboard (Fills Screen on Desktop) */}
      <main className="relative z-10 w-full max-w-7xl mx-auto flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 lg:gap-5 h-full items-stretch">
          
          {/* ======================================================== */}
          {/* LEFT COLUMN (Cols 1-5): Executive Portrait & Profile Card */}
          {/* ======================================================== */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 rounded-[28px] border border-stone-200/90 shadow-soft-lg p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden"
            style={{ backgroundColor: '#FFFFFF' }}
          >
            {/* Ambient Corner Light */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#FFE4E1]/40 rounded-full blur-2xl pointer-events-none" />

            {/* Top section: Photo + Identity Badges */}
            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 mb-4">
                
                {/* Portrait Frame with Glow */}
                <div className="relative group shrink-0">
                  <div className="absolute -inset-1.5 bg-gradient-to-tr from-[#FFB7B2] via-[#FFE4E1] to-[#E8EFE8] rounded-[22px] blur-sm opacity-70 group-hover:opacity-100 transition-opacity" />
                  <div className="relative w-28 h-36 sm:w-32 sm:h-40 rounded-[18px] overflow-hidden border-2 border-white shadow-soft bg-stone-100">
                    <img
                      src="/images/odiljon.jpg"
                      alt="Odiljon Abdullajonov"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>

                {/* Identity & Tags */}
                <div className="text-center sm:text-left space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524] text-[11px] font-bold tracking-wide uppercase border border-[#FFB7B2]/60">
                    <Sparkles className="w-3 h-3 text-[#292524]" />
                    <span>Founder & CEO</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#292524] tracking-tight leading-tight">
                    {t('ceo_hero_name')}
                  </h1>

                  <p className="text-xs sm:text-sm font-semibold text-[#FF857F]">
                    {t('ceo_hero_tagline')}
                  </p>

                  <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-semibold">
                      ⚡ 18 yosh
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E8EFE8] text-stone-800 text-[11px] font-semibold">
                      🤖 AI Visionary
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-semibold">
                      🚀 ZAAD.uz
                    </span>
                  </div>
                </div>

              </div>

              {/* Bio description */}
              <div className="bg-[#FDFCF8] rounded-2xl p-3.5 border border-stone-200/70 text-xs sm:text-[13px] text-stone-700 leading-relaxed font-normal">
                {t('ceo_bio')}
              </div>

              {/* Handwritten Quote in Reenie Beanie */}
              <div className="pt-3 text-center sm:text-left">
                <p className="font-reenie text-xl sm:text-2xl text-[#292524] -rotate-1 select-none leading-tight">
                  {t('ceo_quote')}
                </p>
              </div>
            </div>

            {/* Bottom Actions: Social Badges & Direct Message */}
            <div className="relative z-10 pt-4 border-t border-stone-100 flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href="https://t.me/adil_ksa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-stone-50 hover:bg-[#FFE4E1]/40 border border-stone-200 text-xs font-semibold text-[#292524] transition-all shadow-soft-sm hover:shadow-soft active:scale-95 group"
                >
                  <Send className="w-3.5 h-3.5 text-[#292524] group-hover:translate-x-0.5 transition-transform" />
                  <span>@adil_ksa</span>
                </a>

                <a
                  href="https://instagram.com/7odilxan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-stone-50 hover:bg-[#FFE4E1]/40 border border-stone-200 text-xs font-semibold text-[#292524] transition-all shadow-soft-sm hover:shadow-soft active:scale-95 group"
                >
                  <Instagram className="w-3.5 h-3.5 text-pink-600 group-hover:scale-110 transition-transform" />
                  <span>@7odilxan</span>
                </a>
              </div>

              <a
                href="https://t.me/adil_ksa"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-xs font-semibold tracking-wide transition-all shadow-soft hover:shadow-soft-lg active:scale-95"
              >
                <span>{t('ceo_btn_telegram')}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#FFB7B2]" />
              </a>
            </div>

          </motion.div>

          {/* ======================================================== */}
          {/* RIGHT COLUMN (Cols 6-12): Bento Metrics & AI Console    */}
          {/* ======================================================== */}
          <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4 justify-between h-full">
            
            {/* Top 3 Metric Pills / Bento Cards */}
            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-3 gap-2.5 sm:gap-3"
            >
              {/* Stat 1: 18 yosh */}
              <div
                className="rounded-2xl border border-stone-200/90 p-3 sm:p-4 shadow-soft flex flex-col justify-between"
                style={{ backgroundColor: '#FFFFFF' }}
              >
                <div className="flex items-center justify-between text-stone-500 mb-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider">{t('ceo_stat_label_age')}</span>
                  <Zap className="w-3.5 h-3.5 text-[#FF857F]" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#292524] tracking-tight">
                    {t('ceo_stats_age')}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-stone-500 font-medium">
                    {t('ceo_stats_age_sub')}
                  </div>
                </div>
              </div>

              {/* Stat 2: 10x Build Speed */}
              <div
                className="rounded-2xl border border-stone-200/90 p-3 sm:p-4 shadow-soft flex flex-col justify-between"
                style={{ backgroundColor: '#FFFFFF' }}
              >
                <div className="flex items-center justify-between text-stone-500 mb-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider">{t('ceo_stat_label_speed')}</span>
                  <Cpu className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#292524] tracking-tight">
                    {t('ceo_stats_speed')}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-stone-500 font-medium">
                    {t('ceo_stats_speed_sub')}
                  </div>
                </div>
              </div>

              {/* Stat 3: Fullstack Depth */}
              <div
                className="rounded-2xl border border-stone-200/90 p-3 sm:p-4 shadow-soft flex flex-col justify-between"
                style={{ backgroundColor: '#FFFFFF' }}
              >
                <div className="flex items-center justify-between text-stone-500 mb-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider">{t('ceo_stat_label_scope')}</span>
                  <Layers className="w-3.5 h-3.5 text-[#292524]" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#292524] tracking-tight">
                    {t('ceo_stats_scope')}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-stone-500 font-medium">
                    {t('ceo_stats_scope_sub')}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Center: Futuristic Interactive AI Capability Console / Studio */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 rounded-[28px] border border-stone-800 bg-[#1c1917] text-white p-4 sm:p-5 shadow-2xl flex flex-col justify-between overflow-hidden relative"
            >
              {/* Top Terminal Bar */}
              <div>
                <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF857F]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFE4E1]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                    </div>
                    <span className="text-xs font-mono text-stone-400 pl-2">
                      odiljon@ai-studio:~/craft-everything
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-800 text-[10px] font-mono text-emerald-400">
                    <Terminal className="w-3 h-3" />
                    <span>AI Engine Active</span>
                  </div>
                </div>

                {/* Interactive Scenario Selector Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
                  {CONSOLE_SCENARIOS.map((scenario) => {
                    const label =
                      lang === 'uz'
                        ? scenario.labelUz
                        : lang === 'ru'
                        ? scenario.labelRu
                        : scenario.labelEn
                    const isActive = scenario.id === activeScenarioId

                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        onClick={() => setActiveScenarioId(scenario.id)}
                        className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                          isActive
                            ? 'bg-[#FFB7B2] text-[#292524] font-semibold shadow-coral-glow'
                            : 'bg-stone-800/90 text-stone-300 hover:bg-stone-700 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                {/* Command Line Input Simulation */}
                <div className="bg-stone-900/90 rounded-xl p-2.5 font-mono text-xs text-stone-300 border border-stone-800 flex items-center gap-2 mb-3">
                  <span className="text-emerald-400">$</span>
                  <span className="text-[#FFE4E1] font-semibold truncate">{activeScenario.command}</span>
                </div>
              </div>

              {/* Execution Steps Terminal Stream */}
              <div className="my-2 space-y-2 font-mono text-[12px] sm:text-[12.5px] leading-relaxed overflow-hidden">
                <AnimatePresence mode="popLayout">
                  {typedOutput.map((step, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-2 text-stone-300"
                    >
                      <span className="text-[#FFB7B2] font-bold">↳</span>
                      <span>{step}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Live result banner */}
                {!isTyping && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 mt-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{scenarioResult}</span>
                  </motion.div>
                )}
              </div>

              {/* Terminal Footer Indicator */}
              <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-500 font-mono">
                <span>Architecture: Fullstack AI Multi-Agent</span>
                <span className="text-stone-400">Status: 200 OK (Zero Friction)</span>
              </div>
            </motion.div>

            {/* Bottom Callout Banner */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-stone-200/90 p-3 sm:p-4 shadow-soft flex flex-col sm:flex-row items-center justify-between gap-3"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="w-9 h-9 rounded-full bg-[#FFE4E1] flex items-center justify-center text-[#292524] shrink-0">
                  <Rocket className="w-4 h-4 text-[#292524]" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#292524]">
                    {t('ceo_cta_title')}
                  </div>
                  <div className="text-[11px] text-stone-500 font-normal">
                    {t('ceo_cta_sub')}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://t.me/adil_ksa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white text-xs font-semibold transition-all shadow-soft active:scale-95 whitespace-nowrap"
                >
                  Telegram: @adil_ksa
                </a>
              </div>
            </motion.div>

          </div>

        </div>
      </main>

      {/* 5. Minimal Footer */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto pt-2 lg:pt-3 text-center text-[11px] text-stone-400 font-medium">
        {t('ceo_footer_copy')}
      </footer>
    </div>
  )
}
