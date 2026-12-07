import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defaultSettings } from '../lib/storage'
import { useStore } from '../store/useStore'
import { BatchLogPanel } from './BatchLogPanel'

function entryOn(date: string) {
  return {
    id: `entry-${date}`,
    date,
    startTime: '08:00',
    endTime: '12:00',
    breakMins: 0,
    note: '',
    createdAt: 1,
    updatedAt: 1,
  }
}

beforeEach(() => {
  localStorage.clear()
  useStore.setState({
    settings: defaultSettings(),
    entries: [],
    timer: null,
  })
})

afterEach(cleanup)

async function openPanel() {
  const user = userEvent.setup()
  render(<BatchLogPanel />)
  await user.click(screen.getByRole('button', { name: /fill past days/i }))
  return user
}

describe('BatchLogPanel', () => {
  it('starts collapsed and expands to show the form', async () => {
    const user = userEvent.setup()
    render(<BatchLogPanel />)

    const toggle = screen.getByRole('button', { name: /fill past days/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('From')).not.toBeInTheDocument()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText('From')).toBeInTheDocument()
    expect(screen.getByLabelText('To')).toBeInTheDocument()
  })

  it('previews and creates an entry for each selected weekday', async () => {
    const user = await openPanel()

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-11-30' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2026-12-04' },
    })

    expect(await screen.findByText(/Will create 5 entries/)).toBeInTheDocument()
    expect(screen.getByText(/45h total/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Fill 5 days/ }))

    expect(useStore.getState().entries).toHaveLength(5)
    expect(useStore.getState().entries.map((entry) => entry.date)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ])
  })

  it('skips days that already have an entry', async () => {
    useStore.setState({ entries: [entryOn('2026-12-02')] })
    const user = await openPanel()

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-11-30' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2026-12-04' },
    })

    expect(await screen.findByText(/Will create 4 entries/)).toBeInTheDocument()
    expect(
      screen.getByText(/Skipping 1 already logged day/),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Fill 4 days/ }))
    expect(useStore.getState().entries).toHaveLength(5)
  })

  it('disables submit when every matching day is already logged', async () => {
    useStore.setState({
      entries: [
        entryOn('2026-11-30'),
        entryOn('2026-12-01'),
        entryOn('2026-12-02'),
        entryOn('2026-12-03'),
        entryOn('2026-12-04'),
      ],
    })
    await openPanel()

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-11-30' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2026-12-04' },
    })

    expect(
      await screen.findByText(/Nothing to fill/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Fill days/ })).toBeDisabled()
  })

  it('includes weekend days when their chips are toggled on', async () => {
    const user = await openPanel()

    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-11-30' },
    })
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2026-12-06' },
    })

    expect(await screen.findByText(/Will create 5 entries/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sat' }))
    await user.click(screen.getByRole('button', { name: 'Sun' }))

    expect(await screen.findByText(/Will create 7 entries/)).toBeInTheDocument()
  })
})
