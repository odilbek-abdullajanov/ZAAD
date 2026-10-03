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
  Sparkles,
  ShieldCheck,
  Bot,
  Hash,
  Send,
  ExternalLink,
  Eye,
  EyeOff,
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
    setForm((prev) => ({ ...prev, tariff: 'starter' }))
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !form.restaurant_name.trim() ||
      !form.owner_name.trim() ||
      !form.phone.trim() ||
      !form.username.trim() ||
      !form.password.trim() ||
      !form.bot_token.trim() ||
      !form.owner_telegram_id.trim()
    ) {
      setError(
        lang === 'ru'
          ? 'Пожалуйста, заполните все обязательные поля.'
          : (lang === 'en' ? 'Please fill in all required fields.' : "Iltimos, barcha majburiy maydonlarni to'ldiring.")
      )
      return
    }

    if (form.password.length < 4) {
      setError(
        lang === 'ru'
          ? 'Пароль должен содержать не менее 4 символов.'
          : (lang === 'en' ? 'Password must be at least 4 characters.' : "Parol kamida 4 ta belgidan iborat bo'lishi kerak.")
      )
      return
    }

    const cleanTelegramId = form.owner_telegram_id.trim()
    if (!/^\d+$/.test(cleanTelegramId) || parseInt(cleanTelegramId, 10) <= 0) {
      setError(
        lang === 'ru'
          ? 'Telegram User ID должен содержать только положительные цифры (например, 123456789).'
          : (lang === 'en'
              ? 'Telegram User ID must contain only positive numbers (e.g., 123456789).'
              : "Oshxona egasining Telegram User ID si faqat raqamlardan iborat bo'lishi kerak (masalan: 123456789).")
      )
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await registerRestaurant({
        ...form,
        bot_token: form.bot_token.trim(),
        owner_telegram_id: parseInt(cleanTelegramId, 10),
      })
      setSuccessData({
        restaurant_name: res.restaurant_name,
        username: res.username,
        tariff: res.tariff || form.tariff,
        access_token: res.access_token,
        bot_username: res.bot_username,
      })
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
            : (lang === 'en' ? 'Registration failed. Please try again.' : "Ro'yxatdan o'tishda xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.")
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white border border-stone-200/90 rounded-[2.5rem] p-6 sm:p-8 shadow-soft-xl z-10 text-[#292524]"
          >
            {/* Soft Coral Background Blob */}
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-[#FFE4E1] opacity-70 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-700 bg-stone-100/70 hover:bg-stone-100 transition z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {successData ? (
              /* SUCCESS STATE */
              <div className="text-center py-4 space-y-5">
                <div className="w-16 h-16 rounded-full bg-[#FFE4E1] border border-[#FFB7B2] text-[#292524] flex items-center justify-center mx-auto shadow-soft animate-bounce">
                  <CheckCircle2 className="w-8 h-8 text-[#292524]" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-2xl sm:text-3xl font-bold font-outfit text-[#292524]">
                    {t('register_success_title')}
                  </h3>
                  <p className="text-[#78716C] text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                    <b className="text-[#292524] font-semibold">{successData.restaurant_name}</b>{' '}
                    {lang === 'ru'
                      ? 'успешно добавлен в систему ZAAD!'
                      : (lang === 'en' ? 'has been successfully registered in ZAAD!' : 'restorani tizimga muvaffaqiyatli qo‘shildi va faollashtirildi!')}
                  </p>
                </div>

                {/* Info Box */}
                <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200/70 text-left space-y-2.5 text-xs text-stone-700 font-outfit">
                  <div className="flex justify-between items-center pb-2 border-b border-stone-200/60">
                    <span className="text-stone-500">{lang === 'ru' ? 'Ресторан:' : (lang === 'en' ? 'Restaurant:' : 'Restoran:')}</span>
                    <span className="text-[#292524] font-bold">{successData.restaurant_name}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-stone-200/60">
                    <span className="text-stone-500">{lang === 'ru' ? 'Логин:' : (lang === 'en' ? 'Username:' : 'Admin Login:')}</span>
                    <span className="text-[#292524] font-bold">{successData.username}</span>
                  </div>
                  {successData.bot_username && (
                    <div className="flex justify-between items-center pb-2 border-b border-stone-200/60">
                      <span className="text-stone-500">Telegram Bot:</span>
                      <span className="text-sky-600 font-bold flex items-center gap-1">
                        <Bot className="w-3.5 h-3.5" />
                        @{successData.bot_username}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pb-2 border-b border-stone-200/60">
                    <span className="text-stone-500">{t('register_tariff')}:</span>
                    <span className="text-stone-800 font-bold">
                      {successData.tariff === 'pro'
                        ? (lang === 'ru' ? 'Pro Ресторан' : (lang === 'en' ? 'Pro Restaurant' : 'Pro Restoran'))
                        : 'Starter'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-stone-500">{lang === 'ru' ? 'Статус бота:' : (lang === 'en' ? 'Bot Status:' : 'Telegram Bot Holati:')}</span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {t('register_bot_live_badge')}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#E8EFE8] border border-stone-200 text-stone-800 text-xs text-left flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-stone-800" />
                  <span>{t('register_success_subtitle')}</span>
                </div>

                <div className="space-y-2 pt-1">
                  {successData.bot_username && (
                    <a
                      href={`https://t.me/${successData.bot_username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3.5 bg-[#0088cc]/10 hover:bg-[#0088cc]/20 text-[#0088cc] border border-[#0088cc]/20 font-outfit font-semibold rounded-full text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>{t('register_open_bot')} (@{successData.bot_username})</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={handleGoToAdmin}
                    className="w-full py-4 bg-[#292524] hover:bg-[#3d3835] text-white font-outfit font-semibold rounded-full text-sm transition-all flex items-center justify-center gap-2 shadow-soft hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <span>{t('register_go_admin')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* FORM */
              <div className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200 text-[#78716C] text-[11px] font-medium uppercase tracking-wider mb-2">
                    <Sparkles className="w-3 h-3 text-[#FFB7B2]" />
                    <span>{t('hero_feature_pill_1')}</span>
                  </div>
                  <h3 className="text-2xl font-bold font-outfit text-[#292524]">
                    {t('register_title')}
                  </h3>
                  <p className="text-[#78716C] text-xs mt-1">
                    {t('register_subtitle')}
                  </p>
                </div>


                {error && (
                  <div className="p-3.5 rounded-2xl bg-[#FFE4E1] border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {t('register_rest_name')} *
                      </label>
                      <div className="relative">
                        <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          required
                          value={form.restaurant_name}
                          onChange={(e) =>
                            setForm({ ...form, restaurant_name: e.target.value })
                          }
                          placeholder="Rayhon Lounge"
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {t('contact_name')} *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          required
                          value={form.owner_name}
                          onChange={(e) =>
                            setForm({ ...form, owner_name: e.target.value })
                          }
                          placeholder={lang === 'ru' ? 'Иван Иванов' : (lang === 'en' ? 'Alex Smith' : 'Azizbek Aliyev')}
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {t('register_phone')} *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) =>
                            setForm({ ...form, phone: e.target.value })
                          }
                          placeholder="+998 90 123 45 67"
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {lang === 'ru' ? 'Адрес' : (lang === 'en' ? 'Address' : 'Manzil')}
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          value={form.address}
                          onChange={(e) =>
                            setForm({ ...form, address: e.target.value })
                          }
                          placeholder={lang === 'ru' ? 'г. Ташкент' : (lang === 'en' ? 'Tashkent' : 'Toshkent shahri')}
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Telegram Bot Integratsiyasi (Majburiy) */}
                  <div className="pt-2.5 border-t border-stone-100 space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-bold text-[#292524] uppercase tracking-wider flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5 text-[#FF8A80]" />
                        {lang === 'ru'
                          ? 'Настройки Telegram-бота (Обязательно)'
                          : (lang === 'en' ? 'Telegram Bot Settings (Required)' : 'Telegram Bot Sozlamalari (Majburiy)')}
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        {lang === 'ru'
                          ? 'Запуск мгновенно'
                          : (lang === 'en' ? 'Launches instantly' : 'Darhol ishga tushadi')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1 flex items-center justify-between">
                          <span>{t('register_bot_token')} *</span>
                          <span className="text-[10px] text-[#FF8A80] font-semibold">@BotFather</span>
                        </label>
                        <div className="relative">
                          <Bot className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                          <input
                            type="text"
                            required
                            value={form.bot_token}
                            onChange={(e) =>
                              setForm({ ...form, bot_token: e.target.value })
                            }
                            placeholder="1234567890:AAHdqTcvCH1..."
                            className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition font-mono"
                          />
                        </div>
                        <p className="text-[10px] text-stone-400 mt-1 px-1">
                          {t('register_bot_token_help')}
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1 flex items-center justify-between">
                          <span>{t('register_owner_telegram_id')} *</span>
                          <span className="text-[10px] text-[#FF8A80] font-semibold">@userinfobot</span>
                        </label>
                        <div className="relative">
                          <Hash className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                          <input
                            type="text"
                            required
                            value={form.owner_telegram_id}
                            onChange={(e) =>
                              setForm({ ...form, owner_telegram_id: e.target.value })
                            }
                            placeholder="123456789"
                            className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition font-mono"
                          />
                        </div>
                        <p className="text-[10px] text-stone-400 mt-1 px-1">
                          {t('register_owner_telegram_id_help')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-100">
                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {t('register_username')} *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          required
                          value={form.username}
                          onChange={(e) =>
                            setForm({ ...form, username: e.target.value })
                          }
                          placeholder="rayhon_admin"
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-3.5 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#78716C] mb-1 px-1">
                        {t('register_password')} *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={form.password}
                          onChange={(e) =>
                            setForm({ ...form, password: e.target.value })
                          }
                          placeholder="••••••••"
                          className="w-full bg-stone-50 border border-stone-200/90 rounded-xl pl-10 pr-10 py-2.5 text-[#292524] text-xs placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition focus:outline-none"
                          title={
                            showPassword
                              ? (lang === 'ru' ? 'Скрыть пароль' : (lang === 'en' ? 'Hide password' : 'Parolni yashirish'))
                              : (lang === 'ru' ? 'Показать пароль' : (lang === 'en' ? 'Show password' : "Parolni ko'rsatish"))
                          }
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

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] font-outfit font-semibold rounded-full text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-soft hover:shadow-soft-lg active:scale-95 disabled:opacity-50"
                    >
                      <span>{loading ? t('register_submitting') : t('register_submit')}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
