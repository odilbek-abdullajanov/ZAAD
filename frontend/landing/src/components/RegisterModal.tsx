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
  Zap,
  ShieldCheck,
} from 'lucide-react'
import { registerRestaurant } from '../lib/api'

interface Props {
  isOpen: boolean
  initialPlan?: string
  onClose: () => void
}

export default function RegisterModal({ isOpen, initialPlan = 'starter', onClose }: Props) {
  const [form, setForm] = useState({
    restaurant_name: '',
    owner_name: '',
    phone: '',
    username: '',
    password: '',
    address: '',
    tariff: 'starter',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successData, setSuccessData] = useState<{
    restaurant_name: string
    username: string
    tariff: string
    access_token: string
  } | null>(null)

  useEffect(() => {
    if (initialPlan) {
      setForm((prev) => ({ ...prev, tariff: initialPlan }))
    }
  }, [initialPlan, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !form.restaurant_name.trim() ||
      !form.owner_name.trim() ||
      !form.phone.trim() ||
      !form.username.trim() ||
      !form.password.trim()
    ) {
      setError("Iltimos, barcha majburiy maydonlarni to'ldiring.")
      return
    }

    if (form.password.length < 4) {
      setError("Parol kamida 4 ta belgidan iborat bo'lishi kerak.")
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await registerRestaurant(form)
      setSuccessData({
        restaurant_name: res.restaurant_name,
        username: res.username,
        tariff: res.tariff || form.tariff,
        access_token: res.access_token,
      })
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "Ro'yxatdan o'tishda xatolik yuz berdi. Boshqa login sinab ko'ring."
      )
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

    const host = window.location.hostname
    const port = window.location.port

    let targetUrl = ''
    if (host.includes('sslip.io')) {
      targetUrl = `http://admin.${host}/?token=${token}`
    } else if (host.includes('nip.io')) {
      targetUrl = `http://admin.${host}/?token=${token}`
    } else if (host === 'zaad.uz' || host === 'www.zaad.uz') {
      targetUrl = `https://admin.zaad.uz/?token=${token}`
    } else if (host === 'localhost' || host === '127.0.0.1') {
      targetUrl = `http://localhost:5173/?token=${token}`
    } else {
      // Direct IP access
      targetUrl = `http://${host}:5173/?token=${token}`
    }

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
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 overflow-hidden text-white"
          >
            {/* Emerald glow background orb */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {successData ? (
              /* 1-A SUCCESS STATE SCREEN */
              <div className="text-center py-4 space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#10b981] flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)] animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl font-extrabold font-manrope text-white">
                    Tabriklaymiz! 🎉
                  </h3>
                  <p className="text-zinc-400 text-sm max-w-md mx-auto leading-relaxed">
                    <b className="text-white font-semibold">{successData.restaurant_name}</b> restorani tizimga muvaffaqiyatli qo'shildi va avtomatik faollashtirildi!
                  </p>
                </div>

                {/* Info Card */}
                <div className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-left space-y-3 text-xs text-zinc-300 font-mono">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-zinc-500">Restoran:</span>
                    <span className="text-white font-bold">{successData.restaurant_name}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-zinc-500">Admin Login:</span>
                    <span className="text-emerald-400 font-bold">{successData.username}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="text-zinc-500">Tanlangan Tarif:</span>
                    <span className="text-amber-400 font-bold">
                      {successData.tariff === 'pro' ? 'Pro Restoran (Sinovda bepul)' : "Boshlang'ich (Starter — Bepul)"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-500">Tizim Holati:</span>
                    <span className="text-[#10b981] font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                      Faol (Active)
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs text-left flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Barcha ma'lumotlar saqlandi. Quyidagi tugma orqali to'g'ridan-to'g'ri <b>Restoran Admin Paneli</b>ga kiring va menyu, stollar hamda Telegram botingizni sozlang.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGoToAdmin}
                  className="w-full py-4 bg-[#10b981] hover:bg-emerald-400 text-black font-black rounded-2xl text-sm transition-all flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.45)] hover:scale-[1.01] active:scale-[0.99]"
                >
                  <span>Admin Panelga O'tish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* REGISTRATION FORM */
              <div className="space-y-5">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-[11px] font-semibold uppercase tracking-wider mb-2">
                    <Sparkles className="w-3 h-3" />
                    <span>AVTOMATIK RO'YXATDAN O'TISH</span>
                  </div>
                  <h3 className="text-2xl font-extrabold font-manrope text-white">
                    Restoranni Bepul Ulash
                  </h3>
                  <p className="text-zinc-400 text-xs mt-1">
                    Ma'lumotlarni kiriting va 1 daqiqada restoran boshqaruv paneliga kiring.
                  </p>
                </div>

                {/* Plan Selector Pills */}
                <div className="grid grid-cols-2 gap-2.5 p-1 bg-zinc-900 border border-zinc-800 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, tariff: 'starter' })}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      form.tariff === 'starter'
                        ? 'bg-zinc-800 text-white shadow-sm border border-zinc-700'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>Starter (0 so'm)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, tariff: 'pro' })}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      form.tariff === 'pro'
                        ? 'bg-[#10b981] text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Zap className="w-3 h-3 fill-current" />
                    <span>Pro Restoran</span>
                  </button>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Restoran Nomi *
                      </label>
                      <div className="relative">
                        <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.restaurant_name}
                          onChange={(e) =>
                            setForm({ ...form, restaurant_name: e.target.value })
                          }
                          placeholder="Rayhon Milliy Taomlar"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Mas'ul Shaxs (Ism) *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.owner_name}
                          onChange={(e) =>
                            setForm({ ...form, owner_name: e.target.value })
                          }
                          placeholder="Ali Valiyev"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Telefon Raqam *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) =>
                            setForm({ ...form, phone: e.target.value })
                          }
                          placeholder="+998 90 123 45 67"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Manzil (Shahar, tuman)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="text"
                          value={form.address}
                          onChange={(e) =>
                            setForm({ ...form, address: e.target.value })
                          }
                          placeholder="Toshkent, Chilonzor"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Admin Login *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.username}
                          onChange={(e) =>
                            setForm({ ...form, username: e.target.value })
                          }
                          placeholder="rayhon_admin"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1">
                        Maxfiy Parol *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="password"
                          required
                          value={form.password}
                          onChange={(e) =>
                            setForm({ ...form, password: e.target.value })
                          }
                          placeholder="Kamida 4 belgi"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3.5 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 bg-[#10b981] hover:bg-emerald-400 text-black font-black rounded-2xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] disabled:opacity-50"
                    >
                      <span>{loading ? "Ro'yxatdan o'tkazilmoqda..." : "Restoranni Qo'shish & Boshlash 🚀"}</span>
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
