import { Loader2 } from 'lucide-react'

export default function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 animate-in fade-in" style={{ color: 'var(--text-secondary)' }}>
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--brand-color, #e94840)' }} />
      {label && <p className="text-sm">{label}</p>}
    </div>
  )
}
