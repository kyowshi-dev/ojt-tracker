import type { Entry } from '../types'
import { startOfWeekMonday, toDateKey, todayKey } from './date'

export const MINUTES_PER_DAY = 24 * 60

const pad = (n: number) => String(n).padStart(2, '0')

export function timeToMinutes(time: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time)
  if (!match) return Number.NaN
  return Number(match[1]) * 60 + Number(match[2])
}

export function isValidTime(time: string): boolean {
  return !Number.isNaN(timeToMinutes(time))
}

export function minutesToTime(totalMinutes: number): string {
  const wrapped =
    ((Math.round(totalMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
    MINUTES_PER_DAY
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`
}

/** Worked minutes for an entry, allowing overnight shifts. */
export function entryMinutes(
  entry: Pick<Entry, 'startTime' | 'endTime' | 'breakMins'>,
): number {
  const start = timeToMinutes(entry.startTime)
  let end = timeToMinutes(entry.endTime)
  if (Number.isNaN(start) || Number.isNaN(end)) return 0
  if (end < start) end += MINUTES_PER_DAY
  const breakMins = Number.isFinite(entry.breakMins) ? entry.breakMins : 0
  return Math.max(0, end - start - Math.max(0, breakMins))
}

export function totalMinutes(entries: Entry[]): number {
  return entries.reduce((sum, entry) => sum + entryMinutes(entry), 0)
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes))
  const hours = Math.floor(safe / 60)
  const mins = safe % 60
  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

export function formatDecimalHours(minutes: number): string {
  return (Math.max(0, minutes) / 60).toFixed(2)
}

export function formatElapsed(milliseconds: number): string {
  const safe = Math.max(0, Math.floor(milliseconds / 1000))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export function progress(total: number, targetHours: number): number {
  if (!Number.isFinite(targetHours) || targetHours <= 0) return 0
  return Math.min(1, Math.max(0, total / (targetHours * 60)))
}

export function minutesForDate(entries: Entry[], dateKey: string): number {
  return totalMinutes(entries.filter((entry) => entry.date === dateKey))
}

/** Minutes rendered this week (Monday through today). */
export function minutesThisWeek(entries: Entry[], now: Date = new Date()): number {
  const start = toDateKey(startOfWeekMonday(now))
  const end = todayKey(now)
  return totalMinutes(
    entries.filter((entry) => entry.date >= start && entry.date <= end),
  )
}

/** Minutes rendered this calendar month through today. */
export function minutesThisMonth(entries: Entry[], now: Date = new Date()): number {
  const month = todayKey(now).slice(0, 7)
  const today = todayKey(now)
  return totalMinutes(
    entries.filter(
      (entry) => entry.date.startsWith(month) && entry.date <= today,
    ),
  )
}

export function sortEntriesDesc(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    if (a.startTime !== b.startTime) return a.startTime < b.startTime ? 1 : -1
    return b.createdAt - a.createdAt
  })
}
