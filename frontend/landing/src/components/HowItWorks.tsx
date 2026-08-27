import { motion } from 'framer-motion'
import { FileText, Sliders, Rocket, Sparkles, CheckCircle2 } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function HowItWorks() {
  const { t } = useLang()

  const steps = [
    {
      num: '01',
      title: t('how_step_1_title'),
      text: t('how_step_1_text'),
      icon: FileText,
    },
    {
      num: '02',
      title: t('how_step_2_title'),
      text: t('how_step_2_text'),
      icon: Sliders,
    },
    {
      num: '03',
      title: t('how_step_3_title'),
      text: t('how_step_3_text'),
      icon: Rocket,
    },
  ]

  return (
    <section id="how" className="py-32 px-6 relative z-10 border-t border-slate-200/80 dark:border-white/5 bg-white/40 dark:bg-black transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>TEZKOR INTEGRATSIYA</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-semibold text-slate-900 dark:text-white font-manrope">
            {t('how_title_1')}{' '}
            <span className="text-[#10b981]">{t('how_title_2')}</span>
          </h2>

          <p className="text-slate-600 dark:text-zinc-400 font-light max-w-2xl mx-auto">
            {t('how_subtitle')}
          </p>
        </div>

        {/* 3 Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, idx) => {
            const Icon = step.icon
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.15 }}
                className="p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/60 rounded-2xl flex flex-col justify-between hover:border-emerald-500/40 transition-all group shadow-lg dark:shadow-none"
              >
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-4xl font-bold font-manrope text-slate-300 dark:text-zinc-800 group-hover:text-emerald-500/40 transition-colors">
                      {step.num}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold font-manrope text-slate-900 dark:text-white mb-3">
                    {step.title}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed font-light">
                    {step.text}
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>15 daqiqada tayyor</span>
                </div>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
