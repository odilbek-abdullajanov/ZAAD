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
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 ${
      isActive
        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.12)] font-bold'
        : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 hover:text-slate-950 dark:hover:text-white font-semibold'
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
    <div className="flex min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-inter transition-colors duration-300">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 -z-10 pointer-events-none ambient-mesh" />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-md z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 w-64 h-screen flex flex-col z-50 transform transition-all duration-300 lg:transform-none bg-white/90 dark:bg-zinc-950/90 backdrop-blur-2xl border-r border-slate-200/80 dark:border-white/10 shadow-xl dark:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#10b981] flex items-center justify-center text-black shadow-[0_0_20px_rgba(16,185,129,0.4)] shrink-0">
              <Shield className="w-5 h-5 text-black" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-manrope font-extrabold text-sm tracking-tight text-slate-900 dark:text-white truncate">
                Super Admin
              </span>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold tracking-wide uppercase">
                ZAAD Platform
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="p-3.5 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10">
            <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Super Admin:</p>
            <p className="text-xs font-bold font-manrope truncate text-slate-900 dark:text-white mt-0.5">
              {me?.full_name || me?.username}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition border border-transparent hover:border-rose-500/20"
          >
            <LogOut className="w-4 h-4" />
            <span>Tizimdan Chiqish</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 min-w-0 overflow-auto">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between p-4 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900"
            >
              <MenuIcon className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 font-manrope font-extrabold text-sm text-slate-900 dark:text-white lg:hidden">
              <Shield className="w-5 h-5 text-[#10b981]" />
              <span>Super Admin</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold border ${
                connected
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span>{connected ? 'WS Live' : 'Offline'}</span>
            </div>

            <ThemeToggle />
            <NotificationBell ringSignal={ringSignal} />
          </div>
        </header>

        <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 pb-28 lg:pb-8">
          <Outlet />
        </div>

        {/* Glassmorphic Mobile Bottom Bar for Super Admin */}
        <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden px-3 pb-3 pointer-events-none">
          <nav className="flex items-center justify-around bg-white/90 dark:bg-zinc-950/90 backdrop-blur-2xl border border-slate-200/90 dark:border-white/10 rounded-2xl py-2 px-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.1)] pointer-events-auto">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-xl text-[10px] font-bold transition-all ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <LayoutDashboard className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Asosiy</span>
                  {isActive && <span className="w-1 h-1 bg-emerald-500 rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/restaurants"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-xl text-[10px] font-bold transition-all ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Building2 className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Restoranlar</span>
                  {isActive && <span className="w-1 h-1 bg-emerald-500 rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/leads"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-xl text-[10px] font-bold transition-all ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Inbox className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">Murojaatlar</span>
                  {isActive && <span className="w-1 h-1 bg-emerald-500 rounded-full" />}
                </>
              )}
            </NavLink>

            <NavLink
              to="/landing"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-xl text-[10px] font-bold transition-all ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <FileText className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                  <span className="truncate">CMS</span>
                  {isActive && <span className="w-1 h-1 bg-emerald-500 rounded-full" />}
                </>
              )}
            </NavLink>

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1 px-1 rounded-xl text-[10px] font-bold text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all"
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
