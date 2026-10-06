import React from 'react'
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  isOnline: boolean
  queuedCount: number
  isSyncing: boolean
  onSync: () => void
  className?: string
}

export function OfflineStatusBadge({
  isOnline,
  queuedCount,
  isSyncing,
  onSync,
  className = '',
}: Props) {
  if (isOnline && queuedCount === 0) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold shadow-sm ${className}`}
        title="Internet aloqasi barqaror. Server bilan real-vaqtda sinxron."
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <Wifi className="w-3.5 h-3.5 text-emerald-600" />
        <span className="hidden sm:inline">Online</span>
      </div>
    )
  }

  if (isOnline && queuedCount > 0) {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-semibold shadow-sm ${className}`}
      >
        <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${isSyncing ? 'animate-spin' : ''}`} />
        <span>
          {isSyncing ? 'Sinxronlanmoqda...' : `${queuedCount} ta offline buyurtma`}
        </span>
        <Button
          size="sm"
          variant="outline"
          onClick={onSync}
          disabled={isSyncing}
          className="h-6 px-2 text-[11px] bg-white hover:bg-amber-100 border-amber-300 text-amber-900"
        >
          {isSyncing ? 'Yuklanmoqda' : 'Yuborish'}
        </Button>
      </div>
    )
  }

  // Offline state
  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-300 text-xs font-semibold shadow-sm ${className}`}
      title="Internet yo'q. Barcha kiritilgan buyurtmalar lokal brauzer xotirasiga zaxiralanadi."
    >
      <WifiOff className="w-3.5 h-3.5 text-rose-600" />
      <span>Offline rejim</span>
      {queuedCount > 0 && (
        <span className="px-1.5 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px] font-bold">
          {queuedCount} saqlandi
        </span>
      )}
    </div>
  )
}

export function OfflineBanner({
  isOnline,
  queuedCount,
  isSyncing,
  onSync,
}: Props) {
  if (isOnline && queuedCount === 0) return null

  if (!isOnline) {
    return (
      <div className="w-full bg-amber-500 text-stone-900 px-4 py-2 flex items-center justify-between text-xs sm:text-sm font-medium shadow-sm transition-all animate-in fade-in slide-in-from-top-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-stone-950 shrink-0" />
          <span>
            <strong>Internet aloqasi uzildi!</strong> Xavotir olmang: tizim lokal zaxira rejimida ishlayapti. Yangi buyurtmalar saqlanib, internet kelishi bilan avtomatik serverga uzatiladi.
          </span>
        </div>
        {queuedCount > 0 && (
          <span className="shrink-0 ml-3 px-2 py-0.5 bg-stone-900 text-white rounded-md text-xs font-bold">
            {queuedCount} ta buyurtma kutmoqda
          </span>
        )}
      </div>
    )
  }

  // Online with unsynced orders
  return (
    <div className="w-full bg-emerald-600 text-white px-4 py-2 flex items-center justify-between text-xs sm:text-sm font-medium shadow-sm transition-all animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
        <span>
          <strong>Internet aloqasi tiklandi!</strong> Lokal xotirada {queuedCount} ta buyurtma mavjud.
        </span>
      </div>
      <Button
        size="sm"
        onClick={onSync}
        disabled={isSyncing}
        className="bg-white text-emerald-800 hover:bg-emerald-50 font-bold h-7 px-3 text-xs shadow-sm"
      >
        <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isSyncing ? 'animate-spin' : ''}`} />
        {isSyncing ? 'Sinxronlanmoqda...' : 'Hozir serverga yuborish'}
      </Button>
    </div>
  )
}
