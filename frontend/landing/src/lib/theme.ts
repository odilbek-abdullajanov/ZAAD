import { useCallback, useEffect, useState } from 'react'

const KEY = 'dasturxon_landing_theme'

export type ThemeMode = 'auto' | 'dark' | 'light'
export type ResolvedTheme = 'dark' | 'light'

export function getSystemTheme(): ResolvedTheme {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }
  return 'light'
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'auto') return getSystemTheme()
  return mode
}

function getInitialMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(KEY) as ThemeMode | null
    if (stored === 'light' || stored === 'dark' || stored === 'auto') {
      return stored
    }
  } catch {
    /* ignore */
  }
  return 'auto' // Dasturga kirganda auto mode da tursin
}

function applyThemeClass(resolved: ResolvedTheme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const body = document.body
  if (resolved === 'dark') {
    root.classList.add('dark')
    if (body) body.classList.add('dark')
    root.style.setProperty('color-scheme', 'dark')
    root.style.colorScheme = 'dark'
  } else {
    root.classList.remove('dark')
    if (body) body.classList.remove('dark')
    // 'only light' prevents mobile browser auto-inversion
    root.style.setProperty('color-scheme', 'only light')
    root.style.colorScheme = 'only light'
  }
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => getInitialMode())
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(getInitialMode())
  )

  const updateTheme = useCallback((newMode: ThemeMode) => {
    const resolved = resolveTheme(newMode)
    setModeState(newMode)
    setResolvedTheme(resolved)
    applyThemeClass(resolved)
    try {
      localStorage.setItem(KEY, newMode)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    const resolved = resolveTheme(mode)
    setResolvedTheme(resolved)
    applyThemeClass(resolved)
  }, [mode])

  // Listen to OS / device theme changes when in 'auto' mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const handleSystemThemeChange = () => {
      try {
        const stored = (localStorage.getItem(KEY) as ThemeMode | null) || 'auto'
        if (stored === 'auto') {
          const newResolved = media.matches ? 'dark' : 'light'
          setResolvedTheme(newResolved)
          applyThemeClass(newResolved)
        }
      } catch {
        /* ignore */
      }
    }

    media.addEventListener('change', handleSystemThemeChange)
    return () => media.removeEventListener('change', handleSystemThemeChange)
  }, [])

  const setMode = useCallback(
    (m: ThemeMode) => {
      updateTheme(m)
    },
    [updateTheme]
  )

  // Cycle through Auto -> Dark -> Light -> Auto
  const cycleMode = useCallback(() => {
    setModeState((prev) => {
      let next: ThemeMode = 'auto'
      if (prev === 'auto') next = 'dark'
      else if (prev === 'dark') next = 'light'
      else next = 'auto'

      updateTheme(next)
      return next
    })
  }, [updateTheme])

  return {
    mode,
    resolvedTheme,
    setMode,
    cycleMode,
    theme: mode, // backward compatibility
    toggle: cycleMode,
  }
}
