import { motion } from 'framer-motion'
import {
  QrCode,
  Bot,
  Flame,
  BarChart3,
  Languages,
  BellRing,
  CreditCard,
  Smartphone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function Features() {
  const { t } = useLang()

  const features = [
    {
      icon: QrCode,
      title: t('f1_title'),
      desc: t('f1_text'),
      badge: 'Smart QR',
      bgBadge: 'bg-[#FFE4E1]',
    },
    {
      icon: Bot,
      title: t('f2_title'),
      desc: t('f2_text'),
      badge: 'Telegram Bot',
      bgBadge: 'bg-[#E8EFE8]',
    },
    {
      icon: Flame,
      title: t('f3_title'),
      desc: t('f3_text'),
      badge: 'Kitchen KDS',
      bgBadge: 'bg-[#EFEDF4]',
    },
    {
      icon: BellRing,
      title: t('f4_title'),
      desc: t('f4_text'),
      badge: 'Real-time Alerts',
      bgBadge: 'bg-[#FFE4E1]',
    },
    {
      icon: BarChart3,
      title: t('f5_title'),
      desc: t('f5_text'),
      badge: 'Analytics',
      bgBadge: 'bg-[#E8EFE8]',
    },
    {
      icon: Languages,
      title: t('f6_title'),
      desc: t('f6_text'),
      badge: 'UZ / RU / EN',
      bgBadge: 'bg-[#EFEDF4]',
    },
    {
      icon: CreditCard,
      title: t('f7_title'),
      desc: t('f7_text'),
      badge: 'Call & Pay',
      bgBadge: 'bg-[#FFE4E1]',
    },
    {
      icon: Smartphone,
      title: t('f8_title'),
      desc: t('f8_text'),
      badge: 'Mobile First',
      bgBadge: 'bg-[#E8EFE8]',
    },
    {
      icon: ShieldCheck,
      title: t('f9_title'),
      desc: t('f9_text'),
      badge: 'Security',
      bgBadge: 'bg-[#EFEDF4]',
    },
  ]

  return (
    <section id="features" className="py-24 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>{t('features_badge')}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            {t('features_title_1')}{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              {t('features_title_2')}
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-base sm:text-lg mt-3"
          >
            {t('features_subtitle')}
          </motion.p>
        </div>

        {/* 9-Grid Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.06 }}
                className="bg-white rounded-[2rem] p-7 border border-stone-200/80 shadow-soft hover:shadow-soft-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Badge & Icon */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Icon className="w-6 h-6 text-[#292524]" />
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full text-stone-800 ${item.bgBadge}`}
                    >
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="font-outfit font-semibold text-lg text-[#292524] mb-2.5 tracking-tight">
                    {item.title}
                  </h3>

                  <p className="text-sm text-[#78716C] leading-relaxed font-normal">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
