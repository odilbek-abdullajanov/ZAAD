import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { createReview } from '../lib/api'
import { useLang } from '../lib/i18n'

interface Props {
  rid: string
  orderId: string
  customerName?: string | null
  onSubmitted?: () => void
}

export default function ReviewWidget({
  rid,
  orderId,
  customerName,
  onSubmitted,
}: Props) {
  const { t } = useLang()
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [already, setAlready] = useState(false)

  const mutation = useMutation({
    mutationFn: () =>
      createReview(rid, {
        order_id: orderId,
        menu_item_id: null,
        rating,
        comment: comment.trim() || undefined,
        customer_name: customerName ?? undefined,
      }),
    onSuccess: () => {
      setSubmitted(true)
      onSubmitted?.()
    },
    onError: (e: any) => {
      if (e?.response?.status === 409) {
        setAlready(true)
      }
    },
  })

  if (submitted) {
    return (
      <div className="rounded-2xl p-4 text-center" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
        <div className="flex items-center justify-center gap-1 mb-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`w-5 h-5 ${
                n <= rating
                  ? 'fill-amber-400 text-amber-400'
                  : ''
              }`}
              style={n > rating ? { color: 'var(--text-tertiary)' } : undefined}
            />
          ))}
        </div>
        <p className="text-sm font-medium text-emerald-500">
          {t('rate_thanks')}
        </p>
      </div>
    )
  }

  if (already) {
    return (
      <div className="surface-card rounded-2xl p-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        {t('rate_already')}
      </div>
    )
  }

  return (
    <div className="rounded-2xl p-4 space-y-3" style={{ background: 'rgba(var(--brand-rgb, 233,72,64), 0.05)', border: '1px solid rgba(var(--brand-rgb, 233,72,64), 0.12)' }}>
      <div>
        <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{t('rate_us_title')}</h3>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{t('rate_us_text')}</p>
      </div>

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(n)}
            className="p-1 transition-transform hover:scale-110"
          >
            <Star
              className={`w-9 h-9 ${
                n <= (hover || rating)
                  ? 'fill-amber-400 text-amber-400'
                  : ''
              }`}
              style={n > (hover || rating) ? { color: 'var(--text-tertiary)' } : undefined}
            />
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={2}
        placeholder={t('rate_comment_placeholder')}
        className="w-full px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none text-sm transition"
        style={{ background: 'var(--surface-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
      />

      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="w-full py-3 rounded-xl disabled:opacity-40 font-bold transition text-sm shadow-md active:scale-98"
        style={{ background: 'var(--brand-color, #0ea5e9)', color: 'var(--brand-contrast-text, #ffffff)' }}
      >
        {mutation.isPending ? t('rate_submitting') : t('rate_submit')}
      </button>
    </div>
  )
}
