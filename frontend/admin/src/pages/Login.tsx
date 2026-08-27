import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Store, Lock, User, ArrowRight, Sparkles, AlertCircle } from 'lucide-react'
import { useAuth } from '@/lib/auth'

export function LoginPage() {
  const { me, login, loading } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (me) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(username, password)
      navigate('/')
    } catch {
      setError(t('login.invalid') || 'Login yoki parol noto\'g\'ri')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-black p-4 relative overflow-hidden text-slate-900 dark:text-white selection:bg-emerald-500 selection:text-black">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md bg-white/90 dark:bg-zinc-950/90 border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-2xl relative z-10 space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#10b981] rotate-45 mx-auto flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.5)] mb-4">
            <Store className="w-6 h-6 -rotate-45 text-black" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold font-manrope text-slate-900 dark:text-white tracking-wider uppercase">
            ZAAD
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
            Restoran Boshqaruv Paneliga Kirish
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('login.username')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                id="u"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                placeholder="Login"
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('login.password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input
                type="password"
                id="p"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-zinc-600 focus:outline-none focus:border-[#10b981] transition-all font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.35)] disabled:opacity-50 mt-2"
          >
            <span>{busy ? 'Kirilmoqda...' : t('login.submit')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-white/10 text-center text-xs text-slate-500 dark:text-zinc-500 font-mono">
          © 2026 ZAAD Platformasi. Barcha huquqlar himoyalangan.
        </div>
      </div>
    </div>
  )
}
