import type { AppData } from '../types'
import { todayKey } from './date'

export function downloadFile(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadCsv(entriesCsv: string): void {
  downloadFile(`ojt-hours-${todayKey()}.csv`, `\uFEFF${entriesCsv}`, 'text/csv;charset=utf-8')
}

export function downloadJson(data: AppData): void {
  downloadFile(
    `ojt-hours-backup-${todayKey()}.json`,
    JSON.stringify(data, null, 2),
    'application/json',
  )
}
