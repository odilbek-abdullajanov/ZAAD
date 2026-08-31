import { motion } from 'framer-motion'
import {
  QrCode,
  Bot,
  Flame,
  BarChart3,
  Languages,
  CreditCard,
  Sparkles,
} from 'lucide-react'

const features = [
  {
    icon: QrCode,
    title: 'Smart QR & NFC Menyu',
    desc: 'Mijoz stoldagi QR kodni skanerlab, telefon brauzerida boy rasmli taomlar ro‘yxatini ko‘radi va buyurtma beradi.',
    badge: 'Ilovasiz',
    bgBadge: 'bg-[#FFE4E1]',
  },
  {
    icon: Bot,
    title: 'Telegram Bot 2.0',
    desc: 'Mijozlar Telegram orqali istalgan kunga VIP xona yoki stol band qilishadi. Tasdiqlanganda avtomatik xabar yuboriladi.',
    badge: 'Telegram WebApp',
    bgBadge: 'bg-[#E8EFE8]',
  },
  {
    icon: Flame,
    title: 'Oshxona KDS Ekrani',
    desc: 'Oshpazlar tushgan har bir buyurtmani real-vaqtda ekranda ko‘rib, pishirish bosqichlarini boshqaradi.',
    badge: 'Real-vaqt',
    bgBadge: 'bg-[#EFEDF4]',
  },
  {
    icon: BarChart3,
    title: 'Moliyaviy Hisobotlar',
    desc: 'Kunlik tushum, xarajatlar, eng ko‘p sotilgan taomlar va soatlar kesimidagi daromad grafigi.',
    badge: 'Avtomatika',
    bgBadge: 'bg-[#FFE4E1]',
  },
  {
    icon: Languages,
    title: 'Ko‘p tilli Tizim',
    desc: 'Mijoz va ma’muriyat uchun o‘zbek va rus tillarida birdek mukammal ishlash imkoniyati.',
    badge: 'UZ / RU',
    bgBadge: 'bg-[#E8EFE8]',
  },
  {
    icon: CreditCard,
    title: 'Tezkor To‘lov Tizimlari',
    desc: 'Payme, Click va Uzum Pay orqali stoldan to‘g‘ridan-to‘g‘ri yoki kassa orqali qulay to‘lov.',
    badge: 'Integratsiya',
    bgBadge: 'bg-[#EFEDF4]',
  },
]

export default function Features() {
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
            <span>To‘liq ekotizim</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight"
          >
            Bitta platformada butun restoran{' '}
            <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
              faoliyati
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-base sm:text-lg mt-3"
          >
            Ortiqcha qog‘ozbozlik va tushunmovchiliklarsiz — barcha jarayonlar yagona tartibda.
          </motion.p>
        </div>

        {/* 6-Grid Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
                className="bg-white rounded-[2rem] p-7 border border-stone-200/80 shadow-soft hover:shadow-soft-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Badge & Icon */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Icon className="w-6 h-6 text-[#292524]" />
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-full text-stone-800 ${item.bgBadge}`}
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
