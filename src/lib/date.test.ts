import { describe, expect, it } from 'vitest'
import {
  lastNDays,
  monthCells,
  parseDateKey,
  startOfWeekMonday,
  toDateKey,
  todayKey,
} from './date'

describe('parseDateKey', () => {
  it('parses real calendar dates', () => {
    expect(parseDateKey('2026-12-03')?.getDate()).toBe(3)
    expect(parseDateKey('2024-02-29')?.getMonth()).toBe(1)
  })

  it('rejects impossible or malformed dates', () => {
    expect(parseDateKey('2026-02-29')).toBeNull()
    expect(parseDateKey('2026-13-01')).toBeNull()
    expect(parseDateKey('2026-1-1')).toBeNull()
    expect(parseDateKey('')).toBeNull()
  })
})

describe('date keys', () => {
  it('formats dates in local time', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(todayKey(new Date(2026, 11, 31))).toBe('2026-12-31')
  })

  it('finds the Monday of the current week', () => {
    expect(toDateKey(startOfWeekMonday(new Date(2026, 11, 3)))).toBe(
      '2026-11-30',
    )
    expect(toDateKey(startOfWeekMonday(new Date(2026, 11, 6)))).toBe(
      '2026-11-30',
    )
    expect(toDateKey(startOfWeekMonday(new Date(2026, 11, 7)))).toBe(
      '2026-12-07',
    )
  })

  it('lists the last N days oldest first', () => {
    expect(lastNDays(3, new Date(2026, 11, 3))).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ])
  })

  it('crosses month boundaries correctly', () => {
    expect(lastNDays(2, new Date(2026, 11, 1))).toEqual([
      '2026-11-30',
      '2026-12-01',
    ])
  })
})

describe('monthCells', () => {
  it('starts a Sunday-first grid with leading blanks', () => {
    const cells = monthCells(2026, 11)
    expect(cells.slice(0, 4)).toEqual([null, null, '2026-12-01', '2026-12-02'])
    expect(cells).toHaveLength(2 + 31)
    expect(cells.at(-1)).toBe('2026-12-31')
  })

  it('handles months that start on Sunday', () => {
    const cells = monthCells(2026, 1)
    expect(cells[0]).toBe('2026-02-01')
    expect(cells).toHaveLength(28)
  })
})
