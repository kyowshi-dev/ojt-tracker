const pad = (n: number) => String(n).padStart(2, '0')

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now)
}

export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && parseDateKey(value) !== null
}

export function startOfWeekMonday(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = result.getDay()
  const diff = day === 0 ? -6 : 1 - day
  result.setDate(result.getDate() + diff)
  return result
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() + days)
  return result
}

/** Returns the last `count` day keys, oldest first, ending today. */
export function lastNDays(count: number, now: Date = new Date()): string[] {
  const keys: string[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(toDateKey(addDays(now, -i)))
  }
  return keys
}

export function formatDateLong(key: string): string {
  const date = parseDateKey(key)
  if (!date) return key
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatDateShort(key: string): string {
  const date = parseDateKey(key)
  if (!date) return key
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatMonth(key: string): string {
  const date = parseDateKey(`${key}-01`)
  if (!date) return key
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function weekdayNarrow(key: string): string {
  const date = parseDateKey(key)
  if (!date) return ''
  return new Intl.DateTimeFormat(undefined, { weekday: 'narrow' }).format(date)
}

function formatDateWithYear(key: string): string {
  const date = parseDateKey(key)
  if (!date) return key
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatPeriod(start: string, end: string): string {
  if (!start && !end) return ''
  if (start && end) {
    return `${formatDateWithYear(start)} - ${formatDateWithYear(end)}`
  }
  const label = formatDateWithYear(start || end)
  return start ? `From ${label}` : `Until ${label}`
}

/** Adds calendar months, always returning the first day of the result. */
export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

/**
 * Leading blanks for the first day of a Sunday-first month grid, followed by
 * that month's date keys in order.
 */
export function monthCells(year: number, monthIndex: number): Array<string | null> {
  const offset = new Date(year, monthIndex, 1).getDay()
  const days = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<string | null> = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= days; day += 1) {
    cells.push(toDateKey(new Date(year, monthIndex, day)))
  }
  return cells
}
