import type { Entry } from '../types'
import { addDays, parseDateKey, toDateKey } from './date'
import { entryMinutes } from './hourMath'

const numberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
})

/** Decimal hours, trimmed to at most one decimal place. */
export function hoursValue(minutes: number): string {
  const safe = Math.max(0, minutes)
  return numberFormat.format(Math.round((safe / 60) * 10) / 10)
}

/** A ratio from 0 to 1 rendered as a percentage. */
export function percentValue(ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio))
  return `${numberFormat.format(Math.round(clamped * 1000) / 10)}%`
}

export interface CompletionEstimate {
  loggedDays: number
  avgMinutesPerDay: number
  workingDaysLeft: number
  /** YYYY-MM-DD, or null when there is not enough history to estimate. */
  estimatedDate: string | null
  isComplete: boolean
}

/**
 * Projects a completion date from the average minutes logged per active day,
 * counting only weekdays from tomorrow onward.
 */
export function estimateCompletion(
  entries: Entry[],
  remainingMinutes: number,
  now: Date = new Date(),
): CompletionEstimate {
  const perDay = new Map<string, number>()
  for (const entry of entries) {
    if (!parseDateKey(entry.date)) continue
    const minutes = entryMinutes(entry)
    if (minutes <= 0) continue
    perDay.set(entry.date, (perDay.get(entry.date) ?? 0) + minutes)
  }

  const loggedDays = perDay.size
  const loggedMinutes = [...perDay.values()].reduce((sum, min) => sum + min, 0)
  const avgMinutesPerDay = loggedDays > 0 ? loggedMinutes / loggedDays : 0

  if (remainingMinutes <= 0) {
    return {
      loggedDays,
      avgMinutesPerDay,
      workingDaysLeft: 0,
      estimatedDate: null,
      isComplete: true,
    }
  }

  if (loggedDays === 0 || avgMinutesPerDay <= 0) {
    return {
      loggedDays,
      avgMinutesPerDay: 0,
      workingDaysLeft: 0,
      estimatedDate: null,
      isComplete: false,
    }
  }

  const workingDaysLeft = Math.max(
    1,
    Math.ceil(remainingMinutes / avgMinutesPerDay),
  )

  let cursor = addDays(now, 1)
  let left = workingDaysLeft
  let guard = 0
  while (left > 0 && guard < 36_600) {
    const day = cursor.getDay()
    if (day !== 0 && day !== 6) left -= 1
    if (left === 0) break
    cursor = addDays(cursor, 1)
    guard += 1
  }

  return {
    loggedDays,
    avgMinutesPerDay,
    workingDaysLeft,
    estimatedDate: left === 0 ? toDateKey(cursor) : null,
    isComplete: false,
  }
}

/** "January 30, 2027" for a date key, falling back to the raw key. */
export function formatEstimateDate(key: string): string {
  const date = parseDateKey(key)
  if (!date) return key
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}
