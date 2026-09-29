import { useState, useCallback, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  LayoutDashboard,
  ListOrdered,
  BookOpen,
  Grid3X3,
  CalendarClock,
  Settings,
  LogOut,
  Menu as MenuIcon,
  X,
  Star,
  BarChart3,
  Palette,
  ChefHat,
  Ticket,
  Brain,
  Store,
  Sparkles,
  Smartphone,
  Boxes,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { setLang } from '@/i18n'
import { Button } from '@/components/ui/button'
import { NotificationBell } from '@/components/NotificationBell'
import ThemeToggle from '@/components/ThemeToggle'
import { useWebSocket, WSEvent } from '@/lib/useWebSocket'
import { cn } from '@/lib/utils'
import { ZaadBadge } from '@/components/ZaadLogo'

export function Layout() {
  const { me, logout } = useAuth()
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [ringSignal, setRingSignal] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  const onEvent = useCallback(
    (event: WSEvent) => {
      switch (event.type) {
        case 'notification':
          qc.invalidateQueries({ queryKey: ['notif-counts'] })
          qc.invalidateQueries({ queryKey: ['notifs'] })
          setRingSignal((s) => s + 1)
          break
        case 'order_created':
        case 'order_updated':
        case 'order_status':
          qc.invalidateQueries({ queryKey: ['orders'] })
          qc.invalidateQueries({ queryKey: ['dashboard'] })
          qc.invalidateQueries({ queryKey: ['kitchen-orders'] })
          qc.invalidateQueries({ queryKey: ['orders-waiter'] })
          qc.invalidateQueries({ queryKey: ['pos-tables'] })
          qc.invalidateQueries({ queryKey: ['pos-orders'] })
          qc.invalidateQueries({ queryKey: ['pos-current-shift'] })
          break
        case 'reservation_created':
        case 'reservation_updated':
          qc.invalidateQueries({ queryKey: ['reservations'] })
          break
        case 'table_status_changed':
        case 'table_status':
          qc.invalidateQueries({ queryKey: ['tables'] })
          qc.invalidateQueries({ queryKey: ['dashboard'] })
          break
        case 'room_created':
        case 'room_deleted':
        case 'room_status_changed':
          qc.invalidateQueries({ queryKey: ['rooms'] })
          break
      }
    },
    [qc]
  )

  const { connected } = useWebSocket({ onEvent, enabled: !!me })

  const [showKds, setShowKds] = useState(() => localStorage.getItem('zaad_show_kds_in_nav') !== 'false')
  const [showWaiter, setShowWaiter] = useState(() => localStorage.getItem('zaad_show_waiter_in_nav') !== 'false')
  const [showPos, setShowPos] = useState(() => localStorage.getItem('zaad_show_pos_in_nav') !== 'false')

  useEffect(() => {
    const handlePortalChange = () => {
      setShowKds(localStorage.getItem('zaad_show_kds_in_nav') !== 'false')
      setShowWaiter(localStorage.getItem('zaad_show_waiter_in_nav') !== 'false')
      setShowPos(localStorage.getItem('zaad_show_pos_in_nav') !== 'false')
    }
    window.addEventListener('zaad-portal-settings-changed', handlePortalChange)
    window.addEventListener('storage', handlePortalChange)
    return () => {
      window.removeEventListener('zaad-portal-settings-changed', handlePortalChange)
      window.removeEventListener('storage', handlePortalChange)
    }
  }, [])

  const nav =
    me?.role === 'chef'
      ? [
          { to: '/kitchen', label: t('nav.kitchen', { defaultValue: 'Oshxona (KDS)' }), icon: ChefHat },
          { to: '/orders', label: t('nav.orders'), icon: ListOrdered },
          { to: '/menu', label: t('nav.menu'), icon: BookOpen },
          { to: '/inventory', label: t('nav.inventory', { defaultValue: 'Omborxona (Sklad)' }), icon: Boxes },
        ]
      : me?.role === 'cashier'
      ? [
          { to: '/pos', label: 'Kassa (POS) ⚡', icon: Store },
          { to: '/orders', label: t('nav.orders'), icon: ListOrdered },
          { to: '/reservations', label: t('nav.reservations'), icon: CalendarClock },
        ]
      : [
          { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard },
          { to: '/orders', label: t('nav.orders'), icon: ListOrdered },
          ...(showPos ? [{ to: '/pos', label: 'Kassa (POS) ⚡', icon: Store }] : []),
          ...(showKds ? [{ to: '/kitchen', label: t('nav.kitchen', { defaultValue: 'Oshxona (KDS)' }), icon: ChefHat }] : []),
          ...(showWaiter ? [{ to: '/waiter', label: 'Ofitsiant Terminali 📱', icon: Smartphone }] : []),
          { to: '/menu', label: t('nav.menu'), icon: BookOpen },
          { to: '/inventory', label: t('nav.inventory', { defaultValue: 'Omborxona (Sklad)' }), icon: Boxes },
          { to: '/tables', label: t('nav.tables_and_rooms', { defaultValue: 'Stollar va Xonalar' }), icon: Grid3X3 },
          { to: '/reservations', label: t('nav.reservations'), icon: CalendarClock },
          { to: '/reviews', label: t('nav.reviews', { defaultValue: 'Sharhlar' }), icon: Star },
          { to: '/analytics', label: t('nav.analytics', { defaultValue: 'Hisobotlar' }), icon: BarChart3 },
          { to: '/promos', label: t('nav.promos', { defaultValue: 'Promo kodlar' }), icon: Ticket },
          { to: '/theme', label: t('nav.theme', { defaultValue: "Ko'rinish" }), icon: Palette },
          { to: '/settings', label: t('nav.settings'), icon: Settings },
        ]

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-inter transition-colors duration-300">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 -z-10 pointer-events-none ambient-mesh" />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      {/* Sidebar / Mobile Drawer */}
      <aside
        className={cn(
          'fixed lg:sticky lg:top-0 inset-y-0 left-0 w-[82vw] max-w-[290px] sm:w-64 h-screen flex flex-col z-50 transform transition-all duration-300 lg:transform-none bg-[#FDFCF8] dark:bg-[#1C1917] backdrop-blur-2xl border-r border-stone-200/90 dark:border-stone-800 shadow-soft-xl lg:shadow-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Sidebar Brand Header */}
        <div className="p-4 sm:p-5 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ZaadBadge size="md" variant="coral-dark" />
            <div className="flex flex-col min-w-0">
              <span className="font-outfit font-bold text-sm tracking-wider text-[#292524] dark:text-[#FDFCF8] uppercase">
                ZAAD
              </span>
              <span className="text-[11px] font-outfit text-[#78716C] dark:text-[#A8A29E] font-medium truncate">
                {me?.full_name || 'Restoran Admin'}
              </span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-stone-500 hover:text-stone-900 dark:hover:text-white rounded-xl"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 font-outfit',
                  isActive
                    ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
                    : 'text-[#78716C] dark:text-[#A8A29E] hover:bg-stone-100/80 dark:hover:bg-stone-800 hover:text-[#292524] dark:hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3.5 border-t border-stone-200/80 dark:border-stone-800 space-y-2.5">
          <div className="flex gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-2xl border border-stone-200/80 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setLang('uz')}
              className={cn(
                'flex-1 py-1.5 rounded-xl text-xs font-bold transition-all font-outfit',
                i18n.language === 'uz'
                  ? 'bg-[#FFB7B2] text-[#292524] shadow-soft-sm'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              )}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang('ru')}
              className={cn(
                'flex-1 py-1.5 rounded-xl text-xs font-bold transition-all font-outfit',
                i18n.language === 'ru'
                  ? 'bg-[#FFB7B2] text-[#292524] shadow-soft-sm'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              )}
            >
              RU
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center gap-2 rounded-2xl border-stone-200 dark:border-stone-800 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 text-xs font-bold font-outfit"
            onClick={logout}
          >
            <LogOut className="h-4 w-4" />
            <span>{t('nav.logout')}</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 bg-[#FDFCF8] dark:bg-[#1C1917]">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between p-4 bg-[#FDFCF8]/90 dark:bg-[#1C1917]/90 backdrop-blur-xl border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden rounded-xl"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon className="h-5 w-5" />
            </Button>

            <div className="flex items-center gap-2 font-outfit font-bold text-sm text-[#292524] dark:text-white lg:hidden">
              <div className="w-3.5 h-3.5 bg-[#FFB7B2] rounded-full" />
              <span className="uppercase tracking-wider">ZAAD</span>
            </div>
          </div>

          {/* Right Header Indicators */}
          <div className="flex items-center gap-3">
            {/* Realtime WS Status Badge */}
            <div
              className={cn(
                'hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-outfit font-semibold border transition-all',
                connected
                  ? 'bg-[#E8EFE8] text-[#292524] border-stone-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              )}
            >
              <span className={cn('w-2 h-2 rounded-full', connected ? 'bg-[#FF857F] animate-pulse' : 'bg-amber-500')} />
              <span>{connected ? 'Jonli Sinxron' : 'Ulanmoqda...'}</span>
            </div>

            <ThemeToggle />
            <NotificationBell ringSignal={ringSignal} />
          </div>
        </header>

        {/* Page Body Viewport */}
        <div className="p-3.5 sm:p-6 lg:p-8 space-y-6 pb-32 lg:pb-8 w-full font-outfit">
          <Outlet />
        </div>



        {/* ========================================================
            GLASSMORPHIC MOBILE BOTTOM NAVIGATION BAR (Phones)
            ======================================================== */}
        <div
          className={cn(
            'fixed bottom-0 left-0 right-0 z-40 lg:hidden px-3 pb-3 transition-all duration-300 pointer-events-none',
            sidebarOpen ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
          )}
        >
          <nav className="flex items-center justify-around bg-white/95 dark:bg-[#292524]/95 backdrop-blur-2xl border border-stone-200/90 dark:border-stone-800 rounded-3xl py-2 px-1.5 shadow-soft-xl pointer-events-auto">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-0.5 rounded-2xl text-[10px] font-bold transition-all font-outfit',
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <LayoutDashboard className={cn('w-5 h-5 transition-transform', isActive && 'scale-110')} />
                  <span className="truncate">Asosiy</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/orders"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-0.5 rounded-2xl text-[10px] font-bold transition-all font-outfit',
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <ListOrdered className={cn('w-5 h-5 transition-transform', isActive && 'scale-110')} />
                  <span className="truncate">Buyurtma</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/menu"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-0.5 rounded-2xl text-[10px] font-bold transition-all font-outfit',
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <BookOpen className={cn('w-5 h-5 transition-transform', isActive && 'scale-110')} />
                  <span className="truncate">Menyu</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/reservations"
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-0.5 rounded-2xl text-[10px] font-bold transition-all font-outfit',
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <CalendarClock className={cn('w-5 h-5 transition-transform', isActive && 'scale-110')} />
                  <span className="truncate">Bronlar</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-0.5 rounded-2xl text-[10px] font-bold text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-all font-outfit"
            >
              <MenuIcon className="w-5 h-5" />
              <span className="truncate">Barchasi</span>
            </button>
          </nav>
        </div>
      </main>
    </div>
  )
}
