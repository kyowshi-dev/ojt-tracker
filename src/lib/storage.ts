import type { AppData, Entry, Settings, Theme, Timer } from '../types'
import { isDateKey } from './date'
import { isValidTime } from './hourMath'

export const STORAGE_KEY = 'ojt-hours.data.v1'
export const DATA_VERSION = 1

export function defaultSettings(): Settings {
  return {
    name: '',
    targetHours: 500,
    periodStart: '',
    periodEnd: '',
    defaultBreakMins: 0,
    theme: 'system',
  }
}

export function defaultData(): AppData {
  return {
    version: DATA_VERSION,
    settings: defaultSettings(),
    entries: [],
    timer: null,
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

function normalizeEntry(raw: unknown): Entry | null {
  if (!isObject(raw)) return null
  const { id, date, startTime, endTime, breakMins, note, createdAt, updatedAt } =
    raw
  if (typeof id !== 'string' || id.length === 0) return null
  if (!isDateKey(date)) return null
  if (typeof startTime !== 'string' || !isValidTime(startTime)) return null
  if (typeof endTime !== 'string' || !isValidTime(endTime)) return null
  return {
    id,
    date,
    startTime,
    endTime,
    breakMins: Math.max(0, Math.round(toNumber(breakMins, 0))),
    note: typeof note === 'string' ? note.slice(0, 500) : '',
    createdAt: toNumber(createdAt, Date.now()),
    updatedAt: toNumber(updatedAt, toNumber(createdAt, Date.now())),
  }
}

function normalizeTimer(raw: unknown): Timer | null {
  if (!isObject(raw)) return null
  const startedAt = toNumber(raw.startedAt, Number.NaN)
  if (!Number.isFinite(startedAt) || startedAt <= 0) return null
  return {
    startedAt,
    note: typeof raw.note === 'string' ? raw.note.slice(0, 500) : '',
  }
}

export function normalizeData(raw: unknown): AppData | null {
  if (!isObject(raw)) return null
  const settingsRaw = isObject(raw.settings) ? raw.settings : {}
  const entriesRaw = Array.isArray(raw.entries) ? raw.entries : null
  if (!entriesRaw) return null

  const targetHours = toNumber(settingsRaw.targetHours, 500)
  const defaultBreakMins = Math.max(
    0,
    Math.round(toNumber(settingsRaw.defaultBreakMins, 0)),
  )
  const settings: Settings = {
    name:
      typeof settingsRaw.name === 'string' ? settingsRaw.name.slice(0, 120) : '',
    targetHours: targetHours > 0 ? targetHours : 500,
    periodStart: isDateKey(settingsRaw.periodStart)
      ? settingsRaw.periodStart
      : '',
    periodEnd: isDateKey(settingsRaw.periodEnd) ? settingsRaw.periodEnd : '',
    defaultBreakMins,
    theme: isTheme(settingsRaw.theme) ? settingsRaw.theme : 'system',
  }

  const seen = new Set<string>()
  const entries: Entry[] = []
  for (const item of entriesRaw) {
    const entry = normalizeEntry(item)
    if (entry && !seen.has(entry.id)) {
      seen.add(entry.id)
      entries.push(entry)
    }
  }

  return {
    version: DATA_VERSION,
    settings,
    entries,
    timer: normalizeTimer(raw.timer),
  }
}

export function loadData(storage: Storage | undefined = globalThis.localStorage): AppData {
  if (!storage) return defaultData()
  let stored: string | null
  try {
    stored = storage.getItem(STORAGE_KEY)
  } catch {
    return defaultData()
  }
  if (!stored) return defaultData()

  try {
    const parsed: unknown = JSON.parse(stored)
    const data = normalizeData(parsed)
    if (data) return data
  } catch {
    // fall through to backup
  }

  try {
    storage.setItem(`${STORAGE_KEY}.corrupt`, stored)
    storage.removeItem(STORAGE_KEY)
  } catch {
    // ignore quota / access errors on backup
  }
  return defaultData()
}

export function saveData(
  data: AppData,
  storage: Storage | undefined = globalThis.localStorage,
): void {
  if (!storage) return
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: DATA_VERSION,
        settings: data.settings,
        entries: data.entries,
        timer: data.timer,
      }),
    )
  } catch {
    // storage may be full or blocked; the app still works in memory
  }
}

export function parseImport(text: string): AppData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const data = normalizeData(parsed)
  if (!data) {
    throw new Error('That file is not an OJT Hours backup.')
  }
  return data
}
