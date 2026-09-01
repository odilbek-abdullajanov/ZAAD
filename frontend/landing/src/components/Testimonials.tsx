import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function Testimonials() {
  const { lang, t } = useLang()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const testimonials = [
    {
      id: 1,
      quote:
        lang === 'ru'
          ? 'Раньше по пятницам и выходным между залом и кухней была суматоха. После внедрения умного QR-меню ZAAD и экрана KDS заказы упорядочились, а время подачи сократилось в 2 раза.'
          : (lang === 'en'
              ? 'On busy weekends, orders used to cause chaos between waiters and the kitchen. With ZAAD Smart QR Menu and KDS displays, order turnaround time was cut in half.'
              : 'Avvallari juma va dam olish kunlari ofitsiantlar va oshxona o‘rtasida shovqin-suron bo‘lardi. ZAAD ning Smart QR menyusi va KDS ekrani o‘rnatilgach, buyurtmalar tartibga tushdi va kutish vaqti 2 barobar qisqardi.'),
      signature:
        lang === 'ru'
          ? 'Фарход Рахимов, управляющий "Rayhon Lounge"'
          : (lang === 'en'
              ? 'Farhod Rahimov, GM at "Rayhon Lounge"'
              : 'Farhod Rahimov, "Rayhon Lounge" boshqaruvchisi'),
      location: lang === 'ru' ? 'г. Ташкент' : (lang === 'en' ? 'Tashkent' : 'Toshkent shahri'),
      rotation: '-rotate-1',
      date: lang === 'ru' ? 'Опыт клиента' : (lang === 'en' ? 'Customer Story' : 'Mijoz tajribasi'),
      accent: 'bg-[#FFE4E1]',
    },
    {
      id: 2,
      quote:
        lang === 'ru'
          ? 'Бронирование VIP-залов и столиков через Telegram-бот принесло нам постоянный поток новых гостей. Очень удобно видеть ежедневную выручку и топ блюд в админ-панели.'
          : (lang === 'en'
              ? 'VIP hall and table bookings via our Telegram Bot brought a steady stream of new guests. Real-time revenue insights and bestseller reports are invaluable.'
              : 'Telegram bot orqali VIP xona va stollarni bron qilish funksiyasi bizga yangi mijozlar oqimini olib keldi. Admin panelda har bir kunlik tushum va eng xaridorgir taomlar avtomatik ko‘rinib turishi juda qulay.'),
      signature:
        lang === 'ru'
          ? 'Мадина Каримова, менеджер "Sulton Saroy"'
          : (lang === 'en'
              ? 'Madina Karimova, Manager at "Sulton Saroy"'
              : 'Madina Karimova, "Sulton Saroy" menejeri'),
      location: lang === 'ru' ? 'г. Самарканд' : (lang === 'en' ? 'Samarkand' : 'Samarqand'),
      rotation: 'rotate-1',
      date: lang === 'ru' ? 'Управление' : (lang === 'en' ? 'Operations' : 'Restoran boshqaruvi'),
      accent: 'bg-[#E8EFE8]',
    },
    {
      id: 3,
      quote:
        lang === 'ru'
          ? 'Главное преимущество — гостям не нужно устанавливать приложения. Они просто наводят камеру на QR-код и сразу видят аппетитное меню с ценами.'
          : (lang === 'en'
              ? 'The best part is zero app downloads required for guests. They simply scan the table QR code and browse beautiful photos with prices instantly.'
              : 'Mijozlardan hech qanday ilova o‘rnatish talab qilinmasligi eng katta yutuq. Mehmonlar stolga o‘tirib telefon kamerasini QR kodga yo‘naltiradi va chiroyli taom rasmlari orqali darhol buyurtma berishadi.'),
      signature:
        lang === 'ru'
          ? 'Бобур Алиев, сеть кафе "Chinor"'
          : (lang === 'en'
              ? 'Bobur Aliyev, "Chinor" Cafe Chain'
              : 'Bobur Aliyev, "Chinor" kafelar tarmog‘i'),
      location: lang === 'ru' ? 'г. Фергана' : (lang === 'en' ? 'Fergana' : 'Farg‘ona'),
      rotation: 'rotate-1',
      date: lang === 'ru' ? 'Технологии' : (lang === 'en' ? 'Innovation' : 'Texnologik yondashuv'),
      accent: 'bg-[#EFEDF4]',
    },
    {
      id: 4,
      quote:
        lang === 'ru'
          ? 'Кнопка вызова официанта и запрос счёта избавили персонал от лишней беготни. Гости в восторге от скорости и заботы.'
          : (lang === 'en'
              ? 'One-tap waiter call and bill request freed our staff from unnecessary running around. Guests love the prompt service.'
              : 'Ofitsiant chaqirish va stoldan to‘lov qilish imkoniyati tufayli ofitsiantlarimiz ortiqcha yugur-yugurlardan xalos bo‘ldi. Mehmonlarimiz esa xizmat ko‘rsatish sifatidan juda mamnun.'),
      signature:
        lang === 'ru'
          ? 'Жасур Олимов, ресторан "Afrosiyob"'
          : (lang === 'en'
              ? 'Jasur Olimov, "Afrosiyob" Restaurant'
              : 'Jasur Olimov, "Afrosiyob" restorani'),
      location: lang === 'ru' ? 'г. Бухара' : (lang === 'en' ? 'Bukhara' : 'Buxoro'),
      rotation: '-rotate-1',
      date: lang === 'ru' ? 'Сервис' : (lang === 'en' ? 'Service' : 'Servis sifati'),
      accent: 'bg-[#FFE4E1]',
    },
  ]

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [isPaused, testimonials.length])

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
              <span>{t('testimonials_badge')}</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.75, delay: 0.1 }}
              className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
            >
              {t('testimonials_title_1')}{' '}
              <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
                {t('testimonials_title_2')}
              </span>
            </motion.h2>

            <p className="text-[#78716C] text-sm sm:text-base mt-2 font-normal max-w-md">
              {t('testimonials_subtitle')}
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              className="w-11 h-11 rounded-full bg-white border border-stone-200 shadow-soft-sm hover:border-[#FFB7B2] text-[#292524] flex items-center justify-center transition-all active:scale-95"
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="w-11 h-11 rounded-full bg-[#292524] hover:bg-[#3d3835] text-white shadow-soft flex items-center justify-center transition-all active:scale-95"
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cards Track */}
        <div className="relative">
          <div className="overflow-hidden py-4 px-1">
            <div
              className="flex gap-5 sm:gap-6 transition-transform duration-700 ease-out"
              style={{
                transform: `translateX(-${activeIndex * 50}%)`,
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
                    <div className="flex items-center justify-between mb-5">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-stone-800 ${entry.accent}`}
                      >
                        {entry.date}
                      </span>
                      <span className="text-xs text-stone-400 font-normal">{entry.location}</span>
                    </div>

                    <p className="font-outfit text-base sm:text-[17px] text-[#292524] leading-relaxed font-normal mb-8">
                      “{entry.quote}”
                    </p>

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

          {/* Pagination Indicators */}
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
