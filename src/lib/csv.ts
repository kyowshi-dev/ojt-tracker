import type { Entry } from '../types'
import { entryMinutes, formatDecimalHours, sortEntriesDesc } from './hourMath'

function escapeCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

export function entriesToCsv(entries: Entry[]): string {
  const rows = [['Date', 'Start', 'End', 'Break (mins)', 'Hours', 'Note']]
  const sorted = sortEntriesDesc(entries).reverse()
  for (const entry of sorted) {
    rows.push([
      entry.date,
      entry.startTime,
      entry.endTime,
      String(entry.breakMins),
      formatDecimalHours(entryMinutes(entry)),
      entry.note.replaceAll('\r\n', ' ').replaceAll('\n', ' '),
    ])
  }
  return rows
    .map((row) => row.map(escapeCell).join(','))
    .join('\r\n')
    .concat('\r\n')
}
