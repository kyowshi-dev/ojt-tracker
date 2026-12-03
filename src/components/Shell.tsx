import {
  Clock,
  History,
  LayoutDashboard,
  Plus,
  Settings,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { cn } from '../lib/cn'
import { useStore } from '../store/useStore'
import { TimerChip } from './TimerChip'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/log', label: 'Log hours', icon: Plus, end: false },
  { to: '/history', label: 'History', icon: History, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-lg bg-primary text-on-primary">
        <Clock aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </span>
      <span className="font-mono text-base font-bold tracking-tight">
        OJT Hours
      </span>
    </span>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const timerRunning = useStore((state) => state.timer !== null)
  const location = useLocation()

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <nav aria-label="Primary" className="mt-8 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-subtle hover:bg-surface-2 hover:text-fg',
                  )
                }
              >
                <Icon aria-hidden="true" className="size-5" />
                {item.label}
                {item.to === '/log' && timerRunning ? (
                  <span
                    className="ml-auto size-2 rounded-full bg-accent"
                    aria-label="timer running"
                  />
                ) : null}
              </NavLink>
            )
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t border-line pt-4">
          <TimerChip />
          <p className="px-2 text-xs leading-relaxed text-subtle">
            Local-first. Your hours never leave this device.
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
          <TimerChip />
        </header>

        <main
          id="main"
          key={location.pathname}
          className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:px-6 lg:pt-10 lg:pb-16"
        >
          {children}
        </main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                      isActive ? 'text-primary' : 'text-subtle',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'relative grid h-7 w-11 place-items-center rounded-full transition-colors',
                          isActive && 'bg-primary/10',
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-5"
                          strokeWidth={isActive ? 2.5 : 1.75}
                        />
                        {item.to === '/log' && timerRunning ? (
                          <span className="absolute top-0 right-2 size-2 rounded-full bg-accent ring-2 ring-surface" />
                        ) : null}
                      </span>
                      {item.label}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
