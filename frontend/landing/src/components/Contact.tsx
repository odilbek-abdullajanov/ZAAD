import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, CheckCircle2, AlertCircle, MessageCircle, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'
import { submitContactForm } from '../lib/api'

interface Props {
  onOpenRegister?: () => void
}

export default function Contact({ onOpenRegister }: Props) {
  const { t } = useLang()

  const [form, setForm] = useState({
    name: '',
    phone: '',
    restaurant: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) {
      setStatus('error')
      setErrorMessage(t('contact_required'))
      return
    }

    setSubmitting(true)
    setStatus('idle')
    try {
      await submitContactForm(form)
      setStatus('success')
      setForm({ name: '', phone: '', restaurant: '', message: '' })
    } catch (err: any) {
      setStatus('error')
      setErrorMessage(err?.response?.data?.detail || t('contact_error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="contact" className="py-32 px-6 text-center bg-slate-100/60 dark:bg-zinc-950/40 relative z-10 border-t border-slate-200/80 dark:border-white/5 transition-colors duration-300">
      <div className="max-w-3xl mx-auto">
        
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>HOZIROQ ULASH</span>
        </div>

        <h2 className="text-4xl sm:text-6xl md:text-7xl font-bold font-manrope mb-6 tracking-tighter text-slate-900 dark:text-white">
          {t('contact_title_1')}{' '}
          <span className="text-[#10b981]">{t('contact_title_2')}</span>
        </h2>

        <p className="text-lg sm:text-xl text-slate-600 dark:text-zinc-400 mb-8 max-w-2xl mx-auto font-light">
          {t('contact_subtitle')}
        </p>

        {/* Action Buttons: Direct Registration + Telegram */}
        <div className="mb-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={onOpenRegister}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-[0_0_25px_rgba(16,185,129,0.3)]"
          >
            Yangi Oshxona Ro'yxatdan O'tkazish ⚡
          </button>
          <a
            href="https://t.me/zaad_admin"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white hover:border-emerald-500/50 hover:bg-slate-50 dark:hover:bg-white/10 transition-all text-xs font-medium shadow-sm"
          >
            <MessageCircle className="w-4 h-4 text-[#10b981]" />
            <span>Telegram: <b className="text-emerald-600 dark:text-emerald-400">@zaad_admin</b></span>
          </a>
        </div>

        {/* Contact Submission Form */}
        <div className="max-w-xl mx-auto p-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/80 backdrop-blur-xl text-left shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Status alerts */}
            <AnimatePresence>
              {status === 'success' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm font-medium flex items-center gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-500" />
                  <div>
                    <p className="font-bold">{t('contact_success_title')}</p>
                    <p className="text-xs text-emerald-600/80 dark:text-emerald-300/80">{t('contact_success_text')}</p>
                  </div>
                </motion.div>
              )}

              {status === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm font-medium flex items-center gap-3"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-500" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
                  {t('contact_name')} *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ismingiz"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
                  {t('contact_phone')} *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+998 90 123 45 67"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
                {t('contact_restaurant')}
              </label>
              <input
                type="text"
                value={form.restaurant}
                onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                placeholder="Masalan: Sultan Gourmet"
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
                {t('contact_message')}
              </label>
              <textarea
                rows={2}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Qo'shimcha savol yoki takliflaringiz..."
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:border-[#10b981] transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-full px-8 py-4 transition-all flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.3)] disabled:opacity-50"
            >
              <span>{submitting ? t('contact_submitting') : t('contact_submit')}</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>
    </section>
  )
}
