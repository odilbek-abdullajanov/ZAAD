import { useState } from 'react'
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
} from 'lucide-react'
import { registerRestaurant } from '../lib/api'

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function RegisterModal({ isOpen, onClose }: Props) {
  const [form, setForm] = useState({
    restaurant_name: '',
    owner_name: '',
    phone: '',
    username: '',
    password: '',
    address: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successData, setSuccessData] = useState<{
    restaurant_name: string
    username: string
    access_token: string
  } | null>(null)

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

    setLoading(true)
    setError('')
    try {
      const res = await registerRestaurant(form)
      setSuccessData({
        restaurant_name: res.restaurant_name,
        username: res.username,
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
    if (successData?.access_token) {
      localStorage.setItem('dasturxon_token', successData.access_token)
    }
    window.location.href = '/admin'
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
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 overflow-hidden text-slate-900 dark:text-white"
          >
            {/* Emerald glow background orb */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-6 right-6 p-2 rounded-full text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {successData ? (
              /* Success State */
              <div className="text-center py-6 space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#10b981] flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl font-bold font-manrope text-slate-900 dark:text-white">
                    Tabriklaymiz! 🎉
                  </h3>
                  <p className="text-slate-600 dark:text-zinc-400 text-sm max-w-md mx-auto">
                    <b className="text-slate-900 dark:text-white">{successData.restaurant_name}</b> restorani ZAAD tizimiga muvaffaqiyatli qo'shildi!
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-left space-y-2 font-mono text-xs text-slate-700 dark:text-zinc-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-zinc-500">Admin Login:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{successData.username}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-zinc-500">Holat:</span>
                    <span className="text-[#10b981] font-bold">Faol (Active)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoToAdmin}
                  className="w-full py-4 bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-2xl text-sm transition-all flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.4)]"
                >
                  <span>Admin Panelga O'tish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Registration Form */
              <div className="space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-[11px] font-semibold uppercase tracking-wider mb-2">
                    <Sparkles className="w-3 h-3" />
                    <span>ONLAYN RO'YXATDAN O'TISH</span>
                  </div>
                  <h3 className="text-2xl font-bold font-manrope text-slate-900 dark:text-white">
                    Yangi Oshxona / Restoran Qo'shish
                  </h3>
                  <p className="text-slate-500 dark:text-zinc-400 text-xs mt-1">
                    Restoran ma'lumotlarini kiriting va 1 daqiqada admin panelga kiring.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Restoran Nomi *
                      </label>
                      <div className="relative">
                        <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.restaurant_name}
                          onChange={(e) =>
                            setForm({ ...form, restaurant_name: e.target.value })
                          }
                          placeholder="Sultan Gourmet"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Mas'ul Shaxs (Ism) *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.owner_name}
                          onChange={(e) =>
                            setForm({ ...form, owner_name: e.target.value })
                          }
                          placeholder="Jasur Abdullayev"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Telefon Raqam *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) =>
                            setForm({ ...form, phone: e.target.value })
                          }
                          placeholder="+998 90 123 45 67"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Manzil (Shahar, tuman)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="text"
                          value={form.address}
                          onChange={(e) =>
                            setForm({ ...form, address: e.target.value })
                          }
                          placeholder="Toshkent, Chilonzor"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100 dark:border-white/10">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Admin Login *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="text"
                          required
                          value={form.username}
                          onChange={(e) =>
                            setForm({ ...form, username: e.target.value })
                          }
                          placeholder="sultan_admin"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1">
                        Maxfiy Parol *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                        <input
                          type="password"
                          required
                          value={form.password}
                          onChange={(e) =>
                            setForm({ ...form, password: e.target.value })
                          }
                          placeholder="Kamida 6 belgi"
                          className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] disabled:opacity-50"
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
