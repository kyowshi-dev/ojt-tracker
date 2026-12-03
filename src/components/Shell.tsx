import {
  History,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { cn } from '../lib/cn'
import { hoursValue, percentValue } from '../lib/insights'
import { progress, totalMinutes } from '../lib/hourMath'
import { useStore } from '../store/useStore'
import { TimerChip } from './TimerChip'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/history', label: 'History', icon: History, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

function BrandAvatar({
  initial,
  completion,
}: {
  initial: string
  completion: number
}) {
  const radius = 16
  const circumference = 2 * Math.PI * radius

  return (
    <span className="relative grid size-9 shrink-0 place-items-center">
      <svg
        viewBox="0 0 36 36"
        className="absolute inset-0 size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth="2.5"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - completion)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="grid size-[27px] place-items-center rounded-full bg-primary text-[11px] font-bold text-on-primary">
        {initial}
      </span>
    </span>
  )
}

function DesktopIconLink({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-label={label}
      className={({ isActive }) =>
        cn(
          'group relative flex size-8 items-center justify-center rounded-[9px] text-subtle transition-colors hover:bg-surface hover:text-fg',
          isActive && 'bg-surface text-primary shadow-sm',
        )
      }
    >
      <Icon aria-hidden="true" className="size-[17px]" strokeWidth={1.9} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 z-50 -translate-x-1/2 translate-y-1 rounded-[7px] border border-line-strong bg-surface px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-fg opacity-0 shadow-card-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
      >
        {label}
      </span>
    </NavLink>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const settings = useStore((state) => state.settings)
  const entries = useStore((state) => state.entries)
  const timer = useStore((state) => state.timer)
  const [menuState, setMenuState] = useState({
    open: false,
    path: '',
  })
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const menuOpen = menuState.open && menuState.path === location.pathname

  const closeMenu = () => {
    setMenuState((current) => ({ ...current, open: false }))
  }

  const total = totalMinutes(entries)
  const completion = progress(total, settings.targetHours)
  const remaining = Math.max(0, settings.targetHours * 60 - total)
  const initial = settings.name.trim().charAt(0).toUpperCase() || 'O'
  const name = settings.name.trim() || 'OJT Hours'

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu()
        menuButtonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>

      <header className="fixed inset-x-0 top-0 z-50 h-[58px] border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[868px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <BrandAvatar initial={initial} completion={completion} />
            <span className="min-w-0">
              <span className="block truncate text-[0.85rem] font-semibold text-fg">
                {name}
              </span>
              <span className="block text-[11px] text-subtle md:hidden">
                {percentValue(completion)} complete
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-3 md:flex"
          >
            <TimerChip />
            <div className="flex items-center gap-0.5 rounded-xl border border-line-strong bg-surface-2 p-[3px]">
              {navItems.map((item) => (
                <DesktopIconLink
                  key={item.to}
                  to={item.to}
                  label={item.label}
                  icon={item.icon}
                  end={item.end}
                />
              ))}
            </div>
            <Link
              to="/log"
              aria-current={location.pathname === '/log' ? 'page' : undefined}
              className={cn(
                'flex items-center gap-1.5 rounded-[11px] bg-primary px-4 py-2 text-[0.8rem] font-bold text-on-primary shadow-[0_2px_8px] shadow-primary/35 transition-[background-color,box-shadow,transform] hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_4px_14px] hover:shadow-primary/45',
              )}
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Log Hours
            </Link>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/log"
              aria-label="Log Hours"
              aria-current={location.pathname === '/log' ? 'page' : undefined}
              className="grid size-10 place-items-center rounded-[11px] bg-primary text-on-primary shadow-[0_2px_8px] shadow-primary/35 transition-colors hover:bg-primary-hover"
            >
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => {
                setMenuState((current) => ({
                  open: !(current.open && current.path === location.pathname),
                  path: location.pathname,
                }))
              }}
              className={cn(
                'grid size-10 cursor-pointer place-items-center rounded-[10px] border border-line-strong bg-surface-2 text-subtle transition-colors hover:bg-line',
                menuOpen && 'border-primary text-primary',
              )}
            >
              {menuOpen ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={closeMenu}
            className="fixed inset-x-0 top-[58px] bottom-0 z-30 cursor-default bg-fg/20 md:hidden"
          />
          <div
            id="mobile-menu"
            className="fixed inset-x-0 top-[58px] z-40 max-h-[calc(100dvh-58px)] overflow-y-auto overscroll-contain border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-card-lg md:hidden"
          >
              <div className="mx-auto max-w-[868px] px-4 pt-3 pb-4 sm:px-6">
                <div className="rounded-xl border border-line bg-surface-2/70 px-4 py-3">
                  <div className="grid grid-cols-3 divide-x divide-line text-center">
                    <div>
                      <p className="text-sm font-semibold tabular-nums">
                        {hoursValue(total)}h
                      </p>
                      <p className="micro-label mt-1 text-[0.58rem]">Logged</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-danger tabular-nums">
                        {hoursValue(remaining)}h
                      </p>
                      <p className="micro-label mt-1 text-[0.58rem]">
                        Remaining
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold tabular-nums">
                        {percentValue(completion)}
                      </p>
                      <p className="micro-label mt-1 text-[0.58rem]">Progress</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-track">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-700"
                      style={{ width: `${Math.min(100, completion * 100)}%` }}
                    />
                  </div>
                </div>

                {timer ? (
                  <div className="mt-3">
                    <TimerChip />
                  </div>
                ) : null}

                <nav aria-label="Mobile primary" className="mt-3 grid gap-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={closeMenu}
                        className={({ isActive }) =>
                          cn(
                            'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-primary-soft text-primary-hover'
                              : 'text-subtle hover:bg-surface-2 hover:text-fg',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              aria-hidden="true"
                              className="size-[18px]"
                              strokeWidth={1.9}
                            />
                            {item.label}
                            {isActive ? (
                              <span className="ml-auto size-1.5 rounded-full bg-primary" />
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    )
                  })}
                </nav>

                <p className="mt-3 px-3 text-[11px] text-subtle">
                  Local-first. Your hours stay in this browser.
                </p>
            </div>
          </div>
        </>
      ) : null}

      <div className="flex-1 pt-[58px]">
        <main
          id="main"
          key={location.pathname}
          className="mx-auto w-full max-w-[820px] px-4 pt-8 pb-14 sm:px-6 sm:pt-12"
        >
          {children}
        </main>
      </div>

      <footer className="border-t border-line/80">
        <p className="mx-auto max-w-[820px] px-4 py-6 text-center text-[11px] text-subtle sm:px-6">
          OJT Hours · Local-first. Your hours stay in this browser.
        </p>
      </footer>
    </div>
  )
}
