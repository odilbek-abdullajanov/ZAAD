import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { registerRestaurant, checkUsername } from '../lib/api'
import { getAdminUrl } from '../lib/urls'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'
import GrainOverlay from '../components/GrainOverlay'
import { ZaadBadge } from '../components/ZaadLogo'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { lang, setLang } = useLang()

  const initialPlan = searchParams.get('plan') || 'starter'

  // Step 1: Restaurant info | Step 2: Admin credentials | Step 3: Telegram Bot | Step 4: Success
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
    tariff: initialPlan,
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

  // Real-time username check state
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle')
  const [usernameFeedback, setUsernameFeedback] = useState<string>('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [passwordTouched, setPasswordTouched] = useState(false)

  // Derived phone validation
  const phoneClean = form.phone.trim()
  const phoneDigits = phoneClean.replace(/\D/g, '')
  const isPhoneValid = phoneDigits.length >= 7 && phoneClean.length >= 7
  const phoneFeedback = (() => {
    if (!phoneClean) {
      if (phoneTouched) {
        return lang === 'ru'
          ? 'Пожалуйста, укажите номер телефона'
          : lang === 'en'
          ? 'Please enter phone number'
          : 'Iltimos, telefon raqamingizni kiriting'
      }
      return ''
    }
    if (phoneDigits.length < 7 || phoneClean.length < 7) {
      return lang === 'ru'
        ? 'Минимум 7 цифр'
        : lang === 'en'
        ? 'Minimum 7 digits'
        : 'Kamida 7 ta raqam bo‘lishi kerak'
    }
    return lang === 'ru'
      ? 'Номер корректен'
      : lang === 'en'
      ? 'Valid phone number'
      : 'Raqam to‘g‘ri kiritildi'
  })()

  // Derived password validation
  const passwordClean = form.password.trim()
  const isPasswordValid = passwordClean.length >= 4
  const passwordFeedback = (() => {
    if (!passwordClean) {
      if (passwordTouched) {
        return lang === 'ru'
          ? 'Пожалуйста, введите пароль'
          : lang === 'en'
          ? 'Please enter password'
          : 'Iltimos, parol kiriting'
      }
      return ''
    }
    if (passwordClean.length < 4) {
      return lang === 'ru'
        ? 'Минимум 4 символа'
        : lang === 'en'
        ? 'Minimum 4 characters'
        : 'Kamida 4 ta belgi bo‘lishi kerak'
    }
    return lang === 'ru'
      ? 'Пароль принят'
      : lang === 'en'
      ? 'Password accepted'
      : 'Yaroqli parol'
  })()

  useEffect(() => {
    window.scrollTo(0, 0)
    setError('')
  }, [step])

  // Real-time debounce check for admin username
  useEffect(() => {
    let isCancelled = false
    const raw = form.username.trim().toLowerCase()

    if (!raw) {
      setUsernameStatus('idle')
      setUsernameFeedback('')
      return
    }

    if (raw.length < 3) {
      setUsernameStatus('invalid')
      setUsernameFeedback(
        lang === 'ru'
          ? 'Минимум 3 символа'
          : lang === 'en'
          ? 'Minimum 3 characters'
          : 'Kamida 3 ta belgi'
      )
      return
    }

    if (['admin', 'superadmin', 'root', 'administrator', 'support'].includes(raw)) {
      setUsernameStatus('taken')
      setUsernameFeedback(
        lang === 'ru'
          ? 'Этот логин зарезервирован'
          : lang === 'en'
          ? 'Reserved by system'
          : 'Tizim tomonidan band qilingan'
      )
      return
    }

    setUsernameStatus('checking')
    setUsernameFeedback(
      lang === 'ru'
        ? 'Проверка...'
        : lang === 'en'
        ? 'Checking...'
        : 'Tekshirilmoqda...'
    )

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsername(raw)
        if (isCancelled) return
        if (form.username.trim().toLowerCase() !== raw) return

        if (res.available) {
          setUsernameStatus('available')
          setUsernameFeedback(
            lang === 'ru'
              ? 'Логин свободен (доступен)'
              : lang === 'en'
              ? 'Username available'
              : 'Login band emas (foydalanish mumkin)'
          )
        } else {
          setUsernameStatus('taken')
          setUsernameFeedback(
            res.message ||
              (lang === 'ru'
                ? 'Этот логин уже занят'
                : lang === 'en'
                ? 'Username already taken'
                : 'Ushbu login band qilingan')
          )
        }
      } catch {
        if (!isCancelled) {
          setUsernameStatus('idle')
          setUsernameFeedback('')
        }
      }
    }, 300)

    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [form.username, lang])

  // Step 1 Validation -> Next to Step 2
  const handleNextToStep2 = () => {
    setError('')
    const rName = form.restaurant_name.trim()
    if (!rName) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, укажите название заведения.'
          : lang === 'en'
          ? 'Please enter restaurant name.'
          : 'Iltimos, restoran nomini kiriting.'
      )
      return
    }
    if (rName.length < 2) {
      setError(
        lang === 'ru'
          ? 'Название заведения должно содержать не менее 2 символов.'
          : lang === 'en'
          ? 'Restaurant name must be at least 2 characters.'
          : 'Restoran nomi kamida 2 ta belgidan iborat bo‘lishi kerak.'
      )
      return
    }
    const oName = form.owner_name.trim()
    if (!oName) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, укажите имя владельца.'
          : lang === 'en'
          ? 'Please enter owner name.'
          : 'Iltimos, rahbar yoki mas’ul shaxs ismini kiriting.'
      )
      return
    }
    if (oName.length < 2) {
      setError(
        lang === 'ru'
          ? 'Имя владельца должно содержать не менее 2 символов.'
          : lang === 'en'
          ? 'Owner name must be at least 2 characters.'
          : 'Rahbar ismi kamida 2 ta belgidan iborat bo‘lishi kerak.'
      )
      return
    }
    setStep(2)
  }

  // Step 2 Validation -> Next to Step 3
  const handleNextToStep3 = async () => {
    setError('')
    const phoneTrimmed = form.phone.trim()
    const digits = phoneTrimmed.replace(/\D/g, '')

    if (!phoneTrimmed) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, укажите номер телефона.'
          : lang === 'en'
          ? 'Please enter phone number.'
          : 'Iltimos, telefon raqamingizni kiriting.'
      )
      setPhoneTouched(true)
      return
    }

    if (digits.length < 7 || phoneTrimmed.length < 7) {
      setError(
        lang === 'ru'
          ? 'Номер телефона должен содержать минимум 7 цифр.'
          : lang === 'en'
          ? 'Phone number must contain at least 7 digits.'
          : 'Telefon raqami kamida 7 ta raqamdan iborat bo‘lishi kerak (masalan: +998 90 123 45 67).'
      )
      setPhoneTouched(true)
      return
    }

    const rawUsername = form.username.trim().toLowerCase()
    if (!rawUsername) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, введите логин администратора.'
          : lang === 'en'
          ? 'Please enter admin username.'
          : 'Iltimos, admin loginini kiriting.'
      )
      setUsernameStatus('invalid')
      setUsernameFeedback(
        lang === 'ru'
          ? 'Пожалуйста, введите логин'
          : lang === 'en'
          ? 'Please enter username'
          : 'Iltimos, login kiriting'
      )
      return
    }

    if (rawUsername.length < 3) {
      setError(
        lang === 'ru'
          ? 'Логин должен содержать не менее 3 символов.'
          : lang === 'en'
          ? 'Username must be at least 3 characters.'
          : 'Admin taxallusi kamida 3 ta belgidan iborat bo‘lishi kerak.'
      )
      setUsernameStatus('invalid')
      setUsernameFeedback(
        lang === 'ru'
          ? 'Минимум 3 символа'
          : lang === 'en'
          ? 'Minimum 3 characters'
          : 'Kamida 3 ta belgi'
      )
      return
    }

    if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      setError(
        usernameFeedback ||
          (lang === 'ru'
            ? 'Указанный логин уже занят. Пожалуйста, выберите другой.'
            : lang === 'en'
            ? 'This username is not available. Please choose another.'
            : 'Ushbu login band qilingan. Iltimos, boshqa login tanlang.')
      )
      return
    }

    // Direct synchronous check if not already verified
    if (usernameStatus !== 'available') {
      try {
        const check = await checkUsername(rawUsername)
        if (!check.available) {
          setUsernameStatus('taken')
          setUsernameFeedback(check.message)
          setError(check.message)
          return
        } else {
          setUsernameStatus('available')
          setUsernameFeedback(
            lang === 'ru'
              ? 'Логин свободен (доступен)'
              : lang === 'en'
              ? 'Username available'
              : 'Login band emas (foydalanish mumkin)'
          )
        }
      } catch (e) {
        console.error('Username check error:', e)
      }
    }

    const pass = form.password.trim()
    if (!pass) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, введите пароль.'
          : lang === 'en'
          ? 'Please enter password.'
          : 'Iltimos, parol kiriting.'
      )
      setPasswordTouched(true)
      return
    }

    if (pass.length < 4) {
      setError(
        lang === 'ru'
          ? 'Пароль должен содержать не менее 4 символов.'
          : lang === 'en'
          ? 'Password must be at least 4 characters.'
          : 'Parol kamida 4 ta belgidan iborat bo‘lishi kerak.'
      )
      setPasswordTouched(true)
      return
    }

    setStep(3)
  }

  // Step 3: Submit (with or without bot)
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
              ? 'Telegram ID должен содержать только положительные цифры.'
              : lang === 'en'
              ? 'Telegram ID must contain only positive digits.'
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
        const formatted = detail.map((d: any) => {
          const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : ''
          if (field === 'phone') {
            return lang === 'ru'
              ? 'Номер телефона должен содержать минимум 7 цифр.'
              : lang === 'en'
              ? 'Phone number must contain at least 7 digits.'
              : 'Telefon raqami kamida 7 ta raqamdan iborat bo‘lishi kerak.'
          }
          if (field === 'username') {
            return lang === 'ru'
              ? 'Логин должен содержать не менее 3 символов.'
              : lang === 'en'
              ? 'Username must be at least 3 characters.'
              : 'Admin logini kamida 3 ta belgidan iborat bo‘lishi kerak.'
          }
          if (field === 'password') {
            return lang === 'ru'
              ? 'Пароль должен содержать не менее 4 символов.'
              : lang === 'en'
              ? 'Password must be at least 4 characters.'
              : 'Parol kamida 4 ta belgidan iborat bo‘lishi kerak.'
          }
          if (field === 'restaurant_name') {
            return lang === 'ru'
              ? 'Название заведения должно содержать не менее 2 символов.'
              : lang === 'en'
              ? 'Restaurant name must be at least 2 characters.'
              : 'Restoran nomi kamida 2 ta belgidan iborat bo‘lishi kerak.'
          }
          if (field === 'owner_name') {
            return lang === 'ru'
              ? 'Имя владельца должно содержать не менее 2 символов.'
              : lang === 'en'
              ? 'Owner name must be at least 2 characters.'
              : 'Rahbar ismi kamida 2 ta belgidan iborat bo‘lishi kerak.'
          }
          return d.msg || d.message || JSON.stringify(d)
        })
        setError(formatted.join('. '))
      } else if (err?.message) {
        setError(err.message)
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
    if (successData?.access_token) {
      window.location.href = getAdminUrl(`/?token=${encodeURIComponent(successData.access_token)}`)
    } else {
      window.location.href = getAdminUrl('/')
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#292524] font-outfit flex flex-col selection:bg-stone-200 selection:text-stone-900 relative">
      <GrainOverlay />

      {/* 1. Header (Clean, minimal top bar) */}
      <header className="relative z-10 w-full border-b border-stone-200/70 bg-white/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Brand Logo & Back to Site */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-stone-900 hover:opacity-80 transition-opacity"
          >
            <ZaadBadge size="sm" />
            <span className="font-extrabold text-base tracking-tight text-[#292524]">
              ZAAD
            </span>
          </Link>

          {/* Right: Language Switcher & Exit Link */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Lang switcher */}
            <div className="flex items-center bg-stone-100 rounded-full p-0.5 border border-stone-200/80">
              {(['uz', 'ru', 'en'] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition-all ${
                    lang === l
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {lang === 'ru' ? 'На главную' : lang === 'en' ? 'Back to home' : 'Bosh sahifaga'}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Main Content (Spacious, distraction-free) */}
      <main className="relative z-10 flex-1 flex flex-col justify-center items-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-xl">
          {/* Card Container */}
          <div
            className="rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-10"
            style={{ backgroundColor: '#FFFFFF' }}
          >
            {/* Step Indicator (Only for steps 1, 2, 3) */}
            {step < 4 && (
              <div className="mb-8">
                <div className="flex items-center justify-between">
                  {/* Step 1 */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        step > 1
                          ? 'bg-stone-900 text-white'
                          : step === 1
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        step === 1 ? 'text-stone-900' : 'text-stone-500'
                      }`}
                    >
                      {lang === 'ru' ? 'Заведение' : lang === 'en' ? 'Restaurant' : 'Restoran'}
                    </span>
                  </div>

                  <div className="flex-1 mx-3 h-px bg-stone-200" />

                  {/* Step 2 */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        step > 2
                          ? 'bg-stone-900 text-white'
                          : step === 2
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      {step > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        step === 2 ? 'text-stone-900' : 'text-stone-500'
                      }`}
                    >
                      {lang === 'ru' ? 'Админ' : lang === 'en' ? 'Admin' : 'Admin'}
                    </span>
                  </div>

                  <div className="flex-1 mx-3 h-px bg-stone-200" />

                  {/* Step 3 */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        step === 3 ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      3
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        step === 3 ? 'text-stone-900' : 'text-stone-500'
                      }`}
                    >
                      Bot
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message Display */}
            {error && (
              <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium leading-relaxed">
                {error}
              </div>
            )}

            {/* Steps Content with Clean Animations */}
            <AnimatePresence mode="wait">
              {/* ======================================================== */}
              {/* STEP 1: RESTAURANT PROFILE                              */}
              {/* ======================================================== */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#292524] tracking-tight">
                      {lang === 'ru'
                        ? 'Данные заведения'
                        : lang === 'en'
                        ? 'Restaurant Details'
                        : 'Restoran ma’lumotlari'}
                    </h1>
                    <p className="text-xs text-stone-500 mt-1 font-medium">
                      {lang === 'ru'
                        ? '14 дней бесплатного пробного периода. Без привязки карты.'
                        : lang === 'en'
                        ? '14 days free trial. No credit card required.'
                        : '14 kunlik bepul sinov muddati. Bank kartasi talab qilinmaydi.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {/* Restaurant Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 block">
                        {lang === 'ru'
                          ? 'Название заведения *'
                          : lang === 'en'
                          ? 'Restaurant Name *'
                          : 'Restoran nomi *'}
                      </label>
                      <input
                        type="text"
                        value={form.restaurant_name}
                        onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
                        placeholder={
                          lang === 'ru'
                            ? 'Например: Rayhon Milliy Taomlar'
                            : lang === 'en'
                            ? 'E.g.: Rayhon Restaurant'
                            : 'Masalan: Rayhon Milliy Taomlar'
                        }
                        className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900 transition-all placeholder:text-stone-400"
                        autoFocus
                      />
                    </div>

                    {/* Owner Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 block">
                        {lang === 'ru'
                          ? 'Имя владельца или управляющего *'
                          : lang === 'en'
                          ? 'Owner or Manager Name *'
                          : 'Mas’ul shaxs (Rahbar) ismi *'}
                      </label>
                      <input
                        type="text"
                        value={form.owner_name}
                        onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                        placeholder={
                          lang === 'ru'
                            ? 'Например: Алишер Усманов'
                            : lang === 'en'
                            ? 'E.g.: Alisher Usmanov'
                            : 'Masalan: Alisher Usmonov'
                        }
                        className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900 transition-all placeholder:text-stone-400"
                      />
                    </div>

                    {/* Address (Optional) */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-700 block">
                        {lang === 'ru'
                          ? 'Адрес (город, улица)'
                          : lang === 'en'
                          ? 'Address (city, street)'
                          : 'Manzil (shahar, ko‘cha)'}
                      </label>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder={
                          lang === 'ru'
                            ? 'Ташкент, ул. Навои, 15'
                            : lang === 'en'
                            ? 'Tashkent, Navoiy st, 15'
                            : 'Toshkent, Navoiy ko‘chasi, 15'
                        }
                        className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-sm text-stone-900 outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900 transition-all placeholder:text-stone-400"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextToStep2}
                    className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-black text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    <span>
                      {lang === 'ru'
                        ? 'Следующий шаг'
                        : lang === 'en'
                        ? 'Next Step'
                        : 'Keyingi bosqich'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                </motion.div>
              )}

              {/* ======================================================== */}
              {/* STEP 2: ADMIN CREDENTIALS                                */}
              {/* ======================================================== */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="text-2xl font-extrabold text-[#292524] tracking-tight">
                      {lang === 'ru'
                        ? 'Учётная запись админа'
                        : lang === 'en'
                        ? 'Admin Account'
                        : 'Admin hisobi'}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 font-medium">
                      {lang === 'ru'
                        ? 'Для входа в панель управления рестораном.'
                        : lang === 'en'
                        ? 'To sign in to your restaurant management panel.'
                        : 'Boshqaruv paneliga kirish uchun login va parol belgilang.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {/* Phone */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-stone-700 block">
                          {lang === 'ru'
                            ? 'Номер телефона *'
                            : lang === 'en'
                            ? 'Phone Number *'
                            : 'Telefon raqam *'}
                        </label>
                        {phoneFeedback && (
                          <span
                            className={`text-[11px] font-semibold flex items-center gap-1 ${
                              isPhoneValid ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {isPhoneValid ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            <span>{phoneFeedback}</span>
                          </span>
                        )}
                      </div>
                      <input
                        type="tel"
                        value={form.phone}
                        onBlur={() => setPhoneTouched(true)}
                        onChange={(e) => {
                          setError('')
                          setForm({ ...form, phone: e.target.value })
                        }}
                        placeholder="+998 90 123 45 67"
                        className={`w-full px-4 py-3 rounded-xl border bg-white text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 font-mono ${
                          (phoneClean.length > 0 && !isPhoneValid) || (phoneTouched && !isPhoneValid)
                            ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                            : isPhoneValid
                            ? 'border-emerald-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                            : 'border-stone-200 focus:border-stone-900 focus:ring-1 focus:ring-stone-900'
                        }`}
                        autoFocus
                      />
                    </div>

                    {/* Admin Username */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-stone-700 block">
                          {lang === 'ru'
                            ? 'Логин для входа *'
                            : lang === 'en'
                            ? 'Username *'
                            : 'Admin login (taxallusi) *'}
                        </label>
                        {usernameStatus === 'available' && (
                          <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>{usernameFeedback}</span>
                          </span>
                        )}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                          <span className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>{usernameFeedback}</span>
                          </span>
                        )}
                        {usernameStatus === 'checking' && (
                          <span className="text-[11px] font-medium text-stone-400 flex items-center gap-1">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{usernameFeedback}</span>
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 font-mono text-sm">
                          @
                        </span>
                        <input
                          type="text"
                          value={form.username}
                          onBlur={() => {
                            if (!form.username.trim()) {
                              setUsernameStatus('invalid')
                              setUsernameFeedback(
                                lang === 'ru'
                                  ? 'Пожалуйста, введите логин'
                                  : lang === 'en'
                                  ? 'Please enter username'
                                  : 'Iltimos, login kiriting'
                              )
                            }
                          }}
                          onChange={(e) => {
                            setError('')
                            const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                            setForm({
                              ...form,
                              username: val,
                            })
                            if (!val.trim()) {
                              setUsernameStatus('idle')
                              setUsernameFeedback('')
                            }
                          }}
                          placeholder="rayhon_admin"
                          className={`w-full pl-9 pr-10 py-3 rounded-xl border bg-white text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 font-mono ${
                            usernameStatus === 'available'
                              ? 'border-emerald-400 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600'
                              : usernameStatus === 'taken' || usernameStatus === 'invalid'
                              ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                              : 'border-stone-200 focus:border-stone-900 focus:ring-1 focus:ring-stone-900'
                          }`}
                        />
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          {usernameStatus === 'checking' && (
                            <Loader2 className="w-4 h-4 animate-spin text-stone-400" />
                          )}
                          {usernameStatus === 'available' && (
                            <Check className="w-4 h-4 text-emerald-600" />
                          )}
                          {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                            <AlertCircle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-stone-700 block">
                          {lang === 'ru' ? 'Пароль *' : lang === 'en' ? 'Password *' : 'Parol *'}
                        </label>
                        {passwordFeedback && (
                          <span
                            className={`text-[11px] font-semibold flex items-center gap-1 ${
                              isPasswordValid ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {isPasswordValid ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            <span>{passwordFeedback}</span>
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={form.password}
                          onBlur={() => setPasswordTouched(true)}
                          onChange={(e) => {
                            setError('')
                            setForm({ ...form, password: e.target.value })
                          }}
                          placeholder="••••••••"
                          className={`w-full px-4 py-3 pr-12 rounded-xl border bg-white text-sm text-stone-900 outline-none transition-all placeholder:text-stone-400 ${
                            (passwordClean.length > 0 && !isPasswordValid) || (passwordTouched && !isPasswordValid)
                              ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                              : isPasswordValid
                              ? 'border-emerald-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                              : 'border-stone-200 focus:border-stone-900 focus:ring-1 focus:ring-stone-900'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors p-1"
                          aria-label="Toggle password"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-5 py-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-sm transition-all"
                    >
                      {lang === 'ru' ? 'Назад' : lang === 'en' ? 'Back' : 'Orqaga'}
                    </button>

                    <button
                      type="button"
                      disabled={usernameStatus === 'checking'}
                      onClick={handleNextToStep3}
                      className="flex-1 py-3.5 rounded-xl bg-stone-900 hover:bg-black text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span>
                        {lang === 'ru'
                          ? 'Следующий шаг'
                          : lang === 'en'
                          ? 'Next Step'
                          : 'Keyingi bosqich'}
                      </span>
                      <ArrowRight className="w-4 h-4 text-stone-400" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ======================================================== */}
              {/* STEP 3: TELEGRAM BOT (OPTIONAL / KEYINROQ ULASH)         */}
              {/* ======================================================== */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="text-2xl font-extrabold text-[#292524] tracking-tight">
                      {lang === 'ru'
                        ? 'Telegram-бот (по желанию)'
                        : lang === 'en'
                        ? 'Telegram Bot (Optional)'
                        : 'Telegram bot (Ixtiyoriy)'}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 font-medium leading-relaxed">
                      {lang === 'ru'
                        ? 'Вы можете подключить бота прямо сейчас или настроить его позже в панели управления.'
                        : lang === 'en'
                        ? 'You can connect a Telegram bot now or configure it later inside your dashboard settings.'
                        : 'Telegram botni hozir ulashingiz yoki ro‘yxatdan o‘tgach boshqaruv panelining sozlamalaridan istalgan vaqtda kiritishingiz mumkin.'}
                    </p>
                  </div>

                  {/* Primary Option: Skip bot & Start immediately */}
                  <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5 space-y-4">
                    <p className="text-xs text-stone-600 leading-relaxed font-medium">
                      {lang === 'ru'
                        ? 'Если у вас пока нет токена бота от @BotFather, просто начните работу. Бот можно подключить в 1 клик позже.'
                        : lang === 'en'
                        ? 'If you don’t have a bot token from @BotFather yet, start right away. You can connect it in 1 click later.'
                        : 'Agar hozir @BotFather tokeningiz tayyor bo‘lmasa, to‘g‘ridan-to‘g‘ri boshlang. Botni keyinroq bemalol ulab olasiz.'}
                    </p>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleFinalSubmit(true)}
                      className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-black text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-stone-300" />
                          <span>
                            {lang === 'ru'
                              ? 'Создание заведения...'
                              : lang === 'en'
                              ? 'Creating restaurant...'
                              : 'Restoran yaratilmoqda...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            {lang === 'ru'
                              ? 'Подключить позже — Начать работу'
                              : lang === 'en'
                              ? 'Connect later — Start now'
                              : 'Keyinroq ulayman — Hozir boshlash'}
                          </span>
                          <ArrowRight className="w-4 h-4 text-stone-400" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* Secondary Option: Collapsible manual bot token entry */}
                  <div className="border-t border-stone-200 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowBotInputs(!showBotInputs)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-stone-700 hover:text-stone-900 transition-colors py-1"
                    >
                      <span>
                        {lang === 'ru'
                          ? 'Или ввести токен бота сейчас'
                          : lang === 'en'
                          ? 'Or enter bot token now'
                          : 'Yoki hozir Bot Token kiritish'}
                      </span>
                      {showBotInputs ? (
                        <ChevronUp className="w-4 h-4 text-stone-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-stone-400" />
                      )}
                    </button>

                    {showBotInputs && (
                      <div className="mt-4 space-y-4 pt-2">
                        {/* Bot Token */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 block">
                            Bot API Token
                          </label>
                          <input
                            type="text"
                            value={form.bot_token}
                            onChange={(e) => setForm({ ...form, bot_token: e.target.value })}
                            placeholder="123456789:AAHk..."
                            className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-xs font-mono text-stone-900 outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900 transition-all placeholder:text-stone-400"
                          />
                        </div>

                        {/* Owner Telegram ID */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-stone-700 block">
                            {lang === 'ru'
                              ? 'Telegram ID владельца'
                              : lang === 'en'
                              ? 'Owner Telegram ID'
                              : 'Rahbar Telegram ID si'}
                          </label>
                          <input
                            type="text"
                            value={form.owner_telegram_id}
                            onChange={(e) =>
                              setForm({ ...form, owner_telegram_id: e.target.value })
                            }
                            placeholder="123456789"
                            className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-xs font-mono text-stone-900 outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900 transition-all placeholder:text-stone-400"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={loading || !form.bot_token.trim()}
                          onClick={() => handleFinalSubmit(false)}
                          className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-black text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-stone-300" />
                              <span>
                                {lang === 'ru'
                                  ? 'Проверка и запуск...'
                                  : lang === 'en'
                                  ? 'Validating...'
                                  : 'Tekshirilmoqda...'}
                              </span>
                            </>
                          ) : (
                            <>
                              <span>
                                {lang === 'ru'
                                  ? 'Запустить с ботом'
                                  : lang === 'en'
                                  ? 'Launch with bot'
                                  : 'Bot bilan ishga tushirish'}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Back button */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-5 py-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-xs transition-all"
                    >
                      {lang === 'ru' ? 'Назад' : lang === 'en' ? 'Back' : 'Orqaga'}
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
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6 text-center py-4"
                >
                  {/* Clean Minimalist Check Circle */}
                  <div className="w-14 h-14 rounded-full bg-stone-900 text-white flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                  </div>

                  <div>
                    <h2 className="text-2xl font-extrabold text-[#292524] tracking-tight">
                      {successData.restaurant_name}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 font-medium">
                      {lang === 'ru'
                        ? 'Успешно зарегистрировано. Ваш аккаунт администратора готов.'
                        : lang === 'en'
                        ? 'Successfully created. Your admin account is ready.'
                        : 'Muvaffaqiyatli ro‘yxatdan o‘tdi. Admin hisobingiz faol holatda.'}
                    </p>
                  </div>

                  {/* Summary Credentials Card */}
                  <div className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 text-left grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                        {lang === 'ru' ? 'Логин' : lang === 'en' ? 'Username' : 'Admin Login'}
                      </span>
                      <span className="font-mono font-bold text-stone-900">
                        @{successData.username}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                        {lang === 'ru' ? 'Тариф' : lang === 'en' ? 'Tariff' : 'Tarif'}
                      </span>
                      <span className="font-bold text-stone-900 uppercase">
                        {successData.tariff} (14 kun bepul)
                      </span>
                    </div>
                  </div>

                  {/* Bot Status Note */}
                  {successData.bot_username ? (
                    <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-800 flex items-center justify-between">
                      <span>Telegram Bot: @{successData.bot_username}</span>
                      <a
                        href={`https://t.me/${successData.bot_username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-stone-900 underline text-xs"
                      >
                        {lang === 'ru' ? 'Открыть' : lang === 'en' ? 'Open' : 'Ochish'}
                      </a>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-600 font-medium text-left leading-relaxed">
                      💡{' '}
                      {lang === 'ru'
                        ? 'Напоминание: вы можете подключить Telegram-бота в любое время в разделе «Настройки» панели управления.'
                        : lang === 'en'
                        ? 'Note: You can connect your Telegram bot anytime in the Settings section of your dashboard.'
                        : 'Eslatma: Telegram botni boshqaruv panelining «Sozlamalar» bo‘limidan istalgan vaqtda ulab olishingiz mumkin.'}
                    </div>
                  )}

                  {/* Primary Call to Action */}
                  <button
                    type="button"
                    onClick={handleGoToAdmin}
                    className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-black text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
                  >
                    <span>
                      {lang === 'ru'
                        ? 'Перейти в панель управления'
                        : lang === 'en'
                        ? 'Go to Admin Dashboard'
                        : 'Boshqaruv paneliga o‘tish'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* 3. Footer (Simple copyright) */}
      <footer className="relative z-10 py-6 text-center text-xs text-stone-400 border-t border-stone-200/60">
        © {new Date().getFullYear()} ZAAD. Barcha huquqlar himoyalangan.
      </footer>
    </div>
  )
}
