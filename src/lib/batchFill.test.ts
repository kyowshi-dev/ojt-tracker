import { describe, expect, it } from 'vitest'
import { MAX_BATCH_DAYS, planBatchFill } from './batchFill'

const weekdays = [1, 2, 3, 4, 5]

describe('planBatchFill', () => {
  it('includes both range endpoints', () => {
    const plan = planBatchFill({
      from: '2026-12-01',
      to: '2026-12-03',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      existingDates: [],
      skipLogged: false,
    })

    expect(plan.dates).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(plan.invalidRange).toBe(false)
  })

  it('skips weekdays that are not selected', () => {
    const plan = planBatchFill({
      from: '2026-11-29',
      to: '2026-12-07',
      weekdays,
      existingDates: [],
      skipLogged: false,
    })

    expect(plan.dates).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-07',
    ])
    expect(plan.skippedWeekday).toBe(3)
  })

  it('skips already-logged days when skipLogged is on', () => {
    const plan = planBatchFill({
      from: '2026-11-30',
      to: '2026-12-04',
      weekdays,
      existingDates: ['2026-12-01', '2026-12-03'],
      skipLogged: true,
    })

    expect(plan.dates).toEqual([
      '2026-11-30',
      '2026-12-02',
      '2026-12-04',
    ])
    expect(plan.skippedLogged).toBe(2)
  })

  it('keeps already-logged days when skipLogged is off', () => {
    const plan = planBatchFill({
      from: '2026-11-30',
      to: '2026-12-04',
      weekdays,
      existingDates: ['2026-12-01', '2026-12-03'],
      skipLogged: false,
    })

    expect(plan.dates).toHaveLength(5)
    expect(plan.skippedLogged).toBe(0)
  })

  it('returns an empty plan for an invalid or reversed range', () => {
    const reversed = planBatchFill({
      from: '2026-12-04',
      to: '2026-12-01',
      weekdays,
      existingDates: [],
      skipLogged: true,
    })
    expect(reversed.dates).toEqual([])
    expect(reversed.invalidRange).toBe(true)

    const malformed = planBatchFill({
      from: '2026-02-29',
      to: '2026-12-01',
      weekdays,
      existingDates: [],
      skipLogged: true,
    })
    expect(malformed.dates).toEqual([])
  })

  it('returns an empty plan when no weekdays are selected', () => {
    const plan = planBatchFill({
      from: '2026-11-30',
      to: '2026-12-04',
      weekdays: [],
      existingDates: [],
      skipLogged: false,
    })
    expect(plan.dates).toEqual([])
    expect(plan.skippedWeekday).toBe(5)
  })

  it('rejects ranges longer than the maximum span', () => {
    const plan = planBatchFill({
      from: '2025-01-01',
      to: '2026-12-31',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      existingDates: [],
      skipLogged: false,
    })
    expect(plan.dates).toEqual([])
    expect(plan.invalidRange).toBe(true)
    expect(MAX_BATCH_DAYS).toBeGreaterThan(0)
  })
})
