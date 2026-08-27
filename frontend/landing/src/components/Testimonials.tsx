import { motion } from 'framer-motion'
import { Star, User, Quote, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function Testimonials() {
  const { t } = useLang()

  const reviews = [
    {
      id: 1,
      name: 'Jasur Abdullayev',
      role: 'Sultan Gourmet Asoschisi',
      location: 'Toshkent',
      quote:
        "ZAAD platformasiga o'tganimizdan so'ng, ofitsiantlarimiz ish unumdorligi 40% ga oshdi. Stol band qilish va hisob-kitoblar to'liq avtomatlashdi.",
      rating: 5,
    },
    {
      id: 2,
      name: 'Elena Smirnova',
      role: 'Steakhouse Grill Menejeri',
      location: 'Samarqand',
      quote:
        "Smart QR va Telegram Web App tufayli tushlik vaqtida navbatlar yo'qoldi. Mijozlar menyuni stolga o'tirmasdan oldin ko'rib buyurtma bera olishyapti.",
      rating: 5,
    },
    {
      id: 3,
      name: 'Alisher Qodirov',
      role: 'Burger & Co Boshqaruvchisi',
      location: 'Buxoro',
      quote:
        "Kunlik tushum va eng ko'p sotilgan taomlar analitikasi tufayli menyu optimizatsiyasini amalga oshirdik va foydamiz 25% ga ko'paydi.",
      rating: 5,
    },
  ]

  return (
    <section className="relative z-10">
      {/* High-Impact Emerald Testimonial Banner */}
      <div className="w-full bg-[#10b981] py-20 px-6 my-12 shadow-[0_0_80px_rgba(16,185,129,0.25)]">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex justify-center gap-1.5 text-black mb-6">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-6 h-6 fill-black text-black" />
            ))}
          </div>

          <h3 className="text-3xl sm:text-4xl md:text-5xl font-bold text-black font-manrope leading-tight mb-8">
            "ZAAD restoranimiz xizmat ko'rsatish tezligini 3 baravarga oshirdi. Buyurtma berishdan tortib to'lovgacha hammasi bir nafasda!"
          </h3>

          <div className="flex items-center justify-center gap-4">
            <div className="w-12 h-12 bg-black rounded-full overflow-hidden flex items-center justify-center shadow-lg">
              <User className="text-[#10b981] w-6 h-6" />
            </div>
            <div className="text-left">
              <div className="text-black font-extrabold text-lg font-manrope">Jasur Abdullayev</div>
              <div className="text-black/80 font-medium text-sm">Sultan Gourmet Asoschisi & Bosh Oshpazi</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Testimonials Grid */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>HAQIQIY TAJRIBA</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-semibold text-slate-900 dark:text-white font-manrope">
            {t('testimonials_title_1')}{' '}
            <span className="text-[#10b981]">{t('testimonials_title_2')}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((rev) => (
            <motion.div
              key={rev.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-8 border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/60 rounded-2xl flex flex-col justify-between hover:border-emerald-500/40 transition-all group shadow-lg dark:shadow-none"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-[#10b981]">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#10b981]" />
                  ))}
                </div>
                <Quote className="w-8 h-8 text-slate-300 dark:text-zinc-700 group-hover:text-emerald-500/40 transition-colors" />
                <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed font-light">
                  "{rev.quote}"
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 dark:border-white/10 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex items-center justify-center text-[#10b981]">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white font-manrope">
                    {rev.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-zinc-500">
                    {rev.role} • {rev.location}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
