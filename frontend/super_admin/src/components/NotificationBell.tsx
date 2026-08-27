import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
interface Props {
  ringSignal?: number
}

const audioBeep =
  'data:audio/wav;base64,UklGRiQEAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAEAAAAAP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A'

export default function NotificationBell({ ringSignal = 0 }: Props) {
  const navigate = useNavigate()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const qc = useQueryClient()

  const { data } = useQuery({
    queryKey: ['leads-count-new'],
    queryFn: async () =>
      (await api.get<{ count: number }>('/super/leads/count-new')).data,
    refetchInterval: 30_000,
  })

  const count = data?.count ?? 0
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    if (ringSignal > 0) {
      try {
        audioRef.current?.play().catch(() => {})
      } catch {
        /* ignore */
      }
      setPulse(true)
      const id = setTimeout(() => setPulse(false), 1500)
      qc.invalidateQueries({ queryKey: ['leads-count-new'] })
      qc.invalidateQueries({ queryKey: ['leads'] })
      return () => clearTimeout(id)
    }
  }, [ringSignal, qc])

  return (
    <>
      <audio ref={audioRef} src={audioBeep} preload="auto" />
      <button
        type="button"
        onClick={() => navigate('/leads')}
        className={`relative p-2.5 rounded-2xl transition-all duration-300 border border-transparent text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 ${
          pulse ? 'animate-pulse bg-red-500/10 text-red-500 border-red-500/20' : ''
        }`}
        aria-label="Murojaatlar"
      >
        <Bell className={`w-5 h-5 transition-transform duration-300 ${pulse ? 'scale-110' : ''}`} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-[0_0_8px_rgba(239,68,68,0.5)] ring-2 ring-white dark:ring-zinc-900 animate-pulse">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
    </>
  )
}
