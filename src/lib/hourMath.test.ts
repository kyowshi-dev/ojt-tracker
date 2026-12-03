import { describe, expect, it } from 'vitest'
import type { Entry } from '../types'
import {
  entryMinutes,
  formatDecimalHours,
  formatDuration,
  formatElapsed,
  isValidTime,
  minutesForDate,
  minutesThisMonth,
  minutesThisWeek,
  minutesToTime,
  progress,
  sortEntriesDesc,
  timeToMinutes,
  totalMinutes,
} from './hourMath'

function entry(partial: Partial<Entry>): Entry {
  return {
    id: 'entry-1',
    date: '2026-12-03',
    startTime: '08:00',
    endTime: '17:00',
    breakMins: 60,
    note: '',
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

describe('time conversion', () => {
  it('parses valid 24-hour times', () => {
    expect(timeToMinutes('00:00')).toBe(0)
    expect(timeToMinutes('08:30')).toBe(510)
    expect(timeToMinutes('23:59')).toBe(1439)
    expect(isValidTime('08:00')).toBe(true)
  })

  it('rejects malformed times', () => {
    expect(timeToMinutes('24:00')).toBeNaN()
    expect(timeToMinutes('8:00')).toBeNaN()
    expect(timeToMinutes('12:60')).toBeNaN()
    expect(isValidTime('nope')).toBe(false)
  })

  it('formats minutes back into times with day wrapping', () => {
    expect(minutesToTime(510)).toBe('08:30')
    expect(minutesToTime(1440)).toBe('00:00')
    expect(minutesToTime(-60)).toBe('23:00')
  })
})

describe('entryMinutes', () => {
  it('subtracts breaks', () => {
    expect(entryMinutes(entry({ startTime: '08:00', endTime: '17:00', breakMins: 60 }))).toBe(480)
  })

  it('supports overnight shifts', () => {
    expect(
      entryMinutes(entry({ startTime: '22:00', endTime: '06:00', breakMins: 30 })),
    ).toBe(450)
  })

  it('never goes negative', () => {
    expect(
      entryMinutes(entry({ startTime: '08:00', endTime: '09:00', breakMins: 120 })),
    ).toBe(0)
    expect(entryMinutes(entry({ startTime: 'bad', endTime: '17:00' }))).toBe(0)
  })
})

describe('formatting', () => {
  it('formats durations compactly', () => {
    expect(formatDuration(0)).toBe('0m')
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(60)).toBe('1h')
    expect(formatDuration(90)).toBe('1h 30m')
    expect(formatDuration(-10)).toBe('0m')
  })

  it('formats decimal hours', () => {
    expect(formatDecimalHours(450)).toBe('7.50')
    expect(formatDecimalHours(0)).toBe('0.00')
  })

  it('formats a running timer clock', () => {
    expect(formatElapsed(0)).toBe('00:00:00')
    expect(formatElapsed(3_661_000)).toBe('01:01:01')
    expect(formatElapsed(59_999)).toBe('00:00:59')
  })
})

describe('progress and totals', () => {
  it('computes a clamped progress ratio', () => {
    expect(progress(240, 500)).toBeCloseTo(0.008)
    expect(progress(30_000, 500)).toBe(1)
    expect(progress(100, 0)).toBe(0)
  })

  it('totals entries and filters by date', () => {
    const entries = [
      entry({ id: 'a', date: '2026-12-01', startTime: '08:00', endTime: '12:00', breakMins: 0 }),
      entry({ id: 'b', date: '2026-12-01', startTime: '13:00', endTime: '17:00', breakMins: 0 }),
      entry({ id: 'c', date: '2026-12-02', startTime: '08:00', endTime: '17:00', breakMins: 60 }),
    ]
    expect(totalMinutes(entries)).toBe(960)
    expect(minutesForDate(entries, '2026-12-01')).toBe(480)
  })

  it('sums the current week and month through today', () => {
    const now = new Date(2026, 11, 3, 12, 0, 0)
    const entries = [
      entry({ id: 'sun', date: '2026-11-29', startTime: '08:00', endTime: '17:00', breakMins: 60 }),
      entry({ id: 'mon', date: '2026-11-30', startTime: '08:00', endTime: '17:00', breakMins: 60 }),
      entry({ id: 'today', date: '2026-12-03', startTime: '08:00', endTime: '12:00', breakMins: 0 }),
      entry({ id: 'future', date: '2026-12-04', startTime: '08:00', endTime: '17:00', breakMins: 60 }),
      entry({ id: 'future-month', date: '2026-12-30', startTime: '08:00', endTime: '17:00', breakMins: 60 }),
    ]
    expect(minutesThisWeek(entries, now)).toBe(720)
    expect(minutesThisMonth(entries, now)).toBe(240)
  })

  it('sorts newest first, then latest start time', () => {
    const entries = [
      entry({ id: 'older', date: '2026-12-01', startTime: '08:00' }),
      entry({ id: 'newer-morning', date: '2026-12-03', startTime: '08:00' }),
      entry({ id: 'newer-evening', date: '2026-12-03', startTime: '13:00' }),
    ]
    expect(sortEntriesDesc(entries).map((item) => item.id)).toEqual([
      'newer-evening',
      'newer-morning',
      'older',
    ])
  })
})
