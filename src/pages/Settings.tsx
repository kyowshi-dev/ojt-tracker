import {
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  Monitor,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { cn } from '../lib/cn'
import { entriesToCsv } from '../lib/csv'
import { downloadCsv, downloadJson } from '../lib/download'
import { formatDuration, totalMinutes } from '../lib/hourMath'
import { parseImport } from '../lib/storage'
import { snapshot, useStore } from '../store/useStore'
import { useToast } from '../store/useToast'
import type { AppData, Theme } from '../types'

interface ProfileErrors {
  targetHours?: string
  defaultBreakMins?: string
  periodEnd?: string
}

const themeOptions: Array<{
  value: Theme
  label: string
  icon: typeof Sun
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

export function SettingsPage() {
  const settings = useStore((state) => state.settings)
  const entries = useStore((state) => state.entries)
  const timer = useStore((state) => state.timer)
  const updateSettings = useStore((state) => state.updateSettings)
  const importData = useStore((state) => state.importData)
  const clearEntries = useStore((state) => state.clearEntries)
  const toast = useToast((state) => state.show)

  const [name, setName] = useState(settings.name)
  const [targetHours, setTargetHours] = useState(String(settings.targetHours))
  const [periodStart, setPeriodStart] = useState(settings.periodStart)
  const [periodEnd, setPeriodEnd] = useState(settings.periodEnd)
  const [defaultBreakMins, setDefaultBreakMins] = useState(
    String(settings.defaultBreakMins),
  )
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const applyProfileFrom = (source: typeof settings) => {
    setName(source.name)
    setTargetHours(String(source.targetHours))
    setPeriodStart(source.periodStart)
    setPeriodEnd(source.periodEnd)
    setDefaultBreakMins(String(source.defaultBreakMins))
  }

  const profileDirty =
    name !== settings.name ||
    targetHours !== String(settings.targetHours) ||
    periodStart !== settings.periodStart ||
    periodEnd !== settings.periodEnd ||
    defaultBreakMins !== String(settings.defaultBreakMins)

  const onSaveProfile = () => {
    const nextErrors: ProfileErrors = {}
    const target = Number(targetHours)
    if (!Number.isFinite(target) || target <= 0) {
      nextErrors.targetHours = 'Enter a target above 0 hours.'
    }
    const breakMins = Number(defaultBreakMins || 0)
    if (!Number.isFinite(breakMins) || breakMins < 0) {
      nextErrors.defaultBreakMins = 'Break must be 0 or more minutes.'
    }
    if (periodStart && periodEnd && periodStart > periodEnd) {
      nextErrors.periodEnd = 'End date must be on or after the start date.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    updateSettings({
      name: name.trim(),
      targetHours: target,
      periodStart,
      periodEnd,
      defaultBreakMins: Math.max(0, Math.round(breakMins)),
    })
    applyProfileFrom(useStore.getState().settings)
    toast('Settings saved')
  }

  const onImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      setPendingImport(parseImport(text))
    } catch (error) {
      toast(
        error instanceof Error ? error.message : 'Could not import that file.',
        'error',
      )
    }
  }

  const total = totalMinutes(entries)

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Settings"
        subtitle="Your OJT details, appearance, and data."
      />

      <div className="space-y-4">
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold">OJT details</h2>
          <p className="mt-0.5 text-sm text-subtle">
            Used on the dashboard to measure your progress.
          </p>

          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              onSaveProfile()
            }}
            noValidate
          >
            <div>
              <label htmlFor="settings-name" className="field-label">
                Your name{' '}
                <span className="font-normal text-subtle">(optional)</span>
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                placeholder="e.g. Juan Dela Cruz"
                className="field-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="settings-target" className="field-label">
                  Required hours
                </label>
                <input
                  id="settings-target"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step={0.5}
                  value={targetHours}
                  onChange={(event) => {
                    setTargetHours(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      targetHours: undefined,
                    }))
                  }}
                  className={cn(
                    'field-input font-mono tabular-nums',
                    errors.targetHours && 'border-danger',
                  )}
                  aria-invalid={Boolean(errors.targetHours)}
                  aria-describedby={
                    errors.targetHours ? 'error-target' : undefined
                  }
                />
                {errors.targetHours ? (
                  <p id="error-target" className="field-error">
                    {errors.targetHours}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="settings-break" className="field-label">
                  Default break (minutes)
                </label>
                <input
                  id="settings-break"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={5}
                  value={defaultBreakMins}
                  onChange={(event) => {
                    setDefaultBreakMins(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      defaultBreakMins: undefined,
                    }))
                  }}
                  className={cn(
                    'field-input font-mono tabular-nums',
                    errors.defaultBreakMins && 'border-danger',
                  )}
                  aria-invalid={Boolean(errors.defaultBreakMins)}
                  aria-describedby={
                    errors.defaultBreakMins ? 'error-break' : undefined
                  }
                />
                {errors.defaultBreakMins ? (
                  <p id="error-break" className="field-error">
                    {errors.defaultBreakMins}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="settings-start" className="field-label">
                  OJT start date
                </label>
                <input
                  id="settings-start"
                  type="date"
                  value={periodStart}
                  onChange={(event) => setPeriodStart(event.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="settings-end" className="field-label">
                  OJT end date
                </label>
                <input
                  id="settings-end"
                  type="date"
                  value={periodEnd}
                  onChange={(event) => {
                    setPeriodEnd(event.target.value)
                    setErrors((current) => ({
                      ...current,
                      periodEnd: undefined,
                    }))
                  }}
                  className={cn(
                    'field-input',
                    errors.periodEnd && 'border-danger',
                  )}
                  aria-invalid={Boolean(errors.periodEnd)}
                  aria-describedby={
                    errors.periodEnd ? 'error-period-end' : undefined
                  }
                />
                {errors.periodEnd ? (
                  <p id="error-period-end" className="field-error">
                    {errors.periodEnd}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={!profileDirty}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold">Appearance</h2>
          <p className="mt-0.5 text-sm text-subtle">
            Pick what is easiest on your eyes.
          </p>
          <div
            className="mt-4 grid grid-cols-3 gap-2"
            role="group"
            aria-label="Theme"
          >
            {themeOptions.map((option) => {
              const Icon = option.icon
              const active = settings.theme === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateSettings({ theme: option.value })}
                  className={cn(
                    'flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors sm:flex-row sm:text-sm',
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-line-strong bg-surface text-subtle hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {option.label}
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold">Your data</h2>
          <p className="mt-0.5 text-sm text-subtle">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} ·{' '}
            {formatDuration(total)} logged
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              variant="secondary"
              disabled={entries.length === 0}
              onClick={() => {
                downloadCsv(entriesToCsv(entries))
                toast('CSV exported')
              }}
            >
              <FileSpreadsheet aria-hidden="true" className="size-4" />
              Export CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                downloadJson(snapshot({ settings, entries, timer }))
                toast('Backup downloaded')
              }}
            >
              <Download aria-hidden="true" className="size-4" />
              Download backup
            </Button>
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" className="size-4" />
              Import backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={onImportFile}
              className="sr-only"
              aria-label="Import JSON backup"
            />
          </div>

          <div className="mt-5 rounded-lg bg-surface-2 p-3.5">
            <p className="flex gap-2 text-xs leading-relaxed text-subtle">
              <DatabaseBackup
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Everything is saved automatically in this browser only. Clearing
              browser data removes your logs, so download a backup now and then.
            </p>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger/10 hover:text-danger"
              disabled={entries.length === 0 && !timer}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Delete all logs
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Import this backup?"
        description={
          pendingImport
            ? `This replaces your current ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} with ${pendingImport.entries.length} from the backup, along with its settings.`
            : ''
        }
        confirmLabel="Import and replace"
        destructive={false}
        onConfirm={() => {
          if (pendingImport) {
            importData(pendingImport)
            applyProfileFrom(pendingImport.settings)
            setPendingImport(null)
            toast(
              `Imported ${pendingImport.entries.length} ${
                pendingImport.entries.length === 1 ? 'entry' : 'entries'
              }`,
            )
          }
        }}
        onClose={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Delete all hour logs?"
        description={`This permanently removes all ${entries.length} logged entries${timer ? ' and stops the running timer' : ''}. Your settings stay. Download a backup first if you might need them.`}
        confirmLabel="Delete everything"
        onConfirm={() => {
          clearEntries()
          setConfirmClear(false)
          toast('All hour logs deleted')
        }}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  )
}
