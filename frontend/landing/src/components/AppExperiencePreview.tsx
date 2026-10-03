import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles,
  Utensils,
  Bot,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function AppExperiencePreview() {
  const { lang } = useLang()
  const [activeTab, setActiveTab] = useState<'qr' | 'bot' | 'kds'>('qr')

  return (
    <section id="experience" className="py-24 sm:py-32 relative overflow-hidden bg-[#FDFCF8]">
      
      {/* Background Soft Blobs */}
      <div
        className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#E8EFE8] opacity-50 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#EFEDF4] opacity-50 blur-[130px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-stone-200 shadow-soft-sm text-[#78716C] text-xs font-medium mb-4"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FFB7B2]" />
            <span>
              {lang === 'ru'
                ? 'Без скачивания приложений'
                : (lang === 'en' ? 'No app download needed' : 'Ilova talab qilinmaydi')}
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl font-normal text-[#292524] tracking-tight leading-tight"
          >
            {lang === 'ru' ? (
              <>
                Для гостя, персонала и кухни —{' '}
                <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
                  единый
                </span>{' '}
                ритм.
              </>
            ) : lang === 'en' ? (
              <>
                For guest, waiter, and kitchen —{' '}
                <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
                  one unified
                </span>{' '}
                flow.
              </>
            ) : (
              <>
                Mijoz, ofitsiant va oshpaz uchun{' '}
                <span className="font-reenie text-5xl sm:text-7xl text-[#292524] font-normal">
                  yagona
                </span>{' '}
                tajriba.
              </>
            )}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-[#78716C] text-base sm:text-lg mt-4 font-normal"
          >
            {lang === 'ru'
              ? 'Никаких сложных программ. Сканируйте, выбирайте и наслаждайтесь.'
              : (lang === 'en'
                  ? 'No clunky software required. Scan, explore, and enjoy.'
                  : 'Hech qanday og‘ir dasturlar yo‘q. Skanerlang, tanlang va zavqlaning.')}
          </motion.p>
        </div>

        {/* Three-Mockup Cascading Stacked Layout */}
        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-6 pt-6 pb-12">
          
          {/* LEFT PHONE: 280x580px, 80% opacity, +48px translateY, Sage (#E8EFE8) background */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 0.85, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="w-[280px] h-[580px] rounded-[2.5rem] bg-[#E8EFE8] border-4 border-stone-200/90 shadow-soft-lg p-3.5 flex flex-col justify-between relative overflow-hidden lg:translate-y-12 hover:opacity-100 transition-opacity duration-300"
          >
            {/* Phone Notch */}
            <div className="w-24 h-4 bg-stone-300/60 rounded-full mx-auto mb-2" />

            {/* Screen Content: Telegram WebApp Bron */}
            <div className="flex-1 flex flex-col justify-between bg-white/90 rounded-[2rem] p-4 shadow-sm">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-stone-600" />
                    <span className="text-xs font-semibold text-stone-800">
                      {lang === 'ru' ? 'Бот ZAAD' : (lang === 'en' ? 'ZAAD Booking Bot' : 'ZAAD Bron Boti')}
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-400">Telegram 2.0</span>
                </div>

                {/* VIP Room Selection */}
                <div className="mt-3 space-y-2.5">
                  <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider block">
                    {lang === 'ru' ? 'Выберите зал или столик' : (lang === 'en' ? 'Select Room or Table' : 'Xona yoki Stol tanlang')}
                  </span>
                  
                  <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-200/70">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800">
                        {lang === 'ru' ? 'VIP Зал (8 гостей)' : (lang === 'en' ? 'VIP Lounge (8 guests)' : 'VIP Xanadon (8 kishi)')}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8EFE8] text-stone-700 font-medium">
                        {lang === 'ru' ? 'Свободно' : (lang === 'en' ? 'Available' : 'Band emas')}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500 mt-1">
                      {lang === 'ru' ? '19:00 - 22:00 свободно' : (lang === 'en' ? '19:00 - 22:00 available' : '19:00 - 22:00 oralig‘i ochiq')}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-200/70">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800">
                        {lang === 'ru' ? 'Стол 12 (Терраса)' : (lang === 'en' ? 'Table 12 (Terrace)' : '12-Stol (Terrasa)')}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8EFE8] text-stone-700 font-medium">
                        {lang === 'ru' ? '4 персоны' : (lang === 'en' ? '4 guests' : '4 kishilik')}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500 mt-1">
                      {lang === 'ru' ? 'Красивый вид на город' : (lang === 'en' ? 'Scenic city view' : 'Chiroyli shahar manzarasi')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Confirm Button */}
              <div className="pt-2">
                <button
                  type="button"
                  className="w-full py-2.5 rounded-xl bg-stone-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FFB7B2]" />
                  <span>
                    {lang === 'ru' ? 'Подтвердить бронь' : (lang === 'en' ? 'Confirm Booking' : 'Bronni tasdiqlash')}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>


          {/* CENTER PHONE: 300x620px, Fully Opaque, Coral pulsing button, Smart QR Menu */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-[300px] h-[620px] rounded-[2.8rem] bg-white border-4 border-stone-300 shadow-soft-xl p-4 flex flex-col justify-between relative overflow-hidden z-20"
          >
            {/* Phone Notch */}
            <div className="w-28 h-4.5 bg-stone-200 rounded-full mx-auto mb-2" />

            {/* Screen Header */}
            <div className="flex items-center justify-between px-1 pb-3 border-b border-stone-100">
              <div>
                <span className="text-xs font-bold text-stone-900 block">Sulton Gourmet</span>
                <span className="text-[10px] text-stone-400">
                  {lang === 'ru' ? 'Стол 4 • QR-меню' : (lang === 'en' ? 'Table 4 • QR Menu' : '4-Stol • QR Menyu')}
                </span>
              </div>
              <div className="w-6 h-6 rounded-full bg-[#FFB7B2]/30 flex items-center justify-center">
                <Utensils className="w-3.5 h-3.5 text-[#292524]" />
              </div>
            </div>

            {/* Menu Items List */}
            <div className="flex-1 overflow-hidden py-3 space-y-2.5">
              
              {/* Item 1 */}
              <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-stone-800">
                    {lang === 'ru' ? 'Праздничный плов' : (lang === 'en' ? 'Signature Wedding Pilaf' : 'Maxsus To‘y Oshi')}
                  </h4>
                  <p className="text-[10px] text-stone-500">
                    {lang === 'ru' ? 'Говядина, нут, изюм' : (lang === 'en' ? 'Tender beef, chickpeas, raisins' : 'Zirali go‘sht, no‘xat, mayiz')}
                  </p>
                  <span className="text-[11px] font-bold text-stone-900 mt-1 block">
                    {lang === 'ru' ? '48,000 сум' : (lang === 'en' ? '48,000 UZS' : '48,000 so‘m')}
                  </span>
                </div>
                <button
                  type="button"
                  className="w-7 h-7 rounded-full bg-[#FFB7B2] text-stone-900 font-bold text-xs flex items-center justify-center shadow-soft-sm hover:scale-105 active:scale-95 transition-transform"
                >
                  +
                </button>
              </div>

              {/* Item 2 */}
              <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-stone-800">
                    {lang === 'ru' ? 'Суп в горшочке' : (lang === 'en' ? 'Claypot Soup' : 'Ko‘za Sho‘rva')}
                  </h4>
                  <p className="text-[10px] text-stone-500">
                    {lang === 'ru' ? 'Баранина с овощами' : (lang === 'en' ? 'Braised lamb and vegetables' : 'Qo‘zichoq go‘shti va sabzavot')}
                  </p>
                  <span className="text-[11px] font-bold text-stone-900 mt-1 block">
                    {lang === 'ru' ? '42,000 сум' : (lang === 'en' ? '42,000 UZS' : '42,000 so‘m')}
                  </span>
                </div>
                <button
                  type="button"
                  className="w-7 h-7 rounded-full bg-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center hover:bg-[#FFB7B2] transition-colors"
                >
                  +
                </button>
              </div>

              {/* Call Waiter Mini Alert */}
              <div className="p-2 rounded-xl bg-[#FFE4E1]/40 border border-[#FFE4E1] flex items-center gap-2">
                <BellRing className="w-3.5 h-3.5 text-stone-700 animate-bounce" />
                <span className="text-[10px] font-medium text-stone-700">
                  {lang === 'ru'
                    ? 'Официант вызван (за 5 сек)'
                    : (lang === 'en' ? 'Waiter called (5s response)' : 'Ofitsiant chaqirildi (5 soniyada)')}
                </span>
              </div>
            </div>

            {/* Pulsing Coral Action CTA Button */}
            <div className="pt-2">
              <button
                type="button"
                className="w-full py-3.5 rounded-2xl bg-[#FFB7B2] hover:bg-[#ffa9a3] text-[#292524] text-xs font-bold shadow-coral-glow transition-all animate-pulse-soft flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#292524]" />
                <span>
                  {lang === 'ru'
                    ? 'Оформить заказ (90,000 сум)'
                    : (lang === 'en' ? 'Place Order (90,000 UZS)' : 'Buyurtma berish (90,000 so‘m)')}
                </span>
              </button>
            </div>
          </motion.div>


          {/* RIGHT PHONE: 280x580px, 80% opacity, +96px translateY, Lavender (#EFEDF4) background */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 0.85, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="w-[280px] h-[580px] rounded-[2.5rem] bg-[#EFEDF4] border-4 border-stone-200/90 shadow-soft-lg p-3.5 flex flex-col justify-between relative overflow-hidden lg:translate-y-24 hover:opacity-100 transition-opacity duration-300"
          >
            {/* Phone Notch */}
            <div className="w-24 h-4 bg-stone-300/60 rounded-full mx-auto mb-2" />

            {/* Screen Content: Oshxona KDS & Admin */}
            <div className="flex-1 flex flex-col justify-between bg-white/90 rounded-[2rem] p-4 shadow-sm">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span className="text-xs font-semibold text-stone-800">
                      {lang === 'ru' ? 'Экран кухни KDS' : (lang === 'en' ? 'Kitchen KDS Display' : 'Oshxona KDS Ekran')}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                    {lang === 'ru' ? '3 активных' : (lang === 'en' ? '3 active' : '3 ta faol')}
                  </span>
                </div>

                {/* Orders List */}
                <div className="mt-3 space-y-2.5">
                  <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-200/70">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                      <span>{lang === 'ru' ? '#42 • Стол 4' : (lang === 'en' ? '#42 • Table 4' : '#42 • 4-Stol')}</span>
                      <span className="text-[10px] font-medium text-orange-600">
                        {lang === 'ru' ? 'Готовится (4 мин)' : (lang === 'en' ? 'Cooking (4 min)' : 'Pishirilmoqda (4 daq)')}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1">
                      {lang === 'ru' ? '2x Плов, 1x Салат' : (lang === 'en' ? '2x Pilaf, 1x Salad' : '2x Osh, 1x Achchiq-chuchuk')}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-stone-50 border border-stone-200/70">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                      <span>{lang === 'ru' ? '#43 • VIP Зал' : (lang === 'en' ? '#43 • VIP Lounge' : '#43 • VIP Xona')}</span>
                      <span className="text-[10px] font-medium text-emerald-600">
                        {lang === 'ru' ? 'Готово ✓' : (lang === 'en' ? 'Ready ✓' : 'Tayyor ✓')}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1">
                      {lang === 'ru' ? '4x Шашлык, 2x Чайник чая' : (lang === 'en' ? '4x Kebab, 2x Pot of tea' : '4x Kabob, 2x Choynak choy')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Sound & Notify status */}
              <div className="pt-2">
                <div className="w-full py-2.5 rounded-xl bg-stone-100 text-stone-700 text-[11px] font-medium text-center flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-stone-500" />
                  <span>
                    {lang === 'ru'
                      ? 'Среднее время: 12 минут'
                      : (lang === 'en' ? 'Avg. prep time: 12 mins' : 'O‘rtacha tayyorlanish: 12 daqiqa')}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

        </div>

      </div>
    </section>
  )
}
