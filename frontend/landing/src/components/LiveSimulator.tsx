import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Smartphone,
  LayoutDashboard,
  BellRing,
  CheckCircle2,
  Clock,
  Sparkles,
  ShoppingBag,
  Send,
  Plus,
  Utensils,
} from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function LiveSimulator() {
  const { t } = useLang()
  const [activeView, setActiveView] = useState<'customer' | 'admin'>('customer')
  const [cart, setCart] = useState<{ name: string; price: number }[]>([
    { name: 'Milliy Kabob Mix', price: 95000 },
  ])
  const [liveOrders, setLiveOrders] = useState([
    { id: '#104', table: 'Stol №4', dish: 'Ribeye Steak + Sharbat', amount: '140,000 UZS', status: 'Tayyorlanmoqda 🍳', time: '2 daqiqa oldin' },
    { id: '#103', table: 'Stol №12', dish: 'Sezar Salat + Choy', amount: '65,000 UZS', status: 'Yetkazildi ✅', time: '7 daqiqa oldin' },
  ])
  const [waiterCalled, setWaiterCalled] = useState(false)

  const handleAddItem = (name: string, price: number) => {
    setCart((prev) => [...prev, { name, price }])
  }

  const handleCallWaiter = () => {
    setWaiterCalled(true)
    setTimeout(() => setWaiterCalled(false), 3000)
  }

  const handleOrderSubmit = () => {
    if (cart.length === 0) return
    const total = cart.reduce((a, b) => a + b.price, 0)
    const newId = `#${105 + liveOrders.length}`
    setLiveOrders((prev) => [
      {
        id: newId,
        table: 'Stol №7',
        dish: cart.map((c) => c.name).join(', '),
        amount: `${total.toLocaleString()} UZS`,
        status: 'Yangi ⚡',
        time: 'Hozirgina',
      },
      ...prev,
    ])
    setCart([])
    setActiveView('admin')
  }

  return (
    <section id="demo" className="py-32 px-6 relative z-10 border-t border-white/5 bg-black">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#10b981] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>INTERAKTIV TAJRIBA</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-semibold text-white font-manrope">
            {t('demo_title_1')}{' '}
            <span className="text-[#10b981]">{t('demo_title_2')}</span>
          </h2>

          <p className="text-zinc-400 font-light max-w-2xl mx-auto">
            {t('demo_subtitle')}
          </p>
        </div>

        {/* View Switcher Toggle */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex p-1 bg-zinc-900 border border-white/10 rounded-full">
            <button
              type="button"
              onClick={() => setActiveView('customer')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeView === 'customer'
                  ? 'bg-[#10b981] text-black shadow-lg'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Mijoz QR Menyusi</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeView === 'admin'
                  ? 'bg-[#10b981] text-black shadow-lg'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Admin / KDS Paneli ({liveOrders.length})</span>
            </button>
          </div>
        </div>

        {/* Interactive Device Screen Container */}
        <div className="max-w-4xl mx-auto rounded-3xl border border-white/10 bg-zinc-950/80 backdrop-blur-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          
          <AnimatePresence mode="wait">
            {activeView === 'customer' ? (
              <motion.div
                key="customer-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-xs font-mono text-[#10b981]">STOL №7 (QR Skanerlandi)</span>
                    <h3 className="text-xl font-bold font-manrope text-white">Sultan Gourmet • Menyu</h3>
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleCallWaiter}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      waiterCalled
                        ? 'bg-amber-500 text-black'
                        : 'bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:border-emerald-500/40'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>{waiterCalled ? "Ofitsiant Chaqirildi! 🔔" : "Ofitsiant Chaqirish"}</span>
                  </button>
                </div>

                {/* Sample Dishes Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { name: 'Osh Palov Maxsus', price: 48000, desc: 'Lazer guruch, mayin go\'sht', tag: 'Top' },
                    { name: 'T-Bone Steak', price: 110000, desc: 'Premium pishiriq, maxsus sous', tag: 'Chef' },
                    { name: 'Yozgi Yangi Mojito', price: 28000, desc: 'Yalpiz, laym va muz', tag: 'Fresh' },
                  ].map((dish, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl border border-white/10 bg-black/60 flex flex-col justify-between hover:border-emerald-500/40 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#10b981] font-mono mb-1">
                          <span>{dish.tag}</span>
                          <span>{dish.price.toLocaleString()} UZS</span>
                        </div>
                        <h4 className="font-semibold text-white text-sm font-manrope">{dish.name}</h4>
                        <p className="text-xs text-zinc-500 mt-1">{dish.desc}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddItem(dish.name, dish.price)}
                        className="mt-4 w-full py-2 bg-white/5 hover:bg-emerald-500 hover:text-black text-zinc-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Qo'shish</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Cart summary action */}
                <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[#10b981]">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400">Savatcha ({cart.length} taom)</p>
                      <p className="text-sm font-bold text-white">
                        {cart.reduce((a, b) => a + b.price, 0).toLocaleString()} UZS
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOrderSubmit}
                    disabled={cart.length === 0}
                    className="px-6 py-2.5 bg-[#10b981] hover:bg-emerald-400 text-black font-extrabold rounded-full text-xs transition-all disabled:opacity-40"
                  >
                    Buyurtma Berish 🚀
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="admin-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-xs font-mono text-[#10b981]">KDS OSHXONA & BUYURTMALAR</span>
                    <h3 className="text-xl font-bold font-manrope text-white">Real-vaqt Buyurtmalar Oqimi</h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Jonli Sinxronizatsiya</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {liveOrders.map((ord, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-white/10 bg-black/60 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-mono text-xs text-[#10b981]">
                          {ord.table.replace('Stol №', '№')}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{ord.dish}</p>
                          <p className="text-xs text-zinc-500 font-mono">{ord.id} • {ord.table} • {ord.time}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-white block">{ord.amount}</span>
                        <span className="text-[11px] text-[#10b981] font-semibold">{ord.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>
    </section>
  )
}
