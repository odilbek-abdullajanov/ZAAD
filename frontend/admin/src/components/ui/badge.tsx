import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-all shadow-soft-sm font-outfit',
  {
    variants: {
      variant: {
        default: 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/40',
        pending: 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/40',
        confirmed: 'bg-[#E8EFE8] text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700',
        cooking: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40',
        ready: 'bg-[#FFE4E1] text-[#292524] dark:bg-stone-800 dark:text-[#FFB7B2] border border-[#FFB7B2]/40',
        completed: 'bg-stone-100 text-[#78716C] dark:bg-stone-800 dark:text-stone-300 border border-stone-200 dark:border-stone-700',
        cancelled: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40',
        available: 'bg-[#E8EFE8] text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700',
        occupied: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40',
        reserved: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40',
        pending_order: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40',
        dirty: 'bg-stone-100 text-[#78716C] dark:bg-stone-800 dark:text-stone-400 border border-stone-200 dark:border-stone-700',
        approved: 'bg-[#E8EFE8] text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] border border-stone-200 dark:border-stone-700',
        rejected: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40',
        no_show: 'bg-stone-100 text-[#78716C] dark:bg-stone-800 dark:text-stone-400 border border-stone-200 dark:border-stone-700',
        scheduled: 'bg-stone-100 text-[#292524] dark:bg-stone-800 dark:text-stone-300 border border-stone-200 dark:border-stone-700',
        outline: 'border border-stone-200 dark:border-stone-700 text-[#78716C] dark:text-stone-300 bg-white/80 dark:bg-stone-900/80',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />
}
