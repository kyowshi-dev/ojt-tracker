import { addDays, parseDateKey, toDateKey } from './date'

/** Maximum number of calendar days a single batch fill may span. */
export const MAX_BATCH_DAYS = 400

export interface BatchFillOptions {
  /** Inclusive start date, YYYY-MM-DD. */
  from: string
  /** Inclusive end date, YYYY-MM-DD. */
  to: string
  /** Weekdays to include, using JS getDay numbering (0 = Sunday ... 6 = Saturday). */
  weekdays: number[]
  /** Dates that already have at least one entry. */
  existingDates: string[]
  /** When true, dates already in existingDates are excluded. */
  skipLogged: boolean
}

export interface BatchFillPlan {
  /** Dates to create, ascending. */
  dates: string[]
  /** Days excluded because their weekday was not selected. */
  skippedWeekday: number
  /** Days excluded because they already had an entry. */
  skippedLogged: number
  /** True when the range is invalid or longer than MAX_BATCH_DAYS. */
  invalidRange: boolean
}

/**
 * Works out which calendar dates a batch fill should create entries for.
 * Mirrors the reference "Fill Past Days" behaviour: skip unselected weekdays
 * and, optionally, days that already have a log.
 */
export function planBatchFill(options: BatchFillOptions): BatchFillPlan {
  const empty: BatchFillPlan = {
    dates: [],
    skippedWeekday: 0,
    skippedLogged: 0,
    invalidRange: false,
  }

  const start = parseDateKey(options.from)
  const end = parseDateKey(options.to)
  if (!start || !end) return empty

  const spanDays = Math.round((end.getTime() - start.getTime()) / 86_400_000)
  if (spanDays < 0 || spanDays >= MAX_BATCH_DAYS) {
    return { ...empty, invalidRange: true }
  }

  const weekdays = new Set(options.weekdays)
  const existing = new Set(options.existingDates)

  const dates: string[] = []
  let skippedWeekday = 0
  let skippedLogged = 0

  for (let offset = 0; offset <= spanDays; offset += 1) {
    const date = addDays(start, offset)
    if (!weekdays.has(date.getDay())) {
      skippedWeekday += 1
      continue
    }
    const key = toDateKey(date)
    if (options.skipLogged && existing.has(key)) {
      skippedLogged += 1
      continue
    }
    dates.push(key)
  }

  return { dates, skippedWeekday, skippedLogged, invalidRange: false }
}
