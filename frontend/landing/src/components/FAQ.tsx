import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Sparkles, HelpCircle } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function FAQ() {
  const { t } = useLang()
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const items = [
    {
      q: "ZAAD platformasi va Smart QR Menyu qanday ishlaydi?",
      a: "Restoraningizdagi har bir stol va xonaga maxsus QR/NFC stend qo'yiladi. Mijoz hech qanday ilova yuklamasdan telefon kamerasini yo'naltiradi yoki telefonini tekkizadi va taomlar rasmlari, tavsiflari va narxlari bilan tanishib, darhol buyurtma beradi."
    },
    {
      q: "Telegram Bot integratsiyasi orqali nimalar qilish mumkin?",
      a: "Mijozlar Telegram bot orqali istalgan sanaga stol yoki VIP xonani band qilishlari, menyuni ko'rishlari va xabar qoldirishlari mumkin. Buyurtma admin panelga tushadi va tasdiqlanganda mijozga avtomatik xabar boradi."
    },
    {
      q: "Oshpaz va ofitsiantlar buyurtmani qanday ko'rishadi?",
      a: "Tizimda maxsus KDS (Kitchen Display System) va Ofitsiant paneli mavjud. Yangi buyurtma yoki ofitsiant chaqirig'i tushganda ekran yangilanadi va audio signal chalinadi."
    },
    {
      q: "Sinov muddati bepulmi?",
      a: "Ha! Beta davrida platformamiz barcha restoranlar uchun bepul taqdim etiladi. Hech qanday kredit karta yoki yashirin to'lovlar talab etilmaydi."
    },
    {
      q: "Tizimni ishga tushirish uchun qancha vaqt talab etiladi?",
      a: "Ro'yxatdan o'tish, menyu taomlari va stollarni kiritish o'rtacha 15-20 daqiqa vaqt oladi. Shundan so'ng darhol QR kodlarni chop etib, mijozlarga taqdim etishingiz mumkin."
    }
  ]

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx)
  }

  return (
    <section id="faq" className="py-32 px-6 relative z-10 border-t border-slate-200/80 dark:border-white/5 bg-slate-50/50 dark:bg-black transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SAVOLLAR VA JAVOBLAR</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-semibold text-slate-900 dark:text-white font-manrope">
            {t('faq_title_1')}{' '}
            <span className="text-[#10b981]">{t('faq_title_2')}</span>
          </h2>

          <p className="text-slate-600 dark:text-zinc-400 font-light max-w-2xl mx-auto">
            {t('faq_subtitle')}
          </p>
        </div>

        {/* Accordions */}
        <div className="space-y-4">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx

            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                  isOpen
                    ? 'border-emerald-500/50 bg-white dark:bg-zinc-950 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-black hover:border-slate-300 dark:hover:border-white/20 shadow-sm dark:shadow-none'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 select-none cursor-pointer"
                >
                  <span className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-3 font-manrope">
                    <HelpCircle className="w-5 h-5 text-[#10b981] shrink-0" />
                    {item.q}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-300 shrink-0 ${
                      isOpen ? 'bg-[#10b981] text-black rotate-180 font-bold' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="px-6 pb-6 pt-0 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed border-t border-slate-100 dark:border-white/10 mt-2 font-light">
                        <p className="pt-4">{item.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
