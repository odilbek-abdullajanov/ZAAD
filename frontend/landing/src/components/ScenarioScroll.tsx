import { motion } from 'framer-motion'
import { Sparkles, Clock } from 'lucide-react'

interface ScenarioCard {
  time: string
  text: string
  tag: string
  accentHover: string
}

const scenarios: ScenarioCard[] = [
  {
    time: '12:45 PM',
    text: 'Mijoz 4-stol QR kodini skanerlab buyurtma berdi',
    tag: 'QR Menyu',
    accentHover: 'group-hover:text-[#FF857F]',
  },
  {
    time: '01:10 PM',
    text: 'Oshpaz KDS ekranida taom tayyorligini bildirdi',
    tag: 'Oshxona KDS',
    accentHover: 'group-hover:text-[#059669]',
  },
  {
    time: '02:30 PM',
    text: 'Mijoz Payme orqali stoldan to‘lov qildi',
    tag: 'Tezkor To‘lov',
    accentHover: 'group-hover:text-[#6366F1]',
  },
  {
    time: '06:15 PM',
    text: 'Telegram bot orqali VIP xona 8 kishiga bron qilindi',
    tag: 'Telegram Bot',
    accentHover: 'group-hover:text-[#0284C7]',
  },
  {
    time: '08:40 PM',
    text: 'Ofitsiant stoldan chaqiruv signalini 5 soniyada qabul qildi',
    tag: 'Ofitsiant Tizimi',
    accentHover: 'group-hover:text-[#D97706]',
  },
  {
    time: '11:00 PM',
    text: 'Kunlik tushum va ommabop taomlar hisoboti tayyorlandi',
    tag: 'Hisobotlar',
    accentHover: 'group-hover:text-[#FF857F]',
  },
]

export default function ScenarioScroll() {
  return (
    <section className="py-16 sm:py-24 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Section Header */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200/80 text-xs font-medium text-[#78716C] mb-3">
              <Clock className="w-3.5 h-3.5 text-[#FFB7B2]" />
              <span>Bir kunda restoranda nimalar sodir bo‘ladi?</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-normal text-[#292524] tracking-tight">
              Restoran kuningizning har bir lahzasi{' '}
              <span className="font-reenie text-4xl sm:text-6xl text-[#292524]">
                tartibli
              </span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#78716C] max-w-xs font-normal">
            Qo‘lda suring yoki ko‘zdan kechiring — ZAAD tizimi hamma narsani avtomatlashtiradi.
          </p>
        </div>
      </div>

      {/* Horizontal Scroll Container (288px width, 160px height cards) */}
      <div className="relative w-full">
        {/* Subtle Fade Edges */}
        <div className="absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-[#FDFCF8] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-[#FDFCF8] to-transparent z-10 pointer-events-none" />

        <div className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-4 px-4 sm:px-8 snap-x snap-mandatory">
          {scenarios.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.08 }}
              className="w-[288px] h-[160px] flex-shrink-0 bg-white rounded-3xl p-5 border border-stone-200/80 shadow-soft hover:shadow-soft-lg transition-all duration-300 flex flex-col justify-between group cursor-default snap-start"
            >
              {/* Top Row: Timestamp & Tag */}
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-outfit text-stone-400 font-medium tracking-tight">
                  {item.time}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200/60">
                  {item.tag}
                </span>
              </div>

              {/* Bottom Text (20px stone-800, hover to pastel accent) */}
              <p
                className={`text-[17px] sm:text-[18px] font-outfit font-medium text-stone-800 leading-snug tracking-tight transition-colors duration-300 ${item.accentHover}`}
              >
                {item.text}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

    </section>
  )
}
