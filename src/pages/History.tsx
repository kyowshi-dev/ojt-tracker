import { CalendarClock, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EntryRow } from '../components/EntryRow'
import { Button } from '../components/ui/Button'
import { buttonClasses } from '../lib/buttonStyles'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { formatDateLong, formatMonth } from '../lib/date'
import {
  formatDuration,
  sortEntriesDesc,
  totalMinutes,
} from '../lib/hourMath'
import { useStore } from '../store/useStore'
import { useToast } from '../store/useToast'
import type { Entry } from '../types'

interface EntryGroup {
  month: string
  entries: Entry[]
  total: number
}

export function HistoryPage() {
  const entries = useStore((state) => state.entries)
  const deleteEntry = useStore((state) => state.deleteEntry)
  const toast = useToast((state) => state.show)
  const [query, setQuery] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Entry | null>(null)

  const groups = useMemo<EntryGroup[]>(() => {
    const normalized = query.trim().toLowerCase()
    const filtered = normalized
      ? entries.filter((entry) => {
          const haystack =
            `${entry.note} ${entry.date} ${formatDateLong(entry.date)}`.toLowerCase()
          return haystack.includes(normalized)
        })
      : entries

    const map = new Map<string, Entry[]>()
    for (const entry of sortEntriesDesc(filtered)) {
      const month = entry.date.slice(0, 7)
      const list = map.get(month)
      if (list) {
        list.push(entry)
      } else {
        map.set(month, [entry])
      }
    }

    return [...map.entries()].map(([month, monthEntries]) => ({
      month,
      entries: monthEntries,
      total: totalMinutes(monthEntries),
    }))
  }, [entries, query])

  const hasEntries = entries.length > 0
  const filteredCount = groups.reduce(
    (sum, group) => sum + group.entries.length,
    0,
  )

  return (
    <div>
      <PageHeader
        title="History"
        subtitle={
          hasEntries
            ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · ${formatDuration(totalMinutes(entries))} total`
            : 'Every shift you log lands here.'
        }
        action={
          <Link to="/log" className={buttonClasses('primary', 'md')}>
            <Plus aria-hidden="true" className="size-4" />
            Add entry
          </Link>
        }
      />

      {hasEntries ? (
        <div className="relative mb-6">
          <label htmlFor="history-search" className="sr-only">
            Search entries
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle"
          />
          <input
            id="history-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes or dates"
            className="field-input pl-10"
          />
        </div>
      ) : null}

      {!hasEntries ? (
        <Card>
          <EmptyState
            icon={<CalendarClock aria-hidden="true" className="size-6" />}
            title="Nothing logged yet"
            description="Your logged shifts and monthly totals will show up here."
            action={
              <Link to="/log" className={buttonClasses('primary', 'md')}>
                <Plus aria-hidden="true" className="size-4" />
                Log your first shift
              </Link>
            }
          />
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search aria-hidden="true" className="size-6" />}
            title="No matching entries"
            description={`Nothing matches "${query.trim()}". Try a different search.`}
            action={
              <Button variant="secondary" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-7">
          {query.trim() ? (
            <p className="text-xs text-subtle">
              {filteredCount} {filteredCount === 1 ? 'match' : 'matches'}
            </p>
          ) : null}
          {groups.map((group) => (
            <section key={group.month}>
              <div className="mb-2.5 flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-[1.05rem] font-semibold">
                  {formatMonth(group.month)}
                </h2>
                <p className="text-xs text-subtle tabular-nums">
                  {group.entries.length}{' '}
                  {group.entries.length === 1 ? 'entry' : 'entries'} ·{' '}
                  <span className="font-semibold text-fg">
                    {formatDuration(group.total)}
                  </span>
                </p>
              </div>
              <Card className="overflow-hidden">
                <ul className="divide-y divide-line">
                  {group.entries.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      entry={entry}
                      actions
                      onDelete={setPendingDelete}
                    />
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this entry?"
        description={
          pendingDelete
            ? `${formatDateLong(pendingDelete.date)}, ${pendingDelete.startTime} - ${pendingDelete.endTime}. This removes its hours from your total.`
            : ''
        }
        confirmLabel="Delete entry"
        onConfirm={() => {
          if (pendingDelete) {
            deleteEntry(pendingDelete.id)
            toast('Entry deleted')
          }
          setPendingDelete(null)
        }}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  )
}
