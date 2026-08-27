import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, MapPin, PlusCircle, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

interface Props {
  onOpenRegister?: () => void
}

export default function Restaurants({ onOpenRegister }: Props) {
  const { t } = useLang()
  const [filter, setFilter] = useState<'all' | 'national' | 'steaks' | 'fastfood'>('all')

  const sampleRestaurants = [
    {
      id: 1,
      name: 'Sultan Gourmet',
      category: 'national',
      categoryLabel: 'Milliy Taomlar & Kabob',
      rating: '4.9',
      reviews: 128,
      location: 'Toshkent, Yakkasaroy',
      tag: 'Mashhur',
      icon: '🥩',
    },
    {
      id: 2,
      name: 'Steakhouse Grill',
      category: 'steaks',
      categoryLabel: 'Premium Steaks & Burger',
      rating: '4.8',
      reviews: 94,
      location: 'Toshkent, Mirabad',
      tag: 'Tavsiya etiladi',
      icon: '🍖',
    },
    {
      id: 3,
      name: 'Burger & Co',
      category: 'fastfood',
      categoryLabel: 'Fast Food & Pizza',
      rating: '4.9',
      reviews: 210,
      location: 'Toshkent, Chilonzor',
      tag: 'Top Tanlov',
      icon: '🍔',
    },
  ]

  const filters = [
    { key: 'all', label: 'Barchasi' },
    { key: 'national', label: 'Milliy Taomlar' },
    { key: 'steaks', label: 'Steak & Grill' },
    { key: 'fastfood', label: 'Fast Food & Pizza' },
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
            <span>HAMKORLARIMIZ</span>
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
                  <span className="text-slate-500 dark:text-zinc-500">({resto.reviews} sharh)</span>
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
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">● Online QR Faol</span>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <span>Restoranni ulash</span>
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
