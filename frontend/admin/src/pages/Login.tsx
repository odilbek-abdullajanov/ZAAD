import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Store, Lock, User, ArrowRight, AlertCircle, Sparkles, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { api, type AdminMe } from '@/lib/api'
import ThemeToggle from '@/components/ThemeToggle'
import { ZaadBadge } from '@/components/ZaadLogo'

export function LoginPage() {
  const { me, login, loading } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (me) {
    if (me.role === 'chef') return <Navigate to="/kitchen" replace />
    if (me.role === 'cashier') return <Navigate to="/pos" replace />
    return <Navigate to="/" replace />
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(username, password)
      try {
        const userResp = await api.get<AdminMe>('/auth/me')
        if (userResp.data.role === 'chef') {
          navigate('/kitchen')
          return
        }
        if (userResp.data.role === 'cashier') {
          navigate('/pos')
          return
        }
      } catch {
        // fallback
      }
      navigate('/')
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          t('login.invalid') ||
          "Login yoki parol noto'g'ri. Qaytadan urinib ko'ring."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8] dark:bg-[#1C1917] p-4 relative overflow-hidden text-[#292524] dark:text-[#FDFCF8] font-outfit selection:bg-[#FFB7B2] selection:text-[#292524]">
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

          <h2 className="text-2xl sm:text-3xl font-bold font-outfit text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            ZAAD
          </h2>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
            Restoran Boshqaruv Paneliga Kirish
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
              {t('login.username')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
              <input
                type="text"
                id="u"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="Login"
                className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl pl-11 pr-4 py-3 text-[#292524] dark:text-white text-sm placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-[#FFB7B2] focus:ring-2 focus:ring-[#FFB7B2]/20 transition-all font-outfit"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#78716C] dark:text-[#A8A29E] mb-1.5">
              {t('login.password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="p"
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
            disabled={busy}
            className="w-full py-3.5 bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-soft active:scale-95 disabled:opacity-50 mt-3 font-outfit"
          >
            <span>{busy ? 'Kirilmoqda...' : t('login.submit')}</span>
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
