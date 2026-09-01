import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Sparkles } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function FAQ() {
  const { lang, t } = useLang()
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const faqItems = [
    {
      q:
        lang === 'ru'
          ? 'Как работает платформа ZAAD и Умное QR-меню?'
          : (lang === 'en'
              ? 'How does the ZAAD Smart QR Menu platform work?'
              : 'ZAAD platformasi va Smart QR Menyu qanday ishlaydi?'),
      a:
        lang === 'ru'
          ? 'На столиках размещаются стильные QR-стенды. Гость наводит камеру смартфона, просматривает интерактивное меню с сочными фотографиями и ценами без приложений и моментально делает заказ или зовёт официанта.'
          : (lang === 'en'
              ? 'Branded QR stands are placed on dining tables. Guests scan using their smartphone camera, explore photos and descriptions, and place orders or call waiters instantly without installing any app.'
              : 'Restoraningizdagi har bir stol va xonaga maxsus QR/NFC stend qo‘yiladi. Mijoz hech qanday ilova o‘rnatmasdan telefon kamerasini yo‘naltiradi va taomlar rasmlari, tavsiflari hamda narxlari bilan tanishib, darhol buyurtma bera oladi.'),
    },
    {
      q:
        lang === 'ru'
          ? 'Какие преимущества даёт интеграция с Telegram-ботом?'
          : (lang === 'en'
              ? 'What features does the branded Telegram Bot provide?'
              : 'Telegram Bot integratsiyasi orqali qanday imkoniyatlar ochiladi?'),
      a:
        lang === 'ru'
          ? 'Гости могут 24/7 бронировать столики и банкетные залы прямо в Telegram. При подтверждении администратором гость моментально получает автоматическое уведомление.'
          : (lang === 'en'
              ? 'Guests can book tables and VIP halls 24/7 directly through Telegram. When confirmed by the admin, guests receive an automated instant notification.'
              : 'Mijozlar Telegram bot orqali istalgan sanaga stol yoki VIP xonani band qilishlari, menyuni ko‘rishlari va ofitsiantga xabar qoldirishlari mumkin. Buyurtma admin panelga tushadi va tasdiqlanganda mijozga avtomatik xabar boradi.'),
    },
    {
      q:
        lang === 'ru'
          ? 'Как повара и официанты получают заказы?'
          : (lang === 'en'
              ? 'How do chefs and waitstaff receive live orders?'
              : 'Oshpaz va ofitsiantlar buyurtmani qanday qabul qilishadi?'),
      a:
        lang === 'ru'
          ? 'В системе есть интерактивный кухонный монитор KDS со звуковым оповещением и таймерами, а также экран для официантов с мгновенным вызовом.'
          : (lang === 'en'
              ? 'The system features an interactive Kitchen Display Screen (KDS) with audio alerts and preparation timers, as well as a real-time waiter call console.'
              : 'Tizimda maxsus KDS (Kitchen Display System) va Ofitsiant paneli mavjud. Yangi buyurtma yoki ofitsiant chaqirig‘i tushganda ekran yangilanadi va audio signal chalinadi.'),
    },
    {
      q:
        lang === 'ru'
          ? 'Сколько времени занимает запуск и настройка ресторана?'
          : (lang === 'en'
              ? 'How long does it take to set up and go live?'
              : 'Tizimni ishga tushirish uchun qancha vaqt talab etiladi?'),
      a:
        lang === 'ru'
          ? 'Регистрация и заполнение меню с авто-переводом занимает около 15 минут. После этого вы сразу можете распечатать QR-коды и принимать гостей.'
          : (lang === 'en'
              ? 'Registration and setting up dishes with built-in auto-translation takes just 15 minutes. Print your table QR standees and you are ready to take live orders.'
              : 'Ro‘yxatdan o‘tish, menyu taomlari va stollarni kiritish o‘rtacha 15 daqiqa vaqt oladi. Shundan so‘ng darhol QR kodlarni chop etib, mijozlarga taqdim etishingiz mumkin.'),
    },
  ]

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
            <span>{t('faq_badge')}</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            {t('faq_title_1')}{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              {t('faq_title_2')}
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-base sm:text-lg mt-3 font-normal"
          >
            {t('faq_subtitle')}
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
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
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
