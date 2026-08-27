import { useEffect, useRef, useState } from 'react'

const TOKEN_KEY = 'dasturxon_super_token'

export interface WSEvent {
  type: string
  payload?: Record<string, unknown>
}

interface Options {
  onEvent?: (event: WSEvent) => void
  enabled?: boolean
}

export function useWebSocket({ onEvent, enabled = true }: Options) {
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectRef = useRef<number | null>(null)
  const eventRef = useRef(onEvent)

  useEffect(() => {
    eventRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    if (!enabled) return

    const connect = () => {
      const token = localStorage.getItem(TOKEN_KEY)
      if (!token) return

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const host = window.location.host
      const url = `${protocol}//${host}/ws/super?token=${encodeURIComponent(token)}`

      try {
        const ws = new WebSocket(url)
        wsRef.current = ws

        ws.addEventListener('open', () => setConnected(true))
        ws.addEventListener('close', () => {
          setConnected(false)
          if (reconnectRef.current) window.clearTimeout(reconnectRef.current)
          reconnectRef.current = window.setTimeout(connect, 4000)
        })
        ws.addEventListener('error', () => {
          /* triggers close */
        })
        ws.addEventListener('message', (e) => {
          try {
            const data = JSON.parse(e.data) as WSEvent
            eventRef.current?.(data)
          } catch {
            /* ignore */
          }
        })
      } catch {
        if (reconnectRef.current) window.clearTimeout(reconnectRef.current)
        reconnectRef.current = window.setTimeout(connect, 4000)
      }
    }

    connect()

    return () => {
      if (reconnectRef.current) window.clearTimeout(reconnectRef.current)
      reconnectRef.current = null
      wsRef.current?.close()
      wsRef.current = null
    }
  }, [enabled])

  return { connected }
}
