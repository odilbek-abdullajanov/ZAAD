import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'
const STORAGE_KEY = 'dasturxon_theme'

interface ThemeContextValue {
  theme: Theme
  setTheme: (t: Theme) => void
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getInitial(): Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* ignore */
  }
  return 'light'
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  const body = document.body
  if (theme === 'dark') {
    root.classList.add('dark')
    if (body) body.classList.add('dark')
    root.style.setProperty('color-scheme', 'dark')
    root.style.colorScheme = 'dark'
  } else {
    root.classList.remove('dark')
    if (body) body.classList.remove('dark')
    // 'only light' tells Chrome/Samsung Internet not to force invert colors!
    root.style.setProperty('color-scheme', 'only light')
    root.style.colorScheme = 'only light'
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => getInitial())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Tizim sozlamasi o'zgarganda — agar foydalanuvchi tanlamagan bo'lsa — moslash
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem(STORAGE_KEY) == null) {
          setThemeState(e.matches ? 'dark' : 'light')
        }
      } catch {
        /* ignore */
      }
    }
    mql.addEventListener?.('change', onChange)
    return () => mql.removeEventListener?.('change', onChange)
  }, [])

  const setTheme = (t: Theme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, t)
    } catch {
      /* ignore */
    }
    setThemeState(t)
  }

  const toggle = () => setTheme(theme === 'dark' ? 'light' : 'dark')

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>')
  }
  return ctx
}
