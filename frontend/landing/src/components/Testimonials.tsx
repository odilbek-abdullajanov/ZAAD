import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ChevronLeft, ChevronRight, Quote } from 'lucide-react'

interface Testimonial {
  id: number
  quote: string
  signature: string
  location: string
  rotation: string
  date: string
  accent: string
}

const testimonials: Testimonial[] = [
  {
    id: 1,
    quote:
      'Avvallari juma va dam olish kunlari ofitsiantlar va oshxona o‘rtasida shovqin-suron bo‘lardi. ZAAD ning Smart QR menyusi va KDS ekrani o‘rnatilgach, buyurtmalar tartibga tushdi va kutish vaqti 2 barobar qisqardi.',
    signature: 'Farhod Rahimov, "Rayhon Lounge" boshqaruvchisi',
    location: 'Toshkent shahri',
    rotation: '-rotate-1',
    date: 'Mijoz tajribasi',
    accent: 'bg-[#FFE4E1]',
  },
  {
    id: 2,
    quote:
      'Telegram bot orqali VIP xona va stollarni bron qilish funksiyasi bizga yangi mijozlar oqimini olib keldi. Admin panelda har bir kunlik tushum va eng xaridorgir taomlar avtomatik ko‘rinib turishi juda qulay.',
    signature: 'Madina Karimova, "Sulton Saroy" menejeri',
    location: 'Samarqand',
    rotation: 'rotate-1',
    date: 'Restoran boshqaruvi',
    accent: 'bg-[#E8EFE8]',
  },
  {
    id: 3,
    quote:
      'Mijozlardan hech qanday ilova o‘rnatish talab qilinmasligi eng katta yutuq. Mehmonlar stolga o‘tirib telefon kamerasini QR kodga yo‘naltiradi va chiroyli taom rasmlari orqali darhol buyurtma berishadi.',
    signature: 'Bobur Aliyev, "Chinor" kafelar tarmog‘i',
    location: 'Farg‘ona',
    rotation: 'rotate-1',
    date: 'Texnologik yondashuv',
    accent: 'bg-[#EFEDF4]',
  },
  {
    id: 4,
    quote:
      'Ofitsiant chaqirish va stoldan to‘lov qilish imkoniyati tufayli ofitsiantlarimiz ortiqcha yugur-yugurlardan xalos bo‘ldi. Mehmonlarimiz esa xizmat ko‘rsatish sifatidan juda mamnun.',
    signature: 'Jasur Olimov, "Afrosiyob" restorani',
    location: 'Buxoro',
    rotation: '-rotate-1',
    date: 'Servis sifati',
    accent: 'bg-[#FFE4E1]',
  },
  {
    id: 5,
    quote:
      'Kunlik tushum va eng ko‘p sotilgan taomlar analitikasi bizga menyuni to‘g‘ri optimallashtirishga yordam berdi. Ortiqcha xarajatlar 18% ga qisqardi.',
    signature: 'Rustam Qosimov, "Lazzat" majmuasi',
    location: 'Namangan',
    rotation: 'rotate-1',
    date: 'Moliyaviy tahlil',
    accent: 'bg-[#E8EFE8]',
  },
]

export default function Testimonials() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-rotate every 4.5 seconds unless user pauses/hovers
  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [isPaused])

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % testimonials.length)
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)
  }

  return (
    <section
      id="testimonials"
      className="py-20 sm:py-32 relative overflow-hidden bg-[#FDFCF8]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      
      {/* Background Soft Blobs */}
      <div
        className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[550px] h-[550px] rounded-full bg-[#EFEDF4] opacity-50 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-10 left-1/4 w-[500px] h-[500px] rounded-full bg-[#E8EFE8] opacity-40 blur-[120px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-3"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
              <span>Restoran egalari fikrlari</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.75, delay: 0.1 }}
              className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
            >
              Haqiqiy tajriba va{' '}
              <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
                samaradorlik
              </span>
            </motion.h2>

            <p className="text-[#78716C] text-sm sm:text-base mt-2 font-normal max-w-md">
              O‘zbekistondagi yetakchi restoran boshqaruvchilarining jonli mulohazalari.
            </p>
          </div>

          {/* Navigation Controls (Arrows + Rotating Indicator) */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-stone-400 mr-2">
              <span className="w-2 h-2 rounded-full bg-[#FFB7B2] animate-pulse" />
              <span>Avtomatik aylanmoqda</span>
            </div>

            <button
              type="button"
              onClick={handlePrev}
              className="w-11 h-11 rounded-full bg-white border border-stone-200 shadow-soft-sm hover:border-[#FFB7B2] text-[#292524] flex items-center justify-center transition-all active:scale-95"
              aria-label="Oldingi fikr"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="w-11 h-11 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white shadow-soft flex items-center justify-center transition-all active:scale-95"
              aria-label="Keyingi fikr"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* ANIMATED HORIZONTAL SLIDER / ROTATING CARDS */}
        {/* ========================================================================= */}
        <div className="relative">
          {/* Subtle Fade Edges */}
          <div className="hidden sm:block absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[#FDFCF8] to-transparent z-10 pointer-events-none" />
          <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#FDFCF8] to-transparent z-10 pointer-events-none" />

          {/* Cards Track */}
          <div className="overflow-hidden py-4 px-1">
            <div
              className="flex gap-5 sm:gap-6 transition-transform duration-700 ease-out"
              style={{
                transform: `translateX(-${activeIndex * (typeof window !== 'undefined' && window.innerWidth < 640 ? 100 : 50)}%)`,
              }}
            >
              {testimonials.map((entry, index) => {
                const isCurrent = activeIndex === index
                return (
                  <div
                    key={entry.id}
                    onClick={() => setActiveIndex(index)}
                    className={`w-[88vw] sm:w-[calc(50%-12px)] lg:w-[calc(50%-16px)] flex-shrink-0 bg-white rounded-[2.2rem] p-7 sm:p-9 border transition-all duration-500 flex flex-col justify-between cursor-pointer ${
                      isCurrent
                        ? 'border-stone-300 shadow-soft-xl scale-[1.01]'
                        : 'border-stone-200/80 shadow-soft opacity-85 hover:opacity-100'
                    } ${entry.rotation}`}
                  >
                    {/* Top Tag & Location */}
                    <div className="flex items-center justify-between mb-5">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-stone-800 ${entry.accent}`}
                      >
                        {entry.date}
                      </span>
                      <span className="text-xs text-stone-400 font-normal">{entry.location}</span>
                    </div>

                    {/* Quote Body */}
                    <p className="font-outfit text-base sm:text-[17px] text-[#292524] leading-relaxed font-normal mb-8">
                      “{entry.quote}”
                    </p>

                    {/* Signature Style: 32px line + Reenie Beanie cursive text */}
                    <div className="flex items-center gap-3 pt-4 border-t border-stone-100">
                      <div className="w-8 h-[1px] bg-stone-300 flex-shrink-0" />
                      <span className="font-reenie text-[22px] sm:text-[25px] text-stone-600 tracking-wide leading-tight">
                        — {entry.signature}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Pagination Indicators / Bullets */}
          <div className="flex justify-center items-center gap-2 mt-8">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === idx ? 'w-8 bg-[#FFB7B2]' : 'w-2.5 bg-stone-200 hover:bg-stone-300'
                }`}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>

        </div>

      </div>
    </section>
  )
}
