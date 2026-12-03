import { cn } from '../lib/cn'
import { formatDuration } from '../lib/hourMath'
import { formatDateLong } from '../lib/date'

export interface DayBucket {
  key: string
  label: string
  minutes: number
  isToday: boolean
}

function compact(minutes: number): string {
  if (minutes <= 0) return ''
  if (minutes < 60) return `${Math.round(minutes)}m`
  const hours = Math.round((minutes / 60) * 10) / 10
  return `${hours}h`
}

export function WeekChart({ data }: { data: DayBucket[] }) {
  const max = Math.max(60, ...data.map((day) => day.minutes))
  const summary = data
    .map((day) => `${formatDateLong(day.key)}: ${formatDuration(day.minutes)}`)
    .join(', ')

  return (
    <div
      role="img"
      aria-label={`Hours logged in the last seven days. ${summary}`}
    >
      <div
        className="flex h-36 items-stretch gap-1.5 sm:h-40 sm:gap-2"
        aria-hidden="true"
      >
        {data.map((day) => {
          const ratio = day.minutes / max
          return (
            <div
              key={day.key}
              className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              title={`${formatDateLong(day.key)}: ${formatDuration(day.minutes)}`}
            >
              <span className="h-4 text-[11px] leading-4 font-medium text-subtle tabular-nums">
                {compact(day.minutes)}
              </span>
              <div className="flex w-full flex-1 items-end overflow-hidden rounded-md bg-track">
                <div
                  className={cn(
                    'w-full rounded-md transition-[height] duration-500 ease-out',
                    day.isToday ? 'bg-primary' : 'bg-primary/65',
                  )}
                  style={{
                    height:
                      day.minutes > 0
                        ? `${Math.max(4, ratio * 100)}%`
                        : '0%',
                  }}
                />
              </div>
              <span
                className={cn(
                  'text-xs font-medium',
                  day.isToday ? 'text-primary-hover' : 'text-subtle',
                )}
              >
                {day.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
