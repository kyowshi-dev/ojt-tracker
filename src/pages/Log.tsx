import {
  CalendarClock,
  Coffee,
  Pencil,
  Play,
  Plus,
  Square,
  Timer,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { buttonClasses } from '../lib/buttonStyles'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { useNow } from '../hooks/useNow'
import { formatDateShort, isDateKey, todayKey } from '../lib/date'
import {
  entryMinutes,
  formatDuration,
  formatElapsed,
  isValidTime,
  timeToMinutes,
} from '../lib/hourMath'
import { useStore } from '../store/useStore'
import { useToast } from '../store/useToast'
import { cn } from '../lib/cn'
import type { Entry } from '../types'

interface FormState {
  date: string
  startTime: string
  endTime: string
  breakMins: string
  note: string
}

type FormErrors = Partial<Record<keyof FormState, string>>

const presets = [
  {
    label: 'Full day',
    description: '8:00 AM - 5:00 PM, 1 hour break',
    startTime: '08:00',
    endTime: '17:00',
    breakMins: '60',
  },
  {
    label: 'Morning',
    description: '8:00 AM - 12:00 PM',
    startTime: '08:00',
    endTime: '12:00',
    breakMins: '0',
  },
  {
    label: 'Afternoon',
    description: '1:00 PM - 5:00 PM',
    startTime: '13:00',
    endTime: '17:00',
    breakMins: '0',
  },
]

function TimerPanel() {
  const timer = useStore((state) => state.timer)
  const startTimer = useStore((state) => state.startTimer)
  const stopTimer = useStore((state) => state.stopTimer)
  const discardTimer = useStore((state) => state.discardTimer)
  const toast = useToast((state) => state.show)
  const now = useNow(Boolean(timer))
  const [note, setNote] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  if (timer) {
    const elapsedMs = now - timer.startedAt
    const canSave = elapsedMs >= 60_000
    const startedLabel = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timer.startedAt))

    return (
      <Card className="mb-4 border-accent/40 bg-accent/5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative grid size-11 place-items-center rounded-lg bg-accent text-on-accent">
              <Timer aria-hidden="true" className="size-5" />
              <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-success ring-2 ring-surface" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wide text-subtle uppercase">
                Live timer
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums">
                {formatElapsed(elapsedMs)}
              </p>
            </div>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Button
              variant="primary"
              className="flex-1 sm:flex-none"
              disabled={!canSave}
              onClick={() => {
                const entry = stopTimer()
                if (!entry) {
                  toast('Let the timer run for at least a minute.', 'error')
                  return
                }
                toast(
                  `Saved ${formatDuration(entryMinutes(entry))} for ${formatDateShort(entry.date)}`,
                )
              }}
            >
              <Square aria-hidden="true" className="size-4 fill-current" />
              Stop &amp; save
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmDiscard(true)}
              className="border-line"
            >
              Discard
            </Button>
          </div>
        </div>
        {timer.note ? (
          <p className="mt-3 text-sm text-subtle">{timer.note}</p>
        ) : null}
        <p className="mt-3 text-xs text-subtle">
          {canSave
            ? `Started at ${startedLabel}. Saved without a break - adjust it in History if needed.`
            : `Started at ${startedLabel}. You can save after one minute.`}
        </p>
        <ConfirmDialog
          open={confirmDiscard}
          title="Discard this timer?"
          description={`The ${formatElapsed(elapsedMs)} on the clock will not be saved.`}
          confirmLabel="Discard timer"
          onConfirm={() => {
            discardTimer()
            setConfirmDiscard(false)
            toast('Timer discarded')
          }}
          onClose={() => setConfirmDiscard(false)}
        />
      </Card>
    )
  }

  return (
    <Card className="mb-4 p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Timer aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Live timer</h2>
          <p className="text-sm text-subtle">
            Clock in when duty starts, stop to save the shift.
          </p>
        </div>
      </div>
      <form
        className="mt-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          startTimer(note)
          setNote('')
          toast('Timer started')
        }}
      >
        <label htmlFor="timer-note" className="sr-only">
          Timer note (optional)
        </label>
        <input
          id="timer-note"
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="What are you working on? (optional)"
          maxLength={200}
          className="field-input flex-1"
        />
        <Button type="submit" variant="accent" className="shrink-0">
          <Play aria-hidden="true" className="size-4 fill-current" />
          Start timer
        </Button>
      </form>
    </Card>
  )
}

function LogForm({ editing }: { editing: Entry | null }) {
  const settings = useStore((state) => state.settings)
  const addEntry = useStore((state) => state.addEntry)
  const updateEntry = useStore((state) => state.updateEntry)
  const toast = useToast((state) => state.show)
  const navigate = useNavigate()

  const [form, setForm] = useState<FormState>(() =>
    editing
      ? {
          date: editing.date,
          startTime: editing.startTime,
          endTime: editing.endTime,
          breakMins: String(editing.breakMins),
          note: editing.note,
        }
      : {
          date: todayKey(),
          startTime: '',
          endTime: '',
          breakMins: settings.defaultBreakMins
            ? String(settings.defaultBreakMins)
            : '',
          note: '',
        },
  )
  const [errors, setErrors] = useState<FormErrors>({})

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const breakNumber = Number(form.breakMins || 0)
  const previewMinutes =
    isValidTime(form.startTime) && isValidTime(form.endTime)
      ? entryMinutes({
          startTime: form.startTime,
          endTime: form.endTime,
          breakMins:
            Number.isFinite(breakNumber) && breakNumber > 0 ? breakNumber : 0,
        })
      : null

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!isDateKey(form.date)) next.date = 'Choose a valid date.'
    if (!isValidTime(form.startTime))
      next.startTime = 'Enter a start time.'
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
    return next
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = (
        ['date', 'startTime', 'endTime', 'breakMins'] as const
      ).find((field) => nextErrors[field])
      if (firstInvalid) document.getElementById(firstInvalid)?.focus()
      return
    }

    const input = {
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      breakMins: Math.max(0, Math.round(Number(form.breakMins || 0))),
      note: form.note,
    }

    if (editing) {
      updateEntry(editing.id, input)
      toast('Entry updated')
      navigate('/history')
      return
    }

    const entry = addEntry(input)
    toast(`Logged ${formatDuration(entryMinutes(entry))}`)
    setErrors({})
    setForm({
      date: form.date,
      startTime: '',
      endTime: '',
      breakMins: input.breakMins ? String(input.breakMins) : '',
      note: '',
    })
  }

  const fieldError = (field: keyof FormState) =>
    errors[field] ? (
      <p id={`error-${field}`} className="field-error">
        {errors[field]}
      </p>
    ) : null

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            {editing ? 'Edit entry' : 'New entry'}
          </h2>
          <p className="mt-0.5 text-sm text-subtle">
            {editing
              ? 'Update the details, then save changes.'
              : 'Log a shift in seconds. Times use your local clock.'}
          </p>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          {editing ? (
            <Pencil aria-hidden="true" className="size-5" />
          ) : (
            <CalendarClock aria-hidden="true" className="size-5" />
          )}
        </span>
      </div>

      {!editing ? (
        <div className="mb-5">
          <p className="field-label">Quick presets</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                variant="secondary"
                size="md"
                aria-label={`${preset.label}: ${preset.description}`}
                title={preset.description}
                onClick={() => {
                  setForm((current) => ({
                    ...current,
                    startTime: preset.startTime,
                    endTime: preset.endTime,
                    breakMins: preset.breakMins,
                  }))
                  setErrors({})
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="date" className="field-label">
            Date
          </label>
          <input
            id="date"
            type="date"
            value={form.date}
            onChange={(event) => setField('date', event.target.value)}
            className={cn('field-input', errors.date && 'border-danger')}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'error-date' : undefined}
            required
          />
          {fieldError('date')}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="startTime" className="field-label">
              Start time
            </label>
            <input
              id="startTime"
              type="time"
              value={form.startTime}
              onChange={(event) => setField('startTime', event.target.value)}
              className={cn(
                'field-input font-mono tabular-nums',
                errors.startTime && 'border-danger',
              )}
              aria-invalid={Boolean(errors.startTime)}
              aria-describedby={
                errors.startTime ? 'error-startTime' : undefined
              }
              required
            />
            {fieldError('startTime')}
          </div>
          <div>
            <label htmlFor="endTime" className="field-label">
              End time
            </label>
            <input
              id="endTime"
              type="time"
              value={form.endTime}
              onChange={(event) => setField('endTime', event.target.value)}
              className={cn(
                'field-input font-mono tabular-nums',
                errors.endTime && 'border-danger',
              )}
              aria-invalid={Boolean(errors.endTime)}
              aria-describedby={errors.endTime ? 'error-endTime' : undefined}
              required
            />
            {fieldError('endTime')}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="breakMins" className="field-label">
              Break (minutes)
            </label>
            <input
              id="breakMins"
              type="number"
              inputMode="numeric"
              min={0}
              step={5}
              value={form.breakMins}
              onChange={(event) => setField('breakMins', event.target.value)}
              placeholder="0"
              className={cn(
                'field-input font-mono tabular-nums',
                errors.breakMins && 'border-danger',
              )}
              aria-invalid={Boolean(errors.breakMins)}
              aria-describedby={
                errors.breakMins ? 'error-breakMins' : undefined
              }
            />
            {fieldError('breakMins')}
          </div>
          <div className="flex items-end">
            <div className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg bg-surface-2 px-3">
              <span className="text-sm text-subtle">Shift length</span>
              <span className="font-mono text-sm font-semibold tabular-nums">
                {previewMinutes === null || previewMinutes <= 0
                  ? '-'
                  : formatDuration(previewMinutes)}
              </span>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="note" className="field-label">
            Note <span className="font-normal text-subtle">(optional)</span>
          </label>
          <textarea
            id="note"
            value={form.note}
            onChange={(event) => setField('note', event.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Tasks, site, supervisor..."
            className="field-input resize-y"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          {editing ? (
            <Link
              to="/history"
              className={buttonClasses('secondary', 'md')}
            >
              Cancel
            </Link>
          ) : null}
          <Button type="submit" size="lg">
            {editing ? (
              'Save changes'
            ) : (
              <>
                <Plus aria-hidden="true" className="size-4" />
                Save entry
              </>
            )}
          </Button>
        </div>

        {previewMinutes !== null && previewMinutes > 0 ? (
          <p className="flex items-center justify-end gap-1.5 text-xs text-subtle">
            <Coffee aria-hidden="true" className="size-3.5" />
            {Number(form.breakMins || 0) > 0
              ? 'Break already subtracted'
              : 'No break subtracted'}
          </p>
        ) : null}
      </form>
    </Card>
  )
}

export function LogPage() {
  const [params] = useSearchParams()
  const entries = useStore((state) => state.entries)
  const editId = params.get('edit')
  const editing = editId
    ? (entries.find((entry) => entry.id === editId) ?? null)
    : null

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        title={editing ? 'Edit entry' : 'Log hours'}
        subtitle={
          editing
            ? 'Fix a time, break, or note.'
            : 'Record a duty shift and keep your total accurate.'
        }
      />

      <TimerPanel />

      {editId && !editing ? (
        <Card className="p-6 text-center">
          <h2 className="text-base font-semibold">Entry not found</h2>
          <p className="mt-1 text-sm text-subtle">
            It may have been deleted already.
          </p>
          <Link
            to="/history"
            className={buttonClasses('primary', 'md', 'mt-4')}
          >
            Back to history
          </Link>
        </Card>
      ) : (
        <LogForm key={editing?.id ?? 'new'} editing={editing} />
      )}
    </div>
  )
}
