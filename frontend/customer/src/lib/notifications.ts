import { useCallback, useEffect, useState } from 'react'

const DISMISSED_KEY = 'dasturxon_notif_dismissed'
const PREV_STATUS_KEY = 'dasturxon_order_prev_status_'

export type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported'

function detect(): PermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  return Notification.permission as PermissionState
}

// ===== Audio context unlock =====
// Brauzer audio policy'siga ko'ra AudioContext faqat user gesture bilan ishga tushadi.
// Birinchi click/touchstart'da unlock qilamiz.

let audioCtx: AudioContext | null = null
let audioUnlocked = false

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctor =
        (window as any).AudioContext || (window as any).webkitAudioContext
      if (!Ctor) return null
      audioCtx = new Ctor()
    }
    return audioCtx
  } catch {
    return null
  }
}

async function unlockAudio(): Promise<boolean> {
  const ctx = getAudioContext()
  if (!ctx) return false
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    audioUnlocked = ctx.state === 'running'
    return audioUnlocked
  } catch {
    return false
  }
}

// Global unlock listener — birinchi user gesture'da audio'ni unlock qiladi
if (typeof window !== 'undefined') {
  const onGesture = () => {
    unlockAudio().catch(() => {})
  }
  window.addEventListener('click', onGesture, { once: false, passive: true })
  window.addEventListener('touchstart', onGesture, { once: false, passive: true })
  window.addEventListener('keydown', onGesture, { once: false, passive: true })
}

// ===== Permission hook =====

export function usePushPermission() {
  const [state, setState] = useState<PermissionState>(() => detect())
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const id = setInterval(() => setState(detect()), 3000)
    return () => clearInterval(id)
  }, [])

  const request = useCallback(async (): Promise<PermissionState> => {
    if (state === 'unsupported') return 'unsupported'
    // Audio'ni ham shu paytda unlock qilamiz — bu user gesture davomida bo'ladi
    await unlockAudio()
    try {
      const result = await Notification.requestPermission()
      const next = result as PermissionState
      setState(next)
      // Test ovoz va xabar (foydalanuvchi tasdiqlashi uchun)
      if (next === 'granted') {
        playSound()
        try {
          const n = new Notification('🔔 Bildirishnomalar yoqildi', {
            body: 'Buyurtmangiz tayyor bo‘lganda sizga xabar beramiz.',
            icon: '/favicon.ico',
            tag: 'welcome',
          })
          setTimeout(() => n.close(), 4000)
        } catch {
          /* ignore */
        }
      }
      return next
    } catch {
      return state
    }
  }, [state])

  const dismiss = useCallback(() => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      /* ignore */
    }
  }, [])

  const shouldShowBanner =
    state === 'default' || (state === 'denied' && !dismissed)

  return { state, dismissed, shouldShowBanner, request, dismiss }
}

// ===== Sound + vibration =====

export function playSound() {
  const ctx = getAudioContext()
  if (!ctx) return
  // Agar unlock qilinmagan bo'lsa, urinib ko'ramiz (sahifa fokusda bo'lsa ishlashi mumkin)
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  try {
    // Ikki notali "ding-dong" — to'liqroq ovoz
    const now = ctx.currentTime
    const tones = [
      { freq: 988, start: 0, duration: 0.25 }, // B5
      { freq: 1318, start: 0.18, duration: 0.4 }, // E6
    ]
    for (const tone of tones) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = tone.freq
      gain.gain.setValueAtTime(0.0001, now + tone.start)
      gain.gain.exponentialRampToValueAtTime(0.35, now + tone.start + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.start + tone.duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + tone.start)
      osc.stop(now + tone.start + tone.duration + 0.05)
    }
  } catch {
    /* ignore */
  }
}

export function vibrate(pattern: number | number[] = [200, 100, 200, 100, 400]) {
  try {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern)
    }
  } catch {
    /* ignore */
  }
}

// ===== Order ready notification =====

export function notifyOrderReady(orderNumber: number, body: string) {
  playSound()
  vibrate()

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      const n = new Notification(`🍽 Buyurtma #${orderNumber} tayyor!`, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `order-${orderNumber}`,
        requireInteraction: true, // foydalanuvchi yopguncha qoladi
      })
      setTimeout(() => n.close(), 15000)
      n.onclick = () => {
        window.focus()
        n.close()
      }
    } catch {
      /* ignore */
    }
  }
}

// ===== Status tracking (sahifa restart'da ham ishlaydi) =====

export function getPrevStatus(orderId: string): string | null {
  try {
    return localStorage.getItem(PREV_STATUS_KEY + orderId)
  } catch {
    return null
  }
}

export function setPrevStatus(orderId: string, status: string): void {
  try {
    localStorage.setItem(PREV_STATUS_KEY + orderId, status)
  } catch {
    /* ignore */
  }
}

export function clearPrevStatus(orderId: string): void {
  try {
    localStorage.removeItem(PREV_STATUS_KEY + orderId)
  } catch {
    /* ignore */
  }
}
