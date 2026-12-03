import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

interface StatCardProps {
  label: string
  value: string
  hint?: string
  icon: ReactNode
  tone?: 'primary' | 'accent' | 'neutral'
}

const toneClasses = {
  primary: 'bg-primary/10 text-primary',
  accent: 'bg-accent/10 text-accent',
  neutral: 'bg-surface-2 text-subtle',
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'primary',
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-subtle sm:text-sm">{label}</p>
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg',
            toneClasses[tone],
          )}
        >
          {icon}
        </span>
      </div>
      <p className="mt-1 font-mono text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-xs text-subtle">{hint}</p> : null}
    </div>
  )
}
