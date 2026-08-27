import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold transition-all shadow-sm',
  {
    variants: {
      variant: {
        default: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]',
        pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]',
        confirmed: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]',
        cooking: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30 shadow-[0_0_12px_rgba(249,115,22,0.15)]',
        ready: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.25)]',
        completed: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/30',
        cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30',
        available: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
        occupied: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]',
        reserved: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]',
        pending_order: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border border-yellow-500/30',
        dirty: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 border border-zinc-500/30',
        approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
        rejected: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30',
        no_show: 'bg-slate-500/15 text-slate-700 dark:text-slate-400 border border-slate-500/30',
        scheduled: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/30',
        outline: 'border border-slate-200 dark:border-white/15 text-slate-800 dark:text-zinc-200 bg-white/50 dark:bg-zinc-900/50',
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
