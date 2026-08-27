import { useEffect, useRef, useState } from 'react'
import { getToken } from './api'

export interface WSEvent {
  type: string
  payload: Record<string, unknown>
}

interface UseWebSocketOptions {
  onEvent?: (event: WSEvent) => void
  enabled?: boolean
}

export function useWebSocket({ onEvent, enabled = true }: UseWebSocketOptions = {}) {
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimerRef = useRef<number | null>(null)
  const pingTimerRef = useRef<number | null>(null)
  const onEventRef = useRef(onEvent)

  useEffect(() => {
    onEventRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    const connect = () => {
      if (cancelled) return
      const token = getToken()
      if (!token) {
        reconnectTimerRef.current = window.setTimeout(connect, 2000)
        return
      }

      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
      const url = `${proto}://${window.location.host}/ws/admin?token=${encodeURIComponent(token)}`
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setConnected(true)
        reconnectAttemptsRef.current = 0
        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send('ping')
        }, 30000)
      }

      ws.onmessage = (e) => {
        if (e.data === 'pong') return
        try {
          const event = JSON.parse(e.data) as WSEvent
          onEventRef.current?.(event)
        } catch {
          // ignore
        }
      }

      ws.onclose = () => {
        setConnected(false)
        if (pingTimerRef.current) {
          window.clearInterval(pingTimerRef.current)
          pingTimerRef.current = null
        }
        if (cancelled) return
        const attempt = reconnectAttemptsRef.current++
        const delay = Math.min(1000 * 2 ** attempt, 30000)
        reconnectTimerRef.current = window.setTimeout(connect, delay)
      }

      ws.onerror = () => {
        ws.close()
      }
    }

    connect()

    return () => {
      cancelled = true
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current)
      if (pingTimerRef.current) window.clearInterval(pingTimerRef.current)
      wsRef.current?.close()
      wsRef.current = null
      setConnected(false)
    }
  }, [enabled])

  return { connected }
}
