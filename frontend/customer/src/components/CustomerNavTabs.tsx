import { useNavigate, useLocation, useParams } from 'react-router-dom'
import { Calendar, UtensilsCrossed, BookmarkCheck } from 'lucide-react'
import { useLang } from '../lib/i18n'

export default function CustomerNavTabs() {
  const { lang } = useLang()
  const navigate = useNavigate()
  const location = useLocation()
  const { rid } = useParams<{ rid: string }>()

  if (!rid) return null

  const isBook = location.pathname.includes('/book')
  const isMyBookings = location.pathname.includes('/my-bookings')
  const isMenu = !isBook && !isMyBookings && !location.pathname.includes('/cart') && !location.pathname.includes('/checkout')

  const tabs = [
    {
      id: 'book',
      label: lang === 'ru' ? 'Бронь' : 'Bron qilish',
      icon: Calendar,
      active: isBook,
      onClick: () => navigate(`/r/${rid}/book`),
    },
    {
      id: 'menu',
      label: lang === 'ru' ? 'Меню' : 'Menyu',
      icon: UtensilsCrossed,
      active: isMenu,
      onClick: () => navigate(`/r/${rid}`),
    },
    {
      id: 'my-bookings',
      label: lang === 'ru' ? 'Мои брони' : 'Bronlarim',
      icon: BookmarkCheck,
      active: isMyBookings,
      onClick: () => navigate(`/r/${rid}/my-bookings`),
    },
  ]

  return (
    <div className="sticky top-0 z-30 px-3 py-2 bg-stone-900/90 backdrop-blur-xl border-b border-stone-800">
      <div className="max-w-md mx-auto grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-stone-950/80 border border-stone-800/80 shadow-inner">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all duration-200 ${
                tab.active
                  ? 'bg-brand-500 text-white shadow-soft scale-[1.02]'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-white/5'
              }`}
              style={
                tab.active
                  ? {
                      background: 'var(--brand-color, #FF857F)',
                      color: 'var(--brand-contrast-text, #ffffff)',
                    }
                  : {}
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
