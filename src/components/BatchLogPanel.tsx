import { CalendarPlus, ChevronDown, Coffee } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { cn } from '../lib/cn'
import { planBatchFill } from '../lib/batchFill'
import {
  addDays,
  formatDateLong,
  isDateKey,
  toDateKey,
} from '../lib/date'
import {
  entryMinutes,
  formatDuration,
  isValidTime,
  timeToMinutes,
} from '../lib/hourMath'
import { entryPresets } from '../lib/presets'
import { useStore } from '../store/useStore'
import { useToast } from '../store/useToast'
import { Button } from './ui/Button'
import { Card } from './ui/Card'

const WEEKDAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
]

interface BatchFormState {
  from: string
  to: string
  startTime: string
  endTime: string
  breakMins: string
  note: string
  skipLogged: boolean
}

type BatchField = Exclude<keyof BatchFormState, 'skipLogged'>

function initialForm(defaultBreakMins: number): BatchFormState {
  const today = new Date()
  return {
    from: toDateKey(addDays(today, -6)),
    to: toDateKey(today),
    startTime: '08:00',
    endTime: '17:00',
    breakMins: defaultBreakMins ? String(defaultBreakMins) : '',
    note: '',
    skipLogged: true,
  }
}

export function BatchLogPanel() {
  const settings = useStore((state) => state.settings)
  const entries = useStore((state) => state.entries)
  const addEntries = useStore((state) => state.addEntries)
  const toast = useToast((state) => state.show)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<BatchFormState>(() =>
    initialForm(settings.defaultBreakMins),
  )
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5])
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const existingDates = useMemo(
    () => entries.map((entry) => entry.date),
    [entries],
  )

  const plan = useMemo(
    () =>
      planBatchFill({
        from: form.from,
        to: form.to,
        weekdays,
        existingDates,
        skipLogged: form.skipLogged,
      }),
    [form.from, form.to, form.skipLogged, weekdays, existingDates],
  )

  const breakNumber = Number(form.breakMins || 0)
  const minutesPerDay =
    isValidTime(form.startTime) && isValidTime(form.endTime)
      ? entryMinutes({
          startTime: form.startTime,
          endTime: form.endTime,
          breakMins:
            Number.isFinite(breakNumber) && breakNumber > 0 ? breakNumber : 0,
        })
      : 0
  const totalMinutes =
    minutesPerDay > 0 ? minutesPerDay * plan.dates.length : 0

  const setField = (field: BatchField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const toggleWeekday = (value: number) => {
    setWeekdays((current) =>
      current.includes(value)
        ? current.filter((day) => day !== value)
        : [...current, value],
    )
    setErrors((current) => ({ ...current, weekdays: undefined }))
  }

  const applyPreset = (preset: (typeof entryPresets)[number]) => {
    setForm((current) => ({
      ...current,
      startTime: preset.startTime,
      endTime: preset.endTime,
      breakMins: preset.breakMins,
    }))
    setErrors((current) => ({
      ...current,
      startTime: undefined,
      endTime: undefined,
      breakMins: undefined,
    }))
  }

  const validate = (): Record<string, string | undefined> => {
    const next: Record<string, string | undefined> = {}
    if (!isDateKey(form.from)) next.from = 'Choose a valid start date.'
    if (!isDateKey(form.to)) next.to = 'Choose a valid end date.'
    if (
      isDateKey(form.from) &&
      isDateKey(form.to) &&
      form.from > form.to
    ) {
      next.to = 'End date must be on or after the start date.'
    }
    if (weekdays.length === 0) next.weekdays = 'Pick at least one day.'
    if (!isValidTime(form.startTime)) next.startTime = 'Enter a start time.'
    if (!isValidTime(form.endTime)) next.endTime = 'Enter an end time.'

    const breakMins = Number(form.breakMins || 0)
    if (!Number.isFinite(breakMins) || breakMins < 0) {
      next.breakMins = 'Break must be 0 or more minutes.'
    }

    if (isValidTime(form.startTime) && isValidTime(form.endTime)) {
      if (form.startTime === form.endTime) {
        next.endTime = 'End time must differ from the start time.'
      } else {
        const start = timeToMinutes(form.startTime)
        let end = timeToMinutes(form.endTime)
        if (end < start) end += 24 * 60
        const span = end - start
        if (Number.isFinite(breakMins) && breakMins >= span) {
          next.breakMins = 'Break must be shorter than the shift.'
        } else if (span - Math.max(0, breakMins) <= 0) {
          next.endTime = 'This shift adds up to 0 minutes.'
        }
      }
    }

    if (plan.invalidRange && !next.from && !next.to) {
      next.to = 'That range is too long. Choose a shorter span.'
    }
    return next
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = (
        ['from', 'to', 'weekdays', 'startTime', 'endTime', 'breakMins'] as const
      ).find((field) => nextErrors[field])
      if (firstInvalid) {
        document.getElementById(`batch-${firstInvalid}`)?.focus()
      }
      return
    }
    if (plan.dates.length === 0) return

    const breakMins = Math.max(0, Math.round(Number(form.breakMins || 0)))
    const created = addEntries(
      plan.dates.map((date) => ({
        date,
        startTime: form.startTime,
        endTime: form.endTime,
        breakMins,
        note: form.note,
      })),
    )
    const total = created.reduce(
      (sum, entry) => sum + entryMinutes(entry),
      0,
    )
    toast(
      `Filled ${created.length} ${created.length === 1 ? 'day' : 'days'} · ${formatDuration(total)}`,
    )
    setErrors({})
    setForm((current) => ({ ...current, note: '' }))
  }

  const fieldError = (field: string) =>
    errors[field] ? (
      <p id={`batch-error-${field}`} className="field-error">
        {errors[field]}
      </p>
    ) : null

  const emptyMessage = (() => {
    if (plan.invalidRange) {
      return 'That range is too long. Choose a shorter span.'
    }
    if (weekdays.length === 0) return 'Pick at least one day of the week.'
    if (plan.skippedLogged > 0) {
      return 'Nothing to fill - every matching day already has an entry.'
    }
    return 'No days to fill with these settings.'
  })()

  const previewDates = (() => {
    const shown = plan.dates.slice(0, 6).map(formatDateLong).join(' · ')
    const extra = plan.dates.length - 6
    return extra > 0 ? `${shown} · +${extra} more` : shown
  })()

  const fillLabel =
    plan.dates.length > 0
      ? `Fill ${plan.dates.length} ${plan.dates.length === 1 ? 'day' : 'days'}`
      : 'Fill days'

  return (
    <Card className="mt-4 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="batch-body"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition-colors hover:bg-surface-2 sm:p-6"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <CalendarPlus aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="micro-label block">Bulk entry</span>
            <span className="text-base font-semibold">Fill past days</span>
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-5 shrink-0 text-subtle transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <form
          id="batch-body"
          onSubmit={onSubmit}
          noValidate
          className="space-y-4 border-t border-line p-5 pt-4 sm:p-6 sm:pt-5"
        >
          <p className="rounded-lg bg-surface-2 px-3.5 py-2.5 text-sm leading-relaxed text-subtle">
            Log a date range at once. Weekends and days you already logged can be
            skipped automatically.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="batch-from" className="field-label">
                From
              </label>
              <input
                id="batch-from"
                type="date"
                value={form.from}
                onChange={(event) => setField('from', event.target.value)}
                className="field-input"
                aria-invalid={Boolean(errors.from)}
                aria-describedby={
                  errors.from ? 'batch-error-from' : undefined
                }
                required
              />
              {fieldError('from')}
            </div>
            <div>
              <label htmlFor="batch-to" className="field-label">
                To
              </label>
              <input
                id="batch-to"
                type="date"
                value={form.to}
                onChange={(event) => setField('to', event.target.value)}
                className="field-input"
                aria-invalid={Boolean(errors.to)}
                aria-describedby={errors.to ? 'batch-error-to' : undefined}
                required
              />
              {fieldError('to')}
            </div>
          </div>

          <div>
            <p id="batch-weekdays-label" className="field-label">
              Days
            </p>
            <div
              id="batch-weekdays"
              role="group"
              aria-labelledby="batch-weekdays-label"
              tabIndex={-1}
              className="flex flex-wrap gap-1.5"
            >
              {WEEKDAYS.map(({ value, label }) => {
                const active = weekdays.includes(value)
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleWeekday(value)}
                    className={cn(
                      'inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary-soft text-primary-hover'
                        : 'border-line-strong bg-surface text-subtle hover:border-primary hover:bg-primary-soft hover:text-primary-hover',
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            {fieldError('weekdays')}
          </div>

          <div>
            <p className="field-label">Quick presets</p>
            <div className="flex flex-wrap gap-2">
              {entryPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  aria-label={`${preset.label}: ${preset.description}`}
                  title={preset.description}
                  onClick={() => applyPreset(preset)}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-4 text-xs font-medium text-subtle transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-hover"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="batch-startTime" className="field-label">
                Start time
              </label>
              <input
                id="batch-startTime"
                type="time"
                value={form.startTime}
                onChange={(event) =>
                  setField('startTime', event.target.value)
                }
                className="field-input tabular-nums"
                aria-invalid={Boolean(errors.startTime)}
                aria-describedby={
                  errors.startTime ? 'batch-error-startTime' : undefined
                }
                required
              />
              {fieldError('startTime')}
            </div>
            <div>
              <label htmlFor="batch-endTime" className="field-label">
                End time
              </label>
              <input
                id="batch-endTime"
                type="time"
                value={form.endTime}
                onChange={(event) => setField('endTime', event.target.value)}
                className="field-input tabular-nums"
                aria-invalid={Boolean(errors.endTime)}
                aria-describedby={
                  errors.endTime ? 'batch-error-endTime' : undefined
                }
                required
              />
              {fieldError('endTime')}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="batch-breakMins" className="field-label">
                Break (minutes)
              </label>
              <input
                id="batch-breakMins"
                type="number"
                inputMode="numeric"
                min={0}
                step={5}
                value={form.breakMins}
                onChange={(event) =>
                  setField('breakMins', event.target.value)
                }
                placeholder="0"
                className="field-input tabular-nums"
                aria-invalid={Boolean(errors.breakMins)}
                aria-describedby={
                  errors.breakMins ? 'batch-error-breakMins' : undefined
                }
              />
              {fieldError('breakMins')}
            </div>
            <div className="flex items-end">
              <div className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface-2 px-3.5">
                <span className="text-xs text-subtle">Shift length</span>
                <span className="text-sm font-semibold tabular-nums">
                  {minutesPerDay <= 0 ? '-' : formatDuration(minutesPerDay)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="batch-note" className="field-label">
              Note <span className="font-normal">(optional)</span>
            </label>
            <textarea
              id="batch-note"
              value={form.note}
              onChange={(event) => setField('note', event.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Applied to every day in the batch..."
              className="field-input resize-y"
            />
          </div>

          <label
            htmlFor="batch-skip"
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-surface-2 px-3.5 py-3"
          >
            <input
              id="batch-skip"
              type="checkbox"
              checked={form.skipLogged}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  skipLogged: event.target.checked,
                }))
              }
              className="mt-0.5 size-4 accent-primary"
            />
            <span className="text-sm">
              <span className="font-medium">
                Skip days that already have entries
              </span>
              <span className="mt-0.5 block text-xs text-subtle">
                Turn off to add a second shift to days you already logged.
              </span>
            </span>
          </label>

          <div className="rounded-lg border border-line bg-surface-2 px-3.5 py-3 text-sm">
            {plan.dates.length > 0 ? (
              <>
                <p className="font-medium">
                  Will create {plan.dates.length}{' '}
                  {plan.dates.length === 1 ? 'entry' : 'entries'}
                  {totalMinutes > 0
                    ? ` · ${formatDuration(totalMinutes)} total`
                    : ''}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-subtle">
                  {previewDates}
                </p>
                {plan.skippedLogged > 0 ? (
                  <p className="mt-1 text-xs text-subtle">
                    Skipping {plan.skippedLogged} already logged{' '}
                    {plan.skippedLogged === 1 ? 'day' : 'days'}.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-subtle">{emptyMessage}</p>
            )}
          </div>

          {minutesPerDay > 0 && Number(form.breakMins || 0) > 0 ? (
            <p className="flex items-center justify-end gap-1.5 text-xs text-subtle">
              <Coffee aria-hidden="true" className="size-3.5" />
              Break already subtracted
            </p>
          ) : null}

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="lg"
              className="max-sm:w-full"
              disabled={plan.dates.length === 0}
            >
              <CalendarPlus aria-hidden="true" className="size-4" />
              {fillLabel}
            </Button>
          </div>
        </form>
      ) : null}
    </Card>
  )
}
