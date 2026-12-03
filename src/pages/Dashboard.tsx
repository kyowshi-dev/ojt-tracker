import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Hourglass,
  PartyPopper,
  Plus,
  Timer,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EntryRow } from '../components/EntryRow'
import { ProgressRing } from '../components/ProgressRing'
import { StatCard } from '../components/StatCard'
import { WeekChart } from '../components/WeekChart'
import type { DayBucket } from '../components/WeekChart'
import { buttonClasses } from '../lib/buttonStyles'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { useNow } from '../hooks/useNow'
import {
  formatPeriod,
  lastNDays,
  todayKey,
  weekdayNarrow,
} from '../lib/date'
import {
  formatDuration,
  formatElapsed,
  minutesForDate,
  minutesThisMonth,
  minutesThisWeek,
  progress,
  sortEntriesDesc,
  totalMinutes,
} from '../lib/hourMath'
import { useStore } from '../store/useStore'

function targetLabel(hours: number): string {
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`
}

export function Dashboard() {
  const entries = useStore((state) => state.entries)
  const settings = useStore((state) => state.settings)
  const timer = useStore((state) => state.timer)
  const now = useNow(Boolean(timer))
  const today = todayKey()

  const total = totalMinutes(entries)
  const targetMinutes = settings.targetHours * 60
  const remaining = Math.max(0, targetMinutes - total)
  const completion = progress(total, settings.targetHours)
  const todayMinutes = minutesForDate(entries, today)
  const weekMinutes = minutesThisWeek(entries)
  const monthMinutes = minutesThisMonth(entries)
  const recent = sortEntriesDesc(entries).slice(0, 5)

  const weekData: DayBucket[] = lastNDays(7).map((key) => ({
    key,
    label: weekdayNarrow(key),
    minutes: minutesForDate(entries, key),
    isToday: key === today,
  }))

  const period = formatPeriod(settings.periodStart, settings.periodEnd)
  const firstName = settings.name.trim().split(/\s+/)[0]
  const longDate = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={firstName ? `${firstName} · ${longDate}` : longDate}
        action={
          <Link
            to="/log"
            className={buttonClasses('primary', 'md', 'max-sm:w-full')}
          >
            <Plus aria-hidden="true" className="size-4" />
            Log hours
          </Link>
        }
      />

      {timer ? (
        <Link
          to="/log"
          className="mb-4 flex items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 p-3.5 transition-colors hover:bg-accent/15"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-on-accent">
            <Timer aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-accent">
              Timer running
            </span>
            <span className="block font-mono text-xs text-subtle tabular-nums">
              {formatElapsed(now - timer.startedAt)} · tap to stop and save
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-accent" />
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="col-span-2 p-5 sm:flex sm:flex-col lg:col-span-2 lg:row-span-2">
          <div className="flex flex-col items-center gap-5 sm:flex-1 sm:flex-row sm:justify-center">
            <ProgressRing
              value={completion}
              label="of required hours"
              sublabel={`${formatDuration(total)} / ${targetLabel(settings.targetHours)}`}
            />
            <div className="w-full sm:max-w-56">
              <p className="text-sm text-subtle">Total rendered</p>
              <p className="mt-0.5 font-mono text-3xl font-bold tracking-tight">
                {formatDuration(total)}
              </p>
              <p className="mt-1 text-sm text-subtle">
                of {targetLabel(settings.targetHours)} required
              </p>
              <div className="mt-4 border-t border-line pt-3">
                {remaining > 0 ? (
                  <p className="flex items-center gap-2 text-sm">
                    <Hourglass
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent"
                    />
                    <span className="font-mono font-semibold">
                      {formatDuration(remaining)}
                    </span>
                    <span className="text-subtle">remaining</span>
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-sm font-semibold text-success">
                    <PartyPopper aria-hidden="true" className="size-4 shrink-0" />
                    Target reached
                  </p>
                )}
                <p className="mt-2 flex items-center gap-2 text-xs text-subtle">
                  <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
                  {period || 'No OJT period set'}
                  {!period ? (
                    <Link
                      to="/settings"
                      className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Set dates
                    </Link>
                  ) : null}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <StatCard
          label="Today"
          value={formatDuration(todayMinutes)}
          hint={todayMinutes > 0 ? 'Logged so far' : 'No hours logged yet'}
          icon={<CalendarClock aria-hidden="true" className="size-4" />}
          tone="accent"
        />
        <StatCard
          label="This week"
          value={formatDuration(weekMinutes)}
          hint="Monday to today"
          icon={<TrendingUp aria-hidden="true" className="size-4" />}
        />
        <StatCard
          label="This month"
          value={formatDuration(monthMinutes)}
          hint="Calendar month to date"
          icon={<CalendarDays aria-hidden="true" className="size-4" />}
          tone="neutral"
        />
        <StatCard
          label="Remaining"
          value={remaining > 0 ? formatDuration(remaining) : 'Complete'}
          hint={
            remaining > 0
              ? `${Math.round(completion * 100)}% complete`
              : 'Great work!'
          }
          icon={<CheckCircle2 aria-hidden="true" className="size-4" />}
          tone={remaining > 0 ? 'accent' : 'primary'}
        />
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">Last 7 days</h2>
            <p className="font-mono text-sm font-semibold tabular-nums">
              {formatDuration(weekData.reduce((sum, day) => sum + day.minutes, 0))}
            </p>
          </div>
          <WeekChart data={weekData} />
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-2">
            <h2 className="text-base font-semibold">Recent entries</h2>
            {entries.length > 0 ? (
              <Link
                to="/history"
                className="text-xs font-medium text-primary underline-offset-2 hover:underline"
              >
                View all
              </Link>
            ) : null}
          </div>
          {recent.length > 0 ? (
            <ul className="divide-y divide-line border-t border-line">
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
                <Link to="/log" className={buttonClasses('primary', 'md')}>
                  <Plus aria-hidden="true" className="size-4" />
                  Log first hours
                </Link>
              }
            />
          )}
        </Card>
      </div>

    </div>
  )
}
