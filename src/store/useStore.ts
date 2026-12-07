import { create } from 'zustand'
import type { AppData, Entry, EntryInput, Settings, Timer } from '../types'
import { toDateKey } from '../lib/date'
import { minutesToTime } from '../lib/hourMath'
import {
  DATA_VERSION,
  loadData,
  saveData,
} from '../lib/storage'

interface StoreState {
  settings: Settings
  entries: Entry[]
  timer: Timer | null
  addEntry: (input: EntryInput) => Entry
  addEntries: (inputs: EntryInput[]) => Entry[]
  updateEntry: (id: string, input: EntryInput) => void
  deleteEntry: (id: string) => void
  startTimer: (note: string) => void
  discardTimer: () => void
  stopTimer: () => Entry | null
  updateSettings: (patch: Partial<Settings>) => void
  importData: (data: AppData) => void
  clearEntries: () => void
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `entry-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function snapshot(state: {
  settings: Settings
  entries: Entry[]
  timer: Timer | null
}): AppData {
  return {
    version: DATA_VERSION,
    settings: state.settings,
    entries: state.entries,
    timer: state.timer,
  }
}

const initial = loadData()

export const useStore = create<StoreState>()((set, get) => ({
  settings: initial.settings,
  entries: initial.entries,
  timer: initial.timer,

  addEntry: (input) => {
    const [entry] = get().addEntries([input])
    return entry
  },

  addEntries: (inputs) => {
    const now = Date.now()
    const created = inputs.map<Entry>((input) => ({
      ...input,
      breakMins: Math.max(0, Math.round(input.breakMins)),
      note: input.note.trim(),
      id: newId(),
      createdAt: now,
      updatedAt: now,
    }))
    if (created.length > 0) {
      set((state) => ({ entries: [...state.entries, ...created] }))
    }
    return created
  },

  updateEntry: (id, input) => {
    set((state) => ({
      entries: state.entries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              ...input,
              breakMins: Math.max(0, Math.round(input.breakMins)),
              note: input.note.trim(),
              updatedAt: Date.now(),
            }
          : entry,
      ),
    }))
  },

  deleteEntry: (id) => {
    set((state) => ({
      entries: state.entries.filter((entry) => entry.id !== id),
    }))
  },

  startTimer: (note) => {
    set({ timer: { startedAt: Date.now(), note: note.trim() } })
  },

  discardTimer: () => {
    set({ timer: null })
  },

  stopTimer: () => {
    const timer = get().timer
    if (!timer) return null
    const endedAt = Date.now()
    if (endedAt - timer.startedAt < 60_000) return null

    const start = new Date(timer.startedAt)
    const end = new Date(endedAt)
    const entry = get().addEntry({
      date: toDateKey(start),
      startTime: minutesToTime(start.getHours() * 60 + start.getMinutes()),
      endTime: minutesToTime(end.getHours() * 60 + end.getMinutes()),
      breakMins: 0,
      note: timer.note,
    })
    set({ timer: null })
    return entry
  },

  updateSettings: (patch) => {
    set((state) => {
      const next = { ...state.settings, ...patch }
      return {
        settings: {
          ...next,
          targetHours:
            Number.isFinite(next.targetHours) && next.targetHours > 0
              ? next.targetHours
              : state.settings.targetHours,
          defaultBreakMins: Math.max(
            0,
            Math.round(
              Number.isFinite(next.defaultBreakMins)
                ? next.defaultBreakMins
                : 0,
            ),
          ),
        },
      }
    })
  },

  importData: (data) => {
    set({ settings: data.settings, entries: data.entries, timer: null })
  },

  clearEntries: () => {
    set({ entries: [], timer: null })
  },
}))

useStore.subscribe((state) => {
  saveData(snapshot(state))
})
