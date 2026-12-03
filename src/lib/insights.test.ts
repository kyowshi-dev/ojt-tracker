import { describe, expect, it } from 'vitest'
import type { Entry } from '../types'
import {
  estimateCompletion,
  formatEstimateDate,
  hoursValue,
  percentValue,
} from './insights'

function entry(partial: Partial<Entry>): Entry {
  return {
    id: 'entry-1',
    date: '2026-12-01',
    startTime: '08:00',
    endTime: '16:00',
    breakMins: 0,
    note: '',
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  }
}

describe('number formatting', () => {
  it('formats decimal hours without trailing zeros', () => {
    expect(hoursValue(29_160)).toBe('486')
    expect(hoursValue(2_790)).toBe('46.5')
    expect(hoursValue(0)).toBe('0')
    expect(hoursValue(-60)).toBe('0')
  })

  it('formats ratios as percentages', () => {
    expect(percentValue(0.095)).toBe('9.5%')
    expect(percentValue(0.5)).toBe('50%')
    expect(percentValue(1)).toBe('100%')
    expect(percentValue(2)).toBe('100%')
  })
})

describe('estimateCompletion', () => {
  it('projects weekdays from the average logged day', () => {
    const entries = [
      entry({ id: 'a', date: '2026-12-01', startTime: '08:00', endTime: '16:00' }),
      entry({ id: 'b', date: '2026-12-02', startTime: '08:00', endTime: '16:00' }),
    ]
    const now = new Date(2026, 11, 3, 9, 0, 0)
    const result = estimateCompletion(entries, 16 * 60, now)
    expect(result.loggedDays).toBe(2)
    expect(result.avgMinutesPerDay).toBe(480)
    expect(result.workingDaysLeft).toBe(2)
    expect(result.estimatedDate).toBe('2026-12-07')
    expect(result.isComplete).toBe(false)
  })

  it('skips weekends when projecting', () => {
    const entries = [entry({ date: '2026-12-03' })]
    const friday = new Date(2026, 11, 4, 12, 0, 0)
    const result = estimateCompletion(entries, 8 * 60, friday)
    expect(result.workingDaysLeft).toBe(1)
    expect(result.estimatedDate).toBe('2026-12-07')
  })

  it('still reports a projection when today is a weekday', () => {
    const entries = [entry({ date: '2026-12-03' })]
    const result = estimateCompletion(entries, 8 * 60, new Date(2026, 11, 3, 12))
    expect(result.estimatedDate).toBe('2026-12-04')
  })

  it('handles complete and empty histories', () => {
    expect(estimateCompletion([], 60, new Date(2026, 11, 3)).isComplete).toBe(
      false,
    )
    expect(
      estimateCompletion([entry({})], 0, new Date(2026, 11, 3)),
    ).toMatchObject({ isComplete: true, workingDaysLeft: 0, estimatedDate: null })
    expect(
      estimateCompletion([], 60, new Date(2026, 11, 3)).estimatedDate,
    ).toBeNull()
  })

  it('formats the projected date', () => {
    expect(formatEstimateDate('2027-01-30')).toBe('January 30, 2027')
    expect(formatEstimateDate('nope')).toBe('nope')
  })
})
