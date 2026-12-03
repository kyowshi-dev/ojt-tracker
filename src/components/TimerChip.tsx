import { Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatElapsed } from '../lib/hourMath'
import { useNow } from '../hooks/useNow'
import { useStore } from '../store/useStore'

export function TimerChip() {
  const timer = useStore((state) => state.timer)
  const now = useNow(Boolean(timer))

  if (!timer) return null

  return (
    <Link
      to="/log"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent/10"
      aria-label={`Timer running, ${formatElapsed(now - timer.startedAt)}. Open log page.`}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-50" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      <Timer aria-hidden="true" className="size-3.5" />
      <span className="tabular-nums">{formatElapsed(now - timer.startedAt)}</span>
    </Link>
  )
}
