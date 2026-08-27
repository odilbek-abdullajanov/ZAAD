import { motion } from 'framer-motion'
import { Sun, Moon, Laptop } from 'lucide-react'
import type { ThemeMode, ResolvedTheme } from '../lib/theme'

interface Props {
  mode: ThemeMode
  resolvedTheme?: ResolvedTheme
  setMode: (m: ThemeMode) => void
}

export default function ThemeSwitcher({ mode, setMode }: Props) {
  const options: { key: ThemeMode; label: string; icon: typeof Laptop; activeColor: string }[] = [
    { key: 'auto', label: 'Auto', icon: Laptop, activeColor: 'text-blue-500 dark:text-blue-400' },
    { key: 'dark', label: 'Dark', icon: Moon, activeColor: 'text-emerald-500 dark:text-emerald-400' },
    { key: 'light', label: 'Light', icon: Sun, activeColor: 'text-amber-500 dark:text-amber-400' },
  ]

  return (
    <motion.aside
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      aria-label="Mavzu tanlash"
      className="fixed bottom-6 right-6 z-50 flex items-center p-1 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/15 rounded-full shadow-2xl transition-colors duration-300"
    >
      <div className="flex items-center gap-1">
        {options.map((opt) => {
          const Icon = opt.icon
          const isActive = mode === opt.key

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMode(opt.key)}
              title={`${opt.label} mavzusi`}
              className={`relative px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                isActive
                  ? 'bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? opt.activeColor : ''}`} />
              <span className="text-[11px] font-manrope">{opt.label}</span>
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-emerald-500 absolute -bottom-0.5 left-1/2 -translate-x-1/2" />
              )}
            </button>
          )
        })}
      </div>
    </motion.aside>
  )
}
