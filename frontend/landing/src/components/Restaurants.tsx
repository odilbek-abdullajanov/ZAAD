import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, MapPin, PlusCircle, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Restaurants({ onOpenRegister }: Props) {
  const { lang, t } = useLang()
  const [filter, setFilter] = useState<'all' | 'national' | 'steaks' | 'fastfood'>('all')

  const sampleRestaurants = [
    {
      id: 1,
      name: 'Sultan Gourmet',
      category: 'national',
      categoryLabel:
        lang === 'ru'
          ? 'Национальная кухня и Шашлык'
          : (lang === 'en' ? 'National Cuisine & Kebab' : 'Milliy Taomlar & Kabob'),
      rating: '4.9',
      reviews: 128,
      location: lang === 'ru' ? 'г. Ташкент, Яккасарай' : (lang === 'en' ? 'Tashkent, Yakkasaray' : 'Toshkent, Yakkasaroy'),
      tag: lang === 'ru' ? 'Популярно' : (lang === 'en' ? 'Popular' : 'Mashhur'),
      icon: '🥩',
    },
    {
      id: 2,
      name: 'Steakhouse Grill',
      category: 'steaks',
      categoryLabel:
        lang === 'ru'
          ? 'Премиум Стейки и Бургеры'
          : (lang === 'en' ? 'Premium Steaks & Burger' : 'Premium Steaks & Burger'),
      rating: '4.8',
      reviews: 94,
      location: lang === 'ru' ? 'г. Ташкент, Мирабад' : (lang === 'en' ? 'Tashkent, Mirabad' : 'Toshkent, Mirabad'),
      tag: lang === 'ru' ? 'Рекомендуется' : (lang === 'en' ? 'Recommended' : 'Tavsiya etiladi'),
      icon: '🍖',
    },
    {
      id: 3,
      name: 'Burger & Co',
      category: 'fastfood',
      categoryLabel:
        lang === 'ru'
          ? 'Фастфуд и Пицца'
          : (lang === 'en' ? 'Fast Food & Pizza' : 'Fast Food & Pizza'),
      rating: '4.9',
      reviews: 210,
      location: lang === 'ru' ? 'г. Ташкент, Чиланзар' : (lang === 'en' ? 'Tashkent, Chilanzar' : 'Toshkent, Chilonzor'),
      tag: lang === 'ru' ? 'Топ Выбор' : (lang === 'en' ? 'Top Pick' : 'Top Tanlov'),
      icon: '🍔',
    },
  ]

  const filters = [
    { key: 'all', label: lang === 'ru' ? 'Все' : (lang === 'en' ? 'All' : 'Barchasi') },
    { key: 'national', label: lang === 'ru' ? 'Национальные' : (lang === 'en' ? 'National Cuisine' : 'Milliy Taomlar') },
    { key: 'steaks', label: lang === 'ru' ? 'Стейк и Гриль' : (lang === 'en' ? 'Steak & Grill' : 'Steak & Grill') },
    { key: 'fastfood', label: lang === 'ru' ? 'Фастфуд' : (lang === 'en' ? 'Fast Food' : 'Fast Food & Pizza') },
  ]

  const filteredList = sampleRestaurants.filter(
    (r) => filter === 'all' || r.category === filter
  )

  return (
    <section id="restaurants" className="py-32 px-6 relative z-10 border-t border-slate-200/80 dark:border-white/5 bg-slate-50/50 dark:bg-black transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {lang === 'ru'
                ? 'НАШИ ПАРТНЁРЫ'
                : (lang === 'en' ? 'OUR PARTNERS' : 'HAMKORLARIMIZ')}
            </span>
          </div>

          <h2 className="text-4xl md:text-5xl font-semibold text-slate-900 dark:text-white font-manrope">
            {t('restos_title_1')}{' '}
            <span className="text-[#10b981]">{t('restos_title_2')}</span>
          </h2>

          <p className="text-slate-600 dark:text-zinc-400 font-light max-w-2xl mx-auto">
            {t('restos_subtitle')}
          </p>
        </div>

        {/* Filter Badges */}
        <div className="flex justify-center gap-2 mb-12 flex-wrap">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key as any)}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all ${
                filter === f.key
                  ? 'bg-emerald-500 text-black shadow-md'
                  : 'bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-400 hover:text-black dark:hover:text-white shadow-sm'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Grid Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredList.map((resto) => (
            <motion.div
              key={resto.id}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="p-6 border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-950/80 rounded-2xl flex flex-col justify-between hover:border-emerald-500/40 transition-all group shadow-lg dark:shadow-none"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-2xl">
                    {resto.icon}
                  </div>
                  <span className="text-[10px] font-mono font-bold px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full border border-emerald-500/20">
                    {resto.tag}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#10b981] mb-1 font-mono">
                  <Star className="w-3.5 h-3.5 fill-[#10b981]" />
                  <span className="font-bold text-slate-900 dark:text-white">{resto.rating}</span>
                  <span className="text-slate-500 dark:text-zinc-500">
                    ({resto.reviews} {lang === 'ru' ? 'отзывов' : (lang === 'en' ? 'reviews' : 'sharh')})
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white font-manrope mb-1">
                  {resto.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-500 mb-3 font-mono">
                  {resto.categoryLabel}
                </p>

                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-600 flex-shrink-0" />
                  <span>{resto.location}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  {lang === 'ru' ? '● QR-меню активно' : (lang === 'en' ? '● Online QR Active' : '● Online QR Faol')}
                </span>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <span>
                    {lang === 'ru' ? 'Подключить заведение' : (lang === 'en' ? 'Join Platform' : 'Restoranni ulash')}
                  </span>
                  <PlusCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  )
}
