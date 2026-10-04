import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Store,
  User,
  Phone,
  Lock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Bot,
  Hash,
  Send,
  ExternalLink,
  Eye,
  EyeOff,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { registerRestaurant } from '../lib/api'
import { getAdminUrl } from '../lib/urls'
import { useLang } from '../lib/i18n'

interface Props {
  isOpen: boolean
  initialPlan?: string
  onClose: () => void
}

export default function RegisterModal({ isOpen, initialPlan = 'starter', onClose }: Props) {
  const { lang, t } = useLang()

  // Steps: 1 = Restaurant, 2 = Admin, 3 = Telegram Bot (Optional), 4 = Success
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [showBotInputs, setShowBotInputs] = useState<boolean>(false)

  const [form, setForm] = useState({
    restaurant_name: '',
    owner_name: '',
    phone: '',
    username: '',
    password: '',
    bot_token: '',
    owner_telegram_id: '',
    address: '',
    tariff: 'starter',
  })

  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [successData, setSuccessData] = useState<{
    restaurant_name: string
    username: string
    tariff: string
    access_token: string
    bot_username?: string | null
  } | null>(null)

  useEffect(() => {
    if (isOpen) {
      setStep(1)
      setError('')
      setShowBotInputs(false)
      setForm((prev) => ({
        ...prev,
        tariff: initialPlan || 'starter',
      }))
    }
  }, [isOpen, initialPlan])

  // Step 1 Validation -> Go to Step 2
  const handleNextToStep2 = () => {
    setError('')
    if (!form.restaurant_name.trim()) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, укажите название ресторана.'
          : lang === 'en'
          ? 'Please enter restaurant name.'
          : 'Iltimos, restoran yoki kafe nomini kiriting.'
      )
      return
    }
    if (!form.owner_name.trim()) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, укажите имя владельца.'
          : lang === 'en'
          ? 'Please enter owner name.'
          : 'Iltimos, rahbar yoki mas’ul shaxs ismini kiriting.'
      )
      return
    }
    setStep(2)
  }

  // Step 2 Validation -> Go to Step 3
  const handleNextToStep3 = () => {
    setError('')
    if (!form.phone.trim()) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, введите номер телефона.'
          : lang === 'en'
          ? 'Please enter phone number.'
          : 'Iltimos, telefon raqamingizni kiriting.'
      )
      return
    }
    if (!form.username.trim() || form.username.trim().length < 3) {
      setError(
        lang === 'ru'
          ? 'Логин должен содержать не менее 3 символов.'
          : lang === 'en'
          ? 'Username must be at least 3 characters.'
          : 'Admin taxallusi kamida 3 ta belgidan iborat bo‘lishi kerak.'
      )
      return
    }
    if (!form.password.trim() || form.password.trim().length < 4) {
      setError(
        lang === 'ru'
          ? 'Пароль должен содержать не менее 4 символов.'
          : lang === 'en'
          ? 'Password must be at least 4 characters.'
          : 'Parol kamida 4 ta belgidan iborat bo‘lishi kerak.'
      )
      return
    }
    setStep(3)
  }

  // Submit registration: skipBot = true (without bot) or false (with bot)
  const handleFinalSubmit = async (skipBot: boolean = false) => {
    setError('')
    setLoading(true)

    try {
      const cleanBotToken = !skipBot && form.bot_token.trim() ? form.bot_token.trim() : null
      let cleanTelegramId: number | null = null

      if (!skipBot && form.owner_telegram_id.trim()) {
        const idVal = form.owner_telegram_id.trim()
        if (!/^\d+$/.test(idVal) || parseInt(idVal, 10) <= 0) {
          setError(
            lang === 'ru'
              ? 'Telegram User ID должен содержать только положительные цифры.'
              : lang === 'en'
              ? 'Telegram User ID must contain only positive digits.'
              : 'Telegram User ID faqat musbat raqamlardan iborat bo‘lishi kerak.'
          )
          setLoading(false)
          return
        }
        cleanTelegramId = parseInt(idVal, 10)
      }

      const res = await registerRestaurant({
        restaurant_name: form.restaurant_name.trim(),
        owner_name: form.owner_name.trim(),
        phone: form.phone.trim(),
        username: form.username.trim(),
        password: form.password.trim(),
        bot_token: cleanBotToken,
        owner_telegram_id: cleanTelegramId,
        address: form.address.trim() || undefined,
        tariff: form.tariff || 'starter',
      })

      setSuccessData({
        restaurant_name: res.restaurant_name,
        username: res.username,
        tariff: res.tariff || form.tariff,
        access_token: res.access_token,
        bot_username: res.bot_username,
      })
      setStep(4)
    } catch (err: any) {
      console.error('Registration error:', err)
      const detail = err?.response?.data?.detail
      if (typeof detail === 'string') {
        setError(detail)
      } else if (Array.isArray(detail)) {
        const msg = detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(', ')
        setError(msg)
      } else if (err?.message) {
        setError(`Xatolik: ${err.message}`)
      } else {
        setError(
          lang === 'ru'
            ? 'Ошибка при регистрации. Пожалуйста, попробуйте снова.'
            : lang === 'en'
            ? 'Registration failed. Please try again.'
            : 'Ro‘yxatdan o‘tishda xatolik yuz berdi. Iltimos, qaytadan urinib ko‘ring.'
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoToAdmin = () => {
    if (!successData) return
    const token = successData.access_token
    try {
      localStorage.setItem('dasturxon_admin_token', token)
    } catch (e) {
      console.warn(e)
    }
    const targetUrl = getAdminUrl(`/?token=${token}`)
    window.location.href = targetUrl
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#292524]/60 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl rounded-[28px] sm:rounded-[32px] border border-stone-200/90 shadow-2xl p-5 sm:p-7 overflow-hidden z-10 my-auto text-[#292524] font-outfit"
            style={{ backgroundColor: '#FFFFFF' }}
          >
            {/* Ambient Background Light */}
            <div className="absolute top-0 right-0 w-56 h-56 bg-[#FFE4E1]/40 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-56 h-56 bg-[#E8EFE8]/40 rounded-full blur-3xl pointer-events-none" />

            {/* Header & Close Button */}
            <div className="relative z-10 flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFE4E1] text-[#292524] text-[11px] font-bold uppercase tracking-wider mb-1.5 border border-[#FFB7B2]/60">
                  <Sparkles className="w-3 h-3 text-[#292524]" />
                  <span>{step === 4 ? t('register_success_title') : t('register_title')}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#292524] tracking-tight">
                  {step === 4
                    ? `${form.restaurant_name || 'Restoraningiz'} tayyor!`
                    : t('register_subtitle')}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-500 hover:text-stone-900 flex items-center justify-center transition-all shrink-0 active:scale-90"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Progress Indicator (Steps 1, 2, 3) */}
            {step < 4 && (
              <div className="relative z-10 mb-5">
                <div className="grid grid-cols-3 gap-2 mb-2 text-center text-xs font-semibold">
                  <div
                    className={`flex items-center justify-center gap-1.5 py-1 rounded-xl transition-all ${
                      step >= 1 ? 'text-[#292524] font-bold' : 'text-stone-400'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                        step === 1
                          ? 'bg-[#292524] text-white shadow-soft-sm'
                          : step > 1
                          ? 'bg-emerald-500 text-white'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {step > 1 ? '✓' : '1'}
                    </span>
                    <span className="hidden sm:inline">{t('register_step_1')}</span>
                  </div>

                  <div
                    className={`flex items-center justify-center gap-1.5 py-1 rounded-xl transition-all ${
                      step >= 2 ? 'text-[#292524] font-bold' : 'text-stone-400'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                        step === 2
                          ? 'bg-[#292524] text-white shadow-soft-sm'
                          : step > 2
                          ? 'bg-emerald-500 text-white'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {step > 2 ? '✓' : '2'}
                    </span>
                    <span className="hidden sm:inline">{t('register_step_2')}</span>
                  </div>

                  <div
                    className={`flex items-center justify-center gap-1.5 py-1 rounded-xl transition-all ${
                      step === 3 ? 'text-[#292524] font-bold' : 'text-stone-400'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                        step === 3
                          ? 'bg-[#292524] text-white shadow-soft-sm'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      3
                    </span>
                    <span className="hidden sm:inline">{t('register_step_3')}</span>
                  </div>
                </div>

                {/* Smooth Animated Progress Bar */}
                <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#FFB7B2] to-[#292524] transition-all duration-300 rounded-full"
                    style={{
                      width: step === 1 ? '33.33%' : step === 2 ? '66.66%' : '100%',
                    }}
                  />
                </div>
              </div>
            )}

            {/* Error Message Alert */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-semibold flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="leading-snug">{error}</span>
              </motion.div>
            )}

            {/* Form Content Steps */}
            <div className="relative z-10">
              {/* ======================================================== */}
              {/* STEP 1: RESTAURANT BASICS & TARIFF                       */}
              {/* ======================================================== */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4"
                >
                  {/* Restaurant Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#FF857F]" />
                      <span>{t('register_rest_name')} *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.restaurant_name}
                      onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
                      placeholder="Masalan: Rayhon Milliy Taomlar"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                    />
                  </div>

                  {/* Owner Full Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#292524]" />
                      <span>{t('register_owner_name')} *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.owner_name}
                      onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                      placeholder="Masalan: Odiljon Abdullajonov"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                    />
                  </div>

                  {/* Address (Optional) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-stone-500" />
                      <span>{t('register_address')}</span>
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Masalan: Toshkent sh., Chilonzor tumani"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                    />
                  </div>

                  {/* Tariff Selection Pills */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('register_tariff')}</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'starter', label: 'Starter', price: '0 so‘m' },
                        { id: 'pro', label: 'Pro', price: '199k/oy' },
                        { id: 'max', label: 'Max', price: '399k/oy' },
                      ].map((tf) => (
                        <button
                          key={tf.id}
                          type="button"
                          onClick={() => setForm({ ...form, tariff: tf.id })}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            form.tariff === tf.id
                              ? 'border-[#292524] bg-[#292524] text-white shadow-soft-sm'
                              : 'border-stone-200 bg-stone-50 hover:bg-stone-100/80 text-stone-700'
                          }`}
                        >
                          <div className="text-xs font-bold">{tf.label}</div>
                          <div
                            className={`text-[10px] ${
                              form.tariff === tf.id ? 'text-[#FFB7B2]' : 'text-stone-500'
                            }`}
                          >
                            {tf.price}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Step 1 Action */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleNextToStep2}
                      className="w-full py-3 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white font-bold text-sm transition-all shadow-soft active:scale-95 flex items-center justify-center gap-2"
                    >
                      <span>{t('register_next')}</span>
                      <ArrowRight className="w-4 h-4 text-[#FFB7B2]" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ======================================================== */}
              {/* STEP 2: ADMIN ACCOUNT (PHONE, USERNAME, PASSWORD)        */}
              {/* ======================================================== */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4"
                >
                  {/* Phone Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t('register_phone')} *</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                    />
                  </div>

                  {/* Username (Login) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-[#292524]" />
                      <span>{t('register_username')} *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={form.username}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                        })
                      }
                      placeholder="masalan: rayhon_admin"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm font-mono focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                    />
                  </div>

                  {/* Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#FF857F]" />
                      <span>{t('register_password')} *</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="Kamida 4 ta belgi"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-stone-200 bg-[#FDFCF8] text-sm focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Bottom Navigation Buttons */}
                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-3 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-bold text-xs transition-all flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{t('register_back')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNextToStep3}
                      className="flex-1 py-3 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white font-bold text-sm transition-all shadow-soft active:scale-95 flex items-center justify-center gap-2"
                    >
                      <span>{t('register_next')}</span>
                      <ArrowRight className="w-4 h-4 text-[#FFB7B2]" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ======================================================== */}
              {/* STEP 3: TELEGRAM BOT (OPTIONAL / SKIP OR ENTER NOW)      */}
              {/* ======================================================== */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4"
                >
                  {/* Friendly Info Card */}
                  <div className="p-4 rounded-2xl bg-[#FFE4E1]/50 border border-[#FFB7B2]/60">
                    <div className="flex items-center gap-2 mb-1">
                      <Bot className="w-4 h-4 text-[#292524]" />
                      <span className="text-xs font-bold text-[#292524] uppercase tracking-wide">
                        {t('register_bot_optional_badge')}
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed font-normal">
                      {t('register_bot_optional_desc')}
                    </p>
                  </div>

                  {/* Primary Fast Action: Connect Later & Finish Now */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleFinalSubmit(true)}
                      className="w-full py-3.5 px-4 rounded-2xl bg-[#292524] hover:bg-[#3d3835] text-white font-bold text-sm transition-all shadow-soft hover:shadow-soft-lg active:scale-95 flex items-center justify-between group disabled:opacity-70"
                    >
                      <div className="flex items-center gap-2 text-left">
                        <Sparkles className="w-4 h-4 text-[#FFB7B2] shrink-0" />
                        <span>{loading ? t('register_submitting') : t('register_skip_bot')}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#FFB7B2] group-hover:translate-x-1 transition-transform shrink-0" />
                    </button>
                  </div>

                  {/* Secondary Toggle: Enter Bot Token Now */}
                  <div className="border-t border-stone-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowBotInputs(!showBotInputs)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-stone-50 text-xs font-bold text-stone-600 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Bot className="w-3.5 h-3.5 text-stone-500" />
                        <span>{t('register_bot_enter_toggle')}</span>
                      </div>
                      {showBotInputs ? (
                        <ChevronUp className="w-4 h-4 text-stone-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-stone-400" />
                      )}
                    </button>

                    {showBotInputs && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="space-y-3 pt-3"
                      >
                        {/* Bot API Token */}
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                            <Bot className="w-3.5 h-3.5 text-[#292524]" />
                            <span>{t('register_bot_token')}</span>
                          </label>
                          <input
                            type="text"
                            value={form.bot_token}
                            onChange={(e) => setForm({ ...form, bot_token: e.target.value })}
                            placeholder="123456789:AAHk..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-xs font-mono focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                          />
                          <p className="text-[11px] text-stone-500">{t('register_bot_token_help')}</p>
                        </div>

                        {/* Owner Telegram ID */}
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                            <Send className="w-3.5 h-3.5 text-[#292524]" />
                            <span>{t('register_owner_telegram_id')}</span>
                          </label>
                          <input
                            type="text"
                            value={form.owner_telegram_id}
                            onChange={(e) => setForm({ ...form, owner_telegram_id: e.target.value })}
                            placeholder="Masalan: 123456789"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#FDFCF8] text-xs font-mono focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/30 outline-none transition-all placeholder:text-stone-400"
                          />
                          <p className="text-[11px] text-stone-500">{t('register_owner_telegram_id_help')}</p>
                        </div>

                        <button
                          type="button"
                          disabled={loading || !form.bot_token.trim()}
                          onClick={() => handleFinalSubmit(false)}
                          className="w-full py-3 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <span>{loading ? t('register_submitting') : t('register_now_with_bot')}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#FFB7B2]" />
                        </button>
                      </motion.div>
                    )}
                  </div>

                  {/* Back button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-bold text-xs transition-all flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{t('register_back')}</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ======================================================== */}
              {/* STEP 4: SUCCESS CONFIRMATION                             */}
              {/* ======================================================== */}
              {step === 4 && successData && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-4 text-center py-2"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-soft">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h4 className="text-xl font-extrabold text-[#292524] mb-1">
                      {successData.restaurant_name}
                    </h4>
                    <p className="text-xs text-stone-600 font-medium">
                      Muvaffaqiyatli ro‘yxatdan o‘tdi. Admin profilingiz faol holatda.
                    </p>
                  </div>

                  {/* Info Badge Cards */}
                  <div className="grid grid-cols-2 gap-2 text-left bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 text-xs">
                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">Login:</span>
                      <span className="font-mono font-bold text-stone-800">@{successData.username}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">Tarif:</span>
                      <span className="font-bold text-stone-800 uppercase">{successData.tariff}</span>
                    </div>
                  </div>

                  {/* Bot Status Banner */}
                  {successData.bot_username ? (
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-emerald-600" />
                        <span>Telegram Bot: @{successData.bot_username}</span>
                      </div>
                      <a
                        href={`https://t.me/${successData.bot_username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        Ochish
                      </a>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 text-xs text-left leading-relaxed font-medium">
                      {t('register_success_no_bot_hint')}
                    </div>
                  )}

                  {/* Primary Action Button: Go to Admin Dashboard */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleGoToAdmin}
                      className="w-full py-3.5 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white font-bold text-sm transition-all shadow-soft hover:shadow-soft-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                      <span>{t('register_go_admin')}</span>
                      <ArrowRight className="w-4 h-4 text-[#FFB7B2]" />
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
