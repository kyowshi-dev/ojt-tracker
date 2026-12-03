import { describe, expect, it } from 'vitest'
import type { Entry } from '../types'
import { entriesToCsv } from './csv'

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

describe('entriesToCsv', () => {
  it('writes a header and oldest-first rows with decimal hours', () => {
    const csv = entriesToCsv([
      entry({ id: 'b', date: '2026-12-02', note: 'Site, wiring "panel"' }),
      entry({
        id: 'a',
        date: '2026-12-01',
        startTime: '08:00',
        endTime: '12:00',
        breakMins: 0,
      }),
    ])

    expect(csv).toBe(
      [
        'Date,Start,End,Break (mins),Hours,Note',
        '2026-12-01,08:00,12:00,0,4.00,',
        '2026-12-02,08:00,17:00,60,8.00,"Site, wiring ""panel"""',
        '',
      ].join('\r\n'),
    )
  })

  it('flattens newlines in notes to keep rows intact', () => {
    const csv = entriesToCsv([
      entry({ note: 'Line one\nLine two\r\nLine three' }),
    ])
    expect(csv).toContain('Line one Line two Line three')
    expect(csv.split('\r\n')).toHaveLength(3)
  })
})
