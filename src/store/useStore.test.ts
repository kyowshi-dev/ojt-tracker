import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { entryMinutes } from '../lib/hourMath'
import { defaultSettings, STORAGE_KEY } from '../lib/storage'
import { useStore } from './useStore'

beforeEach(() => {
  localStorage.clear()
  useStore.setState({
    settings: defaultSettings(),
    entries: [],
    timer: null,
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('entry actions', () => {
  it('adds, updates, and deletes entries', () => {
    const added = useStore.getState().addEntry({
      date: '2026-12-03',
      startTime: '08:00',
      endTime: '17:00',
      breakMins: 60.4,
      note: '  Site visit  ',
    })

    expect(added.note).toBe('Site visit')
    expect(added.breakMins).toBe(60)
    expect(useStore.getState().entries).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
      entries: [{ id: added.id }],
    })

    useStore.getState().updateEntry(added.id, {
      date: '2026-12-03',
      startTime: '09:00',
      endTime: '16:00',
      breakMins: 0,
      note: 'Updated',
    })
    const updated = useStore.getState().entries[0]
    expect(updated?.note).toBe('Updated')
    expect(updated && entryMinutes(updated)).toBe(420)

    useStore.getState().deleteEntry(added.id)
    expect(useStore.getState().entries).toHaveLength(0)
  })
})

describe('batch entry actions', () => {
  it('adds many entries in one update with distinct ids', () => {
    const created = useStore.getState().addEntries([
      {
        date: '2026-12-01',
        startTime: '08:00',
        endTime: '17:00',
        breakMins: 60,
        note: '  Day one  ',
      },
      {
        date: '2026-12-02',
        startTime: '08:00',
        endTime: '17:00',
        breakMins: 60.6,
        note: 'Day two',
      },
    ])

    expect(created).toHaveLength(2)
    expect(created[0]?.note).toBe('Day one')
    expect(created[1]?.breakMins).toBe(61)
    expect(created[0]?.id).not.toBe(created[1]?.id)
    expect(created[0]?.createdAt).toBe(created[1]?.createdAt)
    expect(useStore.getState().entries).toHaveLength(2)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
      entries: [{ id: created[0]?.id }, { id: created[1]?.id }],
    })
  })

  it('is a no-op for an empty list', () => {
    expect(useStore.getState().addEntries([])).toEqual([])
    expect(useStore.getState().entries).toHaveLength(0)
  })
})

describe('timer actions', () => {
  it('starts and saves a timer as an entry', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 3, 8, 0, 0))

    useStore.getState().startTimer('Duty')
    expect(useStore.getState().timer?.note).toBe('Duty')

    vi.advanceTimersByTime(3 * 60 * 60 * 1000 + 30 * 60 * 1000)
    const saved = useStore.getState().stopTimer()

    expect(saved).not.toBeNull()
    expect(saved?.date).toBe('2026-12-03')
    expect(saved?.startTime).toBe('08:00')
    expect(saved?.endTime).toBe('11:30')
    expect(saved?.note).toBe('Duty')
    expect(saved && entryMinutes(saved)).toBe(210)
    expect(useStore.getState().timer).toBeNull()
  })

  it('refuses to save under a minute and keeps the timer', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 3, 8, 0, 0))

    useStore.getState().startTimer('')
    vi.advanceTimersByTime(30_000)

    expect(useStore.getState().stopTimer()).toBeNull()
    expect(useStore.getState().timer).not.toBeNull()
    expect(useStore.getState().entries).toHaveLength(0)
  })

  it('discards a timer without creating an entry', () => {
    useStore.getState().startTimer('Oops')
    useStore.getState().discardTimer()
    expect(useStore.getState().timer).toBeNull()
    expect(useStore.getState().entries).toHaveLength(0)
  })
})

describe('settings and import', () => {
  it('rejects a non-positive target and clamps negative breaks', () => {
    useStore.getState().updateSettings({ targetHours: -10, defaultBreakMins: -5 })
    const settings = useStore.getState().settings
    expect(settings.targetHours).toBe(500)
    expect(settings.defaultBreakMins).toBe(0)
  })

  it('replaces data on import and clears logs while keeping settings', () => {
    const imported = {
      version: 1,
      settings: { ...defaultSettings(), name: 'Ana', targetHours: 300 },
      entries: [
        {
          id: 'entry-9',
          date: '2026-11-01',
          startTime: '08:00',
          endTime: '12:00',
          breakMins: 0,
          note: '',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      timer: null,
    }

    useStore.getState().importData(imported)
    expect(useStore.getState().entries).toHaveLength(1)
    expect(useStore.getState().settings.name).toBe('Ana')

    useStore.getState().clearEntries()
    expect(useStore.getState().entries).toHaveLength(0)
    expect(useStore.getState().settings.name).toBe('Ana')
  })
})
