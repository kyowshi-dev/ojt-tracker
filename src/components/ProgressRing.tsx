interface ProgressRingProps {
  value: number
  label: string
  sublabel?: string
  size?: number
}

export function ProgressRing({
  value,
  label,
  sublabel,
  size = 148,
}: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, value))
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped)

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(clamped * 100)} percent of target completed`}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          className="stroke-track"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-bold tabular-nums">
          {Math.round(clamped * 100)}%
        </span>
        <span className="mt-0.5 max-w-24 text-center text-xs leading-tight text-subtle">
          {label}
        </span>
        {sublabel ? (
          <span className="mt-1 font-mono text-xs text-subtle tabular-nums">
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  )
}
