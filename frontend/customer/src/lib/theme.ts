import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { RestaurantTheme } from './types'

const FONT_LINKS: Record<string, string> = {
  Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'Playfair Display': 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap',
  Cinzel: 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&display=swap',
  'DM Sans': 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
  'Cormorant Garamond': 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap',
  Montserrat: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap',
  Lora: 'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap',
  Poppins: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
}

export interface LayoutConfig {
  headerStyle: string
  heroStyle: string
  categoryStyle: string
  cardStyle: string
  cartStyle: string
  fontFamily: string
  borderRadius: string
  cardShadow: string
}

export async function fetchTheme(rid: string): Promise<RestaurantTheme> {
  const { data } = await api.get<RestaurantTheme>(`/r/${rid}/theme`)
  return data
}

function hexToRgb(hex: string): string {
  const m = hex.replace('#', '')
  if (m.length === 3) {
    const r = parseInt(m[0] + m[0], 16)
    const g = parseInt(m[1] + m[1], 16)
    const b = parseInt(m[2] + m[2], 16)
    return `${r} ${g} ${b}`
  }
  const r = parseInt(m.slice(0, 2), 16) || 0
  const g = parseInt(m.slice(2, 4), 16) || 0
  const b = parseInt(m.slice(4, 6), 16) || 0
  return `${r} ${g} ${b}`
}

function getColorYiq(hex: string | null | undefined): number {
  if (!hex) return 255
  const m = hex.replace('#', '')
  if (m.length < 6) return 255
  const r = parseInt(m.slice(0, 2), 16) || 0
  const g = parseInt(m.slice(2, 4), 16) || 0
  const b = parseInt(m.slice(4, 6), 16) || 0
  return (r * 299 + g * 587 + b * 114) / 1000
}

function isColorDark(hex: string | null | undefined): boolean {
  if (!hex) return false
  return getColorYiq(hex) < 145
}

export function applyTheme(theme: RestaurantTheme) {
  const root = document.documentElement

  let isDark = false
  if (theme.background_type === 'solid' && theme.background_color) {
    root.style.setProperty('--page-bg', theme.background_color)
    isDark = isColorDark(theme.background_color)
  } else if (theme.background_type === 'gradient' && theme.gradient_from && theme.gradient_to) {
    root.style.setProperty(
      '--page-bg',
      `linear-gradient(${theme.gradient_angle ?? 135}deg, ${theme.gradient_from}, ${theme.gradient_to})`
    )
    isDark = isColorDark(theme.gradient_from)
  } else if (theme.background_type === 'ambient_liquid') {
    const isDarkBg = isColorDark(theme.background_color)
    const baseBg = theme.background_color || (isDarkBg ? '#0b1329' : '#f0f9ff')
    root.style.setProperty(
      '--page-bg',
      `radial-gradient(at 10% 20%, rgba(14, 165, 233, 0.15) 0px, transparent 50%), radial-gradient(at 90% 80%, rgba(56, 189, 248, 0.12) 0px, transparent 50%), ${baseBg}`
    )
    isDark = isDarkBg
  } else if (theme.background_type === 'liquid_mesh' || theme.background_type === 'mesh') {
    const c1 = theme.gradient_from || theme.primary_color || '#0ea5e9'
    const c2 = theme.gradient_to || theme.accent_color || '#f59e0b'
    const isDarkBg = isColorDark(theme.background_color || c1)
    const base = isDarkBg ? (theme.background_color || '#090d16') : (theme.background_color || '#f8fafc')
    root.style.setProperty(
      '--page-bg',
      `radial-gradient(at 0% 0%, ${c1}33 0px, transparent 55%), radial-gradient(at 100% 100%, ${c2}28 0px, transparent 55%), radial-gradient(at 50% 50%, ${c1}15 0px, transparent 65%), ${base}`
    )
    isDark = isDarkBg
  } else if (theme.background_type === 'ambient_nature') {
    root.style.setProperty(
      '--page-bg',
      'radial-gradient(at 20% 20%, rgba(34, 197, 94, 0.12) 0px, transparent 50%), radial-gradient(at 80% 80%, rgba(16, 185, 129, 0.1) 0px, transparent 50%), #f0fdf4'
    )
    isDark = false
  } else {
    root.style.removeProperty('--page-bg')
    isDark = false
  }

  const brandColor = theme.primary_color || '#0ea5e9'
  const accentColor = theme.accent_color || '#f59e0b'

  const isBrandDark = isColorDark(brandColor)
  // Contrast text for solid brand buttons:
  const brandContrastText = isBrandDark ? '#ffffff' : '#0f172a'

  // Contrast text color for brand text placed on surface (e.g. price tags):
  let brandColorText = brandColor
  if (isDark) {
    // Dark mode: ensure text is bright
    if (isBrandDark) {
      brandColorText = !isColorDark(accentColor) ? accentColor : '#38bdf8'
    }
  } else {
    // Light mode: ensure text is sufficiently dark and visible against white
    if (!isBrandDark || getColorYiq(brandColor) > 175) {
      brandColorText = isColorDark(accentColor) ? accentColor : '#0369a1'
    }
  }

  root.style.setProperty('--brand-color', brandColor)
  root.style.setProperty('--brand-rgb', hexToRgb(brandColor))
  root.style.setProperty('--brand-contrast-text', brandContrastText)
  root.style.setProperty('--brand-color-text', brandColorText)
  root.style.setProperty('--accent-color', accentColor)
  root.style.setProperty('--accent-rgb', hexToRgb(accentColor))

  if (theme.gradient_from) {
    root.style.setProperty('--gradient-from', theme.gradient_from)
  } else {
    root.style.removeProperty('--gradient-from')
  }
  if (theme.gradient_to) {
    root.style.setProperty('--gradient-to', theme.gradient_to)
  } else {
    root.style.removeProperty('--gradient-to')
  }
  if (theme.gradient_angle != null) {
    root.style.setProperty('--gradient-angle', `${theme.gradient_angle}deg`)
  } else {
    root.style.removeProperty('--gradient-angle')
  }

  if (isDark) {
    root.classList.add('dark')
    root.style.setProperty('--surface-card', '#131b2e')
    root.style.setProperty('--surface-elevated', '#1e293b')
    root.style.setProperty('--surface-muted', 'rgba(255,255,255,0.08)')
    root.style.setProperty('--text-primary', '#f8fafc')
    root.style.setProperty('--text-secondary', '#94a3b8')
    root.style.setProperty('--text-tertiary', '#64748b')
    root.style.setProperty('--border-color', 'rgba(255,255,255,0.12)')
    root.style.setProperty('--border-subtle', 'rgba(255,255,255,0.06)')
    root.style.setProperty('--shadow-color', 'rgba(0,0,0,0.4)')
    root.style.setProperty('--glass-bg', 'rgba(19, 27, 46, 0.75)')
    root.style.setProperty('--glass-border', 'rgba(255,255,255,0.12)')
    root.style.setProperty('--glass-strong', 'rgba(19, 27, 46, 0.92)')
    root.style.setProperty('--skeleton-from', '#1e293b')
    root.style.setProperty('--skeleton-mid', '#334155')
  } else {
    root.classList.remove('dark')
    root.style.setProperty('--surface-card', '#ffffff')
    root.style.setProperty('--surface-elevated', '#ffffff')
    root.style.setProperty('--surface-muted', 'rgba(15, 23, 42, 0.04)')
    root.style.setProperty('--text-primary', '#0f172a')
    root.style.setProperty('--text-secondary', '#475569')
    root.style.setProperty('--text-tertiary', '#94a3b8')
    root.style.setProperty('--border-color', 'rgba(15, 23, 42, 0.08)')
    root.style.setProperty('--border-subtle', 'rgba(15, 23, 42, 0.04)')
    root.style.setProperty('--shadow-color', 'rgba(15, 23, 42, 0.06)')
    root.style.setProperty('--glass-bg', 'rgba(255,255,255,0.65)')
    root.style.setProperty('--glass-border', 'rgba(255,255,255,0.7)')
    root.style.setProperty('--glass-strong', 'rgba(255,255,255,0.88)')
    root.style.setProperty('--skeleton-from', '#f1f5f9')
    root.style.setProperty('--skeleton-mid', '#e2e8f0')
  }
}

function useFontLoader(fontFamily: string | null | undefined) {
  useEffect(() => {
    if (!fontFamily || !FONT_LINKS[fontFamily]) return
    const id = `dasturxon-font-${fontFamily.replace(/\s+/g, '-')}`
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = FONT_LINKS[fontFamily]
    document.head.appendChild(link)
    return () => {
      const el = document.getElementById(id)
      if (el) el.remove()
    }
  }, [fontFamily])
}

function useLayoutApplier(theme: RestaurantTheme) {
  useEffect(() => {
    const root = document.documentElement
    const br = theme.border_radius || 'lg'
    root.style.setProperty('--card-radius', getRadiusValue(br))
    const sh = theme.card_shadow || 'md'
    root.style.setProperty('--card-shadow', sh)
    const ff = theme.font_family || 'Inter'
    root.style.setProperty('--font-family', `"${ff}", -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`)
    root.style.fontFamily = `"${ff}", -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
  }, [theme.border_radius, theme.card_shadow, theme.font_family])
}

function getRadiusValue(br: string): string {
  const map: Record<string, string> = {
    none: '0', sm: '0.375rem', md: '0.5rem', lg: '0.75rem',
    xl: '1rem', '2xl': '1.25rem', full: '9999px',
  }
  return map[br] || '0.75rem'
}

export function useLayoutConfig(theme: RestaurantTheme): LayoutConfig {
  return useMemo(() => ({
    headerStyle: theme.header_style || 'classic',
    heroStyle: theme.hero_style || 'full',
    categoryStyle: theme.category_style || 'tab',
    cardStyle: theme.card_style || 'expanded',
    cartStyle: theme.cart_style || 'bottom_bar',
    fontFamily: theme.font_family || 'Inter',
    borderRadius: theme.border_radius || 'lg',
    cardShadow: theme.card_shadow || 'md',
  }), [theme])
}

export function useRestaurantTheme(rid: string | undefined) {
  const { data: theme } = useQuery({
    queryKey: ['theme', rid],
    queryFn: () => fetchTheme(rid as string),
    enabled: !!rid,
  })

  const [overrideTheme, setOverrideTheme] = useState<RestaurantTheme | null>(null)

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && typeof e.data === 'object' && e.data.type === 'theme-preview') {
        setOverrideTheme(e.data.payload as RestaurantTheme)
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const themeParam = params.get('theme')
    if (themeParam) {
      try {
        const parsed = JSON.parse(decodeURIComponent(themeParam))
        setOverrideTheme(parsed)
      } catch (err) {
        console.error('Failed to parse theme query param:', err)
      }
    }
  }, [])

  const effective: RestaurantTheme = overrideTheme ?? theme ?? {}

  useEffect(() => { applyTheme(effective) }, [effective])

  useFontLoader(effective.font_family)
  useLayoutApplier(effective)
  const layout = useLayoutConfig(effective)

  return { theme: effective, layout }
}
