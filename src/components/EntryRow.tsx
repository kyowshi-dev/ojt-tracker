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
    <li className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60 sm:px-5">
      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-[10px] border border-line bg-surface-2">
        <span className="text-[9px] font-semibold tracking-[0.08em] text-subtle uppercase">
          {month}
        </span>
        <span className="text-sm leading-tight font-semibold tabular-nums">
          {date?.getDate() ?? ''}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3 max-[379px]:gap-1.5">
          <p className="truncate text-[0.8rem] font-semibold tabular-nums min-[380px]:text-sm">
            {entry.startTime} - {entry.endTime}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {entry.breakMins > 0 ? (
              <span className="rounded-full border border-line bg-surface px-1 py-0.5 text-[10px] font-medium text-subtle min-[380px]:px-1.5">
                {formatDuration(entry.breakMins)} break
              </span>
            ) : null}
            <span className="text-sm font-semibold tabular-nums">
              {formatDuration(minutes)}
            </span>
          </div>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <p
              className="min-w-0 truncate text-xs text-subtle"
              title={entry.note || formatDateLong(entry.date)}
            >
              {entry.note ? entry.note : formatDateLong(entry.date)}
            </p>
          </div>
          {actions ? (
            <div className="flex shrink-0 items-center gap-0.5">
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
                className="grid size-11 cursor-pointer place-items-center rounded-lg text-subtle transition-colors hover:bg-danger-soft hover:text-danger"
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
