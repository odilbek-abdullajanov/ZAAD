import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, CheckCircle2, AlertCircle, Sparkles, MessageCircle } from 'lucide-react'
import { useLang } from '../lib/i18n'
import { submitContactForm } from '../lib/api'

interface Props {
  onOpenRegister?: () => void
}

export default function Contact({ onOpenRegister }: Props) {
  const { lang, t } = useLang()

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
      setErrorMessage(
        lang === 'ru'
          ? 'Пожалуйста, укажите имя и телефон.'
          : (lang === 'en' ? 'Please provide your name and phone number.' : "Iltimos, ismingiz va telefon raqamingizni kiriting.")
      )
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
    <section id="contact" className="py-24 sm:py-36 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* High-Blur Floating Gradients */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] sm:w-[850px] h-[450px] rounded-full bg-[#FFE4E1] opacity-50 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/3 left-1/3 w-[450px] h-[450px] rounded-full bg-[#E8EFE8] opacity-50 blur-[120px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-1/4 right-1/3 w-[450px] h-[450px] rounded-full bg-[#EFEDF4] opacity-50 blur-[120px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-10 text-center">
        
        {/* Dark Stone #292524 Rounded-Square Icon with a Coral Dot at Top */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="w-14 h-14 rounded-2xl bg-[#292524] mx-auto mb-8 flex items-center justify-center shadow-soft-lg group hover:scale-105 transition-transform"
        >
          <div className="w-3.5 h-3.5 rounded-full bg-[#FFB7B2] shadow-sm animate-pulse" />
        </motion.div>

        {/* Section Headline */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-3xl sm:text-5xl md:text-6xl font-normal text-[#292524] tracking-tight mb-4"
        >
          {t('contact_title_1')}{' '}
          <span className="font-reenie text-6xl sm:text-8xl text-[#292524] font-normal inline-block -rotate-1">
            {t('contact_title_2')}
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-[#78716C] text-base sm:text-lg max-w-md mx-auto mb-10 font-normal"
        >
          {t('contact_subtitle')}
        </motion.p>

        {/* Quick Action Badges */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <button
            type="button"
            onClick={onOpenRegister}
            className="px-6 py-2.5 rounded-full bg-[#FFB7B2] text-[#292524] text-xs font-semibold shadow-soft hover:shadow-soft-lg active:scale-95 transition-all flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('hero_cta_primary')}</span>
          </button>

          <a
            href="https://t.me/zaad_admin"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-2.5 rounded-full bg-white border border-stone-200 text-[#292524] text-xs font-medium shadow-soft-sm hover:border-[#FFB7B2] transition-all flex items-center gap-2"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>Telegram: @zaad_admin</span>
          </a>
        </div>

        {/* Form Container */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="max-w-xl mx-auto bg-white/90 backdrop-blur-xl rounded-[2.5rem] p-6 sm:p-10 border border-stone-200/90 shadow-soft-xl text-left"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Status alerts */}
            <AnimatePresence>
              {status === 'success' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 rounded-2xl bg-[#E8EFE8] border border-stone-300 text-[#292524] text-sm font-medium flex items-center gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#292524] flex-shrink-0" />
                  <div>
                    <p className="font-semibold">{t('contact_success_title')}</p>
                    <p className="text-xs text-stone-600 mt-0.5">{t('contact_success_text')}</p>
                  </div>
                </motion.div>
              )}

              {status === 'error' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 rounded-2xl bg-[#FFE4E1] border border-rose-300 text-rose-900 text-sm font-medium flex items-center gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#78716C] mb-1.5 px-3">
                  {t('contact_name')} *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={lang === 'ru' ? 'Иван' : (lang === 'en' ? 'Alex' : 'Azizbek')}
                  className="w-full bg-stone-50 border border-stone-200/90 rounded-full px-5 py-3.5 text-sm text-[#292524] placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#78716C] mb-1.5 px-3">
                  {t('contact_phone')} *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+998 90 123 45 67"
                  className="w-full bg-stone-50 border border-stone-200/90 rounded-full px-5 py-3.5 text-sm text-[#292524] placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#78716C] mb-1.5 px-3">
                {t('contact_restaurant')}
              </label>
              <input
                type="text"
                value={form.restaurant}
                onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                placeholder={lang === 'ru' ? 'Например: Rayhon Lounge' : (lang === 'en' ? 'e.g. Rayhon Lounge' : 'Masalan: Rayhon Lounge')}
                className="w-full bg-stone-50 border border-stone-200/90 rounded-full px-5 py-3.5 text-sm text-[#292524] placeholder-stone-400 focus:outline-none focus:border-stone-400 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#78716C] mb-1.5 px-3">
                {t('contact_message')}
              </label>
              <textarea
                rows={2}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={lang === 'ru' ? 'Ваши пожелания или вопросы...' : (lang === 'en' ? 'Any questions or notes...' : 'Savol yoki qo‘shimcha talablaringiz...')}
                className="w-full bg-stone-50 border border-stone-200/90 rounded-2xl px-5 py-3 text-sm text-[#292524] placeholder-stone-400 focus:outline-none focus:border-stone-400 transition resize-none"
              />
            </div>

            {/* Black Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white font-outfit font-semibold text-[15px] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-soft-lg disabled:opacity-50"
              >
                <span>{submitting ? t('contact_submitting') : t('contact_submit')}</span>
                <Send className="w-4 h-4 text-stone-300" />
              </button>
            </div>
          </form>
        </motion.div>

      </div>
    </section>
  )
}
