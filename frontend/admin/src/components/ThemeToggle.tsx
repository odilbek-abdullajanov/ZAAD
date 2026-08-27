import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/themeMode'

interface Props {
  className?: string
}

export default function ThemeToggle({ className = '' }: Props) {
  const { theme, toggle } = useTheme()
  const isDark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
      title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
      className={`w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200 shadow-sm transition-all duration-200 active:scale-95 ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-500 transition-transform" />
      ) : (
        <Moon className="w-4 h-4 text-slate-700 transition-transform" />
      )}
    </button>
  )
}
