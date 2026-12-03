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
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 font-mono text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
      aria-label={`Timer running, ${formatElapsed(now - timer.startedAt)}. Open log page.`}
    >
      <Timer aria-hidden="true" className="size-4" />
      <span className="tabular-nums">{formatElapsed(now - timer.startedAt)}</span>
    </Link>
  )
}
