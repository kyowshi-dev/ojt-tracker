import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Download,
  List,
  Plus,
  Timer,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Entry } from '../types'
import { EntryRow } from '../components/EntryRow'
import { WeekChart } from '../components/WeekChart'
import type { DayBucket } from '../components/WeekChart'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { buttonClasses } from '../lib/buttonStyles'
import { cn } from '../lib/cn'
import { entriesToCsv } from '../lib/csv'
import {
  addMonths,
  formatDateLong,
  formatPeriod,
  lastNDays,
  monthCells,
  parseDateKey,
  toDateKey,
  todayKey,
  weekdayNarrow,
} from '../lib/date'
import { downloadCsv } from '../lib/download'
import {
  entryMinutes,
  formatDuration,
  formatElapsed,
  minutesForDate,
  progress,
  sortEntriesDesc,
  totalMinutes,
} from '../lib/hourMath'
import {
  estimateCompletion,
  formatEstimateDate,
  hoursValue,
  percentValue,
} from '../lib/insights'
import { useNow } from '../hooks/useNow'
import { useStore } from '../store/useStore'
import { useToast } from '../store/useToast'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const FULL_DAY_MINUTES = 6 * 60

const legend = [
  { label: 'No log', dot: 'border border-line bg-surface-2' },
  { label: 'Clocked in', dot: 'bg-accent' },
  { label: 'Partial (<6h)', dot: 'bg-cal-partial' },
  { label: 'Full day (≥6h)', dot: 'bg-cal-full' },
]

function MonthCalendar({
  month,
  entries,
  timer,
  today,
  onPick,
}: {
  month: Date
  entries: Entry[]
  timer: { startedAt: number } | null
  today: string
  onPick: (key: string) => void
}) {
  const minutesByDate = new Map<string, number>()
  for (const entry of entries) {
    minutesByDate.set(
      entry.date,
      (minutesByDate.get(entry.date) ?? 0) + entryMinutes(entry),
    )
  }

  const cells = monthCells(month.getFullYear(), month.getMonth())
  const title = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(month)
  const timerDay = timer ? toDateKey(new Date(timer.startedAt)) : null

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <h3 className="mb-3 text-[0.95rem] font-semibold">{title}</h3>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={title}>
        {WEEKDAYS.map((day, index) => (
          <span
            key={`${day}-${index}`}
            aria-hidden="true"
            className="pb-1 text-center text-[0.6rem] font-semibold tracking-[0.06em] text-subtle uppercase"
          >
            {day}
          </span>
        ))}
        {cells.map((key, index) => {
          if (!key) {
            return <span key={`blank-${index}`} aria-hidden="true" />
          }
          const minutes = minutesByDate.get(key) ?? 0
          const isToday = key === today
          const clocked = timerDay === key
          const day = parseDateKey(key)?.getDate() ?? index

          return (
            <button
              key={key}
              type="button"
              onClick={() => onPick(key)}
              aria-label={`${formatDateLong(key)}: ${
                clocked
                  ? 'timer running'
                  : minutes > 0
                    ? formatDuration(minutes)
                    : 'no hours logged'
              }. Log hours for this day.`}
              title={`${formatDateLong(key)}${
                minutes > 0 ? ` · ${formatDuration(minutes)}` : ''
              }`}
              className={cn(
                'flex aspect-square w-full cursor-pointer items-center justify-center rounded-[7px] border text-[11px] font-semibold tabular-nums transition-colors sm:text-xs',
                clocked && 'border-accent/40 bg-accent-soft text-accent-ink',
                !clocked &&
                  minutes >= FULL_DAY_MINUTES &&
                  'border-success/30 bg-cal-full text-cal-ink hover:bg-[#a7f3c2]',
                !clocked &&
                  minutes > 0 &&
                  minutes < FULL_DAY_MINUTES &&
                  'border-cal-partial bg-cal-partial text-cal-ink hover:bg-[#c9f7d9]',
                !clocked &&
                  minutes === 0 &&
                  'border-line bg-surface-2 text-subtle hover:border-line-strong hover:bg-line/70',
                isToday && 'ring-2 ring-primary ring-offset-1 ring-offset-surface',
              )}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Dashboard() {
  const entries = useStore((state) => state.entries)
  const settings = useStore((state) => state.settings)
  const timer = useStore((state) => state.timer)
  const toast = useToast((state) => state.show)
  const navigate = useNavigate()
  const now = useNow(Boolean(timer))
  const [view, setView] = useState<'calendar' | 'list'>('calendar')

  const total = totalMinutes(entries)
  const targetMinutes = settings.targetHours * 60
  const remaining = Math.max(0, targetMinutes - total)
  const completion = progress(total, settings.targetHours)
  const percent = percentValue(completion)
  const estimate = estimateCompletion(entries, remaining)
  const period = formatPeriod(settings.periodStart, settings.periodEnd)
  const today = todayKey()
  const todayDate = parseDateKey(today) ?? new Date()

  const weekData: DayBucket[] = lastNDays(7).map((key) => ({
    key,
    label: weekdayNarrow(key),
    minutes: minutesForDate(entries, key),
    isToday: key === today,
  }))
  const weekTotal = weekData.reduce((sum, day) => sum + day.minutes, 0)
  const recent = sortEntriesDesc(entries).slice(0, 6)
  const months = [addMonths(todayDate, -1), addMonths(todayDate, 0)]

  return (
    <div>
      <h1 className="sr-only">OJT hours dashboard</h1>

      {timer ? (
        <Link
          to="/log"
          className="fade-up mb-4 flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3 shadow-card transition-colors hover:bg-accent/10"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
            <Timer aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-accent-ink">
              Clocked in
            </span>
            <span className="block text-xs text-subtle tabular-nums">
              {formatElapsed(now - timer.startedAt)} · tap to stop and save
            </span>
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-accent-ink"
          />
        </Link>
      ) : null}

      <section
        aria-label="Progress summary"
        className="fade-up grid grid-cols-3 overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
      >
        <div className="border-r border-line px-4 py-5 max-[379px]:px-3 sm:px-7 sm:py-6">
          <p className="stat-label">Required</p>
          <p className="mt-2">
            <span className="stat-value">{hoursValue(targetMinutes)}</span>
            <span className="stat-unit">h</span>
          </p>
          <p className="stat-sub mt-1.5">total hours</p>
        </div>
        <div className="border-r border-line px-4 py-5 max-[379px]:px-3 sm:px-7 sm:py-6">
          <p className="stat-label">Logged</p>
          <p className="mt-2">
            <span className="stat-value">{hoursValue(total)}</span>
            <span className="stat-unit">h</span>
          </p>
          <p className="stat-sub mt-1.5">{percent} complete</p>
        </div>
        <div className="px-4 py-5 max-[379px]:px-3 sm:px-7 sm:py-6">
          <p className="stat-label">Remaining</p>
          <p className="mt-2">
            <span
              className={cn(
                'stat-value',
                remaining > 0 ? 'text-danger' : 'text-success',
              )}
            >
              {hoursValue(remaining)}
            </span>
            <span className="stat-unit">h</span>
          </p>
          <p className="stat-sub mt-1.5">
            {remaining > 0 ? 'hours to go' : 'target reached'}
          </p>
        </div>
      </section>

      <section className="fade-up fade-up-delay-1 mt-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="micro-label">Progress</h2>
          <span className="text-sm font-medium text-subtle tabular-nums">
            {percent}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(completion * 100)}
          aria-label="OJT hours completed"
          className="relative mt-3 h-2 rounded-full bg-track"
        >
          <div
            className={cn('h-full', completion > 0 && 'pb-fill')}
            style={{ width: `${completion * 100}%` }}
          />
        </div>

        <div className="mt-5 rounded-xl border border-primary/15 bg-primary-soft px-5 py-5 sm:px-6">
          <p className="micro-label text-primary-hover">
            Estimated completion
          </p>

          {estimate.isComplete ? (
            <>
              <p className="mt-1 text-xl font-semibold text-primary-hover">
                Target reached
              </p>
              <p className="mt-1 text-sm text-subtle">
                You have logged every required hour. Great work.
              </p>
              <span className="mt-4 inline-flex items-center rounded-full border border-primary/20 bg-surface/70 px-3.5 py-1.5 text-sm font-semibold">
                {formatDuration(total)} logged
              </span>
            </>
          ) : estimate.estimatedDate ? (
            <>
              <p className="mt-1 text-xl font-semibold">
                {formatEstimateDate(estimate.estimatedDate)}
              </p>
              <p className="mt-1 text-sm text-subtle">
                Based on avg {hoursValue(estimate.avgMinutesPerDay)} hrs/day
                over {estimate.loggedDays}{' '}
                {estimate.loggedDays === 1 ? 'day' : 'days'}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-surface/70 px-3.5 py-1.5 text-sm font-semibold">
                <span className="tabular-nums">
                  {estimate.workingDaysLeft}
                </span>{' '}
                working days to go
              </span>
            </>
          ) : (
            <>
              <p className="mt-1 text-xl font-semibold">
                Log a shift to see an estimate
              </p>
              <p className="mt-1 text-sm text-subtle">
                Once you log a day, your finish date is projected from your
                pace.
              </p>
              <Link
                to="/log"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-hover underline-offset-4 hover:underline"
              >
                Log hours
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="fade-up fade-up-delay-2 mt-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[1.55rem] font-semibold tracking-[-0.01em]">
                Time Logs
              </h2>
              <div
                role="group"
                aria-label="Time log view"
                className="flex items-center gap-0.5 rounded-[12px] border border-line-strong bg-surface-2 p-1"
              >
                <button
                  type="button"
                  aria-pressed={view === 'calendar'}
                  aria-label="Calendar view"
                  title="Calendar view"
                  onClick={() => setView('calendar')}
                  className={cn(
                    'grid size-8 cursor-pointer place-items-center rounded-[8px] transition-colors',
                    view === 'calendar'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-subtle hover:bg-surface hover:text-fg',
                  )}
                >
                  <CalendarDays aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  aria-pressed={view === 'list'}
                  aria-label="List view"
                  title="List view"
                  onClick={() => setView('list')}
                  className={cn(
                    'grid size-8 cursor-pointer place-items-center rounded-[8px] transition-colors',
                    view === 'list'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-subtle hover:bg-surface hover:text-fg',
                  )}
                >
                  <List aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-sm text-subtle">
              {period ? `OJT period · ${period}` : 'All logged time'}
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={() => {
              downloadCsv(entriesToCsv(entries))
              toast('CSV exported')
            }}
            disabled={entries.length === 0}
            className="max-sm:w-full"
          >
            <Download aria-hidden="true" className="size-4" />
            Export
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.73rem] text-subtle">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn('size-3 rounded-[3px]', item.dot)}
                />
                {item.label}
              </li>
            ))}
          </ul>
          <span className="rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-[11px] font-medium text-primary-hover">
            Click a day to log hours
          </span>
        </div>

        {view === 'calendar' ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {months.map((month) => (
              <MonthCalendar
                key={`${month.getFullYear()}-${month.getMonth()}`}
                month={month}
                entries={entries}
                timer={timer}
                today={today}
                onPick={(key) => navigate(`/log?date=${key}`)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid items-start gap-4 lg:grid-cols-5">
            <Card className="p-5 lg:col-span-2">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="micro-label">Last 7 days</h3>
                <p className="text-sm font-semibold tabular-nums">
                  {formatDuration(weekTotal)}
                </p>
              </div>
              <div className="mt-4">
                <WeekChart data={weekData} />
              </div>
            </Card>

            <Card className="overflow-hidden lg:col-span-3">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h3 className="text-sm font-semibold">Recent entries</h3>
                {entries.length > 0 ? (
                  <Link
                    to="/history"
                    className="text-xs font-semibold text-primary-hover underline-offset-2 hover:underline"
                  >
                    View all
                  </Link>
                ) : null}
              </div>
              {recent.length > 0 ? (
                <ul className="divide-y divide-line">
                  {recent.map((entry) => (
                    <EntryRow key={entry.id} entry={entry} />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<CalendarClock aria-hidden="true" className="size-6" />}
                  title="No hours yet"
                  description="Log your first duty shift and watch your progress build up."
                  action={
                    <Link
                      to="/log"
                      className={buttonClasses('primary', 'md')}
                    >
                      <Plus aria-hidden="true" className="size-4" />
                      Log first hours
                    </Link>
                  }
                />
              )}
            </Card>
          </div>
        )}
      </section>
    </div>
  )
}
