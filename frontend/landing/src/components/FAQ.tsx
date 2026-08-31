import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Sparkles } from 'lucide-react'

interface FAQItem {
  q: string
  a: string
}

const faqItems: FAQItem[] = [
  {
    q: 'ZAAD platformasi va Smart QR Menyu qanday ishlaydi?',
    a: 'Restoraningizdagi har bir stol va xonaga maxsus QR/NFC stend qo‘yiladi. Mijoz hech qanday ilova o‘rnatmasdan telefon kamerasini yo‘naltiradi va taomlar rasmlari, tavsiflari hamda narxlari bilan tanishib, darhol buyurtma bera oladi.',
  },
  {
    q: 'Telegram Bot integratsiyasi orqali qanday imkoniyatlar ochiladi?',
    a: 'Mijozlar Telegram bot orqali istalgan sanaga stol yoki VIP xonani band qilishlari, menyuni ko‘rishlari va ofitsiantga xabar qoldirishlari mumkin. Buyurtma admin panelga tushadi va tasdiqlanganda mijozga avtomatik xabar boradi.',
  },
  {
    q: 'Oshpaz va ofitsiantlar buyurtmani qanday qabul qilishadi?',
    a: 'Tizimda maxsus KDS (Kitchen Display System) va Ofitsiant paneli mavjud. Yangi buyurtma yoki ofitsiant chaqirig‘i tushganda ekran yangilanadi va audio signal chalinadi.',
  },
  {
    q: 'Beta davrida xizmatdan foydalanish haqiqatan ham bepulmi?',
    a: 'Ha! Beta davrida platformamiz barcha restoranlar uchun to‘liq bepul taqdim etiladi. Hech qanday kredit karta yoki yashirin to‘lovlar talab etilmaydi.',
  },
  {
    q: 'Tizimni ishga tushirish uchun qancha vaqt talab etiladi?',
    a: 'Ro‘yxatdan o‘tish, menyu taomlari va stollarni kiritish o‘rtacha 15-20 daqiqa vaqt oladi. Shundan so‘ng darhol QR kodlarni chop etib, mijozlarga taqdim etishingiz mumkin.',
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx)
  }

  return (
    <section id="faq" className="py-24 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>Savol-Javoblar</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            Ko‘p beriladigan{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              savollarga
            </span>{' '}
            javoblar
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-base sm:text-lg mt-3 font-normal"
          >
            ZAAD tizimining ishlash tartibi va qulayliklari haqida muhim ma’lumotlar.
          </motion.p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3.5">
          {faqItems.map((item, idx) => {
            const isOpen = openIndex === idx

            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-stone-100 shadow-soft-sm hover:border-stone-200 transition-colors overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 select-none cursor-pointer focus:outline-none"
                >
                  <span className="font-outfit font-medium text-base sm:text-[17px] text-[#292524] leading-snug">
                    {item.q}
                  </span>

                  {/* Plus Icon that Rotates 45 Degrees into an X */}
                  <div
                    className={`w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center flex-shrink-0 transition-transform duration-500 ease-in-out ${
                      isOpen ? 'rotate-45 bg-[#FFB7B2]/40 text-[#292524]' : 'text-stone-500'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="px-6 pb-6 pt-0 text-[15px] text-[#78716C] leading-relaxed font-normal border-t border-stone-50 mt-1">
                        <p className="pt-3">{item.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
