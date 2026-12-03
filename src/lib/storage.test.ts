import { beforeEach, describe, expect, it } from 'vitest'
import type { AppData } from '../types'
import {
  defaultData,
  defaultSettings,
  loadData,
  normalizeData,
  parseImport,
  saveData,
  STORAGE_KEY,
} from './storage'

function sampleData(): AppData {
  return {
    version: 1,
    settings: { ...defaultSettings(), name: 'Juan', targetHours: 486 },
    entries: [
      {
        id: 'entry-1',
        date: '2026-12-03',
        startTime: '08:00',
        endTime: '17:00',
        breakMins: 60,
        note: 'Site visit',
        createdAt: 1,
        updatedAt: 1,
      },
    ],
    timer: null,
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe('normalizeData', () => {
  it('fills missing settings and keeps valid entries', () => {
    const data = normalizeData({
      entries: [
        {
          id: 'entry-1',
          date: '2026-12-03',
          startTime: '08:00',
          endTime: '17:00',
          breakMins: -30,
          note: 42,
        },
      ],
      settings: { targetHours: -5, theme: 'neon' },
    })

    expect(data).not.toBeNull()
    expect(data?.settings.targetHours).toBe(500)
    expect(data?.settings.theme).toBe('system')
    expect(data?.settings.defaultBreakMins).toBe(0)
    expect(data?.entries).toHaveLength(1)
    expect(data?.entries[0]?.breakMins).toBe(0)
    expect(data?.entries[0]?.note).toBe('')
    expect(data?.version).toBe(1)
  })

  it('drops invalid entries and duplicate ids', () => {
    const data = normalizeData({
      settings: {},
      entries: [
        { id: 'a', date: '2026-12-03', startTime: '08:00', endTime: '17:00' },
        { id: 'a', date: '2026-12-04', startTime: '08:00', endTime: '17:00' },
        { id: 'b', date: '2026-02-30', startTime: '08:00', endTime: '17:00' },
        { id: 'c', date: '2026-12-05', startTime: '25:00', endTime: '17:00' },
      ],
    })
    expect(data?.entries.map((entry) => entry.id)).toEqual(['a'])
  })

  it('rejects data without an entries array', () => {
    expect(normalizeData({ settings: {} })).toBeNull()
    expect(normalizeData(null)).toBeNull()
    expect(normalizeData('nope')).toBeNull()
  })
})

describe('save and load', () => {
  it('round-trips through localStorage', () => {
    saveData(sampleData())
    const loaded = loadData()
    expect(loaded.settings.name).toBe('Juan')
    expect(loaded.settings.targetHours).toBe(486)
    expect(loaded.entries).toHaveLength(1)
  })

  it('returns defaults when storage is empty', () => {
    expect(loadData()).toEqual(defaultData())
  })

  it('backs up corrupt data and starts fresh', () => {
    localStorage.setItem(STORAGE_KEY, 'not json')
    expect(loadData()).toEqual(defaultData())
    expect(localStorage.getItem(`${STORAGE_KEY}.corrupt`)).toBe('not json')
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})

describe('parseImport', () => {
  it('accepts a valid backup', () => {
    expect(parseImport(JSON.stringify(sampleData())).entries).toHaveLength(1)
  })

  it('explains invalid JSON', () => {
    expect(() => parseImport('{')).toThrow('valid JSON')
  })

  it('rejects JSON that is not a backup', () => {
    expect(() => parseImport('{"hello":"world"}')).toThrow(
      'not an OJT Hours backup',
    )
  })
})
