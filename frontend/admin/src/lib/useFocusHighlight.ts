import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * URL'dagi `?focus=ID` parametrini ushlab, ID'ni 2 sek davomida "highlighted"
 * deb belgilab qaytaradi. Sahifa kartochkalarni shu ID bo'yicha tekshirib,
 * ring/animation qo'sha oladi va kerakli yerga scroll qila oladi.
 *
 * Usage:
 *   const focusId = useFocusHighlight()
 *   <Card className={focusId === order.id ? 'ring-2 ring-brand-500 animate-pulse' : ''} />
 */
export function useFocusHighlight(durationMs: number = 3000): string | null {
  const [searchParams, setSearchParams] = useSearchParams()
  const focusParam = searchParams.get('focus')
  const [activeId, setActiveId] = useState<string | null>(focusParam)

  useEffect(() => {
    if (!focusParam) {
      setActiveId(null)
      return
    }
    setActiveId(focusParam)

    // URL'dan focus parametrini olib tashlash (sahifa qayta yuklansa takror trigger qilmasin)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('focus')
    setSearchParams(nextParams, { replace: true })

    // Scroll: DOM'da `[data-focus-id="<id>"]` topib uning oldiga ko'chish
    const tryScroll = () => {
      const el = document.querySelector(
        `[data-focus-id="${focusParam}"]`
      ) as HTMLElement | null
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return true
      }
      return false
    }

    // Avval darrov urinib ko'ramiz, agar element hali render bo'lmagan bo'lsa retry
    if (!tryScroll()) {
      const interval = setInterval(() => {
        if (tryScroll()) clearInterval(interval)
      }, 100)
      setTimeout(() => clearInterval(interval), 2000)
    }

    const timer = setTimeout(() => setActiveId(null), durationMs)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusParam, durationMs])

  return activeId
}
