export type Theme = 'light' | 'dark' | 'system'

export interface Entry {
  id: string
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  /** Local time, HH:mm. */
  startTime: string
  /** Local time, HH:mm. An end before the start means the shift crossed midnight. */
  endTime: string
  breakMins: number
  note: string
  createdAt: number
  updatedAt: number
}

export interface Settings {
  name: string
  targetHours: number
  /** YYYY-MM-DD or empty when not set. */
  periodStart: string
  /** YYYY-MM-DD or empty when not set. */
  periodEnd: string
  defaultBreakMins: number
  theme: Theme
}

export interface Timer {
  startedAt: number
  note: string
}

export interface AppData {
  version: number
  settings: Settings
  entries: Entry[]
  timer: Timer | null
}

export interface EntryInput {
  date: string
  startTime: string
  endTime: string
  breakMins: number
  note: string
}
