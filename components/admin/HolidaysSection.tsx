'use client'

import { useCallback, useEffect, useState } from 'react'
import type { PublicHoliday } from '@/lib/holidays'
import { formatDeliveryDate } from '@/lib/delivery'
import Toggle from './Toggle'

export default function HolidaysSection() {
  const [rows, setRows] = useState<PublicHoliday[]>([])
  const [day, setDay] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/holidays')
    if (!res.ok) return setError('Could not load the holiday list.')
    setRows((await res.json()).holidays || [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/admin/holidays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, name }),
    })
    const data = await res.json()
    if (!res.ok) return setError(data.error || 'Could not add the holiday.')
    setDay('')
    setName('')
    await load()
  }

  const toggle = async (row: PublicHoliday) => {
    setError('')
    const res = await fetch(`/api/admin/holidays/${row.day}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !row.enabled }),
    })
    if (!res.ok) setError(`Could not update ${row.day}.`)
    await load()
  }

  return (
    <section className="mt-10">
      <h2 className="text-sm font-bold text-ink">Public holidays</h2>
      <p className="text-xs text-ink-muted">We deliver every day. On an enabled holiday, delivery moves to the next day.</p>

      <form onSubmit={add} className="mt-3 flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-white p-4">
        <input
          type="date"
          aria-label="Holiday date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="rounded-lg border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <input
          aria-label="Holiday name"
          placeholder="Holiday name"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          className="min-w-40 flex-1 rounded-lg border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={!day || name.trim().length < 2}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          Add holiday
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      <table className="mt-4 w-full overflow-hidden rounded-xl border border-border bg-white text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.day} className="border-t border-border first:border-t-0">
              <td className={`px-4 py-3 font-semibold ${r.enabled ? 'text-ink' : 'text-ink-soft'}`}>
                {formatDeliveryDate(r.day)} {r.day.slice(0, 4)}
              </td>
              <td className={`px-4 py-3 ${r.enabled ? 'text-ink' : 'text-ink-soft'}`}>{r.name}</td>
              <td className="px-4 py-3 text-right">
                <Toggle on={r.enabled} label={`Holiday ${r.name} ${r.day}`} onClick={() => toggle(r)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
