import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, User, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../lib/auth'
import ThemeToggle from '../components/ThemeToggle'
import { ZaadBadge } from '../components/ZaadLogo'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username, password)
      navigate('/', { replace: true })
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Login yoki parol noto'g'ri. Iltimos qaytadan tekshiring."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] font-outfit relative overflow-hidden selection:bg-[#FFB7B2] selection:text-[#292524]">
      {/* Top right ThemeToggle */}
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Background Soft Blobs */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[550px] bg-[#FFE4E1] dark:bg-[#FFB7B2]/10 rounded-full blur-[140px] pointer-events-none opacity-70"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-10 right-1/4 w-[450px] h-[450px] bg-[#E8EFE8] dark:bg-[#E8EFE8]/5 rounded-full blur-[120px] pointer-events-none opacity-60"
        aria-hidden="true"
      />

      <div className="w-full max-w-md bg-white/90 dark:bg-[#292524]/90 border border-stone-200/90 dark:border-stone-800 rounded-[2.5rem] p-8 sm:p-10 shadow-soft-xl backdrop-blur-2xl relative z-10 space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <ZaadBadge size="xl" variant="coral-dark" className="mx-auto mb-4" />

          <h1 className="text-2xl sm:text-3xl font-bold font-outfit text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            ZAAD Super Admin
          </h1>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
            Platforma Boshqaruv Markazi
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
              Login
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="superadmin"
                className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl pl-11 pr-4 py-3 text-[#292524] dark:text-white text-sm placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
              Parol
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl pl-11 pr-11 py-3 text-[#292524] dark:text-white text-sm placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition focus:outline-none"
                title={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-soft active:scale-95 disabled:opacity-50 mt-3 font-outfit"
          >
            <span>{loading ? 'Kirilmoqda...' : 'Tizimga Kirish'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-stone-100 dark:border-stone-800 text-center text-[11px] text-stone-400 dark:text-stone-500 font-medium">
          © 2026 ZAAD Platformasi. Barcha huquqlar himoyalangan.
        </div>
      </div>
    </div>
  )
}
