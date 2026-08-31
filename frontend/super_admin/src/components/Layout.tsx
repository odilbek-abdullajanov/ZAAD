import { useCallback, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  Settings,
  Shield,
  Users,
  X,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useWebSocket, type WSEvent } from '../lib/useWebSocket'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'

export default function Layout() {
  const { me, logout } = useAuth()
  const qc = useQueryClient()
  const [ringSignal, setRingSignal] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const onEvent = useCallback(
    (event: WSEvent) => {
      if (event.type === 'lead_created') {
        qc.invalidateQueries({ queryKey: ['leads'] })
        qc.invalidateQueries({ queryKey: ['leads-count-new'] })
        setRingSignal((s) => s + 1)
      }
    },
    [qc]
  )

  const { connected } = useWebSocket({ onEvent, enabled: !!me })

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs transition-all duration-200 font-outfit ${
      isActive
        ? 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 shadow-soft-sm font-bold dark:bg-[#292524] dark:text-[#FFB7B2] dark:border-[#FFB7B2]/30'
        : 'text-[#78716C] dark:text-[#A8A29E] hover:bg-stone-100/80 dark:hover:bg-stone-800 hover:text-[#292524] dark:hover:text-white font-medium'
    }`

  const nav = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/restaurants', label: 'Restoranlar', icon: Building2 },
    { to: '/leads', label: 'Murojaatlar', icon: Inbox },
    { to: '/users', label: 'Foydalanuvchilar', icon: Users },
    { to: '/broadcast', label: 'Telegram Broadcast', icon: Megaphone },
    { to: '/audit-log', label: 'Audit Log', icon: History },
    { to: '/landing', label: 'Landing CMS', icon: FileText },
    { to: '/settings', label: 'Sozlamalar', icon: Settings },
  ]

  return (
    <div className="flex min-h-screen bg-[#FDFCF8] dark:bg-[#1C1917] text-[#292524] dark:text-[#FDFCF8] font-outfit transition-colors duration-300">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 w-64 h-screen flex flex-col z-50 transform transition-all duration-300 lg:transform-none bg-[#FDFCF8] dark:bg-[#1C1917] backdrop-blur-2xl border-r border-stone-200/80 dark:border-stone-800 shadow-soft-xl lg:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#FFB7B2] flex items-center justify-center text-[#292524] shadow-soft-sm shrink-0">
              <Shield className="w-5 h-5 text-[#292524]" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-outfit font-bold text-sm tracking-tight text-[#292524] dark:text-[#FDFCF8] truncate">
                Super Admin
              </span>
              <span className="text-[11px] font-outfit text-[#78716C] dark:text-[#A8A29E] font-medium tracking-wide uppercase">
                ZAAD Platform
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-xl text-stone-500 hover:text-stone-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="p-3.5 border-t border-stone-200/80 dark:border-stone-800 space-y-2.5">
          <div className="px-3.5 py-2.5 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
            <p className="text-[10px] font-outfit font-bold text-stone-400 uppercase tracking-wider">Super Admin:</p>
            <p className="text-xs font-bold font-outfit truncate text-[#292524] dark:text-white mt-0.5">
              {me?.full_name || me?.username}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 transition border border-transparent font-outfit"
          >
            <LogOut className="w-4 h-4" />
            <span>Tizimdan Chiqish</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 min-w-0 overflow-auto bg-[#FDFCF8] dark:bg-[#1C1917]">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between p-4 bg-[#FDFCF8]/90 dark:bg-[#1C1917]/90 backdrop-blur-xl border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-900"
            >
              <MenuIcon className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 font-outfit font-bold text-sm text-[#292524] dark:text-white lg:hidden">
              <div className="w-3.5 h-3.5 bg-[#FFB7B2] rounded-full" />
              <span>Super Admin</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-outfit font-semibold border ${
                connected
                  ? 'bg-[#E8EFE8] text-[#292524] border-stone-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#FF857F] animate-pulse' : 'bg-amber-500'}`} />
              <span>{connected ? 'WS Live' : 'Offline'}</span>
            </div>

            <ThemeToggle />
            <NotificationBell ringSignal={ringSignal} />
          </div>
        </header>

        <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 pb-28 lg:pb-8 font-outfit">
          <Outlet />
        </div>

        {/* Glassmorphic Mobile Bottom Bar for Super Admin */}
        <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden px-3 pb-3 pointer-events-none">
          <nav className="flex items-center justify-around bg-white/95 dark:bg-[#292524]/95 backdrop-blur-2xl border border-stone-200/90 dark:border-stone-800 rounded-3xl py-2 px-1.5 shadow-soft-xl pointer-events-auto">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-2xl text-[10px] font-bold transition-all font-outfit ${
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <LayoutDashboard className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Asosiy</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/restaurants"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-2xl text-[10px] font-bold transition-all font-outfit ${
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Building2 className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Restoranlar</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/leads"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-2xl text-[10px] font-bold transition-all font-outfit ${
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Inbox className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Murojaatlar</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/landing"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-2xl text-[10px] font-bold transition-all font-outfit ${
                  isActive
                    ? 'text-[#292524] dark:text-[#FFB7B2] font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <FileText className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">CMS</span>
                  {isActive && <span className="w-1.5 h-1.5 bg-[#FFB7B2] rounded-full" />}
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-2xl text-[10px] font-bold text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-all font-outfit"
            >
              <MenuIcon className="w-5 h-5" />
              <span>Yana...</span>
            </button>
          </nav>
        </div>
      </main>
    </div>
  )
}
