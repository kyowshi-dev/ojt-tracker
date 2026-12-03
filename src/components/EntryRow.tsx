import { Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Entry } from '../types'
import { formatDateLong, parseDateKey } from '../lib/date'
import { entryMinutes, formatDuration } from '../lib/hourMath'

interface EntryRowProps {
  entry: Entry
  actions?: boolean
  onDelete?: (entry: Entry) => void
}

export function EntryRow({ entry, actions = false, onDelete }: EntryRowProps) {
  const date = parseDateKey(entry.date)
  const month = date
    ? new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date)
    : ''
  const minutes = entryMinutes(entry)

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-surface-2">
        <span className="text-[11px] font-semibold tracking-wide text-subtle uppercase">
          {month}
        </span>
        <span className="font-mono text-sm leading-tight font-bold">
          {date?.getDate() ?? ''}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-mono text-sm font-semibold tabular-nums">
            {entry.startTime} - {entry.endTime}
          </p>
          <span className="shrink-0 font-mono text-sm font-bold tabular-nums">
            {formatDuration(minutes)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-subtle">
            {entry.note ? entry.note : formatDateLong(entry.date)}
            {entry.breakMins > 0 ? (
              <span className="text-subtle">
                {' '}
                · {formatDuration(entry.breakMins)} break
              </span>
            ) : null}
          </p>
          {actions ? (
            <div className="flex shrink-0 items-center">
              <Link
                to={`/log?edit=${entry.id}`}
                aria-label={`Edit entry for ${formatDateLong(entry.date)} at ${entry.startTime}`}
                className="grid size-11 place-items-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Link>
              <button
                type="button"
                onClick={() => onDelete?.(entry)}
                aria-label={`Delete entry for ${formatDateLong(entry.date)} at ${entry.startTime}`}
                className="grid size-11 cursor-pointer place-items-center rounded-lg text-subtle transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  )
}
