import { useRef, useState } from 'react'
import { Loader2, Upload, X } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'

interface Props {
  value: string | null
  onChange: (url: string | null) => void
  label?: string
  aspect?: 'square' | 'video' | 'wide'
}

export function ImageUpload({ value, onChange, label, aspect = 'video' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const aspectClass =
    aspect === 'square'
      ? 'aspect-square'
      : aspect === 'wide'
        ? 'aspect-[16/9]'
        : 'aspect-video'

  async function handleFile(file: File) {
    setError(null)
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await api.post<{ url: string }>('/admin/upload/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onChange(data.url)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Yuklash xatosi')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-2">
      {label && <p className="text-sm font-medium">{label}</p>}
      <div
        className={`${aspectClass} relative w-full rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-800 overflow-hidden bg-stone-50 dark:bg-stone-900`}
      >
        {value ? (
          <>
            <img src={value} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 dark:bg-stone-800/90 shadow flex items-center justify-center hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 transition"
              title="O'chirish"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/50 transition p-3"
          >
            {uploading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
                <span className="text-xs font-semibold">Yuklanmoqda...</span>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6 text-stone-400" />
                <span className="text-xs font-bold text-stone-700 dark:text-stone-200">Rasm tanlang</span>
                <span className="text-[10px] text-stone-400">JPG, PNG, WebP</span>
              </>
            )}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
          e.target.value = ''
        }}
      />
      {value && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl border-stone-200 dark:border-stone-800 text-xs font-semibold"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <Upload className="w-3 h-3 mr-1.5" />
          Boshqa rasm
        </Button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
